#!/usr/bin/env python3
"""Executa o atualizador real em emulador isolado; nenhuma release de teste pública.

O servidor HTTPS local substitui SOMENTE as rotas públicas de releases do
GitHub no emulador. Os APKs/URLs/módulos nativos não são alterados para teste.
A CA temporária fica restrita a esse emulador e nunca é distribuída.
"""
import contextlib
import hashlib
import http.server
import importlib.util
import json
import re
import shutil
import ssl
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path
from xml.etree import ElementTree

spec = importlib.util.spec_from_file_location("migration", Path(__file__).with_name("android-migracao.py"))
migration = importlib.util.module_from_spec(spec)
spec.loader.exec_module(migration)
adb, nodes, wait_for, screenshot = migration.adb, migration.nodes, migration.wait_for, migration.screenshot
PACKAGE = migration.PACKAGE
REPO = "pethersonzada/mercavilo-mobile"
HOSTS = {"api.github.com", "github.com", "release-assets.githubusercontent.com"}


def run(*args):
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def create_ca(tmp):
    ca = tmp / "ca.pem"
    ca_key = tmp / "ca.key"
    leaf = tmp / "leaf.pem"
    leaf_key = tmp / "leaf.key"
    csr = tmp / "leaf.csr"
    ext = tmp / "leaf.ext"
    run("openssl", "req", "-new", "-x509", "-newkey", "rsa:2048", "-nodes",
        "-keyout", str(ca_key), "-out", str(ca), "-days", "1", "-subj", "/CN=Mercavilo CI only",
        "-addext", "basicConstraints=critical,CA:TRUE",
        "-addext", "keyUsage=critical,keyCertSign,cRLSign")
    run("openssl", "req", "-new", "-newkey", "rsa:2048", "-nodes",
        "-keyout", str(leaf_key), "-out", str(csr), "-subj", "/CN=github.com")
    ext.write_text("basicConstraints=critical,CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\n"
                   "extendedKeyUsage=serverAuth\nsubjectAltName=DNS:api.github.com,DNS:github.com,DNS:release-assets.githubusercontent.com\n")
    run("openssl", "x509", "-req", "-in", str(csr), "-CA", str(ca), "-CAkey", str(ca_key),
        "-CAcreateserial", "-out", str(leaf), "-days", "1", "-extfile", str(ext))
    tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls.minimum_version = ssl.TLSVersion.TLSv1_2
    tls.load_cert_chain(leaf, leaf_key)
    return ca, tls


class Fixture:
    def __init__(self, tls, version, apk):
        self.tls = tls
        self.version = version
        self.apk = Path(apk).resolve(strict=True)
        assert self.apk.is_file(), "O artefato do teste precisa ser um arquivo"
        self.requests = []
        self.corrupt_checksum = False

    def route(self, host, path):
        base = f"/{REPO}/releases/download/v{self.version}/mercavilo.apk"
        if host == "api.github.com" and path == f"/repos/{REPO}/releases/latest":
            url = "https://github.com" + base
            payload = {"tag_name": "v" + self.version, "draft": False, "prerelease": False,
                       "assets": [{"name": "mercavilo.apk", "browser_download_url": url},
                                  {"name": "mercavilo.apk.sha256", "browser_download_url": url + ".sha256"}]}
            return 200, "application/json", json.dumps(payload).encode()
        if host == "github.com" and path in {base, base + ".sha256"}:
            return 302, "Location", "https://release-assets.githubusercontent.com" + path
        if host == "release-assets.githubusercontent.com" and path == base + ".sha256":
            with self.apk.open("rb") as apk:
                checksum = "0" * 64 if self.corrupt_checksum else hashlib.file_digest(apk, "sha256").hexdigest()
            return 200, "text/plain", (checksum + "  mercavilo.apk\n").encode()
        if host == "release-assets.githubusercontent.com" and path == base:
            return 200, "application/vnd.android.package-archive", self.apk
        return 404, "text/plain", b"Recurso fora do teste"


class Origin(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        fixture = self.server.fixture
        host = self.headers.get("Host", "").split(":")[0].lower()
        status, mime, body = fixture.route(host, self.path)
        fixture.requests.append((host, self.path, status))
        print(f"HTTPS fixture: {host} {self.path} -> {status}", flush=True)
        self.send_response(status)
        if status == 302:
            self.send_header("Location", body)
            self.send_header("Content-Length", "0")
            self.end_headers()
        elif isinstance(body, Path):
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(body.stat().st_size))
            self.end_headers()
            with body.open("rb") as apk:
                shutil.copyfileobj(apk, self.wfile)
        else:
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    def log_message(self, *_args):
        pass


