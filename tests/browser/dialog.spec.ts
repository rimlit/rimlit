import { expect, test } from '@playwright/test';
import { mount } from '../fixtures/mount.js';

const DIALOG = `
  <button type="button" class="rl-button" data-rl-open="about">Open</button>
  <dialog class="rl-dialog" id="about" aria-label="About">
    <input class="rl-control" aria-label="Name" value="Some text to select">
    <button type="button" class="rl-button" data-rl-close>Done</button>
  </dialog>`;

test('opens as a modal dialog and closes with its button', async ({ page }) => {
  await mount(page, DIALOG);
  await page.getByRole('button', { name: 'Open' }).click();
  expect(await page.locator('#about').evaluate(dialog => dialog.matches(':modal'))).toBe(true);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('#about')).toBeHidden();
});

test('a click on the backdrop closes the dialog', async ({ page }) => {
  await mount(page, DIALOG);
  await page.getByRole('button', { name: 'Open' }).click();
  await page.mouse.click(5, 5);
  await expect(page.locator('#about')).toBeHidden();
});

test('a button cannot open a dialog of another region', async ({ page }) => {
  await mount(page, `<section class="rimlit"><button type="button" data-rl-open="about">Inner</button></section>${DIALOG}`);
  await page.getByRole('button', { name: 'Inner' }).click();
  await expect(page.locator('#about')).toBeHidden();
});

test.describe('pressing on one side of the edge and releasing on the other', () => {
  test.beforeEach(async ({ page }) => {
    await mount(page, DIALOG);
    await page.getByRole('button', { name: 'Open' }).click();
  });

  test('selecting text and releasing outside keeps the dialog open', async ({ page }) => {
    const box = (await page.getByLabel('Name').boundingBox())!;
    await page.mouse.move(box.x + 60, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(5, box.y + 20, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator('#about')).toBeVisible();
  });

  test('pressing outside and releasing inside keeps the dialog open', async ({ page }) => {
    const box = (await page.locator('#about').boundingBox())!;
    await page.mouse.move(5, 5);
    await page.mouse.down();
    await page.mouse.move(box.x + 10, box.y + 10, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator('#about')).toBeVisible();
  });
});
