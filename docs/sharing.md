# Share a clean starter

The folder contains original code, two skills, generic instructions and aggregate measurements. The demo has no analytics, remote fonts, device discovery or backend. Its exports contain raw interval arrays and selected settings. Keep measurements local unless reviewed for sharing.

## Choose the delivery method

A private repository limits access to invited accounts. Anyone you invite can see its owner and repository activity. When account privacy matters, give the recipient the standalone source ZIP using an appropriate channel. The sharing service itself may display the sender's profile.

The ZIP includes hidden skill folders. Extract it before opening web/index.html. The recipient can initialize a separate repository and use their own commit identity.

## Build another source ZIP

From a clean checkout, run `python tools/package.py` with Python 3.10 or newer. The tool reads only the explicitly listed text files, omits Git data and sets neutral archive timestamps. It refuses obvious local paths, email addresses, network endpoints and common credential patterns. Review the actual content before sharing. Automated checks cannot recognize every name or private detail.

The starter uses a restrictive Git ignore list. When adding new source files, review them, update the list and update the package manifest deliberately. Keep device configuration, serial numbers, authentication material, backups, recordings, screenshots, third-party downloads and raw project history out of the shareable tree. A private remote is still a remote.
