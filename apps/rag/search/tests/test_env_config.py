import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from env_config import load_local_env


class EnvTests(unittest.TestCase):
    def test_loads_key_from_explicit_file(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, {}, clear=True):
            path=Path(folder)/"sample.env"
            path.write_text("DEEPSEEK_API_KEY=synthetic-test-key\nDEEPSEEK_MODEL=test-model\n",encoding="utf-8")
            load_local_env(path)
            self.assertEqual(os.environ["DEEPSEEK_API_KEY"],"synthetic-test-key")

    def test_existing_environment_wins(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, {"DEEPSEEK_API_KEY":"process-value"}, clear=True):
            path=Path(folder)/"sample.env"
            path.write_text("DEEPSEEK_API_KEY=file-value\n",encoding="utf-8")
            load_local_env(path)
            self.assertEqual(os.environ["DEEPSEEK_API_KEY"],"process-value")

    def test_missing_file_is_ok(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, {}, clear=True):
            load_local_env(Path(folder)/"missing.env")
            self.assertNotIn("DEEPSEEK_API_KEY",os.environ)

    def test_no_environment_interpolation(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, {"OTHER":"do-not-expand"}, clear=True):
            path=Path(folder)/"sample.env"
            path.write_text("DEEPSEEK_API_KEY='${OTHER}'\n",encoding="utf-8")
            load_local_env(path)
            self.assertEqual(os.environ["DEEPSEEK_API_KEY"],"${OTHER}")
