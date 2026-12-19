# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Moved a numbered **Usage** section to the top of both READMEs, covering how to show archived Sessions, find the action, confirm deletion, and check the result.
- Documented GitHub as the current installation channel and marked the npm section as planned and not yet published.
- Replaced the GitHub owner placeholders with the published repository address and added repository metadata to `package.json`.
- Added English Desktop screenshots for the English README and kept the Chinese screenshots for the Chinese README.

## [0.1.0] - 2026-12-20

### Added

- A red **Delete archived session…** action in the shared Session context menu, shown only for archived Sessions.
- A confirmation dialog with the Session title, irreversible-delete notice, deletion scope, **Cancel**, **Unarchive instead**, and **Delete permanently**.
- Host-side revalidation of the archived state and the Session-owned log directory before removal.
- Cleanup of JSONL logs, Workspace membership, archive and pin references, projection-cache records, and optional search-index reconciliation.
- Support for releasing a live archived Session through its existing Agent lifecycle before removing its log.
- Localized English and Chinese UI and plugin metadata, with an original plugin icon.
- Unit tests for cold/live cleanup, refusal paths, unsafe locations, and Host registration.

### Security

- The delete endpoint is owner-only through DSH's normal `/api` authorization and resource checks.
- Non-archived Sessions, running/live capability mismatches, and unexpected log locations are refused before destructive work begins.

### Compatibility

- Tested with DeepSeek Harness `0.3.0-rc.4` Desktop on Windows.
