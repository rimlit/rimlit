# Releasing

`@rimlit/ui` has not been published yet. This guide assumes you have never published a package. The npm steps follow npm's documentation as of December 2026.

## Before you start: what cannot be undone

- **A version number can be used only once**, even after removing that version.
- **Removing is limited.** A new package can be removed within 72 hours if no other package depends on it. After that, there are strict conditions. The normal way out is a corrected version, or `npm deprecate` with a message.
- **Published means public.** Anyone may have a copy a moment later.

## First release

### 1. Prepare the repository

- [ ] The CI run on `main` is green. It has never run before the first push, so expect to adjust something. If only the screenshots differ, compare the images in the report before you replace them.
- [ ] The repository is public. Everything in it, including its history, can be read by anyone from then on.
- [ ] Settings, **Pages**: choose "GitHub Actions" as the source. Then start the CI by hand: **Actions**, **CI**, **Run workflow**. Its last job puts the gallery online at https://rimlit.github.io/rimlit/, where the README and `package.json` already point. It is skipped while the repository is private.
- [ ] Settings, **Advanced Security**: switch on "Private vulnerability reporting". [SECURITY.md](../SECURITY.md) refers to it.

### 2. Prepare the package

- [ ] Remove `"private": true` in `package.json`. **This is the lock that prevents publishing.**
- [ ] Remove the test "is marked as private until its first release" in `tests/node/package.test.mjs`.
- [ ] Remove the notes that Rimlit is not published: `README.md`, `docs/getting-started.md`, the tab "Get started" in `gallery/index.html`, `CLAUDE.md`, and the top of this page.
- [ ] In `CHANGELOG.md`, replace `[Unreleased]` with `[0.1.0]` and the date.
- [ ] Commit and push, then wait for a green CI run.

### 3. Check what will be published

```sh
npm ci
npm test
npm pack --dry-run
```

The last command lists the files: `dist/`, `README.md`, `CHANGELOG.md`, `LICENSE` and `package.json`, nothing else.

Try the real package once in another project:

```sh
npm pack
npm install ../rimlit/rimlit-ui-0.1.0.tgz
```

### 4. Publish

Use an npm account that may publish in the organisation `rimlit`.

```sh
npm login
npm whoami
npm publish --access public
```

npm asks for your second factor. `--access public` matters, because npm can treat packages with a scope such as `@rimlit/` as private. `package.json` contains the same setting as a second safeguard.

`npm publish --dry-run` shows what would happen without publishing. It does **not** tell you if `private` is still set.

### 5. Afterwards

- [ ] Open https://www.npmjs.com/package/@rimlit/ui and look at the README and its links.
- [ ] Run `npm install @rimlit/ui` in an empty project and try it.
- [ ] Mark the version in Git:

  ```sh
  git tag v0.1.0
  git push origin v0.1.0
  ```

- [ ] Create a release on GitHub from this tag, with the text from the changelog.

## Later releases

1. Choose the version (below), and update `package.json`, `CHANGELOG.md` and the version in the footer of `gallery/index.html`. Run `npm install` once, so that `package-lock.json` follows. If the look has changed, draw the picture in the README again with `node scripts/picture.mjs`.
2. Commit, push, and wait for a green CI run.
3. Publish as in step 4, and continue with step 5.

### Which version?

| Change | Before 1.0.0 | From 1.0.0 |
| --- | --- | --- |
| Existing pages could look or work differently, or need changes | 0.1.0 → 0.2.0 | 1.0.0 → 2.0.0 |
| New components, existing pages stay the same | 0.1.0 → 0.2.0 | 1.0.0 → 1.1.0 |
| A fix | 0.1.0 → 0.1.1 | 1.0.0 → 1.0.1 |

For a library like this, **a visible change to an existing component is a breaking change**, unless it corrects an obvious mistake.

## Recommended after the first release: publish from GitHub

With *trusted publishing*, GitHub proves its identity to npm for each release. No password or token is stored anywhere, and npm shows from which commit a version was built. It is set up in the settings of the package, so the package has to exist first.

npm recommends combining it with *staged publishing*: GitHub uploads a version, and it only becomes public after a person has approved it with their second factor.

1. On npmjs.com, open the settings of the package, then **Trusted publishing**, and choose GitHub Actions. Enter the owner `rimlit`, the repository `rimlit` and the file name of the workflow, for example `release.yml`. Allow only `npm stage publish`.
2. Add the workflow. It needs `permissions: id-token: write` and `contents: read`, a GitHub-hosted runner, Node 22.14 or newer and npm 11.15 or newer. Its last step is `npm stage publish`.
3. Publish the next version with it, and approve it on npmjs.com or with `npm stage approve <stage-id>`. The setup expires if it is not used successfully within two days.
4. When it works, open **Publishing access** in the settings and choose "Require two-factor authentication and disallow tokens".

Details: [trusted publishing](https://docs.npmjs.com/trusted-publishers), [staged publishing](https://docs.npmjs.com/staged-publishing).
