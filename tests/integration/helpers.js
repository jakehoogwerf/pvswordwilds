// Shared helpers for the Word Wilds browser tests.
const path = require('path');
const { expect } = require('@playwright/test');

const GAME_URL = 'file://' + path.resolve(__dirname, '../../index.html');

// Opens the game with a clean save. Fonts and the Supabase script come from
// CDNs; they are blocked so the tests never depend on the network and never
// touch the real online database.
async function openGame(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net|supabase\.co/, r => r.abort());
  await page.goto(GAME_URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'title');
  return errors;
}

const screen = page => page.locator('#app');

// Clicks through story dialogue ("Next ▸" … "OK!") until it closes.
async function finishDialogue(page) {
  const step = page.getByRole('button', { name: /^(Next ▸|OK!)$/ });
  for (let i = 0; i < 30; i++) {
    try { await step.first().waitFor({ state: 'visible', timeout: 2500 }); } catch { return; }
    await step.first().click();
  }
}

// Title → New player → name → intro → first buddy → the world map.
async function startNewPlayer(page, name = 'Tester') {
  await page.getByRole('button', { name: /Play/ }).click();
  await expect(screen(page)).toHaveAttribute('data-screen', 'profiles');
  await page.getByRole('button', { name: /New player/ }).click();
  await expect(screen(page)).toHaveAttribute('data-screen', 'newprofile');
  await page.locator('#app input').first().fill(name);
  await page.getByRole('button', { name: 'Let’s go!' }).click();
  await finishDialogue(page);
  await expect(screen(page)).toHaveAttribute('data-screen', 'starters');
  await page.locator('#app button').first().click();          // the first starter buddy
  await page.getByRole('button', { name: 'Let’s go!' }).click();
  await finishDialogue(page);
  await expect(screen(page)).toHaveAttribute('data-screen', 'world');
}

module.exports = { openGame, startNewPlayer, finishDialogue, screen };
