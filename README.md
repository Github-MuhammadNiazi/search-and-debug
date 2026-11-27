<p align="center">
  <img src="docs/assets/banner.png" alt="Search &amp; Debug. Search. Target. Debug." width="100%" />
</p>

<p align="center">
  <strong>Find the code. Set the breakpoints. Start debugging.</strong><br />
  Turn existing VS Code Search results into breakpoints without opening every file.
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=github-muhammadniazi.search-and-debug"><strong>Install from Marketplace</strong></a> &nbsp; | &nbsp;
  <a href="#see-it-in-action">See it in action</a> &nbsp; | &nbsp;
  <a href="#downloads">Downloads</a> &nbsp; | &nbsp;
  <a href="#development">Build from source</a>
</p>

<p align="center">
  <img alt="Version 0.1.3" src="https://img.shields.io/badge/version-0.1.3-ef4444?style=flat-square" />
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-64748b?style=flat-square" />
  <img alt="VS Code 1.95 or newer" src="https://img.shields.io/badge/VS%20Code-1.95%2B-007acc?style=flat-square" />
  <img alt="No runtime dependencies" src="https://img.shields.io/badge/runtime%20dependencies-0-238636?style=flat-square" />
</p>

## Why Search & Debug?

When tracing a method across a large codebase, setting breakpoints one by one is repetitive. Search & Debug uses the results already in your native Search panel to place source line breakpoints in a single action. No new search interface, no source edits, and no network connection required at runtime.

| Action | What it does |
| --- | --- |
| <img src="media/add.svg" width="18" alt="" /> **All results** | Place breakpoints on matching lines across the current search results. |
| <img src="media/file.svg" width="18" alt="" /> **Selected file** | Place breakpoints on every matching line in one file from the current search. |
| **Undo last batch** | Remove plain, unchanged breakpoints created by the most recent batch in this session. |

Existing breakpoints are preserved, multiple matches on the same line are deduplicated, and the current search filters are respected. Large batches of 200 or more new breakpoints require confirmation.

## See it in action

### 01. Add breakpoints to all search results

Run a normal workspace search and click the red breakpoint-plus icon in the Search toolbar. Each matching source line receives a breakpoint, unless one is already present.

![Illustrative VS Code mock showing the all-results toolbar button and four breakpoints across two sample files](docs/assets/all-results.png)

### 02. Add breakpoints to a single file

Select a file heading (or a result inside that file), then click the red file breakpoint icon. If the selection cannot be identified, choose the file from the picker. Other files remain untouched.

![Illustrative VS Code mock showing the file toolbar button and breakpoints in auth.ts only](docs/assets/selected-file.png)

> Both illustrations are designed mocks with synthetic sample code. They are not screenshots of a running extension. Breakpoint markers appear in editor gutters, not as custom icons on native Search result rows. Toolbar placement can vary with the available width.

## Quick start

**Requirements:** VS Code 1.95 or newer (declared minimum), and a local workspace containing saved text files.

