import { expect, test, type Page } from '@playwright/test';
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

test.describe('a click on the backdrop', () => {
  const show = async (page: Page, attributes: string, veto = false) => {
    await mount(page, `<dialog ${attributes} aria-label="Draft">Draft</dialog>`);
    await page.locator('dialog').evaluate((dialog: HTMLDialogElement, stop) => {
      dialog.addEventListener('cancel', event => {
        dialog.dataset.asked = String(Number(dialog.dataset.asked ?? 0) + 1);
        if (stop) event.preventDefault();
      });
      dialog.showModal();
    }, veto);
    await page.mouse.click(5, 5);
    await page.evaluate(() => new Promise(requestAnimationFrame));
  };

  for (const [name, attributes] of [
    ['a dialog that is not from Rimlit', ''],
    ['closedby="none"', 'class="rl-dialog" closedby="none"'],
    ['closedby="closerequest"', 'class="rl-dialog" closedby="closerequest"'],
  ] as const) {
    test(`leaves ${name} open`, async ({ page }) => {
      await show(page, attributes);
      await expect(page.locator('dialog')).toBeVisible();
    });
  }

  test('asks the application first, as Escape does', async ({ page }) => {
    await show(page, 'class="rl-dialog"', true);
    await expect(page.locator('dialog')).toBeVisible();
    await expect(page.locator('dialog')).toHaveAttribute('data-asked', '1');
  });

  test('asks once when it closes the dialog', async ({ page }) => {
    await show(page, 'class="rl-dialog"');
    await expect(page.locator('dialog')).toBeHidden();
    await expect(page.locator('dialog')).toHaveAttribute('data-asked', '1');
  });
});
