# GitHub publishing checklist

This file is for the repository owner; it is not included in the npm package.

> Current distribution decision: **GitHub only**. npm is not published now. The README keeps an npm section for a possible future release and clearly states that the package is not on npm yet. If you publish it later, update both READMEs and this checklist.

## 1. Push to GitHub

This directory is already initialized as a Git repository on `main`, with the release files staged. Create an empty GitHub repository named `dsh-session-archive-cleaner`. If you received the directory as a normal checkout instead (no `.git`), run `git init -b main` and `git add .` first.

Then from this directory:

```powershell
git commit -m "Initial open-source release"
git remote add origin https://github.com/<github-user>/dsh-session-archive-cleaner.git
git push -u origin main
```

If Git asks for your name/email, set them locally first:

```powershell
git config user.name "<your name>"
git config user.email "<your email>"
```

After the repository exists, add its URLs to `package.json` (use your actual GitHub user/org name):

```powershell
npm pkg set repository.type=git repository.url="git+https://github.com/<github-user>/dsh-session-archive-cleaner.git" homepage="https://github.com/<github-user>/dsh-session-archive-cleaner#readme" bugs.url="https://github.com/<github-user>/dsh-session-archive-cleaner/issues"
git add package.json
git commit -m "Add repository metadata"
git push
```

After the repository exists, replace `<github-user>` in `README.md` and `README.zh.md` with your actual GitHub user/org name so the displayed Git address is copy-ready.

You may also enable GitHub private vulnerability reporting in the repository settings so the process in `SECURITY.md` works.

## 2. Verify before pushing a release

```powershell
npm run check
npm test
npm run pack:check
```

Confirm the package file list contains the runtime files, locales, icon, README/LICENSE, and docs screenshots, and does not contain tests, local profile data, or `.github`. The package remains npm-compatible even though it is currently distributed only through GitHub.

## 3. Verify the GitHub installation

After pushing the repository, test on a clean DSH profile (or another machine):

1. Open **Plugins → Add plugin**.
2. Enter the repository address shown in the README, for example `https://github.com/<github-user>/dsh-session-archive-cleaner`.
3. Install the bundle and enable it.
4. Confirm the **Delete archived session…** action works on a disposable archived Session.

For a reproducible install, the documented pinned Git spec is `git+https://github.com/<github-user>/dsh-session-archive-cleaner.git#<full-40-character-commit-sha>`. Git installs do not receive registry-style **Versions** updates; to update, replace the installation from GitHub or reinstall the updated checkout.

## 4. Tag the release

```powershell
git tag -a v0.1.0 -m "v0.1.0"
git push origin v0.1.0
```

Create a GitHub Release from the tag using the `0.1.0` section of `CHANGELOG.md` and mention the tested DSH version. Update `CHANGELOG.md`, `package.json`, and the release notes for later versions. GitHub Releases are the distribution history for now; there is no npm release to manage.

## 5. Optional future npm release (not now)

If you later decide to publish to npm:

1. Sign in (`npm login`) and check that `dsh-session-archive-cleaner` is still available (`npm view dsh-session-archive-cleaner version`).
2. Run the checks above, then `npm publish`.
3. Verify a clean install by package name in **Plugins → Add plugin**.
4. Update both READMEs to replace the "not yet published" notices with installation instructions, and update `CHANGELOG.md` and the GitHub Release notes.

Never commit npm tokens or `.npmrc`.

## Names and prior work

The npm name `dsh-session-archive-delete` already belonged to another project when this package was prepared, so this project uses `dsh-session-archive-cleaner`. Before changing the name or adding aliases, check the npm registry and GitHub again to avoid confusion with existing community plugins.
