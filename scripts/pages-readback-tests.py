import hashlib
import importlib.util
import io
from pathlib import Path
import subprocess
import tempfile
import unittest
import zipfile

spec = importlib.util.spec_from_file_location('readback', Path(__file__).with_name('pages-artifact-readback.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ReadbackTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.folder = Path(self.temporary.name) / 'packed'
        self.buffer = io.BytesIO()
        with zipfile.ZipFile(self.buffer, 'w') as archive:
            archive.writestr('artifact.tar', b'exact tar bytes')
        self.data = self.buffer.getvalue()
        self.info = {'id': 42, 'name': 'github-pages', 'expired': False,
                     'workflow_run': {'id': 7}, 'digest': 'sha256:' + hashlib.sha256(self.data).hexdigest()}
        self.ids = []
        self.delays = []

    def metadata(self, artifact_id):
        self.ids.append(artifact_id)
        return self.info

    def download(self, artifact_id, target):
        self.ids.append(artifact_id)
        target.write_bytes(self.data)

    def run_readback(self, metadata=None, download=None):
        return module.readback(self.folder, '42', '7', metadata or self.metadata,
                               download or self.download, self.delays.append)

    def test_exact_id_and_digest(self):
        self.run_readback()
        self.assertEqual(self.ids, ['42', '42'])
        self.assertEqual((self.folder / 'artifact.tar').read_bytes(), b'exact tar bytes')

    def test_transient_metadata(self):
        calls = []
        def metadata(artifact_id):
            calls.append(artifact_id)
            if len(calls) == 1:
                raise subprocess.CalledProcessError(1, 'gh', stderr='HTTP 404')
            return self.info
        self.run_readback(metadata=metadata)
        self.assertEqual(calls, ['42', '42'])
        self.assertEqual(self.delays, [2])

    def test_transient_download_replaces_partial_bytes(self):
        calls = []
        def download(artifact_id, target):
            calls.append(artifact_id)
            if len(calls) == 1:
                target.write_bytes(b'partial')
                raise subprocess.CalledProcessError(1, 'gh', stderr=b'HTTP 503')
            self.download(artifact_id, target)
        self.run_readback(download=download)
        self.assertEqual(calls, ['42', '42'])

    def test_permanent_auth_error(self):
        def metadata(_):
            raise subprocess.CalledProcessError(1, 'gh', stderr='HTTP 401')
        with self.assertRaises(subprocess.CalledProcessError):
            self.run_readback(metadata=metadata)
        self.assertEqual(self.delays, [])
        self.assertFalse(self.folder.exists())

    def test_bounded_retries(self):
        def metadata(_):
            raise subprocess.CalledProcessError(1, 'gh', stderr='HTTP 404')
        with self.assertRaises(subprocess.CalledProcessError):
            self.run_readback(metadata=metadata)
        self.assertEqual(self.delays, [2, 4, 8, 16])
        self.assertFalse(self.folder.exists())

    def test_invalid_identity_expiry_and_run(self):
        for field, value in [('id', 43), ('name', 'other'), ('expired', True), ('workflow_run', {'id': 8})]:
            original = self.info[field]
            self.info[field] = value
            with self.assertRaises(RuntimeError):
                self.run_readback()
            self.assertFalse(self.folder.exists())
            self.info[field] = original

    def test_digest_mismatch_never_retried(self):
        self.info['digest'] = 'sha256:' + '0' * 64
        with self.assertRaisesRegex(RuntimeError, 'SHA-256 mismatch'):
            self.run_readback()
        self.assertEqual(self.delays, [])
        self.assertFalse(self.folder.exists())

    def test_unexpected_zip_entries(self):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, 'w') as archive:
            archive.writestr('../artifact.tar', b'unsafe')
        self.data = buffer.getvalue()
        self.info['digest'] = 'sha256:' + hashlib.sha256(self.data).hexdigest()
        with self.assertRaisesRegex(RuntimeError, 'ZIP contents'):
            self.run_readback()
        self.assertFalse(self.folder.exists())

    def test_no_stale_destination(self):
        self.folder.mkdir()
        with self.assertRaisesRegex(RuntimeError, 'already exists'):
            self.run_readback()
        self.assertEqual(self.ids, [])


if __name__ == '__main__':
    unittest.main()
