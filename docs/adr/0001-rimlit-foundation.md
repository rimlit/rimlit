# 1. Rimlit foundation

Date: 2026-12-23
Status: accepted 2026-12-23

## Intent

The original library is a small, framework-independent, neumorphic component library: one stylesheet, one script, two fonts, a gallery page and an example page. It becomes **Rimlit** ("Interfaces you can feel."), the base for long-term development and later a public npm package, `@rimlit/ui`.

It is the owner's first npm package. They want it built to current best practice, usable in any project, and "best in class" even while it is small. Icons, Themes and Studio packages may follow.

"Preserve the design exactly" was in the original request and was later withdrawn. The current look (fine bevels, light and dark themes, animations, enhanced primary button press) is the starting point. Glitches and shortcomings get fixed.

## Goals

- Everything is named Rimlit. The previous name appears nowhere.
- The package works from a plain script tag and from any bundler or framework, with type definitions.
- Source, docs, gallery, examples and build output each have their own place.
- Automated tests cover behaviour, accessibility, appearance and the package itself.
- A future session can work from `CLAUDE.md` and `docs/` without this conversation.

## Non-goals

- Publishing to npm, creating the GitHub repository or pushing to it.
- New components, a new logo, or other Rimlit packages.

## What would make this a failure

- The bevels, themes, motion or pressed states look different and nobody chose that.
- Any runtime dependency, or anything that favours one framework.
- The package can be published by accident.

## Decisions made by the owner

| Topic | Decision |
| --- | --- |
| JavaScript | Script tag with `window.Rimlit`, plus module imports with types |
| Wrapper class | `rimlit`. The wrapper marks the area, `rl-` marks everything inside it |
| Existing users | None. No compatibility layer or migration guide |
| Previous name | Not mentioned anywhere, documentation included |
| Licence | MIT, copyright holder and author `pawa` |
| Version | Starts at 0.1.0 |
| Fonts | Inter 4.1 as the official WOFF2 files, plus a stylesheet without the font |
| Repository | GitHub, private for now, public at release. Checks run on every push |
| Structure | One package, source split by component |
| Branding | Keep the current mark for now; a new logo is a separate task. The tagline replaces "HTML · CSS · JavaScript" in the gallery footer |
| Glitches | Fix the known ones and any others found on the way |
| Default theme | Follow the device setting when no theme is specified |
| Contrast | Keep the default look. Add a mode for people whose device asks for more contrast, and document the limitation openly |

## Approaches considered

- **A. Two hand-written files plus a copy script.** Least change. The 516-line stylesheet gets harder to work in as components are added, and types are maintained by hand.
- **B. One package, source split by component, small build step.** *Chosen.* Easy to extend and simple to release as a first package. The gallery needs one build after a fresh checkout.
- **C. The same, in a multi-package repository from the start.** Ready for Icons, Themes and Studio, but adds setup and release steps before a second package exists. Moving from B to C later is mostly moving folders.

## Naming

| What | Name |
| --- | --- |
| Wrapper class | `.rimlit` |
| Classes | `.rl-*` |
| Custom properties | `--rl-*` |
| Behaviour attributes | `data-rl-theme`, `data-rl-toggle`, `data-rl-burger`, `data-rl-open`, `data-rl-close` |
| Browser global | `window.Rimlit` |
| Font family | `"Rimlit Inter"` |
| Keyframes, containers | `rl-*` |
| Package | `@rimlit/ui` |

`data-theme` and `data-visible` have no prefix today and keep their names. They only have meaning on Rimlit elements. (`data-open` was removed during the work: an open menu is recognised by `aria-expanded`.)

## Layout

```
src/
  styles/      one file per component, plus tokens, base, fonts and entry files
  scripts/     TypeScript: theme, tabs, menu, dialog, toast, entry points
  fonts/       Inter WOFF2 files and OFL.txt
dist/          build output, not in git
gallery/       the component gallery
examples/
  fieldbook/   the mushroom journal (was starter.html)
  plain-html/  the smallest useful page
docs/          guides and reference, architecture, conventions
  adr/         decision records such as this one
tests/
CLAUDE.md  README.md  CHANGELOG.md  LICENSE  package.json
```

