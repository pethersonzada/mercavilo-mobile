#!/usr/bin/env python3
"""Homologa troca de certificados e migração SQLite usando o APK público original."""
import importlib.util
import re
import subprocess
import sys
import time
from pathlib import Path

spec = importlib.util.spec_from_file_location("smoke", Path(__file__).with_name("android-smoke.py"))
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)
adb, nodes, wait_for, screenshot = smoke.adb, smoke.nodes, smoke.wait_for, smoke.screenshot
PACKAGE = smoke.PACKAGE


def tap_exact(label):
    node = next((n for n in wait_for(label, scroll=True)
                 if n.get("content-desc") == label or n.get("text") == label or n.get("resource-id", "").endswith(label)), None)
    assert node is not None, f"Controle ausente: {label}"
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", node["bounds"]))
    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))


def open_lists():
    adb("shell", "am", "force-stop", PACKAGE)
    adb("shell", "monkey", "-p", PACKAGE, "-c", "android.intent.category.LAUNCHER", "1")
    wait_for("Olá, vamos às compras?", limit=120)
    smoke.tap_tab("Listas", "tab-listas")
    wait_for("Minha lista")


def add_item(name):
    tap_exact("Nome do produto")
    adb("shell", "input", "text", name)
    tap_exact("Adicionar produto")
    wait_for("Escolher produto para " + name)
    time.sleep(1)
    adb("shell", "input", "keyevent", "4")


def assert_checked(name, checked):
    # Itens comprados ficam abaixo da seção "Falta comprar"; no emulador
    # a árvore de acessibilidade contém apenas elementos visíveis.
    # Voltar ao topo antes de procurar evita depender da posição deixada
    # pela verificação anterior, especialmente após reabrir o aplicativo.
    size = re.findall(r"(\d+)x(\d+)", adb("shell", "wm", "size"))
    assert size, "Resolução Android indisponível"
    width, height = map(int, size[-1])
    for _ in range(5):
        adb("shell", "input", "swipe", str(width // 2), str(height // 4),
            str(width // 2), str(height * 3 // 4), "250")
    match = None
    for _ in range(12):
        visible = nodes()
        match = next(
            (n for n in visible if n.get("content-desc") == name
             and n.get("checkable") == "true"),
            None,
        )
        if match is not None:
            break
        smoke.scroll_down()
        time.sleep(0.4)
    assert match is not None and match.get("checked") == str(checked).lower(), (
        f"Marcação perdida: {name}"
    )


def version_code():
    dump = adb("shell", "dumpsys", "package", PACKAGE)
    found = re.search(r"\bversionCode=(\d+)", dump)
    assert found is not None, "Android não informou versionCode do aplicativo"
    return int(found.group(1))


def install(path, code, replace=False):
    args = ["install"] + (["-r"] if replace else []) + [path]
    try:
        result = adb(*args, timeout=180)
    except subprocess.CalledProcessError as error:
        print("Falha na instalação Android:", error.stdout, error.stderr, flush=True)
        print("Versão instalada:", adb("shell", "dumpsys", "package", PACKAGE)[-2500:], flush=True)
        raise
    assert "Success" in result, f"Instalação não confirmada: {result}"
    assert version_code() == code
    open_lists()


def main():
    old, candidate, code = sys.argv[1:4]
    code = int(code)
    assert code > 7, "Atualização deve superar o versionCode oficial 7"
    assert "package:" + PACKAGE not in adb("shell", "pm", "list", "packages", PACKAGE)
    install(old, 7)
    add_item("ArrozMigracao")
    add_item("FeijaoMigracao")
    tap_exact("ArrozMigracao")
    assert_checked("ArrozMigracao", True)
    assert_checked("FeijaoMigracao", False)
    screenshot("antes-migracao")
    # Sem desinstalar, limpar dados ou inserir registros por ADB.
    install(candidate, code, replace=True)
    assert_checked("ArrozMigracao", True)
    assert_checked("FeijaoMigracao", False)
    screenshot("depois-migracao")
    add_item("LeitePosMigracao")
    assert_checked("LeitePosMigracao", False)
    # Segunda atualização de release, quando o APK sucessor foi fornecido.
    if len(sys.argv) > 4:
        install(sys.argv[4], code + 1, replace=True)
        assert_checked("ArrozMigracao", True)
        assert_checked("FeijaoMigracao", False)
        assert_checked("LeitePosMigracao", False)
        screenshot("depois-atualizacao-seguinte")
    print("APROVADO: dados SQLite criados na interface sobreviveram à instalação sobre a versão anterior.", flush=True)


if __name__ == "__main__":
    try:
        main()
    finally:
        try:
            screenshot("estado-final-migracao")
        except (OSError, subprocess.SubprocessError) as error:
            print("Captura final indisponível:", error, flush=True)
