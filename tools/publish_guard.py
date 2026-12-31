"""Offline release check for small Git projects. Python 3.10+, standard library."""
import argparse
import io
from pathlib import Path
import re
import shlex
import stat
import subprocess
import sys
import unicodedata
import zipfile
import zlib

LIMIT = 16 * 1024 * 1024
RULES = {
    'key material': r'-----BEGIN [A-Z0-9 ]*PRIVATE KEY|(?:gh[pousr]_|github_pat_|sk-|xox[baprs]-|AIza|AKIA|ASIA)[a-z0-9_-]{16,}|\bBearer\s+[a-z0-9_./+=-]{16,}|eyJ[\w-]{12,}\.eyJ[\w-]+\.',
    'credential': r"""(?:password|passwd|secret|token|api[_-]?key|access[_-]?key)["']?\s*[:=]\s*["'][a-z0-9_/+=.-]{8,}|[a-z][a-z0-9+.-]{1,14}://[^\s/@:]{1,80}:[^/\s@]{1,256}@""",
    'config secret': r'(?m)^\s*(?:\w*[_-])?(?:password|passwd|secret|token|api[_-]?key|access[_-]?key)\s*[:=]\s*[a-z0-9_/+=.-]{8,}',
    'email': r'\b[a-z0-9_.+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b',
    'local path': r'(?:[a-z]:[\\/]+(?:users|documents and settings)[\\/]|/(?:users|home)/|\.ssh[\\/])',
    'private network': r'\b(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])|169\.254)\.\d{1,3}\.\d{1,3}\b|(?:https?|wss?)://[\w.-]+\.(?:internal|local|lan)\b',
}
CHECKS = [(key, re.compile(value, re.I)) for key, value in RULES.items()]
PRIVATE_FILE = re.compile(r'(^|/)(?:\.git|\.env(?:\..*)?|\.npmrc|\.netrc|\.ssh|id_rsa|id_ed25519|credentials(?:\..*)?|[^/]+\.(?:pem|key|p12|pfx|sqlite3?|db|bak|kdbx))(/|$)', re.I)


class Blocked(Exception):
    pass


def require(ok, reason):
    if not ok:
        raise Blocked(reason)


def git(*args):
    return subprocess.check_output(['git', *args], stderr=subprocess.DEVNULL)


def normalize(value):
    return unicodedata.normalize('NFKC', value).casefold()


class Review:
    def __init__(self, terms=()):
        self.terms = tuple(normalize(t) for t in terms)
        self.remaining = 128 * 1024 * 1024
        self.count = 0
        self.seen = set()

    def text(self, value):
        s = normalize(value)
        require(not any(term in s for term in self.terms), 'local exclusion')
        for key, pattern in CHECKS:
            m = pattern.search(s)
            if m:
                raise Blocked(key + ' on line ' + str(s.count('\n', 0, m.start()) + 1))

    def path(self, name):
        self.text(name)
        require(not PRIVATE_FILE.search(name), 'private filename')
        require('\\' not in name and ':' not in name and not any(ord(c)<32 for c in name)
                and all(p and p not in ('.','..') for p in name.removesuffix('/').split('/')),
                'unsafe path')

    def scan(self, name, data, depth=0):
        self.path(name)
        self.count += 1
        self.remaining -= len(data)
        require(self.count <= 5000 and self.remaining >= 0 and len(data) <= LIMIT, 'size limit')
        suffix = Path(name).suffix.lower()
        if data.startswith(b'PK\x03\x04') or suffix in ('.zip', '.ch5z', '.ch5'):
            require(depth < 4 and data.startswith(b'PK\x03\x04'), 'archive format or depth')
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                require(not z.comment and data.endswith(b'\0\0') and data[-22:-18] == b'PK\x05\x06',
                        'archive comment or trailer')
                names = set()
                for entry in z.infolist():
                    key = normalize(entry.filename.rstrip('/'))
                    require(key not in names and entry.orig_filename == entry.filename, 'ambiguous member')
                    names.add(key)
                    require(not entry.extra and not entry.comment and not entry.flag_bits & 1
                            and not stat.S_ISLNK(entry.external_attr >> 16), 'archive metadata or link')
                    require(entry.compress_type in (0, 8) and entry.file_size <= min(LIMIT, self.remaining),
                            'archive limits')
                    require(not entry.is_dir() or not entry.file_size, 'directory payload')
                    self.scan(entry.filename, z.read(entry), depth+1)
        elif suffix == '.png':
            require(data.startswith(b'\x89PNG\r\n\x1a\n'), 'PNG header')
            i = 8
            while i < len(data):
                size = int.from_bytes(data[i:i+4], 'big')
                chunk = data[i+4:i+8]
                require(chunk in (b'IHDR', b'IDAT', b'IEND', b'sRGB', b'cHRM', b'gAMA'), 'PNG metadata')
                end = i + size + 12
                require(end <= len(data) and zlib.crc32(data[i+4:end-4]) == int.from_bytes(data[end-4:end], 'big'), 'PNG checksum')
                i = end
                if chunk == b'IEND':
                    require(size == 0 and i == len(data), 'PNG trailer')
                    return
            raise Blocked('incomplete PNG')
        else:
            require(b'\0' not in data, 'unsupported binary')
            self.text(data.decode('utf-8-sig'))

    def tree(self, revision=None):
        rows = git('ls-tree', '-rz', revision) if revision else git('ls-files', '--stage', '-z')
        for index, row in enumerate(rows.split(b'\0')[:-1], 1):
            head, raw = row.split(b'\t', 1)
            mode, middle, last = head.decode().split()
            oid = last if revision else middle
            name = raw.decode()
            try:
                require(mode in ('100644', '100755') and (revision or last == '0'), 'link, submodule or conflict')
                if (oid, name) in self.seen:
                    continue
                self.seen.add((oid, name))
                require(int(git('cat-file', '-s', oid)) <= LIMIT, 'large object')
                self.scan(name, git('cat-file', 'blob', oid))
            except Blocked as err:
                raise Blocked(f'Git entry {index}: {err}') from None

    def push(self, base):
        for line in sys.stdin:
            _, tip, ref, old = line.split()
            if not tip.strip('0'):
                continue
            self.text(ref)
            require(git('cat-file', '-t', tip).strip() == b'commit', 'review annotated tags separately')
            exclude = old if old.strip('0') else base
            args = [tip] + (['^'+exclude] if exclude else [])
            self.tree(tip)
            for sha in git('rev-list', *args).decode().splitlines():
                raw = git('cat-file', 'commit', sha).decode()
                # Allow only anonymous placeholders and GitHub no-reply addresses in identity lines.
                header, message = raw.split('\n\n', 1)
                for row in header.splitlines():
                    if row.startswith(('author ', 'committer ')):
                        self.text(re.sub(r'<[\w.+-]+@(?:example\.invalid|(?:users\.)?noreply\.github\.com)>', '', row))
                self.text(message)
                self.tree(sha)


