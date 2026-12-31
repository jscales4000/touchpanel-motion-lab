"""Synthetic fixtures only. No push leaves the temporary directory."""
import io
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from publish_guard import Review, Blocked


def archive(name, value):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w') as z:
        z.writestr(name, value)
    return buffer.getvalue()


class GuardTests(unittest.TestCase):
    def test_redaction(self):
        for value in (b'sk-'+b'a'*32, b'api_key='+b'a'*15, b'user'+b'@example.org',
                      b'192.168.'+b'5.1', b'-----BEGIN '+b'PRIVATE KEY-----', b'SAMPLE-CUSTOMER'):
            with self.assertRaises(Blocked) as exc:
                Review(['sample-customer']).scan('file', value)
            self.assertNotIn(value.decode(), str(exc.exception))

    def test_archives(self):
        Review().scan('example.zip', archive('readme', b'hello'))
        for name, data in [('a.ch5z', archive('a.ch5', archive('notes', b'private-term'))),
                           ('a.zip', archive('../notes', b'hello')),
                           ('a.zip', archive('.env', b'hello')),
                           ('image.png', (ROOT/'docs/gui.png').read_bytes()+b'hidden'),
                           ('a.zip', archive('ok', b'hello')+b'hidden')]:
            with self.assertRaises(Blocked):
                Review(['private-term']).scan(name, data)

    def test_hooks(self):
        with TemporaryDirectory() as tmp:
            repo = Path(tmp)/'sample'
            repo.mkdir()
            env = {k:v for k,v in os.environ.items() if not k.startswith('GIT_')}
            env.update(GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull)
            def run(*args, ok=True):
                result = subprocess.run(args, cwd=repo, env=env, capture_output=True)
                self.assertEqual(result.returncode == 0, ok, result.stderr.decode(errors='replace'))
                return result.stderr
            terms = Path(tmp)/'exclude'
            terms.write_text('sample-customer\n')
            run('git', 'init', '-q', '-b', 'main')
            run('git', 'init', '-q', '--bare', '../remote.git')
            run('git', 'config', 'user.name', 'Demo')
            run('git', 'config', 'user.email', 'test'+'@example.invalid')
            run(sys.executable, ROOT/'tools/publish_guard.py', 'install', '--terms', terms)
            f = repo/'file'
            f.write_text('sample-customer')
            run('git', 'add', 'file')
            f.write_text('safe')
            reason = run('git', 'commit', '-qm', 'blocked', ok=False)
            self.assertIn(b'local exclusion', reason)
            self.assertNotIn(b'sample-customer', reason)
            run('git', 'add', 'file')
            run('git', 'commit', '-qm', 'clean')
            run('git', 'push', '../remote.git', 'main')
            f.write_text('sample-customer')
            run('git', 'commit', '--no-verify', '-qam', 'simulated slip')
            f.write_text('safe again')
            run('git', 'commit', '-qam', 'removed')
            reason = run('git', 'push', '../remote.git', 'main', ok=False)
            self.assertIn(b'local exclusion', reason)
            self.assertNotIn(b'sample-customer', reason)


if __name__ == '__main__':
    unittest.main()
