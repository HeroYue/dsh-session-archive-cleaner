# Contributing

Thanks for helping improve Session archive cleaner.

## Issues and pull requests

- Search existing issues before opening a new one.
- For bugs, include the plugin version, DSH version, operating system, profile type (Desktop or Web), steps to reproduce, and expected vs actual behavior. Do not paste private conversation content or credentials.
- For security problems, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
- Keep pull requests focused and additive. This plugin should not overwrite shipped menu entries, change archive filters, or modify the DSH installation.

## Development

Requirements: Node.js 20.11 or newer for checks and tests. DSH Desktop `0.3.0-rc.4` was used for the recorded UI verification.

```powershell
npm run check
npm test
npm run pack:check
```

The runtime is plain ESM JavaScript with no build step and no runtime npm dependencies. Keep it that way unless a compelling reason is discussed first.

### Manual UI check

After installing the local bundle, use a disposable Session:

1. Create a Session and send one short prompt so it becomes a non-blank Session.
2. Archive it from its **More** menu.
3. Right-click the archived row; **Delete archived session…** must be the last, red action.
4. Open the dialog, confirm that **Cancel** is focused, test Escape and Tab/Shift+Tab, and verify the scope text.
5. Confirm deletion and check that the row disappears and the success toast is shown.
6. Verify the Session directory is gone, while an unrelated Session and its files remain.

Also test **Unarchive instead** and a cancellation path. Remove your disposable test Session after testing.

## Change checklist

- [ ] `npm run check` and `npm test` pass.
- [ ] `npm run pack:check` includes every runtime/doc file and no local test data.
- [ ] New UI strings are localized in English and Chinese.
- [ ] No secret, profile, personal Session content, or absolute local path is added.
- [ ] `CHANGELOG.md` has an entry under `Unreleased`.
- [ ] `package.json` compatibility/test notes and `engines.dsh` reflect what was actually tested.

By contributing, you agree that your contributions are licensed under the project's MIT License.
