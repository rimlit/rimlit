# 6. Compact size

Date: 2026-12-24
Status: accepted 2026-12-24

## Context

Rimlit is made for tools and data applications first ([decision record 5](0005-scope-and-browsers.md)), but everything in it is large and raised. The example Fieldbook shows 6 entries on a screen of 1440 × 900 before scrolling, because every row is a raised button.

Controls also differ in height: a button has 46 px, a field 50 px, a row of tabs 49 px and an `rl-entry` 64 px. Next to each other in a toolbar, this looks uneven.

Three versions of the same records page were compared with today's size, in both themes and on a phone. With flat rows, today's size showed 8 rows, and the versions 12, 15 and 20. The version with 15 was chosen.

## Decision

- **There are two sizes, normal and compact.** Normal stays the default and does not change by a pixel.
- **The class `rl-compact` switches it on,** for a whole region or for one part of it, such as a card. Everything inside follows. A region inside another one takes the size around it, as it does with the theme.
- **All controls that stand next to each other have the same height, 36 px.**
- **`rl-small` stays one step below a normal button** in both sizes. It marks a single button as less important. The compact size is for an area.
- **The label of an `rl-entry` stands in front of the value,** with the same markup. It takes half of the width at most, and a longer one wraps. With a `textarea` it stays above.
- **On touch screens, controls stay as they are in the normal size.** Spacing, headings, other text, rows, and the padding and corners of cards get tighter. Shadows stay at full strength everywhere, because they belong to the size of the controls. This follows `pointer: coarse`, as the dropdown does, so a laptop with a mouse or trackpad is compact even if its screen can be touched.
- **What a project has set still counts.** Compact multiplies `--rl-depth`, `--rl-radius` and `--rl-gap` instead of replacing them. A project with half the depth also gets half the depth in the compact size. The optional properties `--rl-padding`, `--rl-col` and `--rl-size` are set for a single element on purpose, so they are taken as they are.
- **Controls can be felt, information stays quiet.** This becomes part of principle 2 of the [design principles](../design-principles.md): table rows are level.

### Values

In pixels, at the default font size of the browser. The styles use `rem`.

| | Normal | Compact |
| --- | --- | --- |
| Button, burger | 46 | 36 |
| Button with `rl-small` | 38 | 30 |
| Field | 50 | 36 |
| `rl-entry` | 64 | 36 |
| Tabs, the whole row | 49 | 36 |
| Checkbox, radio button | 25 | 20 |
| Theme switch | 76 × 40 | 60 × 32 |
| Avatar | 48 | 36 |
| Text, also in fields | 16 | 14 |
| Text of buttons, tabs, links in a navbar, choices and alerts | 15 | 14 |
| Text of `rl-muted`, `rl-small`, errors and the label of an `rl-field` | 14 to 15 | 13 |
| Text in a badge | 13 | 12 |
| `rl-heading` | 22 | 18 |
| `rl-title` | 32 to 48 | 26 |
| Padding of a card or dialog | 22 to 32 | 18 |
| Space in stacks, rows and grids | `--rl-gap`, 18 | two thirds of it, 12 |
| Corners of cards, dialogs, wells and text areas | `--rl-radius`, 32 | 69 % of it, 22 |
| Shadows | `--rl-depth` | 70 % of it, on touch screens all of it |
| Table row, for the next step | open | 40 |

Letters stand a little further apart than in the normal size, because small text needs it. The bevel stays 1 px. The lines of a tick are never thinner than 2 px: browsers round lines down, and 1.9 px became 1 px.

The other components follow in proportion: switch, slider, progress bar, file and colour field, open dropdown, alert, accordion, well, navbar. The status ring has a size of its own and the short message is not part of the page, so both keep their size.

Apart from links in a text, nothing that can be clicked is smaller than 24 px, counting the free space around it.

### Where it shows

- **Fieldbook** switches to the compact size. Its raised rows stay until the table replaces them, so that nothing is built twice.
- **The gallery** gets a switch for it in the Theme tab. It changes the sample next to it.

## Not included

- Table, pagination and status badges. The mockups only hinted at them, and they are the next steps on the [roadmap](../roadmap.md).
- A class that goes back to normal inside a compact area. Put the class on the parts that need it instead.
- A third size, or a slider.

## How we know that it works

- The existing screenshots do not change, except for the Theme tab of the gallery.
- New screenshots show all states in the compact size, in both themes. The owner looks at them before the work is merged, because the mockups did not show every component.
- Tests check in three engines: controls of a toolbar have the same height, a compact card in a normal page gets the weaker shadows, controls stay large on touch screens, and the settings of a project still count.
- A test fills Fieldbook with 500 entries. On a phone nothing sticks out sideways and controls have their normal size. With the keyboard alone, an entry can be added and opened.

With 500 raised rows, the last entry is still 500 presses of the Tab key away. The table and the page numbers solve that, not the compact size.

## Alternatives

- **Closest to today:** 40 px, with the label of an `rl-entry` above the value. Only 12 rows, and the toolbar stays uneven.
- **As dense as possible:** controls of 30 px, 20 rows. With 13 px for all text, it is hard to read for long, and fields lose their depth in the dark theme.
- **Button 34 and field 36 px,** as an outside review suggested. Side by side, the difference looks like a mistake.
- **An attribute such as `data-size="compact"`:** it could take more sizes and go back to normal. But it would be a second way to choose a variant, next to `rl-quiet` and `rl-small`.
- **Compact controls on touch screens as well:** 36 px is too small for a finger. 44 px is recommended.

## Consequences

Fixed heights in the component styles become internal properties. The shadows have to be calculated on every element with `rl-compact`, not only on the region. Today, `--rl-depth` on a part inside a region does not change its shadows.

In a compact `rl-entry`, long values have less room, and values below each other start at different points. For long values, an `rl-field` with a label above is the better choice.

Every new component needs both sizes from now on. This becomes a step in the [conventions](../conventions.md#adding-a-component) and a question in [Checking a design](../design-principles.md#checking-a-design). The compact screenshots use the same list of states as the normal ones, so a new component appears in both.
