# GitHub release checklist

This file is for the repository owner; it is not included in the npm package.

Current distribution is **GitHub only**. The npm package is deliberately not published. The README keeps an npm section for a possible future release and clearly marks it as not yet available.

## Current state

- Repository: <https://github.com/HeroYue/dsh-session-archive-cleaner>
- Default branch: `main`
- Plugin version: `0.1.0`
- Release status: CI passes; create a `v0.1.0` tag and GitHub Release after reviewing the next push.

## Verify a change

```powershell
npm run check
npm test
npm run pack:check
```

`npm pack --dry-run` is only a packaging check here. Do not run `npm publish`.

For UI changes, install the local directory in a test DSH profile, use a disposable archived Session, and verify the menu action and confirmation dialog. Confirm the Session log disappears while unrelated Sessions and Workspace files remain.

## Commit and push

```powershell
git status --short
git add <changed-files>
git commit -m "<clear message>"
git push origin main
```

The GitHub remote is already configured as `origin`. If you work from a fresh clone, confirm the address with `git remote -v` and use your normal GitHub credentials.

## Verify a clean GitHub installation

After pushing, test on a clean DSH profile or another machine:

1. Open **Plugins → Add plugin**.
2. Enter `https://github.com/HeroYue/dsh-session-archive-cleaner`.
3. Install the bundle, enable it, and test **Delete archived session…** on a disposable archived Session.
4. For a reproducible install, use the pinned form documented in the README:
   `git+https://github.com/HeroYue/dsh-session-archive-cleaner.git#<full-40-character-commit-sha>`.

Git installs do not get registry-style **Versions** updates. To update, replace the bundle from GitHub (or re-add the updated local checkout).

## Tag and GitHub Release

Once the pushed `main` passes CI:

```powershell
git tag -a v0.1.0 -m "v0.1.0"
git push origin v0.1.0
```

Create a GitHub Release from the tag using the `0.1.0` section of `CHANGELOG.md` and mention the tested DSH version. For later versions, update `CHANGELOG.md` and `package.json` first, then repeat the checks and tag a new version.

In the repository settings, add topics such as `deepseek-harness`, `dsh`, `dsh-plugin`, `session-management`, `archive`, and `delete`, and enable private vulnerability reporting if you want `SECURITY.md` to point to a working private channel.

## Optional future npm release (not now)

If you later decide to publish to npm:

1. Sign in with `npm login` and confirm `dsh-session-archive-cleaner` is still available (`npm view dsh-session-archive-cleaner version`).
2. Run the checks above, then `npm publish`.
3. Verify a clean install by package name in **Plugins → Add plugin**.
4. Update both READMEs to replace the "not yet published" notices with installation instructions, and update `CHANGELOG.md` and the GitHub Release notes.

Never commit npm tokens or `.npmrc`.

## Name and prior work

The npm name `dsh-session-archive-delete` already belonged to another project when this package was prepared, so this project uses `dsh-session-archive-cleaner`.