def install(terms, base):
    require(subprocess.run(['git','config','--get','core.hooksPath'], stdout=subprocess.DEVNULL).returncode == 1,
            'existing hooks path, integrate manually')
    hooks = Path(git('rev-parse','--git-path','hooks').decode().strip()).resolve()
    hooks.mkdir(exist_ok=True)
    target = hooks / 'publish_guard.py'
    files = [hooks/'pre-commit', hooks/'pre-push', target]
    require(all(not f.exists() and not f.is_symlink() for f in files), 'existing hooks, integrate manually')
    if base:
        require(re.fullmatch('[a-f0-9]{40,64}',base) and git('cat-file','-t',base).strip()==b'commit', 'baseline must be a full commit ID')
    with target.open('xb') as dest:
        dest.write(Path(__file__).read_bytes())
    for hook, mode in zip(files, ('staged', 'push')):
        command = [Path(sys.executable).as_posix(), '-I', target.as_posix(), mode]
        if terms:
            command += ['--terms', terms.as_posix()]
        if base and mode == 'push':
            command += ['--base', base]
        with hook.open('x', encoding='utf-8', newline='\n') as out:
            out.write('#!/bin/sh\nexec '+shlex.join(command)+'\n')
        hook.chmod(0o755)
    print('Installed local hook copies. Reinstall deliberately after reviewing updates.')


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('mode', choices=['staged','head','file','install','push'])
    cli.add_argument('paths', nargs='*', type=Path)
    cli.add_argument('--terms', type=Path)
    cli.add_argument('--base', help='previously reviewed commit for new branches')
    args = cli.parse_args()
    terms = []
    if args.terms:
        args.terms = args.terms.resolve(strict=True)
        require(not args.terms.is_relative_to(Path.cwd().resolve()), 'keep exclusions outside project')
        terms = [s.strip() for s in args.terms.read_text('utf-8-sig').splitlines() if s.strip()]
        require(terms, 'empty exclusions')
    review = Review(terms)
    if args.mode == 'file':
        require(args.paths, 'specify an artifact')
        for path in args.paths:
            require(path.is_file() and not path.is_symlink() and path.stat().st_size <= LIMIT, 'invalid artifact')
            review.scan(path.name, path.read_bytes())
    else:
        require(not args.paths and not git('rev-parse','--show-prefix').strip(), 'run in the Git root')
        if args.mode == 'install':
            install(args.terms, args.base)
            return
        if args.mode == 'push':
            review.push(args.base)
        else:
            review.tree('HEAD' if args.mode == 'head' else None)
    print(f'Publication check passed for {review.count} entries including archive members.')


if __name__ == '__main__':
    try:
        main()
    except Blocked as error:
        sys.exit('Review required: '+str(error))
    except Exception as error:
        sys.exit('Incomplete publication check: '+type(error).__name__)
