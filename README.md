# Session archive cleaner

[中文](README.zh.md)

A community plugin for **DeepSeek Harness (DSH)** that adds one focused action to archived Sessions: **permanently delete an archived Session**.

> This is an independent community project. It is not affiliated with or endorsed by DeepSeek.

> **Installation status:** this plugin has **not been published to npm yet**. Install it from GitHub using the steps below. The npm section is kept for a future release and this README will be updated when the package is actually published.

![Archived-session menu with the red Delete archived session action](docs/screenshots/context-menu-zoom.png)

![Permanent deletion confirmation dialog](docs/screenshots/confirm-dialog-zoom.png)

## Usage

1. **Install and enable the plugin** (see [Install](#install)).
2. **Show archived Sessions.** DSH hides them by default. In the sidebar, open **View options** (the sliders icon beside the Workspace heading), then under **Filter sessions** choose **All conversations (show archived)** or **Archived only**.
3. **Open the delete action.** Right-click the archived Session row, or click its **More (…)** button. At the bottom of the menu, after **Unarchive**, choose the red **Delete archived session…**.
4. **Review and confirm.** The dialog shows the Session title and the deletion scope. Choose **Delete permanently** to delete it, **Unarchive instead** to keep it and restore it to the active list, or **Cancel** / press Escape.
5. **Check the result.** A success toast appears and the Session row disappears. If some related cleanup failed after the log was removed, a non-success toast is shown and details are logged to the browser console.

The action appears only on archived Sessions. Unarchived Sessions do not get the action, and the Host rejects a direct request for them. The built-in archive filter only lists and locates archives; it is not a content viewer. In DSH 0.3.0-rc.4, an archived Session cannot be opened for reading until it is unarchived.

This plugin is additive: it does not overwrite existing menu entries, change archive filters, own DSH settings, or register a background service. Disable or uninstall the bundle to remove the extra action.

## Install

The plugin is a standard DSH bundle with a Host entry and a browser entry.

### From GitHub (available now)

1. In DSH, open **Plugins** and choose **Add plugin**.
2. Paste this repository's GitHub address, for example:

   ```text
   https://github.com/<github-user>/dsh-session-archive-cleaner
   ```

   Use your actual GitHub user or organization name in place of `<github-user>`. You can copy the address from the repository's **Code** button.
3. Install the bundle and leave it enabled. The **Plugins** page should show a new bundle named **Session archive cleaner**.

For a reproducible install pinned to a commit, use DSH's Git spec form with a full 40-character commit hash:

```text
git+https://github.com/<github-user>/dsh-session-archive-cleaner.git#<full-commit-sha>
```

There are no settings to configure and no credentials to enter. On a DSH version that predates built-in Git installation or when the repository is unreachable, use **From a local checkout** below.

### From npm (planned — not yet published)

> **Not available yet:** `dsh-session-archive-cleaner` is not currently on npm. This section is a placeholder for a possible future release; use GitHub for now.

Once it is published, open **Plugins → Add plugin** in DSH and install the package by name (optionally pinned with `@version`):

```text
dsh-session-archive-cleaner
```

### From a local checkout (development)

Download the repository or clone it locally, then open **Plugins → Add plugin** in DSH and choose this repository's directory. For development, updating the files and reloading the plugin is enough after the first install.

After installation, the plugin contributes one extra row named **Delete archived sessions** / **删除已归档会话** in the plugin inventory.

## Deletion details

The confirmation dialog names the Session and states that deletion is irreversible. **Cancel** receives initial keyboard focus; Tab stays inside the dialog, Escape closes it, and a failure message returns focus to the retry action. The dialog also offers **Unarchive instead** as the recoverable alternative.

## What is deleted

- The Session's own JSONL log directory, including all stored format generations.
- The Session's membership in Workspace order and its archive / pin references.
- The Session's projection-cache record under DSH's storage domain.
- If DSH has a persistent Session search index enabled, the plugin asks that index to reconcile immediately and drop records for the missing Session. Desktop's default in-memory search configuration has the index disabled.
- The browser list is refreshed through DSH's session-list removal event.

## What is not deleted

- Files in the Workspace directory.
- Saved image or file copies in DSH's attachment store. Attachments can be shared by multiple Sessions, so this plugin does not delete shared objects.
- Other Sessions, including hidden subagent Sessions. Deletion is exactly one Session, never recursive.
- External backups, or Session data that was already exported or uploaded elsewhere.

Deletion is final: there is no recycle bin or undo. Archiving is the recoverable way to hide a Session.

## How it works

- **Host:** `index.js` provides a small Typert-compatible Remote service named `sessionArchiveCleaner` with one endpoint, `sessionArchiveCleaner/delete`. `lib/archive-delete.js` re-checks archival state, releases a live archived Session through its existing owner lifecycle, removes the Session-owned directory, clears DSH bookkeeping, and reports any non-fatal cleanup warnings.
- **Browser:** `client.js` uses DSH's public context-menu registry, icon slot, overlay slot, locale service, and existing Workspace/Session services. It adds a namespaced action and dialog without importing Harness client component packages or editing another plugin's DOM.
- **Packaging:** `cordis.patch.yml` inserts one bundle row. No shipped row is overridden. `package.json` declares `dsh.bundle.patch` and `dsh.client`.

For a live archived Session, the Host cancels and drains its owner lifecycle through the current Agent-loop effect before touching the log, so a writer cannot recreate files after deletion. If that lifecycle capability cannot be found, deletion is refused before any file is removed. This is the most version-sensitive part of the implementation; see [Compatibility](#compatibility).

## Compatibility

- **Tested on:** DSH `0.3.0-rc.4` Desktop on Windows, with the built-in Workspace sidebar and context menus.
- **Requires:** a DSH Desktop or Web profile with the Workspace sidebar and context menus. CLI-only or headless profiles have no place to render the action.
- `engines.dsh` is currently declared as `^0.3.0-rc.4`. DSH is an early-release product; later versions need a re-test before relying on this plugin.
- Node.js `>=20.11` is needed only for development checks and tests. The installed plugin runs inside DSH and has no runtime dependencies or build step.
- Live-session cleanup uses the current Agent lifecycle effect and source-mode Remote discovery. If a future DSH changes them, the plugin is designed to fail closed (no deletion) rather than guess. Disable the plugin before a DSH upgrade if you need a guarantee that no third-party action is present, then re-enable it after verifying compatibility.

## Development

```powershell
npm run check       # syntax checks for Host, cleanup helper, and browser bundle
npm test            # unit tests for cleanup rules and Host registration
npm run pack:check  # inspect the npm package contents
```

The repository uses plain ESM JavaScript; there is no transpiler and no runtime npm dependency. Tests use Node's built-in test runner and temporary directories only.

```text
dsh-session-archive-cleaner/
├─ package.json              npm metadata, scripts, dsh.bundle / dsh.client declarations
├─ cordis.patch.yml          inserts one bundle row; overrides nothing
├─ index.js                  Host Remote service; maps errors to the wire shape
├─ lib/archive-delete.js     guarded file/log/workspace/cache cleanup
├─ client.js                 context-menu action, confirmation dialog, icon, toasts, locales
├─ locale/                   plugin inventory metadata in English and Chinese
├─ icon.svg                  original plugin icon
├─ test/                     Host unit and registration tests
├─ docs/screenshots/         screenshots from the live Desktop UI (test Sessions only)
├─ README.md / README.zh.md  English and Chinese documentation
└─ .github/                  issue template, pull-request template, CI workflow
```

When adding an extension, keep it additive and namespace contribution IDs. Do not remove or override shipped menu entries, and do not bundle or import a second React or DSH core runtime. See [CONTRIBUTING.md](CONTRIBUTING.md) for the review checklist.

## Security and privacy

- The plugin never sends data over the network and contains no telemetry.
- All deletion happens locally on the DSH Host after explicit user confirmation. The Host re-validates that the Session is archived and that its log directory is the Session's own directory.
- The plugin never deletes Workspace files, shared attachment objects, or other Sessions.
- Report security issues privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## License

MIT © dsh-session-archive-cleaner contributors. See [LICENSE](LICENSE). Changes are recorded in [CHANGELOG.md](CHANGELOG.md).