The gallery and examples load `dist/` through relative paths, so they still open by double-click and offline after one build.

## Package

Users get:

| Import | Contents |
| --- | --- |
| `@rimlit/ui` | ES module exporting `init`, `setTheme`, `notify`, with types |
| `@rimlit/ui/rimlit.css` | All styles, Inter included |
| `@rimlit/ui/rimlit.no-font.css` | All styles, no font files loaded |
| `@rimlit/ui/rimlit.global.js` | Script-tag build that sets `window.Rimlit` |
| `@rimlit/ui/fonts/*` | The font files and their licence |

- Importing the module or loading the script starts Rimlit automatically, as today. Importing it on a server does nothing and does not fail.
- `private: true` stays until release. `publishConfig.access` is `public`, because scoped packages are otherwise treated as restricted.
- No `dependencies` and no `peerDependencies`. Build and test tools are `devDependencies`.
- The published files are `dist/`, `README.md`, `CHANGELOG.md` and `LICENSE`.
- There is no CommonJS build. Current Node versions can `require()` ES modules, and bundlers handle them.
- The published files are readable, not minified. Bundlers minify them.

### Fonts

Rimlit ships the official Inter 4.1 web files, Regular and SemiBold, unmodified, with the licence text from that release. They replace the Inter 3.19 desktop fonts (OTF) of the original library. The size drops from 530 KB to 226 KB.

The switch happens now because nobody uses the library yet. After release, it would change the look of other people's projects. Measured on the gallery and Fieldbook in Chrome at 340, 768 and 1300 px: no element changes height, and the largest change in width is 3.6 px. Inter 4.1 adds 531 characters and drops 184, mostly private-use symbols, combining accents and phonetic letters.

The single variable font file is not used. At 352 KB it is larger than the two files Rimlit needs.

## Behaviour changes

Each is fixed separately from the rename, with a test that fails before the fix.

### Theme

| `data-theme` | Result |
| --- | --- |
| `light` or `dark` | That theme, always. The theme switch sets one of these |
| `system` | Follows the device |
| not set, outermost region | Follows the device |
| not set, nested region | Takes the theme of the region around it |

- Following the device works without JavaScript and updates when the device setting changes.
- `setTheme(root, theme)` accepts all three values.
- Theme switches show the theme in effect, including when it comes from the device.
- Rimlit still stores nothing. So that a project can remember a choice, the region sends an `rl-themechange` event, with the new value in `event.detail.theme`, when the switch or `setTheme` changes its theme. The docs show how to save and restore it.
- The gallery page and the "Get started" snippet set `data-theme="light"` today. Both drop it, so they follow the device too.

Projects customise both themes in one place, with the standard CSS function `light-dark()`:

```css
.rimlit {
  --rl-surface: light-dark(#e7e5e1, #1b1c21);
}
```

Overriding colours under `.rimlit[data-theme="dark"]` alone is not enough, because it does not match when the dark theme comes from the device.

### Frameworks

- A Rimlit region or control added to the page later, for example by React or Vue, works without calling `init()`. That includes theme switches showing the right state. `init()` stays available and safe to repeat.
- Documented markup rendered on a server causes no hydration warnings in React.

### More contrast

When the device asks for more contrast (`prefers-contrast: more`), every control and surface gets a clear edge, and marks that show a selected state reach at least 3:1 against their background in both themes, with any of the six gallery accents. The default look does not change.

### Fixes in the library

