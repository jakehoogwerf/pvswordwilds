const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const game = pathToFileURL(resolve(__dirname, '../../index.html')).href;

const action = (page, name) => page.locator('[data-act="' + name + '"]');
const city = page => page.locator('#metro');
const readProfile = page => page.evaluate(() => store.get(PKEY('save'), null));

async function openMap(page) {
  await action(page, 'pickProfile').click();
  await page.locator('.tmenu [data-act="townmap"]').click();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'map');
}

async function setOverride(page, enabled) {
  await action(page, 'settings').click();
  await page.getByLabel('Allow early travel to Metropolis').setChecked(enabled);
  await action(page, 'saveSettings').click();
  await expect(page.locator('#saved')).toHaveText('Saved.');
  await page.reload();
}

// Seed a pre-profiles save. A normal reload exercises legacy migration, teacher
// settings, profile selection and the school map without calling any screen helpers.
async function seed(page, graduated) {
  await page.route('https://**', route => route.abort());
  await page.goto(game);
  await page.evaluate(done => {
    store.set('save', {
      name: 'Alex', buddy: 'letterpup', starter: 'letterpup',
      party: ['letterpup'], seen: { letterpup: true }, caught: 1, coins: 417,
      team: { letterpup: { n: 1, xp: 30, exp: expForLv(100), shiny: true } },
      chapters: done ? { u5: true, u6: true } : { u5: true },
    });
  }, graduated);
  await page.reload();
}

test('Early travel follows the saved teacher override and never grants graduation', async ({ page }) => {
  await seed(page, false);
  await openMap(page);
  await expect(action(page, 'metro')).toHaveCount(0);
  expect((await readProfile(page)).metro).toBeUndefined();

  await page.reload();
  await setOverride(page, true);
  await openMap(page);
  await action(page, 'metro').click();
  await city(page).getByRole('button', { name: /Pennypig/ }).click();
  await expect(city(page)).toContainText('$50.00');
  await city(page).getByRole('button', { name: /Return/ }).click();
  await expect(city(page)).toHaveCount(0);
  await action(page, 'explore').first().click();
  await expect(page.locator('canvas#world')).toBeVisible();

  await page.reload();
  await setOverride(page, false);
  await openMap(page);
  await expect(action(page, 'metro')).toHaveCount(0);
  const after = await readProfile(page);
  expect(after.chapters.u6).toBeFalsy();
  expect(after.metro.lead).toBe(0);
});

test('Graduate can revisit Metropolis and keep school progress across player switches', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await seed(page, true);
  await openMap(page);
  const before = await readProfile(page);
  await action(page, 'metro').click();
  await city(page).getByRole('button', { name: /Centipent/ }).click();
  await page.keyboard.press('Escape');
  await expect(city(page)).toHaveCount(0);
  const after = await readProfile(page);
  expect(after.metro.lead).toBe(3);
  expect(after.metro.cash).toBe(5000);
  for (const key of ['team', 'party', 'starter', 'buddy', 'coins', 'chapters']) {
    expect(after[key]).toEqual(before[key]);
  }

  await page.evaluate(() => {
    const other = { id: 'other', name: 'Lee', colour: 'blue' };
    setProfiles(profiles().concat(other));
    const copy = store.get(PKEY('save'), null);
    delete copy.metro;
    copy.name = other.name;
    store.set('save:other', copy);
  });
  await page.reload();
  await action(page, 'play').click();
  await page.getByRole('button', { name: /Lee/ }).click();
  await page.locator('.tmenu [data-act="townmap"]').click();
  await action(page, 'metro').click();
  await city(page).getByRole('button', { name: /Buckaroo/ }).click();
  expect((await readProfile(page)).metro.lead).toBe(6);

  await page.reload();
  await action(page, 'play').click();
  await page.getByRole('button', { name: /Alex/ }).click();
  await page.locator('.tmenu [data-act="townmap"]').click();
  await action(page, 'metro').click();
  await expect(city(page)).toContainText('Penny Lane');
  expect((await readProfile(page)).metro.lead).toBe(3);
  expect(errors).toEqual([]);
});
