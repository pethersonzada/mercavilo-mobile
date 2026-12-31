#!/usr/bin/env python3
"""Verifica APK, telas, SQLite e HTTP real no emulador, sem mocks."""
import os
import re
import signal
import socket
import subprocess
import time
from pathlib import Path
from xml.etree import ElementTree

PACKAGE = "br.com.mercavilo.mobile"
ARTIFACTS = Path("artifacts/android-native")
ARTIFACTS.mkdir(parents=True, exist_ok=True)

def adb(*args: str, timeout: int = 45) -> str:
    return subprocess.run(
        ["adb", *args], check=True, capture_output=True, text=True, timeout=timeout
    ).stdout

def launch_app() -> None:
    # Resolver a atividade real evita depender do Monkey durante o boot do framework.
    deadline = time.monotonic() + 90
    last_error = None
    while time.monotonic() < deadline:
        try:
            component = adb("shell", "cmd", "package", "resolve-activity", "--brief",
                            "-a", "android.intent.action.MAIN", "-c",
                            "android.intent.category.LAUNCHER", PACKAGE).strip().splitlines()[-1]
            if not component.startswith(PACKAGE + "/"):
                raise ValueError(f"Atividade indisponível: {component}")
            result = adb("shell", "am", "start", "-W", "-n", component)
            if "Status: ok" not in result:
                raise ValueError(result)
            return
        except (subprocess.SubprocessError, ValueError, IndexError) as error:
            last_error = error
            print(f"Inicialização ainda indisponível: {error}", flush=True)
        time.sleep(3)
    raise AssertionError("Não foi possível iniciar a atividade Android") from last_error


def nodes() -> list[dict[str, str]]:
    path = "/sdcard/mercavilo-window.xml"
    # Nunca reutilizar o XML de uma tela anterior se o dump falhar.
    adb("shell", "rm", "-f", path)
    adb("shell", "uiautomator", "dump", path)
    xml = adb("exec-out", "cat", path)
    result = [node.attrib for node in ElementTree.fromstring(xml).iter("node")]
    if not result:
        raise ElementTree.ParseError("Árvore de acessibilidade vazia")
    return result

def matches(node: dict[str, str], expected: str) -> bool:
    return any(expected in node.get(key, "") for key in ("text", "content-desc"))

def wait_for(expected: str, limit: int = 90, scroll: bool = False) -> list[dict[str, str]]:
    deadline = time.monotonic() + limit
    last: list[dict[str, str]] = []
    swipes = 0
    while time.monotonic() < deadline:
        try:
            last = nodes()
            if any(matches(node, expected) for node in last):
                print(f"CONFIRMADO: {expected}", flush=True)
                return last
            if scroll and swipes < 6:
                scroll_down()
                swipes += 1
        except (subprocess.SubprocessError, ElementTree.ParseError) as error:
            print(f"Janela ainda indisponível: {error}", flush=True)
        time.sleep(3)
    print("Textos presentes:", [n.get("text", "") for n in last if n.get("text")])
    raise AssertionError(f"Não apareceu na interface Android: {expected}")

def screenshot(label: str) -> None:
    file = ARTIFACTS / f"{label}.png"
    with file.open("wb") as target:
        subprocess.run(["adb", "exec-out", "screencap", "-p"], check=True, stdout=target)

def tap_tab(label: str, test_id: str) -> None:
    candidates = nodes()
    selected = next((n for n in candidates if test_id in n.get("resource-id", "")), None)
    if selected is None:
        selected = next(
            (n for n in candidates if n.get("text") == label or label in n.get("content-desc", "")),
            None,
        )
    if selected is None:
        raise AssertionError(f"Aba ausente no Android: {label}")
    bound = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", selected["bounds"])
    if bound is None:
        raise AssertionError(f"Limites inválidos para aba {label}")
    x1, y1, x2, y2 = (int(value) for value in bound.groups())
    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
    print(f"ABRIU ABA: {label}", flush=True)

