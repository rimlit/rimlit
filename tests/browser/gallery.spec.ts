import { existsSync } from 'node:fs';
import { expect, test, type Locator } from '@playwright/test';
import { painted } from '../fixtures/pixels.js';

/** The text colour as red, green and blue, whatever notation the browser reports. */
const textColour = (locator: Locator) => locator.evaluate(element => {
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  canvas.fillStyle = getComputedStyle(element).color;
  canvas.fillRect(0, 0, 1, 1);
  return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3).join(' ');
});

test('every card has its code button at the same place and size', async ({ page }) => {
  await page.goto('/gallery/index.html');
  const icons = await page.locator('.example').evaluateAll(cards => cards.map(card => {
    const [outer, icon] = [card, card.querySelector('.inspect .rl-icon')!].map(element => element.getBoundingClientRect());
    return `${Math.round(outer!.right - icon!.right)} from the edge, ${Math.round(icon!.width)} wide`;
  }));
  expect(icons).toHaveLength(14);
  expect(new Set(icons).size).toBe(1);
});

for (const [width, columns] of [[1300, 3], [900, 2]] as const) {
  test(`the cards fill the grid without a hole (${columns} columns)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/gallery/index.html');
    const rows = await page.locator('.example').evaluateAll(cards => {
      const byTop = new Map<number, number>();
      const single = Math.min(...cards.map(card => card.clientWidth));
      for (const card of cards) {
        const top = Math.round(card.getBoundingClientRect().top);
        byTop.set(top, (byTop.get(top) ?? 0) + Math.round(card.clientWidth / single));
      }
      return [...byTop.values()];
    });
    expect(new Set(rows), rows.join()).toEqual(new Set([columns]));
  });
}

for (const width of [1300, 900, 390]) {
  test(`a card that is alone in its row is only as tall as its content (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/gallery/index.html');
    const spare = await page.locator('.example').evaluateAll(cards => {
      const tops = cards.map(card => Math.round(card.getBoundingClientRect().top));
      return cards.filter((card, index) => card.matches('.wide, .full') && tops.filter(top => top === tops[index]).length === 1).map(card => {
        const height = card.getBoundingClientRect().height;
        (card as HTMLElement).style.minHeight = '0';
        const natural = card.getBoundingClientRect().height;
        (card as HTMLElement).style.minHeight = '';
        return [card.id, Math.round(height - natural)];
      });
    });
    expect(spare.map(([id]) => id)).toContain('navbar');
    expect(spare.filter(([, height]) => height !== 0)).toEqual([]);
  });
}

// Narrow phones, and the narrowest cards with two and with three columns.
for (const width of [340, 680, 1080]) {
  test(`the small buttons and the tiles stay on one line each (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/gallery/index.html');
    // Linux draws the three labels 8 px wider than Windows. Without the tight letter spacing, they are that wide here too.
    await page.addStyleTag({ content: '.gallery .example .rl-small, .gallery .example .rl-well { letter-spacing: 0; }' });
    for (const row of ['#buttons .rl-row:has(> :disabled)', '#dense .rl-grid']) {
      const tops = await page.locator(`${row} > *`).evaluateAll(all => all.map(part => Math.round(part.getBoundingClientRect().top)));
      expect(tops, row).toHaveLength(3);
      expect(new Set(tops).size, row).toBe(1);
    }
  });
}

test('the theme rocker in the header leads back to the device setting', async ({ page }) => {
  await page.goto('/gallery/index.html');
  const rocker = page.locator('.mast').getByRole('group', { name: 'Theme' });
  const dark = rocker.getByRole('button', { name: 'Dark' });
  await dark.click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
  await expect(dark).toHaveAttribute('aria-pressed', 'true');
  await dark.click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'system');
  await expect(dark).toHaveAttribute('aria-pressed', 'false');
  for (const button of await rocker.getByRole('button').all()) await expect(button).toHaveAttribute('title', /Press again to follow the device$/);
});

test('the two theme switches stand side by side, and each changes only its own part of the page', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/gallery/index.html');
  const halves = page.locator('#themes [data-example]');
  await expect(halves).toHaveCount(2);
  const [left, right] = [halves.first(), halves.last()];
  const middle = async (part: Locator) => { const box = (await part.boundingBox())!; return box.y + box.height / 2; };
  expect(await middle(left.locator('.rl-theme'))).toBeCloseTo(await middle(right.locator('.rl-theme-rocker')), 0);

  await left.getByRole('switch', { name: 'Dark mode' }).click();
  await expect(left).toHaveCSS('color-scheme', 'dark');
  await expect(right).toHaveCSS('color-scheme', 'light dark');
  await right.getByRole('button', { name: 'Dark' }).click();
  await expect(right).toHaveCSS('color-scheme', 'dark');
  await right.getByRole('button', { name: 'Dark' }).click();
  await expect(right).toHaveCSS('color-scheme', 'light dark');
  await expect(left).toHaveCSS('color-scheme', 'dark');
  await expect(page.locator('body')).toHaveCSS('color-scheme', 'light dark');

  await page.getByRole('button', { name: 'View code for Theme switches' }).click();
  await expect(page.locator('#sample-code')).toContainText('class="rl-theme"');
  await expect(page.locator('#sample-code')).toContainText('class="rl-theme-rocker"');
});

test('the theme switches follow the Theme tab, although they are regions of their own', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.getByRole('tab', { name: 'Theme' }).click();
  await page.getByLabel('Lake').check();
  await page.locator('#depth').fill('145');
  await page.locator('#round').fill('10');
  const values = (selector: string) => page.locator(selector).evaluate(element =>
    ['--rl-accent', '--rl-depth', '--rl-radius'].map(name => getComputedStyle(element).getPropertyValue(name)));
  expect(await values('#themes [data-example]:first-child')).toEqual(await values('body'));
  expect(await values('#themes [data-example]:last-child')).toEqual(await values('body'));
  expect((await values('body'))[1]).toBe('1.45');
});

test('the navbar example keeps its controls on one line on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 800 });
  await page.goto('/gallery/index.html');
  const [brand, menu] = await Promise.all(['.rl-brand', '.rl-burger'].map(async part => {
    const box = (await page.locator(`#navbar ${part}`).boundingBox())!;
    return box.y + box.height / 2;
  }));
  expect(Math.abs(brand! - menu!)).toBeLessThan(6);
});

