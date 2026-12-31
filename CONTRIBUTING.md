# Contributing safely

Use synthetic layouts, controls and timing data. Keep real installations, private notes and exports in a separate workspace. Review your Git author, commit message, branch name, public profile and screenshots before the first push. Pull requests and their logs can already be public.

## Reuse the guard

Copy `tools/publish_guard.py` to another small Git project and run it from that repository's root with Python 3.10 or newer. Review the script before installation. It uses the standard library and Git. Start with a private working copy.

1. Make a plain UTF-8 file outside every checkout with one private phrase per line. Use distinctive names, aliases, organization names, internal hostnames and project terms. Matching is case-insensitive and uses substrings. Never store real passwords or tokens as test inputs.
2. In the example below, replace the relative path with your own external path. Omit the terms option to run generic rules only. Keep private terms off hosted runners.
3. Run the staged check before installation. The installer adds copies to this checkout's Git hooks and refuses existing hooks or custom hook directories. Inspect or merge existing hooks manually. Review changes before updating the installed copies.

```sh
python tools/publish_guard.py staged --terms ../private-terms.txt
python tools/publish_guard.py install --terms ../private-terms.txt
python tools/publish_guard.py head --terms ../private-terms.txt
python tools/publish_guard.py file release.zip --terms ../private-terms.txt
```

The commit hook checks the full index. The push hook checks outgoing snapshots and commit metadata, including intermediate commits. For a new branch it starts at the beginning of history unless you install with `--base FULL_COMMIT_ID` after separately reviewing that existing history. Keep the baseline local. Use a dedicated anonymous identity with a placeholder address ending in example.invalid or a GitHub no-reply address. The hook rejects other author email domains and annotated tags. The GitHub account and display name can still identify the publisher.

Diagnostics give a category and a one-based entry number when possible. Inspect the corresponding local Git listing in private. Never paste flagged values into public logs. A missing configured terms file blocks the run. Hooks are local, can be bypassed and do not transfer to new clones. Repeat installation for each trusted checkout.

The guard supports UTF-8 text, restricted PNGs and nested ZIP, CH5Z and CH5 containers. Unknown binary content, links, archive comments or extras, encryption and excessive nesting require review. Limits are 16 MiB per item, 128 MiB total and 5,000 entries. It does not interpret image pixels, arbitrary encodings or application behavior. Review images visually. Adapt limits and format rules deliberately for other projects.

## Prepare a change

Run the following in a clean checkout with Chrome, Git, Node.js 24.22.1 or newer and Python. Inspect the diff before running changed scripts. The trusted continuous integration workflow uses a read-only token, pinned actions and no private terms.

```sh
npm ci --ignore-scripts
npm test
python tests/test_guard.py
npm run validate
npm run verify-signals
npm run test:browser
node tools/check-archive.cjs panel/MotionLab.ch5z --browser
python tools/package.py --terms ../private-terms.txt
python tools/package.py --check
```

After changing deployed source, follow the [panel rebuild guide](docs/ch5.md) before testing the shipped archive. Packaging regenerates SHA256SUMS. Stage reviewed sources and the updated checksum file explicitly. Review staged file names and contents, then submit a pull request and wait for **Release checks**. Verify the candidate archive separately before distribution. Do not commit private exclusions, local hooks, generated project folders or the outer ZIP.

For a different project, choose its own package allowlist, clean build and tests. Check the exact artifacts locally, then use read-only continuous integration and protect the default branch. Keep personal terms out of the project, including its tests and configuration.