class Proxy(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_CONNECT(self):
        if self.path not in {host + ":443" for host in HOSTS}:
            self.send_error(403)
            return
        self.send_response(200, "Connection Established")
        self.end_headers()
        self.wfile.flush()
        self.close_connection = True
        with self.server.fixture.tls.wrap_socket(self.connection, server_side=True) as tunnel:
            Origin(tunnel, self.client_address, self.server)

    def do_GET(self):
        self.send_error(403)

    def log_message(self, *_args):
        pass


@contextlib.contextmanager
def fixture_server(fixture):
    # Não é um proxy aberto: apenas liga à interface local do runner, não encaminha tráfego.
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), Proxy) as server:
        server.fixture = fixture
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield server.server_port
        finally:
            server.shutdown()
            thread.join()


def wait_emulator_ready(timeout=180, root=False):
    deadline = time.monotonic() + timeout
    last_error = None
    while time.monotonic() < deadline:
        try:
            adb("wait-for-device", timeout=15)
            assert adb("shell", "getprop", "ro.kernel.qemu").strip() == "1", "Somente emulador autorizado"
            assert adb("shell", "getprop", "ro.build.version.sdk").strip() == "33", "Fixture exige API 33"
            if adb("shell", "getprop", "sys.boot_completed").strip() == "1":
                if not root or adb("shell", "id", "-u").strip() == "0":
                    return
        except (subprocess.SubprocessError, OSError) as error:
            last_error = error
        time.sleep(3)
    raise AssertionError(f"Emulador não ficou pronto (root={root})") from last_error


def trust_only_on_emulator(ca):
    wait_emulator_ready()
    adb("root")
    wait_emulator_ready(root=True)
    # Sequência explícita do AOSP: -R reinicia adbd e perde o transporte
    # antes de devolver o resultado. Só avançamos após o boot completo.
    adb("disable-verity", timeout=120)
    adb("reboot", timeout=120)
    time.sleep(5)
    wait_emulator_ready()
    adb("root")
    wait_emulator_ready(root=True)
    adb("remount", timeout=120)
    name = subprocess.check_output(["openssl", "x509", "-subject_hash_old", "-in", str(ca), "-noout"], text=True).strip()
    assert re.fullmatch(r"[0-9a-f]{8}", name)
    dest = f"/system/etc/security/cacerts/{name}.0"
    adb("push", str(ca), dest)
    adb("shell", "chmod", "644", dest)
    adb("shell", "chown", "root:root", dest)
    adb("shell", "restorecon", dest)
    adb("shell", "ls", "-l", dest)
    # Reiniciar o framework para recarregar os certificados, sem afetar dados do app.
    adb("shell", "stop")
    adb("shell", "start")
    wait_framework_ready()


def wait_framework_ready(timeout=180):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            if adb("shell", "getprop", "sys.boot_completed").strip() == "1" and nodes():
                return
        except (subprocess.SubprocessError, OSError, ValueError, ElementTree.ParseError) as error:
            print(f"Framework ainda indisponível: {error}", flush=True)
        time.sleep(3)
    raise AssertionError("Framework Android não reiniciou")


def tap_one(labels, timeout=80):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            for node in nodes():
                if any(node.get(key, "").lower() in labels for key in ("text", "content-desc")):
                    x1, y1, x2, y2 = map(int, re.findall(r"\d+", node["bounds"]))
                    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
                    return True
        except Exception:
            pass
        time.sleep(2)
    return False


def open_update_settings():
    smoke = migration.smoke
    # Reiniciar a partir da tela inicial elimina teclado e foco residual da lista.
    adb("shell", "am", "force-stop", PACKAGE)
    smoke.launch_app()
    wait_for("Olá, vamos às compras?", limit=120)
    for attempt in range(3):
        smoke.tap_tab("Ajustes", "tab-configuracoes")
        try:
            wait_for("Personalize sua experiência no Mercavilo.", limit=15)
            break
        except AssertionError:
            if attempt == 2:
                raise
    if migration.version_code() > 7:
        smoke.tap_button("Atualizações")
        wait_for("Preferências de atualização", limit=30)


def confirm_installation(code, timeout=180):
    # Android pode concluir a atualização sem apresentar outro botão de confirmação.
    # O versionCode real é obrigatório em ambos os caminhos.
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if migration.version_code() == code:
            return True
        if tap_one({"update", "install", "atualizar", "instalar"}, timeout=5):
            return True
    return migration.version_code() == code