Install [**Search & Debug from the VS Code Marketplace**](https://marketplace.visualstudio.com/items?itemName=github-muhammadniazi.search-and-debug), or search for `Search & Debug` in the VS Code Extensions panel. You can also install directly from a terminal:

```sh
code --install-extension github-muhammadniazi.search-and-debug
```

For manual installation using the GitHub VSIX:

1. Download the [installable VSIX](https://github.com/Github-MuhammadNiazi/search-and-debug/raw/refs/heads/main/downloads/search-and-debug-0.1.3.vsix).
2. Open VS Code and press `Ctrl+Shift+X` (macOS: `Cmd+Shift+X`).
3. Open the Extensions panel's three-dot menu and choose **Install from VSIX...**
4. Select `search-and-debug-0.1.3.vsix` and reload the window if prompted.
5. Open a local folder, press `Ctrl+Shift+F` (macOS: `Cmd+Shift+F`), and run a text search.
6. Wait for results, then use one of the two red Search toolbar buttons. If the sidebar is narrow, check its overflow menu.

Alternatively, from a terminal in the download directory with the `code` command on PATH:

```sh
code --install-extension search-and-debug-0.1.3.vsix
```

If you installed the older **Search Breakpoints** local preview, uninstall it first. Search & Debug has a new extension identifier, so the old and new versions otherwise coexist.

## Keyboard shortcuts

| Action | Windows / Linux | macOS |
| --- | --- | --- |
| Add all search breakpoints | `Ctrl+Alt+B` | `Cmd+Option+B` |
| Add selected-file breakpoints | `Ctrl+Shift+Alt+B` | `Cmd+Shift+Option+B` |
| Undo last batch | `Ctrl+Alt+U` | `Cmd+Option+U` |

For the file shortcut, focus a file heading or result in the Search panel. The commands are also available in the Command Palette under **Search & Debug** when applicable. Standard editor `F9` behavior is unchanged. Shortcuts can be customized in VS Code.

## Downloads

| Download | Contents |
| --- | --- |
| [**Install Search & Debug (.vsix)**](https://github.com/Github-MuhammadNiazi/search-and-debug/raw/refs/heads/main/downloads/search-and-debug-0.1.3.vsix) | Ready-to-install v0.1.3 extension. |
| [**Download source package (.zip)**](https://github.com/Github-MuhammadNiazi/search-and-debug/raw/refs/heads/main/downloads/search-and-debug-source-0.1.3.zip) | Source, documentation, artwork, tests and packaging script, without generated downloads. |
| [Browse source code](https://github.com/Github-MuhammadNiazi/search-and-debug/tree/main) | Complete repository on GitHub. |
| [Download repository ZIP](https://github.com/Github-MuhammadNiazi/search-and-debug/archive/refs/heads/main.zip) | Snapshot of the entire main branch, including packaged downloads. |
| [SHA-256 checksums](https://github.com/Github-MuhammadNiazi/search-and-debug/blob/main/downloads/SHA256SUMS.txt) | Verify the VSIX and source package before using them. |

## Development

The extension is written in plain JavaScript (CommonJS), with no npm runtime dependencies and no compilation step.

```sh
git clone https://github.com/Github-MuhammadNiazi/search-and-debug.git
cd search-and-debug
npm test
npm run check
```

Use Node.js 18 or newer for the standalone tests. Open the repository in VS Code and press `F5` to launch the Extension Development Host. Open a separate local sample workspace in that window to test the Search commands. Python 3 is only required if you want to rebuild the download packages:

```sh
python scripts/package.py
```

The script creates the VSIX, curated source ZIP and checksums in `downloads/`. Alternatively, install the VS Code extension packaging CLI and use its standard packaging process for Marketplace distribution.

## Compatibility & privacy

- Works with native text search results in local saved text files. Remote and virtual workspaces, notebooks and unsaved untitled files are not supported. AI search is not supported.
- Uses internal VS Code search commands to read current results and selection. These commands and their formats may change across VS Code releases. Refresh stale search results before applying breakpoints. The debugger ultimately determines which lines can bind executable breakpoints.
- Copy-based operations temporarily replace the system clipboard and restore its prior plain text. Rich text, images and other formats cannot be restored by the VS Code API. Avoid copy-based actions when those clipboard formats matter.
- Undo history is session-only. Conditional, disabled and log breakpoints are not removed by undo. No telemetry, external runtime dependencies or network calls are implemented.
- The declared VS Code version range is not a tested compatibility matrix. Automated parser and mocked command tests are included. The initial release has also been live tested.

## Contributing

Found a bug or have a suggestion? [Open an issue](https://github.com/Github-MuhammadNiazi/search-and-debug/issues). Include your VS Code version, platform, search type and steps to reproduce. Use synthetic sample code rather than sharing private project files. Contributions are welcome under the MIT license.

## License

[MIT](LICENSE). Copyright (c) 2026 Muhammad Niazi. See the license for attribution requirements and warranty terms.

<p align="center">
  <strong>Search. Target. Debug.</strong><br />
  Created by <a href="https://github.com/Github-MuhammadNiazi">Muhammad Niazi</a>.
</p>
