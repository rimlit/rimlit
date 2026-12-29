# 5. Scope, script and browsers

Date: 2026-12-23
Status: accepted 2026-12-23

## Context

Rimlit 0.1.0 covers forms and single controls. The next components need a direction: which applications they are for, how much the script may do, and which browsers they have to work in. The names and the browsers are easiest to change before the first release.

## Decision

- **Tools and data applications come first:** internal tools, admin pages, dashboards, record keeping. When two components compete, the one that these need wins. The [roadmap](../roadmap.md) has the order.
- **Native first, with small helpers.** The application owns its data: it sorts, filters and loads pages. Rimlit gives the look and the behaviour that the browser lacks, such as sort buttons, row selection and arrow keys in a menu.
- **Date fields keep the calendar of the browser.** On 2026-12-23 no browser engine lets a stylesheet change it. A date range is two linked fields.
- **Browsers from July 2024 onwards:** Chrome and Edge 127, Firefox 128, Safari 17.5. Menus and popovers use the `popover` attribute, which needs Firefox 125. The colours that follow from the accent need Chrome 127 and Firefox 128.
- **People on current devices come first,** above all in Switzerland and the rest of Europe. Right-to-left text, the contrast modes and older browsers keep working as they do, but new work on them has to be worth it: we compare the effort with what these people would lose.
- **The browser versions may change.** If an old version causes substantial work, we raise the minimum instead of working around it. Before 1.0.0 any new 0.x version can do that, with a note in the changelog. Older Apple devices are the group to think of, because they cannot be updated: Safari 18 as the minimum would leave out some iPads and Macs, and Safari 26 also older iPhones.
- **We say how well each version is tested** (added on 2026-12-29). The current engines run with every change, and the oldest versions by hand [before a release](../releasing.md#try-the-oldest-browsers). For Safari there is only a similar test version of its engine. A higher minimum would not change that, so the README says it openly instead, together with the known differences.
- **Placing a popover next to its button is an extra.** It needs CSS anchor positioning (Chrome and Edge 129, Firefox 147, Safari 26). Elsewhere a popover opens in the middle of the window, which is what browsers do by themselves. There is no script for it.
- **The button that opens the links of a navbar is called burger,** in its class and its attribute. "Menu" stays free for a menu of actions.

## Alternatives

- **A calendar of our own:** the same look everywhere, but the most expensive single component: keyboard, screen readers, languages, first day of the week, smallest and largest date.
- **Components that sort, filter and page by themselves:** convenient without a framework, but they compete with React or Vue for the data.
- **Only browsers from 2026:** slightly less code. In November 2026 about 12 % of worldwide use had no anchor positioning, and older iPhones cannot be updated.
- **Chrome 123 and Firefox 121, as before:** this promise was never kept. Tried on old versions, Chromium 123 and 124 closed the page with an error as soon as a colour was derived from a `light-dark()` value, and Chromium 125 and Firefox 128 showed wrong colours. Registered colours solve it from Chrome 127 and Firefox 128. Both browsers update themselves, so few people are affected.

## Consequences

The searchable select and the multi-select on the roadmap need a list of their own, which [decision record 3](0003-dropdown-and-active-field.md) avoided for the simple dropdown. They get their own decision record before they are built.