def update(fixture, code, permission=False):
    smoke = migration.smoke
    open_update_settings()
    wait_for("Versão " + fixture.version + " disponível.", limit=90, scroll=True)
    smoke.tap_button("Baixar e instalar")
    if permission:
        assert tap_one({"allow from this source", "allow from this source.", "permitir desta fonte"}), "Permissão Android não apareceu"
        adb("shell", "input", "keyevent", "4")
        wait_for("Baixar e instalar", scroll=True)
        smoke.tap_button("Baixar e instalar")
    # Apenas a interface do Android confirma a instalação. Não há adb install -r aqui.
    if not confirm_installation(code):
        print(f"versionCode esperado: {code}; instalado: {migration.version_code()}", flush=True)
        print("Pacote instalado:", adb("shell", "dumpsys", "package", PACKAGE), flush=True)
        print("Requisições HTTPS da atualização:", fixture.requests, flush=True)
        print("Interface final:", [(n.get("text"), n.get("content-desc"), n.get("package")) for n in nodes()], flush=True)
        print("Atividade Android:", adb("shell", "dumpsys", "activity", "activities")[-12000:], flush=True)
        print("Log Android:", adb("logcat", "-d", "-t", "500")[-24000:], flush=True)
        screenshot("falha-instalador")
        raise AssertionError("Instalador Android não apareceu; consulte interface e requisições HTTPS")
    deadline = time.monotonic() + 150
    while time.monotonic() < deadline:
        if migration.version_code() == code:
            break
        time.sleep(3)
    else:
        raise AssertionError(f"Android não instalou versionCode {code}")
    assert any(h == "api.github.com" and status == 200 for h, _, status in fixture.requests)
    assert any(h == "release-assets.githubusercontent.com" and p.endswith(".sha256") and status == 200 for h, p, status in fixture.requests)
    assert any(h == "release-assets.githubusercontent.com" and p.endswith(".apk") and status == 200 for h, p, status in fixture.requests)
    migration.open_lists()


def main():
    old, candidate, successor, version, code = sys.argv[1:]
    code = int(code)
    assert code > 7, "Versão de destino deve superar a 0.1.6"
    for apk in (old, candidate, successor):
        assert Path(apk).is_file() and Path(apk).stat().st_size > 0, f"APK ausente ou vazio: {apk}"
    assert re.fullmatch(r"\d+\.\d+\.\d+", version), "Homologação exige versão estável"
    major, minor, patch = map(int, version.split("."))
    with tempfile.TemporaryDirectory() as tmp:
        ca, tls = create_ca(Path(tmp))
        trust_only_on_emulator(ca)
        fixture = Fixture(tls, version, candidate)
        with fixture_server(fixture) as port:
            adb("shell", "settings", "put", "global", "http_proxy", f"10.0.2.2:{port}")
            try:
                migration.install(old, 7)
                migration.add_item("ArrozMigracao")
                migration.add_item("FeijaoMigracao")
                migration.tap_exact("ArrozMigracao")
                migration.assert_checked("ArrozMigracao", True)
                screenshot("antes-atualizador")
                update(fixture, code, permission=True)
                migration.assert_checked("ArrozMigracao", True)
                migration.assert_checked("FeijaoMigracao", False)
                migration.add_item("LeitePosMigracao")
                screenshot("apos-rotacao")
                fixture.version = f"{major}.{minor}.{patch + 1}"
                fixture.apk = Path(successor).resolve()
                fixture.requests.clear()
                fixture.corrupt_checksum = True
                open_update_settings()
                wait_for("Versão " + fixture.version + " disponível.", limit=90, scroll=True)
                migration.smoke.tap_button("Baixar e instalar")
                wait_for("Integridade do APK inválida.", limit=180, scroll=True)
                assert migration.version_code() == code, "APK com checksum inválido foi instalado"
                screenshot("checksum-rejeitado")
                fixture.corrupt_checksum = False
                fixture.requests.clear()
                adb("shell", "input", "keyevent", "4")
                migration.open_lists()
                update(fixture, code + 1)
                migration.assert_checked("ArrozMigracao", True)
                migration.assert_checked("FeijaoMigracao", False)
                migration.assert_checked("LeitePosMigracao", False)
                screenshot("apos-segunda-atualizacao")
                print("APROVADO: consulta, checksum, HTTPS com redirecionamento, instalador Android e duas atualizações sem perda de itens.")
            finally:
                try:
                    screenshot("estado-final-atualizador")
                finally:
                    adb("shell", "settings", "put", "global", "http_proxy", ":0")


if __name__ == "__main__":
    main()