for (const width of [1300, 390]) {
  test(`the navbar example marks the link that was chosen, and stays where it is (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/gallery/index.html');
    const nav = page.getByRole('navigation', { name: 'Example navigation' });
    const menu = nav.getByRole('button', { name: 'Navigation menu' });
    const current = nav.locator('[aria-current]');
    await expect(current).toHaveText(['Observations']);
    if (width === 390) await menu.click();
    await nav.getByRole('link', { name: 'Species' }).click();
    await expect(current).toHaveText(['Species']);
    if (width === 390) await expect(menu).toHaveAttribute('aria-expanded', 'false');

    // The button is an action, not a page.
    if (width === 390) await menu.click();
    await nav.getByRole('link', { name: 'New entry' }).click();
    await expect(current).toHaveText(['Species']);
    expect(new URL(page.url()).hash).toBe('');
  });
}

test('the code dialog shows the markup and script of an example', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.getByRole('button', { name: 'View code for Buttons' }).click();
  await expect(page.locator('#sample-code')).toContainText('class="rl-button rl-primary" id="save"');
  await expect(page.locator('#sample-code')).toContainText("Rimlit.notify(document.querySelector('.rimlit'), 'Saved')");
});

test('search filters the components', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.keyboard.press('/');
  await expect(page.getByLabel('Search components')).toBeFocused();
  await page.keyboard.type('accordion');
  await expect(page.locator('.example:visible h2')).toHaveText(['Accordion']);
});

test('the segmented control has a card of its own, and its choices do not disturb each other', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.getByLabel('Search components').fill('segmented');
  await expect(page.locator('.example:visible h2')).toHaveText(['Segmented control']);
  const chosen = () => page.locator('#segments [data-example]').getByRole('radio', { checked: true }).evaluateAll(all => all.map(radio => (radio as HTMLInputElement).value));
  const before = await chosen();
  expect(before).toHaveLength(await page.locator('#segments').getByRole('radiogroup').count());
  await page.locator('#segments').getByText('Night mix').click();
  expect(await chosen()).toEqual(['nightmix', ...before.slice(1)]);
});

test('the theme editor changes the page and its CSS', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.getByRole('tab', { name: 'Theme' }).click();
  await page.getByLabel('Lake').check();
  await expect(page.locator('#theme-code')).toContainText('--rl-accent: light-dark(#226fb3, #489ce9);');
  expect(await page.locator('body').evaluate(body => body.style.getPropertyValue('--rl-accent'))).toBe('light-dark(#226fb3, #489ce9)');
});

test('the Theme tab shows the compact size', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.getByRole('tab', { name: 'Theme' }).click();
  const compact = page.getByRole('switch', { name: 'Compact size' });
  const sample = page.locator('.sample');
  const height = async () => (await sample.getByRole('button', { name: 'Copy theme CSS' }).boundingBox())!.height;
  const code = page.locator('#theme-code');
  const comment = '/* Compact size: add the class rl-compact to the region, or to a part of it. */';
  await expect(sample).not.toHaveClass(/rl-compact/);
  await expect(code).not.toContainText('Compact');

  await compact.press('Space');
  await expect(sample).toHaveClass(/rl-compact/);
  expect(await height()).toBeCloseTo(36, 0);
  expect((await code.textContent())!.endsWith(`}\n${comment}`)).toBe(true);

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(compact).not.toBeChecked();
  await expect(sample).not.toHaveClass(/rl-compact/);
  expect(await height()).toBeCloseTo(46, 0);
  await expect(code).not.toContainText('Compact');
});

test('the theme editor takes a custom colour, with text that stays readable on it', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.getByRole('tab', { name: 'Theme' }).click();
  const custom = page.getByLabel('Custom colour');
  const code = page.locator('#theme-code');
  const button = page.locator('#theme .rl-primary');

  await custom.fill('#123f8a');
  await expect(code).toContainText('--rl-accent: #123f8a;');
  await expect(button).toHaveCSS('background-color', 'rgb(18, 63, 138)');
  await expect.poll(() => textColour(button)).toBe('255 255 255');
  await expect(custom).toHaveCSS('background-color', 'rgb(18, 63, 138)');
  await expect(custom).toHaveCSS('outline-style', /solid|dashed/);
  await expect(page.locator('input[name="accent"]:checked')).toHaveCount(0);

  await custom.fill('#ffe27a');
  await expect(code).toContainText('--rl-accent: #ffe27a;');
  await expect.poll(() => textColour(button)).toBe('40 23 19');
});

test('a custom colour stays available next to the ready-made ones until the theme is reset', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.getByRole('tab', { name: 'Theme' }).click();
  const custom = page.getByLabel('Custom colour');
  const accent = () => page.locator('body').evaluate(body => body.style.getPropertyValue('--rl-accent'));
  // The colour window belongs to the browser. Only the click itself matters here.
  await custom.evaluate(input => input.addEventListener('click', event => event.preventDefault()));

  await page.getByLabel('Lake').check();
  await custom.click();
  expect(await custom.inputValue(), 'the first choice starts from the current colour').toBe('#226fb3');
  await custom.fill('#123f8a');
  await page.getByLabel('Rose').check();
  expect(await accent()).toBe('light-dark(#c2336f, #ea6294)');
  await expect(custom).toHaveCSS('outline-style', 'none');
  await custom.click();
  expect(await accent(), 'a click selects the custom colour again').toBe('#123f8a');

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByLabel('Fern')).toBeChecked();
  await expect(custom).not.toHaveCSS('background-color', 'rgb(18, 63, 138)');
});

test('the form fields show an invalid field with its message', async ({ page }) => {
  await page.goto('/gallery/index.html');
  const field = page.locator('#fields').getByLabel('Code', { exact: true });
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription('Enter all six digits.');
  const red = await page.locator('#fields .rl-error').evaluate(message => getComputedStyle(message).color);
  await expect(field).toHaveCSS('border-top-color', red);
});

test('the accent colours stay recognisable with forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/gallery/index.html');
  await page.getByRole('tab', { name: 'Theme' }).click();
  await expect(page.getByLabel('Lake')).toHaveCSS('background-color', 'rgb(34, 111, 179)');
});

test('the gallery opens without a server', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'One browser is enough to prove that all paths are relative.');
  const problems: string[] = [];
  page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
  await page.goto(new URL('../../gallery/index.html', import.meta.url).href);
  await page.getByRole('tab', { name: 'Theme' }).click();
  await expect(page.locator('#theme')).toBeVisible();
  expect(await painted(page, 'body', 'background-color')).toEqual({ r: 231, g: 229, b: 225 });
  expect(problems).toEqual([]);
});

test('the caption of the status ring matches its state', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.locator('#ring').click();
  await expect(page.locator('#ring')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#ring-caption')).toHaveText('Verified');
  await page.locator('#ring').click();
  await expect(page.locator('#ring-caption')).toHaveText('Tap to verify');
});

test('the code of an example is shown in the dialog that opens', async ({ page }) => {
  await page.goto('/gallery/index.html');
  await page.getByRole('button', { name: 'View code for Buttons' }).click();
  await expect(page.locator('#source')).toBeVisible();
  await expect(page.locator('#sample-code')).toContainText('rl-primary');
});

test('the brand leads back to the start', async ({ page }) => {
  await page.goto('/gallery/index.html');
  const brand = page.locator('.mast').getByRole('link', { name: 'Rimlit' });
  await page.getByLabel('Search components').fill('accordion');
  await page.getByRole('tab', { name: 'Theme' }).click();
  await brand.click();
  await expect(page.getByRole('tab', { name: 'Components' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#library')).toBeVisible();
  await expect(page.getByLabel('Search components')).toHaveValue('');
  await expect(page.locator('.example:visible')).toHaveCount(14);

  // A click by Playwright scrolls to the link first. This one arrives while the page is scrolled down.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await brand.dispatchEvent('click');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('the badge of the brand sinks while it is pressed', async ({ page }) => {
  await page.goto('/gallery/index.html');
  const badge = page.locator('.mast .brand-icon');
  /** For every shadow of the badge, whether it lies inside the edge. */
  const inside = () => badge.evaluate(element =>
    getComputedStyle(element).boxShadow.split(/,(?![^(]*\))/).map(shadow => shadow.includes('inset')));
  expect(await inside(), 'raised at rest').toContain(false);
  await page.locator('.mast .rl-brand').hover();
  await page.mouse.down();
  await expect.poll(inside, 'sunk while pressed').not.toContain(false);
  // The dots lose their shadows and their shading.
  await expect(badge.locator('.logo')).toHaveCSS('filter', 'none');
  await expect(badge.locator('circle').first()).not.toHaveCSS('fill', /url/);
  await page.mouse.up();
  await expect.poll(inside, 'raised again').toContain(false);
});

test('the message of the code field goes and comes back with the error', async ({ page }) => {
  await page.goto('/gallery/index.html');
  const field = page.locator('#code');
  for (const [value, valid] of [['123456', true], ['12345', false], ['001234', true], ['12a456', false], ['1234567', false]] as const) {
    await field.fill(value);
    await expect(field, value).toHaveAttribute('aria-invalid', String(!valid));
    await expect(field, value).toHaveAccessibleDescription(valid ? '' : 'Enter all six digits.');
    await expect(page.locator('#code-error'), value).toBeVisible({ visible: !valid });
  }
  await page.getByRole('button', { name: 'View code for Form fields' }).click();
  await expect(page.locator('#sample-code')).toContainText('value="12"');
  await expect(page.locator('#sample-code')).toContainText("getElementById('code')");
});

test('the footer leads to the source, the package and the guides', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 800 });
  await page.goto('/gallery/index.html');
  const links = page.getByRole('contentinfo').getByRole('link');
  expect(await links.evaluateAll(all => all.map(link => [link.textContent, link.getAttribute('href')]))).toEqual([
    ['GitHub', 'https://github.com/rimlit/rimlit'],
    ['npm', 'https://www.npmjs.com/package/@rimlit/ui'],
    ['Documentation', 'https://github.com/rimlit/rimlit/blob/main/docs/README.md'],
    ['Changelog', 'https://github.com/rimlit/rimlit/blob/main/CHANGELOG.md'],
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'no sideways scrolling').toBeLessThanOrEqual(340);
});

for (const [width, height] of [[1300, 900], [340, 740]] as const) {
  test(`the first screen says what Rimlit is (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/gallery/index.html');
    const text = page.locator('#library .page-title p');
    await expect(text).toContainText('plain CSS');
    const box = (await text.boundingBox())!;
    expect(box.y + box.height).toBeLessThan(height);
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toBe(await text.textContent());
  });
}

test('the start page leads to the guides, without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  await page.goto('/gallery/index.html');
  await page.getByRole('tab', { name: 'Get started' }).click();
  const links = page.getByRole('navigation', { name: 'Documentation' }).getByRole('link');
  await expect(links).toHaveText(['Components', 'Theming', 'Frameworks', 'Accessibility']);
  const box = (await links.last().boundingBox())!;
  expect(box.y + box.height).toBeLessThan(1000);
});

test('every link to a file in the repository has its file', async ({ page }) => {
  await page.goto('/gallery/index.html');
  const paths = await page.locator('a[href*="/blob/main/"]').evaluateAll(all => all.map(link => link.getAttribute('href')!.split('/blob/main/')[1]!));
  expect(paths).toContain('docs/accessibility.md');
  for (const path of paths) expect(existsSync(new URL(`../../${path}`, import.meta.url)), path).toBe(true);
});
