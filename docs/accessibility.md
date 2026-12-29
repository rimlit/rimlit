# Accessibility

## What Rimlit does

- **Native elements** wherever they exist, so browsers and assistive technology already know them.
- **Keyboard:** every control can be reached and used. Tabs follow the usual pattern with arrow keys, Home and End. Escape closes menus and dialogs, and focus returns to the button that opened them.
- **Focus** is always visible. Buttons and other controls get a solid outline in the text colour. The active field gets a fine line in the accent colour with a soft glow, or in the error colour if it is invalid. Rimlit makes that line darker or lighter if necessary, so that it reaches 3:1 with any accent on the default surface colours. With more contrast, and in forced colours, fields also get the solid outline.
- **Reduced motion:** when the device asks for it, transitions and animations stop.
- **More contrast:** when the device asks for it, every control and surface gets a clear edge, and marks that show a state reach at least 3:1. For this, Rimlit makes your accent darker in the light theme and lighter in the dark one, if necessary. This holds for any accent on the default surface colours.
- **Forced colours** (contrast themes in Windows): every control stays visible in the colours the person has chosen.
- **Sizes:** buttons are 46 px high, fields 50 px. In the [compact size](components.md#compact-size), both have 36 px, but only with a mouse or trackpad. On touch screens, controls keep their normal size. Apart from links in a text, nothing that can be clicked takes less than 24 px, counting the free space around it.
- **Right-to-left text:** layouts and moving parts follow the text direction. Only the theme rocker keeps its order, with light on the left.
- **Short messages** are announced to screen readers, also while a dialog is open.

## Known limits

**In the default look, edges are made of shadows and stay below a contrast of 3:1.** Of the six accents in the gallery, Amber also stays below it in the light theme, with 1.6:1 for switches, ticks, sliders and progress. The other five reach at least 3.6:1 there, and all six about 5:1 or more in the dark theme. That is measured in the middle of a mark. The shading in the dark theme lowers it towards the lower edge, for Coral to about 3.3:1.

This means the default look does not meet the WCAG 2.2 criterion 1.4.11 (non-text contrast) everywhere. Text does meet the 4.5:1 of criterion 1.4.3 with the default colours.

**With an accent of your own, white text on it can end a little below 4.5:1**, but not below 4.2:1. This concerns medium colours such as the violet `#8b5cf6`. Dark text on them would reach 4.5:1, but looks heavy, so Rimlit stays with white. If your project has to meet 1.4.3 with such a colour, choose a slightly deeper accent, or set `--rl-on-accent: black`.

If your project has to meet 1.4.11 for everyone, without relying on the device setting:

- With Amber or another bright accent, choose a darker colour for marks in the light theme:

  ```css
  .rimlit { --rl-mark: light-dark(#a86b00, #fbb136); }
  ```

- Give controls an edge. This covers most of them:

  ```css
  .rimlit :is(.rl-button, .rl-burger, .rl-control, .rl-entry, .rl-check, .rl-radio, .rl-switch, .rl-tabs, .rl-segments, .rl-progress, .rl-disc) {
    border: 1px solid var(--rl-muted);
  }
  ```

  Sliders and the moving part of switches need rules of their own. You find all of them in `src/styles/contrast.css`, ready to copy.

## What you need to do

- Use a label for every control, and an `aria-label` for buttons that only show an icon.
- Give each `nav`, `role="tablist"`, `role="radiogroup"` and `dialog` a name with `aria-label` or `aria-labelledby`.
- Connect error messages with `aria-describedby`, and do not rely on colour alone.
- After changing colours, check the contrast again.
- Say near a theme rocker how to go back to the device setting, if many people use your page on a touch screen. Its tooltip does not show there.
- Do not use a short message for anything important. It disappears after three seconds.

## How it is tested

Every change is tested in Chromium, Firefox and WebKit, the engine of Safari. This covers keyboard use, contrast measured on the screen in the special modes, and an automated check with axe for the gallery, the example pages and all examples in [Components](components.md).

Automated checks find only part of all problems. Rimlit has not yet been tested by people who use assistive technology, or audited independently.
