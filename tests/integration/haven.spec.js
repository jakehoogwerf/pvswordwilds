// Wildhaven (Word Wilds 4): the 3D island expansion in haven.html.
const { test, expect } = require('@playwright/test');
const { startNewPlayer, serveSite, SITE } = require('./helpers');

test.describe.configure({ timeout: 120_000 });

async function newPlayerThenHaven(page) {
  const errors = await serveSite(page);
  await page.goto(SITE + 'index.html');
  await startNewPlayer(page, 'Ava');
  await page.goto(SITE + 'haven.html');
  await page.waitForFunction(() => window.__haven, null, { timeout: 60_000 });
  return errors;
}
// Tells the island's questions to use one the test knows the answer to.
async function knownQuestions(page) {
  await page.evaluate(() => {
    window.__haven.B.question = () => ({ id: 'test', cat: 'spelling', q: 'Which is spelt correctly?', a: 'because', w: ['becuase', 'becos'], why: 'Test question.', stars: 1 });
    window.__haven.B.record = () => null;
  });
}
async function answerUntilDone(page) {
  for (let i = 0; i < 8; i++) {
    await page.locator('#modal .ans', { hasText: /^1?because$|because/ }).filter({ hasNotText: 'becuase' }).first().click();
    const next = page.locator('#modal .btn.next');
    await next.first().waitFor({ timeout: 5000 });
    const label = await next.first().innerText();
    if (/Yay|OK/.test(label)) return label;
    await next.first().click();
  }
  return null;
}

test('without a player, Wildhaven sends you to Word Wilds first', async ({ page }) => {
  const errors = await serveSite(page);
  await page.goto(SITE + 'haven.html');
  await expect(page.locator('#bootMsg')).toContainText('choose your player', { timeout: 60_000 });
  await expect(page.getByRole('link', { name: 'Go to Word Wilds' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('@boot the island loads for a player, with the intro and the tool tray', async ({ page }) => {
  const errors = await newPlayerThenHaven(page);
  await expect(page.locator('#modal h2')).toContainText('Welcome to Wildhaven, Ava!');
  for (let i = 0; i < 3; i++) await page.locator('#modal .btn.next').click();
  await expect(page.locator('#modal')).toBeHidden();
  await expect(page.locator('#tray .tool')).toHaveCount(11);
  await expect(page.locator('#tray .tool[data-tool="bloom"]')).toHaveClass(/on/);
  await expect(page.locator('#zoneName')).toHaveText('Sunny Meadow');
  await expect(page.locator('#sparkN')).toHaveText('8');
  expect(errors).toEqual([]);
});

test('answering at the Spark Well earns sparks', async ({ page }) => {
  await newPlayerThenHaven(page);
  for (let i = 0; i < 3; i++) await page.locator('#modal .btn.next').click();
  await knownQuestions(page);
  await page.getByRole('button', { name: /Get sparks/ }).click();
  await page.locator('#modal .ans', { hasText: 'because' }).filter({ hasNotText: 'becuase' }).click();
  await expect(page.locator('#modal .fb.ok')).toBeVisible();
  await expect(page.locator('#sparkN')).toHaveText('11');
});

test('a flower bed brings a visitor, who moves in and joins the Word Book', async ({ page }) => {
  const errors = await newPlayerThenHaven(page);
  for (let i = 0; i < 3; i++) await page.locator('#modal .btn.next').click();
  await knownQuestions(page);
  const made = await page.evaluate(async () => {
    const H = window.__haven, st = H.st, idx = (x, z) => z * 44 + x; st.sparks = 40;
    for (const [x, z] of [[22, 30], [25, 30]]) await H.act(idx(x, z));          // Bloom grey ground green
    for (const [x, z] of [[24, 29], [25, 29], [24, 30], [25, 31]]) await H.act(idx(x, z)); // then grow flowers
    return st.habitats.map(h => h.id);
  });
  expect(made).toContain('flowerbed');
  await page.evaluate(() => { const st = window.__haven.st; const k = st.habitats.findIndex(h => h.sight); window.__haven.world.opts.onTap({ kind: 'sighting', key: k }); });
  await expect(page.locator('#modal h2')).toContainText('Who’s that?', { timeout: 15_000 });
  await page.locator('#modal .btn.next').click();
  const end = await answerUntilDone(page);
  expect(end).toMatch(/Yay/);
  await expect(page.locator('#modal h2')).toContainText('moved in!');
  const { resident, dex } = await page.evaluate(() => {
    const st = window.__haven.st, id = Object.keys(st.residents)[0];
    const pid = localStorage.getItem('wordwilds:activeProfile').replace(/"/g, '');
    const save = JSON.parse(localStorage.getItem('wordwilds:save:' + pid));
    return { resident: id, dex: Object.keys(save.dex || {}) };
  });
  expect(resident).toBeTruthy();
  expect(dex).toContain(resident);
  expect(errors).toEqual([]);
});

test('the island is saved and comes back after a reload', async ({ page }) => {
  await newPlayerThenHaven(page);
  for (let i = 0; i < 3; i++) await page.locator('#modal .btn.next').click();
  await page.evaluate(async () => { const H = window.__haven; H.st.sparks = 20; await H.act(30 * 44 + 22); });
  await page.reload();
  await page.waitForFunction(() => window.__haven, null, { timeout: 60_000 });
  const st = await page.evaluate(() => ({ sparks: window.__haven.st.sparks, surf: window.__haven.st.surf[30 * 44 + 22], intro: window.__haven.st.intro }));
  expect(st).toEqual({ sparks: 19, surf: 1, intro: true });
  await expect(page.locator('#modal')).toBeHidden();
});

test('Word Wilds has a button to Wildhaven', async ({ page }) => {
  await serveSite(page);
  await page.goto(SITE + 'index.html');
  await startNewPlayer(page);
  await page.getByRole('button', { name: /Wildhaven island/ }).click();
  await page.waitForURL(/haven\.html/);
  await page.waitForFunction(() => window.__haven, null, { timeout: 60_000 });
});
