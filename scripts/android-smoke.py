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

def nodes() -> list[dict[str, str]]:
    adb("shell", "uiautomator", "dump", "/sdcard/mercavilo-window.xml")
    xml = adb("exec-out", "cat", "/sdcard/mercavilo-window.xml")
    return [node.attrib for node in ElementTree.fromstring(xml).iter("node")]

def matches(node: dict[str, str], expected: str) -> bool:
    return any(expected in node.get(key, "") for key in ("text", "content-desc"))

def wait_for(expected: str, limit: int = 90) -> list[dict[str, str]]:
    deadline = time.monotonic() + limit
    last: list[dict[str, str]] = []
    while time.monotonic() < deadline:
        try:
            last = nodes()
            if any(matches(node, expected) for node in last):
                print(f"CONFIRMADO: {expected}", flush=True)
                return last
        except (subprocess.SubprocessError, ElementTree.ParseError) as error:
            print(f"Janela ainda indisponível: {error}", flush=True)
        time.sleep(3)
    print("Textos presentes:", [n.get("text", "") for n in last if n.get("text")])
    raise AssertionError(f"Não apareceu na interface Android: {expected}")

def scroll_to(expected: str, attempts: int = 8) -> None:
    """Encontra texto no conteúdo rolável, inclusive após expandir um painel."""
    for _ in range(attempts):
        current = nodes()
        if any(matches(node, expected) for node in current):
            return
        scrollable = next((node for node in current if node.get("scrollable") == "true"), None)
        if scrollable is None:
            raise AssertionError(f"Área rolável não encontrada ao procurar: {expected}")
        bound = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", scrollable["bounds"])
        if bound is None:
            raise AssertionError("Limites inválidos da área rolável")
        x1, y1, x2, y2 = (int(value) for value in bound.groups())
        x = (x1 + x2) // 2
        adb("shell", "input", "swipe", str(x), str(y2 - (y2-y1)//5), str(x), str(y1 + (y2-y1)//5), "400")
        time.sleep(1)
    raise AssertionError(f"Não encontrado após rolagem: {expected}")

def screenshot(label: str) -> None:
    file = ARTIFACTS / f"{label}.png"
    with file.open("wb") as target:
        subprocess.run(["adb", "exec-out", "screencap", "-p"], check=True, stdout=target)

def tap_tab(label: str, test_id: str) -> None:
    candidates = nodes()
    selected = next((n for n in candidates if test_id in n.get("resource-id", "")), None)
    if selected is None:
        selected = next(
            (n for n in candidates if n.get("text") == label or n.get("content-desc") == label),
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

def tap_button(label: str) -> None:
    selected = next((n for n in nodes() if n.get("text") == label or n.get("content-desc") == label), None)
    if selected is None:
        raise AssertionError(f"Botão não encontrado: {label}")
    match = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", selected["bounds"])
    if match is None:
        raise AssertionError(f"Limites inválidos do botão: {label}")
    x1, y1, x2, y2 = [int(v) for v in match.groups()]
    adb("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))


def fill_input(label: str, value: str) -> None:
    selected = next(
        (node for node in nodes() if node.get("content-desc") == label),
        None,
    )
    if selected is None:
        raise AssertionError(f"Campo não encontrado: {label}")
    bounds = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", selected["bounds"])
    if bounds is None:
        raise AssertionError(f"Limites inválidos do campo: {label}")
    x1, y1, x2, y2 = map(int, bounds.groups())
    adb("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))
    adb("shell", "input", "text", value)
    adb("shell", "input", "keyevent", "4")

def assert_item_above(first: str, second: str) -> None:
    current = nodes()
    def top(label: str) -> int:
        node = next((item for item in current if item.get("content-desc") == label), None)
        if node is None:
            raise AssertionError(f"Produto não encontrado para verificar ordem: {label}")
        bounds = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node["bounds"])
        if bounds is None:
            raise AssertionError(f"Limites inválidos do produto: {label}")
        return int(bounds.group(2))
    if top(first) >= top(second):
        raise AssertionError(f"Ordem incorreta: {first} deveria aparecer antes de {second}")
    print(f"CONFIRMADO: {first} aparece antes de {second}", flush=True)

def check_list_persistence() -> None:
    tap_tab("Listas", "tab-listas")
    wait_for("Minha lista", limit=30)
    fill_input("Nome da nova lista", "TestePersistencia")
    tap_button("Criar lista")
    wait_for("TestePersistencia", limit=30)
    fill_input("Nome do produto", "ArrozTeste")
    tap_button("Adicionar produto")
    wait_for("ArrozTeste", limit=30)
    fill_input("Nome do produto", "FeijaoTeste")
    tap_button("Adicionar produto")
    wait_for("FeijaoTeste", limit=30)
    tap_button("Subir ArrozTeste")
    time.sleep(2)
    assert_item_above("ArrozTeste", "FeijaoTeste")
    screenshot("lista-criada")
    adb("shell", "am", "force-stop", PACKAGE)
    adb("shell", "monkey", "-p", PACKAGE, "-c", "android.intent.category.LAUNCHER", "1")
    wait_for("Olá, vamos às compras?", limit=120)
    tap_tab("Listas", "tab-listas")
    wait_for("Minha lista", limit=40)
    tap_button("Abrir lista TestePersistencia")
    wait_for("ArrozTeste", limit=30)
    wait_for("FeijaoTeste", limit=30)
    assert_item_above("ArrozTeste", "FeijaoTeste")
    screenshot("lista-apos-reinicio")
    print("CONFIRMADO: lista e ordem dos itens persistiram após reinício", flush=True)

    # Reinstala o mesmo APK sem limpar dados, como numa instalação por cima.
    # Não equivale a atualizar para um versionCode maior.
    adb("install", "-r", "apk/app-release.apk", timeout=150)
    adb("shell", "am", "force-stop", PACKAGE)
    adb("shell", "monkey", "-p", PACKAGE, "-c", "android.intent.category.LAUNCHER", "1")
    wait_for("Olá, vamos às compras?", limit=120)
    tap_tab("Listas", "tab-listas")
    wait_for("Minha lista", limit=40)
    tap_button("Abrir lista TestePersistencia")
    wait_for("ArrozTeste", limit=30)
    wait_for("FeijaoTeste", limit=30)
    assert_item_above("ArrozTeste", "FeijaoTeste")
    screenshot("lista-apos-reinstalacao")
    print("CONFIRMADO: lista e ordem preservadas após adb install -r", flush=True)

    # Exercita operações SQLite com o rádio desligado, sem depender da API.
    adb("shell", "cmd", "connectivity", "airplane-mode", "enable")
    try:
        mode = adb("shell", "settings", "get", "global", "airplane_mode_on").strip()
        if mode != "1":
            raise AssertionError(f"Modo avião não ativado: {mode}")
        fill_input("Nome do produto", "OfflineTeste")
        tap_button("Adicionar produto")
        wait_for("OfflineTeste", limit=30)
        screenshot("lista-modo-aviao")
        print("CONFIRMADO: produto criado em modo avião", flush=True)
    finally:
        adb("shell", "cmd", "connectivity", "airplane-mode", "disable")


def check_upgrade_from_release() -> None:
    """Instala a release antiga, grava um item e instala o APK atual sem apagar dados."""
    old_apk = Path("apk/mercavilo-v0.1.6.apk")
    if not old_apk.is_file():
        raise AssertionError("APK da release v0.1.6 ausente: teste de atualização obrigatório")
    adb("install", "-r", str(old_apk), timeout=150)
    adb("shell", "am", "force-stop", PACKAGE)
    adb("shell", "monkey", "-p", PACKAGE, "-c", "android.intent.category.LAUNCHER", "1")
    wait_for("Olá, vamos às compras?", limit=120)
    tap_tab("Listas", "tab-listas")
    wait_for("Minha lista", limit=40)
    fill_input("Nome do produto", "LegadoTeste")
    tap_button("Adicionar produto")
    wait_for("LegadoTeste", limit=30)
    screenshot("lista-versao-016")

    # Falha se a assinatura não permitir atualizar o pacote sem limpar dados.
    adb("install", "-r", "apk/app-release.apk", timeout=150)
    adb("shell", "am", "force-stop", PACKAGE)
    adb("shell", "monkey", "-p", PACKAGE, "-c", "android.intent.category.LAUNCHER", "1")
    wait_for("Olá, vamos às compras?", limit=120)
    tap_tab("Listas", "tab-listas")
    wait_for("Minha lista", limit=40)
    try:
        wait_for("LegadoTeste", limit=30)
    except AssertionError:
        # Captura o erro SQLite/React Native real para diagnosticar a migração.
        log = adb("logcat", "-d", "-t", "1500", timeout=60)
        (ARTIFACTS / "falha-migracao-logcat.txt").write_text(log, encoding="utf-8")
        screenshot("falha-migracao")
        print("Logcat salvo em artifacts/android-native/falha-migracao-logcat.txt", flush=True)
        raise
    screenshot("lista-legada-apos-atualizacao")
    print("CONFIRMADO: item legado preservado após instalar APK novo sobre v0.1.6", flush=True)

def main() -> None:
    print("Testando atualização da release v0.1.6 para o APK compilado", flush=True)
    check_upgrade_from_release()
    adb("shell", "am", "force-stop", PACKAGE)
    adb("shell", "monkey", "-p", PACKAGE, "-c", "android.intent.category.LAUNCHER", "1")
    # Emuladores lentos podem mostrar um ANR do Pixel Launcher sobre o app.
    # Fechar somente esse diálogo do sistema e relançar o aplicativo.
    for attempt in range(3):
        current = nodes()
        if any(matches(node, "Pixel Launcher isn't responding") for node in current):
            print("ANR do Pixel Launcher detectado; fechando diálogo do sistema", flush=True)
            selected = next((n for n in current if n.get("text") == "Close app"), None)
            if selected:
                bounds = re.fullmatch(r"\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]", selected["bounds"])
                if bounds:
                    x1, y1, x2, y2 = map(int, bounds.groups())
                    adb("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))
            adb("shell", "am", "force-stop", PACKAGE)
            adb("shell", "monkey", "-p", PACKAGE, "-c", "android.intent.category.LAUNCHER", "1")
        else:
            break
        time.sleep(4)
    wait_for("Olá, vamos às compras?", limit=120)
    screenshot("inicio")
    for label, test_id, expected, picture in (
        ("Listas", "tab-listas", "Minha lista", "listas"),
        ("Catálogo", "tab-catalogo", "Encontre marcas e embalagens.", "catalogo"),
        ("Histórico", "tab-historico", "Histórico em preparação", "historico"),
        ("Ajustes", "tab-configuracoes", "Aparência", "configuracoes"),
        ("Início", "tab-inicio", "Olá, vamos às compras?", "inicio-retorno"),
    ):
        tap_tab(label, test_id)
        wait_for(expected, limit=25)
        screenshot(picture)
    check_list_persistence()
    tap_tab("Ajustes", "tab-configuracoes")
    scroll_to("Diagnóstico e conectividade")
    tap_button("Diagnóstico e conectividade")
    scroll_to("Banco no aparelho:")
    wait_for("Banco no aparelho: Disponível", limit=100)
    scroll_to("Backend local:")
    wait_for("Backend local: Disponível", limit=60)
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

    scroll_to("Verificar novamente")
    tap_button("Verificar novamente")
    wait_for("Backend local: Indisponível", limit=45)
    wait_for("Banco no aparelho: Disponível", limit=30)
    screenshot("api-desligada")
    for label, test_id, expected in (
        ("Listas", "tab-listas", "Minha lista"),
        ("Catálogo", "tab-catalogo", "Encontre marcas e embalagens."),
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
