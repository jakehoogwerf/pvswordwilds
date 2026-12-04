// Critical-path smoke tests: if any of these fail, the game is broken for students.
const { test, expect } = require('@playwright/test');
const { openGame, startNewPlayer, screen } = require('./helpers');

test('@boot the title screen loads with no script errors', async ({ page }) => {
  const errors = await openGame(page);
  await expect(page).toHaveTitle('Word Wilds');
  await expect(page.getByRole('button', { name: /▶ Play$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'How to play' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Teacher settings' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('@boot a new player can pick a buddy and reach the world map', async ({ page }) => {
  const errors = await openGame(page);
  await startNewPlayer(page);
  await expect(page.getByRole('button', { name: /Word Book/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Team/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('progress is saved and survives a page reload', async ({ page }) => {
  const errors = await openGame(page);
  await startNewPlayer(page, 'Saver');
  await page.reload();
  await expect(page.getByRole('button', { name: /Wildhaven/ })).toBeVisible();
  await page.getByRole('button', { name: /Continue as Saver/ }).click();   // the title shortcut
  await expect(page.getByRole('button', { name: /Word Book/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the main menus open from the world map', async ({ page }) => {
  const errors = await openGame(page);
  await startNewPlayer(page);
  for (const [button, id] of [[/Word Book/, 'dex'], [/Team/, 'team'], [/Quests/, 'quests'], [/Bag/, 'bag']]) {
    await page.getByRole('button', { name: button }).first().click();
    await expect(screen(page)).toHaveAttribute('data-screen', id);
    await page.locator('#app [data-act="explore"]').first().click();   // the game's own way back
    await expect(screen(page)).toHaveAttribute('data-screen', 'world');
  }
  expect(errors).toEqual([]);
});
