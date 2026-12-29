# 7. Theme rocker

Date: 2026-12-28
Status: accepted 2026-12-28

## Context

Today's theme switch knows two positions, light and dark. Without a choice, a region follows the device. But once somebody has used the switch, there is no way back: only a call of `setTheme(region, 'system')` returns to the device setting.

A third position is harder to show than it sounds, because "system" has no look of its own. It is always light or dark. The switch has to show who decided, the person or the device.

Six ideas were drawn as working sketches, then six variants of the chosen one. The owner chose a rocker with a folded plate and the corners of the checkbox.

## Decision

- **A new component, `rl-theme-rocker`, beside today's `rl-theme`.** The existing switch does not change.
- **It works like a real light switch.** Press the sun or the moon and it tips to that side. Press the same side again and it springs back level: nobody is holding it, so the device decides.
- **The plate is folded.** Two flat halves meet in a hard crease. The pressed half lies flat in the frame, the other one stands up. Level, both stand up a little.
- **The corners have the proportions of the checkbox.** The round buttons and tabs are near enough that tight corners look foreign next to them.
- **The icon shows who decided.** Filled and in the accent colour, it was the person. When the rocker is level, the icon of the theme the device picked is stronger, and the other one is paler.
- **A tooltip explains the second press.** It is a `title` in the markup, so a project can write it in any language, and Rimlit still has no text of its own.

```html
<div class="rl-theme-rocker" role="group" aria-label="Theme">
  <button type="button" data-rl-theme="light" aria-pressed="false" aria-label="Light" title="Light. Press again to follow the device">
    <svg class="rl-icon rl-fill">…</svg>
  </button>
  <button type="button" data-rl-theme="dark" aria-pressed="false" aria-label="Dark" title="Dark. Press again to follow the device">
    <svg class="rl-icon rl-fill">…</svg>
  </button>
</div>
```

### Behaviour

| Before | Press the sun | Press the moon |
| --- | --- | --- |
| Level, follows the device | `light` | `dark` |
| `light` | `system` | `dark` |
| `dark` | `light` | `system` |

- **`data-rl-theme` gets two values.** With `light` or `dark`, a button chooses that theme, or `system` if it is chosen already. With any other value, or none, it stays the two-way switch of today. React writes `true` there.
- **A button is pressed when its region has this theme in its own `data-theme`.** So a region that only takes the theme around it shows a level rocker.
- **The event stays the same.** `rl-themechange` reports `light`, `dark` or `system`, and the example that remembers the choice works without a change.
- **The rocker follows from outside,** as the switch does: `setTheme`, a changed `data-theme`, and a change of the device. A page that loads with a chosen theme shows it at once, without a movement.
- **Without the script** it stays level and shows the theme of the device. CSS alone does this, with `light-dark()`.

### Values

| | Normal | Compact |
| --- | --- | --- |
| Size | 88 × 40 | 70 × 32 |
| Each half | 44 × 40 | 35 × 32 |
| Corner of the frame | 13 | 11 |

- On touch screens it keeps its normal size, like all controls.
- `--rl-depth` changes its shadows. The crease and the tilt stay, because they show the state.
- The paler icon keeps a contrast of 3:1. It becomes a little stronger than in the sketches, where it had 2.4:1 in the light theme.
- The sun is always on the left, also in right-to-left text. The light does not move either, and a mirrored fold would need shading of its own.
- With reduced motion, it changes its position at once.
- With more contrast and in forced colours, the frame, the crease and the pressed half get lines.

### Where it shows

- **The header of the gallery** gets the rocker instead of the switch, so visitors can go back to the device setting.
- **One card of the gallery compares the two controls.** Each half is a region of its own, so trying one changes neither the other nor the page.
- **Today's switch stays** in the Theme tab and in Fieldbook. The navbar example has no control for the theme: it changed the whole gallery, and the header already has the rocker.

## Not included

- A rocker for other choices, such as on and off or two units. The [segmented control](../components.md#segmented-control) is for those.
- A word next to it that names the theme.
- Storing the choice. Rimlit still stores nothing.

## How we know that it works

- Tests in three engines cover every row of the table above, with the mouse and with the keyboard, on a light and on a dark device.
- Tests cover a nested region, a change from outside, the first moment after loading, and both kinds of switch in one region.
- The existing tests of the switch pass unchanged. Existing screenshots only change where a rocker was added.
- New screenshots show all states in both themes and both sizes, with depth `.35` and `1.45`, with more contrast and in forced colours. The owner looks at them before the work is merged.
- The owner looked at it on an iPhone and an Android phone on 2026-12-28. The shape was right. While the theme changed, the edges lit up for a moment, above all the crease. There were two reasons. The lines were half transparent, which was enough to fix on the iPhone. On the Pixel, Chrome also faded the plates before their lines. Tests now measure both, the second one while the page is blocked, because a fast computer hides it. After that, the owner found it right on both phones. The test version of WebKit for Windows leaves out the perspective, which moves the outer edges by about one pixel. Zoom has no influence on this, and the iPhone does not do it.

## Alternatives

- **Three stops:** today's switch with a place for "system" in the middle. The clearest one at first sight, but 112 px wide and the least characteristic.
- **Pull-out:** the three stops folded into one disc. The smallest, but every change takes two presses.
- **Rim light:** one round button, lit fully, half or only at the rim. Closest to the name, but the drawing has to be learned, and it goes through the settings one by one.
- **Auto key:** a key beside today's switch that stays down while the device decides. Two controls for one setting, and 126 px wide.
- **Let go:** today's switch, where the disc sinks when the device decides. The difference is too quiet.
- **A rocker with a smooth plate or a full pill:** looked too round.
- **The name `rl-rocker`:** shorter, but it does not say that it is for the theme.
- **Replacing today's switch:** pages that use it would change without having chosen to.

## Consequences

- Rimlit has two controls for the theme. The documentation has to say when to use which: the switch where light and dark are enough, the rocker where people should be able to go back to the device setting.
- In the light theme, the pressed half lies in shadow and the other one is brighter, as on a real rocker. The filled icon in the accent colour, the position and `aria-pressed` say which one is on. A thin icon was not enough: next to today's switch, whose bright disc is the chosen one, the wrong half looked selected.
- Touch screens show no tooltip. There, the way back has to be discovered, or explained by the page.
- The lines on the plate are mixed from its colour and fade as fast as it does. Half transparent white lights up on the grey between the two themes. Cards and buttons did that too. They needed [another solution](../architecture.md#while-the-theme-changes), because projects colour them.
- The plates, the frame and the lines are all shadows, and no background colour is animated. Chrome fades background colours on a thread of their own, so a plate could be dark while its lines were still white. A project that wants another colour for the plate sets `--rl-high`, not `background`.
- `data-rl-theme="light"` and `"dark"` were never documented. A page that used one of them anyway gets the new behaviour.
