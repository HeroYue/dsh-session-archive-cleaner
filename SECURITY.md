# Security policy

This plugin permanently deletes archived Sessions and therefore handles destructive local data. Please report security issues privately.

## Supported versions

Security fixes are provided for the latest published `0.1.x` release on a best-effort basis.

## Reporting a vulnerability

Use this repository's **Security → Report a vulnerability** form (GitHub private vulnerability reporting) after the repository is published. Do not open a public issue with exploit details.

Please include:

- the affected plugin version and DSH version;
- your operating system and profile type (Desktop or Web);
- clear reproduction steps and the observed impact;
- any relevant logs with secrets and private Session content removed.

This is a community project maintained on a best-effort basis; no response-time or bounty commitment is made.

## Scope and safety model

- Deletion requires an explicit user action in the confirmation dialog.
- The Host re-checks archive membership and verifies that the path is a Session-owned directory before deleting it.
- The plugin makes no outbound network requests and collects no telemetry.
- It does not delete Workspace files, shared attachment objects, or other Sessions.

If you are unsure whether a DSH version is compatible, disable the plugin before upgrading DSH and re-enable it only after checking that the menu action behaves as expected.