def scroll_down(reverse: bool = False) -> None:
    sizes = re.findall(r"(\d+)x(\d+)", adb("shell", "wm", "size"))
    assert sizes, "Resolução Android indisponível"
    width, height = map(int, sizes[-1])
    x = str(width // 2)
    start, end = height * 3 // 4, height // 3
    if reverse:
        start, end = end, start
    adb("shell", "input", "swipe", x, str(start), x, str(end), "450")

def tap_button(label: str) -> None:
    selected = next((n for n in nodes() if n.get("text") == label or label in n.get("content-desc", "")), None)
    if selected is None:
        # Usar a resolução real do emulador, inclusive quando o botão fica abaixo da dobra.
        for _ in range(6):
            scroll_down()
            time.sleep(1)
            selected = next(
                (n for n in nodes() if n.get("text") == label or label in n.get("content-desc", "")),
                None,
            )
            if selected is not None:
                break
    if selected is None:
        raise AssertionError(f"Botão não encontrado: {label}")
    match = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", selected["bounds"])
    if match is None:
        raise AssertionError(f"Limites inválidos do botão: {label}")
    x1, y1, x2, y2 = [int(v) for v in match.groups()]
    adb("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))


def main() -> None:
    print("Instalando APK Android compilado pelo Gradle", flush=True)
    adb("install", "-r", "apk/app-release.apk", timeout=150)
    adb("shell", "am", "force-stop", PACKAGE)
    launch_app()
    try:
        wait_for("Olá, vamos às compras?", limit=120)
    except AssertionError:
        print("Estado do pacote:", adb("shell", "dumpsys", "package", PACKAGE)[-2500:], flush=True)
        process = subprocess.run(["adb", "shell", "pidof", PACKAGE], capture_output=True, text=True, check=False)
        print("Processos do aplicativo:", process.stdout.strip() or "nenhum", flush=True)
        raise
    screenshot("inicio")
    # O painel de infraestrutura pode ficar fora da área visível na tela inicial.
    # Aguarde a tela de Ajustes e procure o painel mesmo abaixo da área visível.
    tap_tab("Ajustes", "tab-configuracoes")
    wait_for("Personalize sua experiência no Mercavilo.", limit=30)
    tap_button("Diagnóstico e conectividade")
    wait_for("Banco no aparelho: Disponível", limit=100, scroll=True)
    wait_for("Backend: Disponível", limit=60, scroll=True)
    screenshot("infraestrutura")
    for _ in range(3):
        scroll_down(reverse=True)
    tap_button("Aparência")
    wait_for("Prévia da aparência", limit=25)
    tap_button("Escuro")
    tap_button("Esmeralda")
    screenshot("aparencia-escura")
    for _ in range(3):
        scroll_down(reverse=True)
    tap_button("Sistema")
    tap_button("Floresta")
    screenshot("aparencia")
    adb("shell", "input", "keyevent", "4")
    wait_for("Ajustes", limit=25)
    tap_button("Atualizações")
    wait_for("Preferências de atualização", limit=30)
    screenshot("atualizacoes")
    adb("shell", "input", "keyevent", "4")
    wait_for("Ajustes", limit=25)
    tap_tab("Início", "tab-inicio")
    wait_for("Olá, vamos às compras?", limit=30)
    for label, test_id, expected, picture in (
        ("Listas", "tab-listas", "Minha lista", "listas"),
        ("Catálogo", "tab-catalogo", "Catálogo", "catalogo"),
        ("Histórico", "tab-historico", "Histórico em preparação", "historico"),
        ("Ajustes", "tab-configuracoes", "Ajustes", "configuracoes"),
        ("Início", "tab-inicio", "Olá, vamos às compras?", "inicio-retorno"),
    ):
        tap_tab(label, test_id)
        wait_for(expected, limit=25)
        screenshot(picture)
    # Desliga o NestJS para comprovar a navegação sem API real.
    pid = int(Path("backend.pid").read_text().strip())
    os.kill(pid, signal.SIGTERM)
    for _ in range(30):
        try:
            with socket.create_connection(("127.0.0.1", 3000), timeout=1):
                time.sleep(0.5)
        except OSError:
            break
    else:
        raise AssertionError("NestJS ainda responde após desligamento")

    # Validar também o início a frio sem API: a tela de ajustes retorna
    # com o diagnóstico recolhido, mesmo que o painel anterior estivesse
    # aberto fora da área visível.
    adb("shell", "am", "force-stop", PACKAGE)
    launch_app()
    wait_for("Olá, vamos às compras?", limit=90)
    tap_tab("Ajustes", "tab-configuracoes")
    wait_for("Personalize sua experiência no Mercavilo.", limit=30)
    tap_button("Diagnóstico e conectividade")
    wait_for("Verificar novamente", limit=45, scroll=True)
    tap_button("Verificar novamente")
    wait_for("Backend: Indisponível", limit=45, scroll=True)
    wait_for("Banco no aparelho: Disponível", limit=30, scroll=True)
    screenshot("api-desligada")
    for label, test_id, expected in (
        ("Listas", "tab-listas", "Minha lista"),
        ("Catálogo", "tab-catalogo", "Catálogo"),
        ("Início", "tab-inicio", "Olá, vamos às compras?"),
    ):
        tap_tab(label, test_id)
        wait_for(expected, limit=30)
    screenshot("navegacao-offline")
    print("APROVADO: APK, SQLite nativo, HTTP NestJS, cinco abas e navegação offline", flush=True)

if __name__ == "__main__":
    try:
        main()
    finally:
        try:
            screenshot("estado-final")
            (ARTIFACTS / "logcat-final.txt").write_text(
                adb("logcat", "-d", "-v", "time", "-t", "2500", timeout=90),
                encoding="utf-8",
            )
        except Exception as error:
            print("Falha na coleta das evidências:", error, flush=True)
