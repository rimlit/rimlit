# Releasing

How a new version of `@rimlit/ui` gets to npm. The npm steps follow npm's documentation as of December 2026.

## What cannot be undone

- **A version number can be used only once**, even after removing that version.
- **Removing is limited.** A new package can be removed within 72 hours if no other package depends on it. After that, there are strict conditions. The normal way out is a corrected version, or `npm deprecate` with a message.
- **Published means public.** Anyone may have a copy a moment later. This includes the README on npm, which only changes with the next version.

## Which version?

| Change | Before 1.0.0 | From 1.0.0 |
| --- | --- | --- |
| Existing pages could look or work differently, or need changes | 0.1.0 → 0.2.0 | 1.0.0 → 2.0.0 |
| New components, existing pages stay the same | 0.1.0 → 0.2.0 | 1.0.0 → 1.1.0 |
| A fix | 0.1.0 → 0.1.1 | 1.0.0 → 1.0.1 |

For a library like this, **a visible change to an existing component is a breaking change**, unless it corrects an obvious mistake.

## Step by step

### 1. Prepare

- [ ] Choose the version, and update `package.json`, `CHANGELOG.md` and the footer of `gallery/index.html`. A test compares them. Run `npm install` once, so that `package-lock.json` follows.
- [ ] If the look has changed, draw the picture in the README again with `node scripts/picture.mjs`.
- [ ] Commit and push, then wait for a green CI run.

### 2. Check

```sh
npm ci
npm test
npm pack --dry-run
```

The last command lists the files: `dist/`, `README.md`, `CHANGELOG.md`, `LICENSE` and `package.json`, nothing else.

### 3. Publish

Use an npm account that may publish in the organisation `rimlit`.

```sh
npm login
npm whoami
npm publish --access public
```

npm asks for your second factor. `--access public` matters, because npm can treat packages with a scope such as `@rimlit/` as private. `package.json` contains the same setting as a second safeguard.

### 4. Afterwards

- [ ] Open https://www.npmjs.com/package/@rimlit/ui and look at the README and its links.
- [ ] Run `npm install @rimlit/ui` in an empty project and try it.
- [ ] Mark the version in Git, for example:

  ```sh
  git tag v0.1.0
  git push origin v0.1.0
  ```

- [ ] Create a release on GitHub from this tag, with the text from the changelog.

## Recommended next: publish from GitHub

With *trusted publishing*, GitHub proves its identity to npm for each release. No password or token is stored anywhere, and npm shows from which commit a version was built. It is set up in the settings of the package, so the package has to exist first.

npm recommends combining it with *staged publishing*: GitHub uploads a version, and it only becomes public after a person has approved it with their second factor.

1. On npmjs.com, open the settings of the package, then **Trusted publishing**, and choose GitHub Actions. Enter the owner `rimlit`, the repository `rimlit` and the file name of the workflow, for example `release.yml`. Allow only `npm stage publish`.
2. Add the workflow. It needs `permissions: id-token: write` and `contents: read`, a GitHub-hosted runner, Node 22.14 or newer and npm 11.15 or newer. Its last step is `npm stage publish`.
3. Publish the next version with it, and approve it on npmjs.com or with `npm stage approve <stage-id>`. The setup expires if it is not used successfully within two days.
4. When it works, open **Publishing access** in the settings and choose "Require two-factor authentication and disallow tokens".

Details: [trusted publishing](https://docs.npmjs.com/trusted-publishers), [staged publishing](https://docs.npmjs.com/staged-publishing).
