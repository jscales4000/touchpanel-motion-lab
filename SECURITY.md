# Security and privacy

## Report privately

Use the repository's **Security → Report a vulnerability** form. Include the version, affected file, impact and a minimal synthetic reproduction. Keep credentials, customer details, screenshots from live systems and private logs out of public issues, discussions and pull requests. If a credential was exposed, revoke or rotate it immediately and notify the owner through a trusted private channel.

## Scope and trust

The reference panel is an offline simulation. Keep equipment credentials and privileged API calls on a separately secured controller or service. Anything bundled into a panel, browser script or downloadable archive can be read by a recipient. Treat incoming room layouts, benchmark reports and pull requests as untrusted data. Use an isolated checkout with no private folders, device access or tokens for review.

- Use only known source inputs for panel builds. The build uses the vendor CLI to create archives. Avoid using it to extract outside archives. Its dependency tree includes an older ZIP extractor. The component library also depends on an older translation package. Keep translation inputs local and review upstream updates before rebuilding.
- Check the application in a disposable browser before device testing. The desktop test cannot establish native bridge behavior, firewall enforcement or physical panel performance. Test on an isolated panel with an approved target, firmware and recovery plan.
- GitHub secret scanning covers supported patterns. Local rules and manual review cover additional material. Neither can certify the absence of private data. A public branch, Actions log, fork or prior commit can retain removed text.
- Compare downloaded files to SHA256SUMS from a trusted revision before loading. The listed source ZIP is the output of tools/package.py. GitHub's automatically generated source downloads have different hashes. Checksums detect changes only when their source is trusted.

See [the contributor guide](CONTRIBUTING.md) for local safeguards and [sharing instructions](docs/sharing.md) for packaging.
