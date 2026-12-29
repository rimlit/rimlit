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

GitHub builds the package and hands it to npm. There it waits until the owner approves it. Before the first release of this kind, [connect npm with GitHub](#connect-npm-with-github-once).

### 1. Prepare

- [ ] Choose the version, and update `package.json`, `CHANGELOG.md` and the footer of `gallery/index.html`. A test compares them. Run `npm install` once, so that `package-lock.json` follows.
- [ ] If the look has changed, draw the picture in the README again with `node scripts/picture.mjs`.
- [ ] [Try the oldest browsers](#try-the-oldest-browsers) that the README names.
- [ ] Run `npm test`, commit and push, then wait for a green CI run.

### 2. Set the tag

```sh
git tag v0.3.0
git push origin v0.3.0
```

The tag starts [release.yml](../.github/workflows/release.yml). It checks that the tag fits the version and that CI has passed for this commit, builds the package and hands it to npm. Nothing is public yet.

### 3. Approve

- [ ] On npmjs.com, open the tab **Staged Packages**. The version has to be the one you want to release.
- [ ] Choose **Approve** and confirm with your second factor. **From now on, the version is public.**

If something is wrong, choose **Reject** instead.

In the terminal, after `npm login`, `npm stage list @rimlit/ui` shows what is waiting. `npm stage download <stage-id>` fetches the package so that you can try it, and `npm stage approve <stage-id>` approves it.

### 4. Afterwards

- [ ] Open https://www.npmjs.com/package/@rimlit/ui and look at the README and its links.
- [ ] Run `npm install @rimlit/ui` in an empty project and try it.
- [ ] Create a release on GitHub from the tag, with the text from the changelog.

## Try the oldest browsers

An older version of Playwright brings older browsers. Use it in a copy of the project, so that nothing changes here:

```sh
git clone . ../rimlit-oldest
cd ../rimlit-oldest
npm ci
npm install --no-save @playwright/test@1.45.3
npx playwright install chromium
npm run build
npx playwright test --project=chromium
```

| Oldest version | Playwright | Browser and project |
| --- | --- | --- |
| Chrome and Edge 127 | 1.45.3 | `chromium` |
| Firefox 128 | 1.46.1 | `firefox` |
| Safari 17.5 | 1.42.1, a little older, and 1.44.1, a little newer | `webkit` |

About 40 to 60 tests fail in each, and that is expected. The old tools cannot imitate "more contrast", nor forced colours in Firefox, and Playwright 1.42 to 1.44 cannot set the clock for the short messages. The rest are the known differences in the README, and a few measurements just outside their limits.

**What counts is what is new.** Do the same with the tag of the last version and compare the names of the failed tests. Look at each new one in the browser itself. If it is a fault, correct it, add it to the known differences, or raise the minimum.

## Connect npm with GitHub, once

With *trusted publishing*, GitHub proves its identity to npm for each release. No password or token is stored anywhere, and npm shows from which commit a version was built. With *staged publishing*, a person has the last word.

**Do this only when the next version is ready for its tag.** The connection expires if no version is published with it within two days.

1. On npmjs.com, open the package, then **Settings** and **Trusted Publisher**. Choose GitHub Actions and enter exactly this. npm does not check it when you save.

   | Field | Value |
   | --- | --- |
   | Organization or user | `rimlit` |
   | Repository | `rimlit` |
   | Workflow filename | `release.yml` |
   | Environment name | leave it empty |
   | Allowed actions | only `npm stage publish` |

2. Release the version as described above, and approve it on the same day.

**Publishing access** in the same settings is already set to "Require two-factor authentication and disallow bypass 2fa tokens". Leave it that way.

## If something goes wrong

- **The tag does not fit the version.** Remove it with `git push --delete origin v0.3.0` and `git tag -d v0.3.0`, correct the version, and set it again.
- **CI has not passed for this commit.** Wait until it is green, then choose **Re-run failed jobs** in the release run on GitHub.
- **"Unable to authenticate" or `ENEEDAUTH` in the last step.** The connection has expired, or a field differs from the table. A connection cannot be changed: delete it, create it again, then choose **Re-run failed jobs**.
- **GitHub does not work at all.** The owner can publish from an up-to-date `main` with `npm login` and `npm publish --access public`.

Details: [trusted publishing](https://docs.npmjs.com/trusted-publishers), [staged publishing](https://docs.npmjs.com/staged-publishing).