1. **High-contrast mode on Windows (forced colours):** checkboxes, radios, switches, sliders and progress bars are invisible. They must be visible and show their state. Cause: the rule that restores native appearance has lower specificity than the rule that removes it.
2. **Accidental dialog close:** selecting text in a dialog and releasing the mouse outside closes it. Only a press that both starts and ends outside may close it.
3. **Toast behind a dialog:** a toast shown while a dialog is open is blurred behind it. It must be readable and announced to screen readers, and stay visible if the dialog closes.
4. **Script loaded twice:** toggles and the theme switch cancel themselves out. Loading Rimlit more than once in any combination of script tag and module must behave like loading it once.
5. **Standalone dropdown** (`select.rl-control`): the right edge is cut off, and becomes a black wedge in forced colours.
6. **Missing states:** a partly selected checkbox and a progress bar without a value look empty.
7. **Right-to-left:** switches (including the theme switch) move the wrong way and the dropdown edge is cut off. Shadows do not flip, because the light source stays in the same place.
8. **Details:** disabled quiet buttons highlight on hover. Dropdown text inside `.rl-entry` sits about 4 px further in than input text.

### Fixes in the gallery

- The code icon on the Buttons card sits mid-card, and the one on the Status ring card is tiny. Both come from selectors in `gallery.css` that also match the card header.
- In the Navbar example, the theme switch wraps onto its own line on narrow phones.

## Order of work and proof

1. Capture reference images of the original library, with Inter 4.1 swapped in, in both themes, at phone, tablet and desktop widths, including pressed buttons.
2. Restructure, rename and switch to Inter 4.1 together. Compare with the references. The only allowed differences are the changed words. The permanent screenshot references for Rimlit start here.
3. Make the behaviour changes and fixes, one commit each. Each updates only the references it is meant to change.
4. Write the documentation last, from the finished code.

## Tests

- **Behaviour, accessibility:** in Chromium, Firefox and WebKit. Every behaviour in the current README and every fix above.
- **Appearance:** screenshot comparison of components in both themes, including pressed, disabled, more-contrast and forced-colours states.
- **Package:** pack it, install it into an empty project, import it in Node, type-check it, bundle it, and check that the package metadata is valid.
- **Framework:** one small React page, rendered on the server and hydrated, plus a region added after load. React is a development dependency only.
- GitHub Actions runs all of this on every push.

## Browser support

[Decision record 5](0005-scope-and-browsers.md) replaces these versions.

Browsers from May 2024 onwards: Chrome and Edge 123, Firefox 121, Safari 17.5. The existing CSS already needs December 2023 (`:has()` in Firefox 121), and `light-dark()` moves that by five months. Both count as widely available today. Newer features are allowed only where these browsers still get a working result.

## Documentation

- `CLAUDE.md`: short. What Rimlit is, commands, rules that must not be broken, and where to read more.
- `docs/`: the files listed under Layout. The releasing guide covers the first publish step by step, for someone who has not done it before.
- `README.md`: what users see on npm. It says clearly that the package is not published yet.

## Calls made without asking

- `data-theme` keeps its name (see Naming).
- `package.json` states the licence as `MIT AND OFL-1.1`, because the package also contains the Inter font. Rimlit's own code is MIT.
- The font stack also lists `Inter` before the system font, so people using the no-font stylesheet get their own Inter if they load it.
- `light-dark()` is the way to customise colours per theme, which sets the browser minimum to May 2024.
- The `rl-themechange` event and the `system` value are new public API.
- There is no ZIP download. The gallery's "From the ZIP…" text is rewritten for npm and script-tag use, and says the package is not published yet.
- The repository address stays out of `package.json` until the repository exists.
- Styles are not placed in a CSS cascade layer. Inside one, ordinary page styles would override Rimlit and change how components look. People who want that can import the stylesheet into a layer themselves.

## Left to the builder

- Build and test tools, provided they are development-only and few.
- How the source files are divided, provided the order of CSS rules still gives the same result.
- How screenshot references work across Windows and the CI machine.
- How theme-dependent shadows are organised, and how later-added regions are detected.

## Later (roadmap)

New logo, more components, further packages, a hosted gallery, a Rimlit design system in Claude (synced from this code, so the repository stays the only source).
