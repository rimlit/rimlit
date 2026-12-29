# Components

All examples go inside an element with the class `rimlit`. Components marked **script** need the Rimlit script. The gallery shows all of them live, with a button that copies the markup.

IDs have to be unique on the page, so change them when you use an example twice.

Every component can be hidden with `hidden` and, if it is a control, switched off with `disabled`. For links, which have no `disabled`, use `aria-disabled="true"` and leave out the `href`.

- Layout and surfaces: [layout](#layout), [card and well](#card-and-well), [text](#text), [link](#link), [badge and avatar](#badge-and-avatar), [icon](#icon)
- Actions: [button](#button), [toggle button](#toggle-button), [theme switch](#theme-switch), [theme rocker](#theme-rocker)
- Navigation: [navbar](#navbar), [tabs](#tabs), [accordion](#accordion)
- Forms: [fields](#fields), [choices](#choices), [segmented control](#segmented-control), [range](#range)
- Feedback: [progress](#progress), [status ring](#status-ring), [alert](#alert), [dialog](#dialog), [short message](#short-message)

## Layout

| Class | Arranges its children |
| --- | --- |
| `rl-stack` | below each other |
| `rl-row` | next to each other, wrapping when space runs out |
| `rl-between` | with `rl-row`: spread to both ends |
| `rl-grid` | in equal columns, as many as fit |

`--rl-gap` sets the space between them, and `--rl-col` the smallest column width of a grid.

```html
<div class="rl-grid" style="--rl-col: 12rem">
  <section class="rl-card">One</section>
  <section class="rl-card">Two</section>
  <section class="rl-card">Three</section>
</div>
```

## Compact size

`rl-compact` makes everything smaller and closer together, for tools and pages with a lot of data. Put it on the region, or on a part of it:

```html
<section class="rl-card rl-stack rl-compact">
  <h2 class="rl-heading">Observations</h2>
  <div class="rl-row">
    <input class="rl-control" type="search" aria-label="Search observations" placeholder="Search" style="width: 12rem">
    <button type="button" class="rl-button">Export</button>
  </div>
</section>
```

- Buttons, fields, dropdowns, tabs and segmented controls all have the same height of 36 px, so they line up in a toolbar. `rl-small` stays a step smaller.
- The label of an `rl-entry` stands in front of the value and takes half of the width at most. A longer one wraps. For long labels or values, use an `rl-field` with a label above.
- On touch screens, controls keep their normal size, because fingers need it. Text, spacing and the corners of cards get smaller.
- Inside a compact part, there is no way back to the normal size. Put the class on the parts that need it instead.

## Card and well

A card is raised, a well is sunk in. `--rl-padding` changes the padding of a card.

```html
<section class="rl-card rl-stack">
  <h2 class="rl-heading">Storage</h2>
  <div class="rl-well">12 of 50 GB used</div>
</section>
```

## Text

`rl-title` is for the page title, `rl-heading` for sections and cards, `rl-muted` for secondary text, and `rl-divider` for a fine line. They only change the look, so choose the heading level that fits your page.

```html
<div class="rl-stack">
  <h2 class="rl-title">Library</h2>
  <p class="rl-muted">Everything you saved.</p>
  <hr class="rl-divider">
</div>
```

## Link

`rl-link` is for links in a text. It keeps the colour of the text around it, and the line has the accent colour. For an action that is not a link, use a [button](#button) with `rl-quiet`.

```html
<p class="rl-muted">By signing up you accept the <a class="rl-link" href="#terms">terms of use</a>.</p>
```

## Badge and avatar

An avatar can be a `span` with initials or an `img`.

```html
<div class="rl-row">
  <span class="rl-avatar" aria-hidden="true">AM</span>
  <span>Alex Morgan</span>
  <span class="rl-badge">Editor</span>
</div>
```

## Icon

Rimlit has no icon set. `rl-icon` draws any line icon on a 24 × 24 grid in the colour of the text around it. Hide icons from screen readers with `aria-hidden="true"`, and give buttons without text an `aria-label`.

```html
<button type="button" class="rl-button">
  <svg class="rl-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
  Add entry
</button>
```

## Button

| Class | Use |
| --- | --- |
| `rl-button` | every button, also on links |
| `rl-primary` | the main action. One per view is enough |
| `rl-quiet` | an action that should stay in the background |
| `rl-small` | a smaller button |
| `rl-square` | an icon without text |

```html
<div class="rl-row">
  <button type="button" class="rl-button rl-primary">Save</button>
  <button type="button" class="rl-button">Cancel</button>
  <button type="button" class="rl-button rl-quiet rl-small">Reset</button>
  <button type="button" class="rl-button" disabled>Delete</button>
</div>
```

## Toggle button

**Script.** `data-rl-toggle` switches `aria-pressed` between `true` and `false`. A pressed icon takes the accent colour. Add `rl-fill` to icons that should also be filled. Use it for closed shapes such as a heart or a star. A tick or an arrow would lose its shape.

```html
<div class="rl-row">
  <button type="button" class="rl-button rl-square" data-rl-toggle aria-pressed="true" aria-label="Favourite">
    <svg class="rl-icon rl-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 3 6 6.6 1-4.8 4.6 1.2 6.6-6-3.1L6 21l1.2-6.6-4.8-4.6 6.6-1Z"/></svg>
  </button>
  <button type="button" class="rl-button" data-rl-toggle aria-pressed="false">Follow</button>
</div>
```

## Theme switch

**Script.** `data-rl-theme` switches its region between light and dark. The first icon shows in the light theme, the second in the dark one. [Theming](theming.md#light-and-dark) explains how to remember the choice.

```html
<button type="button" class="rl-theme" data-rl-theme role="switch" aria-checked="false" aria-label="Dark mode">
  <svg class="rl-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>
  <svg class="rl-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/></svg>
</button>
```

The switch changes to the opposite of what is visible, so there is no way back to the device setting. If people should have one, use the theme rocker.

## Theme rocker

**Script.** A light switch with three positions. Pressing the sun or the moon chooses that theme for the region. Pressing the same half again lets go: the rocker is level, and the region follows the device. Then the icon of the theme that the device picked is the stronger one.

`data-rl-theme="light"` and `data-rl-theme="dark"` say what a half stands for. The first half is always on the left, also in right-to-left text, because the light does not move either. The `title` explains the second press, in the language of your page. Touch screens do not show it. With `rl-fill`, the icon of the chosen half is filled. Without it, only its colour changes.

```html
<div class="rl-theme-rocker" role="group" aria-label="Theme">
  <button type="button" data-rl-theme="light" aria-pressed="false" aria-label="Light" title="Light. Press again to follow the device">
    <svg class="rl-icon rl-fill" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>
  </button>
  <button type="button" data-rl-theme="dark" aria-pressed="false" aria-label="Dark" title="Dark. Press again to follow the device">
    <svg class="rl-icon rl-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/></svg>
  </button>
</div>
```

## Navbar

**Script**, for the menu. When the navbar itself is narrower than 40rem, `rl-burger` appears and the links fold away behind it. Escape, a click outside and a click on a link close the menu. Mark the current page with `aria-current`. A link among them can also be a button, with `rl-button`.

```html
<nav class="rl-nav" aria-label="Main">
  <a class="rl-brand" href="#home">Fieldbook</a>
  <button type="button" class="rl-burger" data-rl-burger aria-label="Menu" aria-expanded="false" aria-controls="main-links">
    <svg class="rl-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
  </button>
  <div class="rl-links" id="main-links">
    <a href="#observations" aria-current="page">Observations</a>
    <a href="#species">Species</a>
  </div>
</nav>
```

## Tabs

**Script.** The arrow keys, Home and End move between tabs. Each tab names its panel in `aria-controls`. Tabs that do not fit next to each other wrap onto a second line. If the selected tab is disabled, hidden or removed, the first one that is available takes over.

```html
<div class="rl-stack">
  <div class="rl-tabs" role="tablist" aria-label="Account">
    <button type="button" role="tab" id="profile-tab" aria-controls="profile" aria-selected="true">Profile</button>
    <button type="button" role="tab" id="security-tab" aria-controls="security" aria-selected="false" tabindex="-1">Security</button>
  </div>
  <div class="rl-panel" role="tabpanel" id="profile" aria-labelledby="profile-tab">Name and picture</div>
  <div class="rl-panel" role="tabpanel" id="security" aria-labelledby="security-tab" hidden>Password and devices</div>
</div>
```

## Accordion

Native `details` elements. With the same `name`, only one of them is open at a time.

```html
<div>
  <details class="rl-details" name="faq" open>
    <summary>Is there a free plan?</summary>
    <p class="rl-muted">Yes, for up to three projects.</p>
  </details>
  <details class="rl-details" name="faq">
    <summary>Can I change plans later?</summary>
    <p class="rl-muted">Yes, at any time.</p>
  </details>
</div>
```

## Fields

`rl-field` puts a label above a control. `rl-control` styles an `input`, `textarea` or `select`. For an error, set `aria-invalid="true"` and connect the message with `aria-describedby`.

```html
<div class="rl-stack">
  <label class="rl-field">
    <span>Name</span>
    <input class="rl-control" name="name" autocomplete="name">
  </label>
  <div class="rl-field">
    <label for="code">Code</label>
    <input class="rl-control" id="code" aria-invalid="true" aria-describedby="code-error" value="12">
    <span class="rl-error" id="code-error">Enter all six digits.</span>
  </div>
  <label class="rl-field">
    <span>Country</span>
    <select class="rl-control"><option>Germany</option><option>Portugal</option></select>
  </label>
  <label class="rl-field">
    <span>Notes</span>
    <textarea class="rl-control" rows="3"></textarea>
  </label>
</div>
```

A dropdown is a normal `select`, so the keyboard, screen readers and forms work as usual. Groups (`optgroup`), separators (`hr`) and disabled options are styled too. For a placeholder, start with a hidden option:

```html
<label class="rl-field">
  <span>Role</span>
  <select class="rl-control" name="role" required>
    <option value="" hidden>Choose…</option>
    <option>Designer</option>
    <option>Developer</option>
  </select>
</label>
```

Chrome and Edge from version 135 and Safari from version 27 show the open list in the Rimlit look. Older versions and Firefox show their own list. Phones and tablets always do, because it is easier to use by touch.

Files and colours use the same classes. The words in a file field and the window that opens come from the browser.

```html
<div class="rl-stack">
  <label class="rl-field">
    <span>Picture</span>
    <input type="file" class="rl-control" name="picture" accept="image/*">
  </label>
  <label class="rl-field">
    <span>Label colour</span>
    <input type="color" class="rl-control" name="colour" value="#1d7f3b">
  </label>
</div>
```

`rl-entry` keeps the icon, label and control together in one surface. It takes an `input`, `select` or `textarea`, and the icon is optional:

```html
<label class="rl-entry">
  <svg class="rl-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM3 7l9 6 9-6"/></svg>
  <span>Email</span>
  <input type="email" name="email" autocomplete="email">
</label>
```

## Choices

`rl-choice` connects a label with a checkbox, radio button or switch. Add `rl-between` to move the control to the other end. Radio buttons with the same `name` belong together.

```html
<div class="rl-stack">
  <label class="rl-choice"><input type="checkbox" class="rl-check" checked> Remember me</label>
  <label class="rl-choice rl-between">Notifications <input type="checkbox" class="rl-switch" role="switch"></label>
  <div class="rl-row" role="radiogroup" aria-label="Visibility">
    <label class="rl-choice"><input type="radio" class="rl-radio" name="visibility" checked> Private</label>
    <label class="rl-choice"><input type="radio" class="rl-radio" name="visibility"> Public</label>
  </div>
</div>
```

A partly selected checkbox shows a dash. The browser only allows setting this from a script: `checkbox.indeterminate = true`.

## Segmented control

One of a few equal options, such as two units or a period. The raised plate slides to the chosen option, and no side looks switched off.

```html
<div class="rl-segments" role="radiogroup" aria-label="Version">
  <label><input type="radio" name="version" value="original" checked> Original</label>
  <label><input type="radio" name="version" value="nightmix"> Night mix</label>
</div>
```

These are ordinary radio buttons. The arrow keys, forms, `required` and `disabled` work without the script, and your application listens to `change`. Every segmented control on a page needs a `name` of its own.

- Use it for two to four options with short labels. All of them are equally wide. With more than six, there is no plate.
- It is as wide as its labels need. With `style="width: 100%"` it fills the space.
- When space runs out, labels wrap, and very long words are broken. `&shy;` in a word says where.

When to use what:

- **Segmented control:** one of two to four equal options, all visible at once.
- **[Switch](#choices):** on or off, for a single setting.
- **[Tabs](#tabs):** to show another part of the page. They do not choose a value.
- **[Radio buttons](#choices):** more options, or labels that need more than a word or two. For a long list, use a [dropdown](#fields).

## Range

```html
<label class="rl-field">
  <span>Volume</span>
  <input type="range" class="rl-range" min="0" max="100" value="64">
</label>
```

## Progress

Without a `value`, the bar shows that something is happening. It moves in Firefox, Safari, and Chrome and Edge from 148. In older versions of Chrome and Edge it stands still.

```html
<div class="rl-stack">
  <label class="rl-field"><span>Upload</span><progress class="rl-progress" value="40" max="100"></progress></label>
  <label class="rl-field"><span>Preparing</span><progress class="rl-progress"></progress></label>
</div>
```

## Status ring

**Script**, when used as a toggle button. The ring closes when `aria-pressed` is `true`. `--rl-size` sets the diameter. As a `span` instead of a button, it shows that something is happening.

```html
<button type="button" class="rl-disc" data-rl-toggle aria-pressed="false" aria-label="Verify" style="--rl-size: 6rem">
  <svg class="rl-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" pathLength="100"/></svg>
  <svg class="rl-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>
</button>
```

## Alert

Use `role="alert"` only for a message that appears while someone is using the page and needs attention right away.

```html
<div class="rl-alert">
  <svg class="rl-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5m0 3v.1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z"/></svg>
  <span>Your trial ends in three days.</span>
</div>
```

## Dialog

**Script.** `data-rl-open` names the ID of a native `dialog` in the same region. `data-rl-close` closes the dialog around it. Escape and a click outside also close it.

To protect unsaved input, set `closedby="closerequest"`, and a click outside does nothing. Or decide case by case: Escape and a click outside send the event `cancel` first, and `preventDefault()` keeps the dialog open. Before Chrome and Edge 134, Firefox 139 and Safari 18.4, a click outside closes it without this event.

A click outside only closes dialogs with the class `rl-dialog`. All others are left to your application.

```html
<div>
  <button type="button" class="rl-button" data-rl-open="confirm">Delete project</button>
  <dialog class="rl-dialog" id="confirm" aria-labelledby="confirm-title">
    <div class="rl-stack">
      <h2 class="rl-heading" id="confirm-title">Delete this project?</h2>
      <p class="rl-muted">This cannot be undone.</p>
      <div class="rl-row">
        <button type="button" class="rl-button rl-primary" data-rl-close>Delete</button>
        <button type="button" class="rl-button" data-rl-close>Cancel</button>
      </div>
    </div>
  </dialog>
</div>
```

## Short message

**Script.** Also known as a toast. `notify` shows a message at the bottom of the window for three seconds and announces it to screen readers. It creates the element with the class `rl-toast` itself, so there is no markup to add.

```js
import { notify } from '@rimlit/ui';

notify(document.querySelector('.rimlit'), 'Saved');
```

Because the message disappears, use it only for confirmations. Errors, and anything people have to act on, belong in an alert or a dialog.
