import { ICON } from './mount.js';

/** A theme rocker that the script leaves alone, so that all of its positions can be shown in one region. */
export const rocker = (pressed: 'light' | 'dark' | null, attributes = '') => `<div class="rl-theme-rocker" role="group" aria-label="Theme" ${attributes}>
  <button aria-pressed="${pressed === 'light'}" aria-label="Light">${ICON}</button><button aria-pressed="${pressed === 'dark'}" aria-label="Dark">${ICON}</button></div>`;

/** A segmented control. `chosen` is the index of an option, or null for none. */
const segments = (labels: string[], chosen: number | null, name: string, attributes = '') => `<div class="rl-segments" role="radiogroup" aria-label="Choice" ${attributes}>
  ${labels.map((label, index) => `<label><input type="radio" name="${name}" ${index === chosen ? 'checked' : ''} ${label === 'Off' ? 'disabled' : ''}> ${label}</label>`).join('')}</div>`;

/** Every component in the states that matter for its appearance. Must fit into SHEET in tests/visual. */
export const STATES = `
<div class="rl-stack">
  <div class="rl-row">
    <button class="rl-button rl-primary">Primary</button>
    <button class="rl-button">Neutral</button>
    <button class="rl-button rl-quiet">Quiet</button>
    <button class="rl-button rl-small">Small</button>
    <button class="rl-button rl-square" aria-label="Off" aria-pressed="false">${ICON}</button>
    <button class="rl-button rl-square" aria-label="On" aria-pressed="true">${ICON}</button>
    <button class="rl-button rl-primary" aria-pressed="true">Pressed</button>
  </div>
  <div class="rl-row">
    <button class="rl-button rl-primary" disabled>Primary</button>
    <button class="rl-button" disabled>Neutral</button>
    <button class="rl-button rl-quiet" disabled>Quiet</button>
    <a class="rl-button" role="link" aria-disabled="true">Link</a>
    <button class="rl-theme" data-rl-theme aria-label="Dark mode">${ICON}${ICON}</button>
    ${rocker('light')}${rocker(null)}${rocker('dark')}
  </div>
  <div class="rl-row">
    <label class="rl-choice"><input type="checkbox" class="rl-check"> Off</label>
    <label class="rl-choice"><input type="checkbox" class="rl-check" checked> On</label>
    <label class="rl-choice"><input type="checkbox" class="rl-check" data-mixed> Mixed</label>
    <label class="rl-choice"><input type="radio" class="rl-radio" name="r"> Off</label>
    <label class="rl-choice"><input type="radio" class="rl-radio" name="r" checked> On</label>
    <label class="rl-choice"><input type="checkbox" class="rl-switch" role="switch"> Off</label>
    <label class="rl-choice"><input type="checkbox" class="rl-switch" role="switch" checked> On</label>
    <label class="rl-choice"><input type="checkbox" class="rl-switch" role="switch" checked disabled> Disabled</label>
  </div>
  <div class="rl-grid">
    <label class="rl-field"><span>Text</span><input class="rl-control" value="Some text"></label>
    <label class="rl-field"><span>Invalid</span><input class="rl-control" aria-invalid="true" value="x"><span class="rl-error">Enter a longer name.</span></label>
    <label class="rl-field"><span>Dropdown</span><select class="rl-control"><option>Option one</option></select></label>
    <label class="rl-field"><span>Disabled</span><input class="rl-control" disabled value="Locked"></label>
    <label class="rl-field"><span>File</span><input class="rl-control" type="file"></label>
    <label class="rl-field"><span>Colour</span><input class="rl-control" type="color" value="#7043c3"></label>
    <label class="rl-entry">${ICON}<span>Email</span><input value="Example"></label>
    <label class="rl-entry">${ICON}<span>Role</span><select><option>Example</option></select></label>
    <label class="rl-entry"><span>No icon</span><input value="Example"></label>
    <label class="rl-entry">${ICON}<span>Notes</span><textarea rows="2">Example</textarea></label>
    <label class="rl-entry">${ICON}<span>File</span><input type="file"></label>
    <label class="rl-entry">${ICON}<span>Colour</span><input type="color" value="#7043c3"></label>
  </div>
  <div class="rl-grid">
    <label class="rl-field"><span>Range</span><input class="rl-range" type="range" value="60"></label>
    <label class="rl-field"><span>Progress</span><progress class="rl-progress" value="40" max="100"></progress></label>
    <label class="rl-field"><span>Working</span><progress class="rl-progress"></progress></label>
    <label class="rl-field"><span>Disabled</span><input class="rl-range" type="range" value="60" disabled></label>
  </div>
  <div class="rl-row">
    <div class="rl-tabs" role="tablist" aria-label="Tabs">
      <button role="tab" aria-selected="true">One</button><button role="tab" aria-selected="false">Two</button><button role="tab" aria-selected="false" disabled>Off</button>
    </div>
    <span class="rl-badge">Badge</span><span class="rl-avatar">AM</span>
    <button class="rl-disc" style="--rl-size: 6rem" aria-label="Status" aria-pressed="false">
      <svg class="rl-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" pathLength="100"/></svg>${ICON}
    </button>
  </div>
  <div class="rl-tabs" role="tablist" aria-label="Many tabs" style="width: 300px">
    <button role="tab" aria-selected="true">Profile</button><button role="tab" aria-selected="false">Notifications</button><button role="tab" aria-selected="false">Security</button>
  </div>
  <nav class="rl-nav" aria-label="Main"><span class="rl-brand">Brand</span>
    <div class="rl-links"><a href="#a" aria-current="page">Current</a><a href="#b">Link</a><a class="rl-button rl-primary rl-small" href="#c">Button</a></div></nav>
  <div class="rl-alert">${ICON}<span>Alert text with a <a class="rl-link" href="#d">link</a></span></div>
  <div class="rl-well">Well</div>
  <details class="rl-details" open><summary>Summary</summary><p class="rl-muted">Details with a <a class="rl-link" href="#e">link</a></p></details>
  <div class="rl-row">
    ${segments(['°C', '°F'], 0, 's1')}${segments(['Day', 'Week', 'Off'], 1, 's2')}${segments(['None', 'Yet'], null, 's3')}
    <fieldset disabled style="margin: 0; padding: 0; border: 0">${segments(['All', 'Pale'], 1, 's4')}</fieldset>
  </div>
  ${segments(['Today', 'This week', 'Last month', 'Whole year'], 2, 's5', 'style="width: 300px"')}
</div>
<script>for (const box of document.querySelectorAll('[data-mixed]')) box.indeterminate = true;</script>`;
