"""Regressões do harness Android; não substituem os testes em emulador."""
import importlib.util
import subprocess
import unittest
from pathlib import Path
from unittest.mock import call, patch
from xml.etree import ElementTree

SCRIPTS = Path(__file__).resolve().parents[1]


def load_script(filename):
    spec = importlib.util.spec_from_file_location(filename, SCRIPTS / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


smoke = load_script("android-smoke.py")
e2e = load_script("android-atualizador-e2e.py")


class TestAndroidHarness(unittest.TestCase):
    def test_launch_retries_until_activity_starts(self):
        component = smoke.PACKAGE + "/.MainActivity"
        with patch.object(smoke, "adb", side_effect=[
            subprocess.CalledProcessError(252, ["adb"]), component, "Status: ok",
        ]) as adb, patch.object(smoke.time, "sleep"):
            smoke.launch_app()
            self.assertEqual(adb.call_args_list[-1], call("shell", "am", "start", "-W", "-n", component))

    def test_nodes_discards_previous_dump_and_reads_new_tree(self):
        with patch.object(smoke, "adb", side_effect=["", "", '<hierarchy><node text="Ajustes"/></hierarchy>']) as adb:
            self.assertEqual(smoke.nodes(), [{"text": "Ajustes"}])
            self.assertEqual(adb.call_args_list, [
                call("shell", "rm", "-f", "/sdcard/mercavilo-window.xml"),
                call("shell", "uiautomator", "dump", "/sdcard/mercavilo-window.xml"),
                call("exec-out", "cat", "/sdcard/mercavilo-window.xml"),
            ])

    def test_nodes_rejects_empty_or_invalid_xml(self):
        for xml in ("", "ERROR", "<hierarchy/>"):
            with self.subTest(xml=xml), patch.object(smoke, "adb", side_effect=["", "", xml]):
                with self.assertRaises(ElementTree.ParseError):
                    smoke.nodes()

    def test_framework_retries_transient_adb_and_xml_errors(self):
        with patch.object(e2e, "adb", side_effect=[
            subprocess.CalledProcessError(255, ["adb"]), "1", "1", "1",
        ]), patch.object(e2e, "nodes", side_effect=[
            ElementTree.ParseError("incompleto"), [], [{"text": "Tela pronta"}],
        ]) as nodes, patch.object(e2e.time, "sleep"):
            e2e.wait_framework_ready()
            self.assertEqual(nodes.call_count, 3)

    def test_update_settings_retries_navigation(self):
        with patch.object(e2e, "adb"), patch.object(e2e.migration.smoke, "launch_app"), patch.object(e2e.migration, "version_code", return_value=8), patch.object(
            e2e.migration.smoke, "tap_tab",
        ) as tab, patch.object(e2e.migration.smoke, "tap_button") as button, patch.object(
            e2e, "wait_for", side_effect=[[], AssertionError("aba não abriu"), [], []],
        ):
            e2e.open_update_settings()
            self.assertEqual(tab.call_count, 2)
            button.assert_called_once_with("Atualizações")

    def test_installer_accepts_already_completed_update(self):
        with patch.object(e2e.migration, "version_code", return_value=9), patch.object(e2e, "tap_one") as tap:
            self.assertTrue(e2e.confirm_installation(9))
            tap.assert_not_called()

    def test_installer_confirms_pending_update(self):
        with patch.object(e2e.migration, "version_code", return_value=8), patch.object(e2e, "tap_one", return_value=True):
            self.assertTrue(e2e.confirm_installation(9))

    def test_framework_fails_if_deadline_expires(self):
        with patch.object(e2e.time, "monotonic", side_effect=[0, 0, 5]), patch.object(
            e2e.time, "sleep",
        ), patch.object(e2e, "adb", return_value="0"):
            with self.assertRaisesRegex(AssertionError, "Framework Android não reiniciou"):
                e2e.wait_framework_ready(timeout=1)


if __name__ == "__main__":
    unittest.main()
