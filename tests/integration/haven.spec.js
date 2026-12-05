// Wildhaven 2: The Lost Lexicon (Word Wilds 4): the 3D island expansion in haven.html.
// Design: design/wildhaven-brief.md
const { test, expect } = require('@playwright/test');
const { startNewPlayer, serveSite, SITE } = require('./helpers');

test.describe.configure({ mode: 'parallel', timeout: 150_000 });   // each test has its own page and save

async function newPlayerThenHaven(page, name = 'Ava', query = '') {
  const errors = await serveSite(page);
  await page.goto(SITE + 'index.html');
  await startNewPlayer(page, name);
  await page.goto(SITE + 'haven.html' + query);
  await page.waitForFunction(() => window.__haven, null, { timeout: 90_000 });
  return errors;
}
// Clicks through the prologue and Keeper Wren's first chapter card, until no card is left open.
async function skipIntro(page) {
  const modal = page.locator('#modal'), next = page.locator('#modal .btn.next');
  for (let i = 0; i < 40; i++) {
    if (await modal.isVisible()) { await next.first().click().catch(() => {}); continue; }
    const shown = await page.evaluate(() => window.__haven.st.seen.ch0);   // Wren's chapter card, which follows the prologue, has been opened
    await page.waitForTimeout(shown ? 1500 : 500);
    if (shown && !(await modal.isVisible())) return;
  }
}
// Tells the island's questions to use one the test knows the answer to.
async function knownQuestions(page) {
  await page.evaluate(() => {
    window.__haven.B.question = o => { window.__asked = o; return { id: 'test', cat: 'vocab', q: 'Which word means the same as “because”?', a: 'because', w: ['becuase', 'becos', 'becauz'], why: 'Test question.', stars: 1 }; };
    window.__haven.B.record = () => null;
  });
}
const rightAnswer = page => page.locator('#modal .ans:not([disabled])', { hasText: /^\d?\s*because$/ });
// Wakes the whole meadow and makes its chapter goals complete, so the guardian is ready.
async function finishChapterOne(page) {
  return page.evaluate(async () => {
    const H = window.__haven, st = H.st, I = H.I;
    for (let i = 0; i < st.fade.length; i++) if (I.ZONE[i] === 0) st.fade[i] = 0;
    for (let n = 0; n < 3; n++) st.pages[I.pageKey(0, n)] = true;
    const [sx, sz] = I.xz(I.SPAWN); st.habitats.push({ id: 'flowerbed', x: sx, z: sz - 4, res: [], sight: null }, { id: 'grove', x: sx - 3, z: sz - 4, res: [], sight: null });
    for (const s of H.B.species.filter(s => s.stage === 1 && !['legend', 'mega'].includes(s.type)).slice(0, 2)) I.moveIn(st, s, { hab: 0 });
    H.world.rebuildTiles(); H.world.syncAllItems();
    await H.afterChange([]);
    return I.chapterReady(st, 0);
  });
}

test('without a player, Wildhaven sends you to Word Wilds first', async ({ page }) => {
  const errors = await serveSite(page);
  await page.goto(SITE + 'haven.html');
  await expect(page.locator('#bootMsg')).toContainText('choose your player', { timeout: 60_000 });
  await expect(page.getByRole('link', { name: 'Go to Word Wilds' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('@boot the island loads with Keeper Wren’s prologue, chapter 1 and the tool tray', async ({ page }) => {
  const errors = await newPlayerThenHaven(page);
  await expect(page.locator('#modal h2')).toContainText('Welcome to Wildhaven, Ava!');
  await skipIntro(page);
  await expect(page.locator('#modal')).toBeHidden();
  await expect(page.locator('#tray .tool')).toHaveCount(11);
  await expect(page.locator('#tray .tool[data-tool="bloom"]')).toHaveClass(/on/);
  await expect(page.locator('#zoneName')).toHaveText('Sunny Meadow');
  await expect(page.locator('#sparkN')).toHaveText('8');
  await expect(page.locator('#quest')).toContainText('Chapter 1');
  await expect(page.locator('#quest .goal')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('answering at the Spark Well earns sparks', async ({ page }) => {
  await newPlayerThenHaven(page);
  await skipIntro(page);
  await knownQuestions(page);
  await page.getByRole('button', { name: /Get sparks/ }).click();
  await rightAnswer(page).click();
  await expect(page.locator('#modal .fb.ok')).toBeVisible();
  await expect(page.locator('#sparkN')).toHaveText('11');
});

test('a spelling question is answered with letter tiles', async ({ page }) => {
  await newPlayerThenHaven(page);
  await skipIntro(page);
  await page.evaluate(() => {
    window.__haven.B.question = () => ({ id: 'test', cat: 'spelling', q: 'Which word is spelt correctly?', a: 'island', w: ['iland', 'ilund', 'islund'], why: 'Test.', stars: 1 });
    window.__haven.B.record = () => null;
  });
  await page.getByRole('button', { name: /Get sparks/ }).click();
  await expect(page.locator('#modal .ltr')).toHaveCount(6);
  await page.locator('#modal .ltr', { hasText: 'i' }).click();
  await page.locator('#modal .undo').click();                                   // undo puts the letter back
  for (const c of 'island') await page.locator('#modal .ltr:not([disabled])', { hasText: c }).first().click();
  await expect(page.locator('#modal .fb.ok')).toBeVisible();
  await expect(page.locator('#sparkN')).toHaveText('11');
});

test('a resident whose requests are all met evolves and joins the Word Book', async ({ page }) => {
  const errors = await newPlayerThenHaven(page);
  await skipIntro(page);
  const r = await page.evaluate(async () => {
    const H = window.__haven, st = H.st, I = H.I, { EVOLVE_HEARTS } = await import('./haven/data.js');
    const sp = H.B.species.find(s => s.stage === 1 && H.B.byId[s.evo]);
    I.moveIn(st, sp, { hab: null }); await H.world.addResident(sp.id, I.SPAWN, false);
    const home = I.residentHome(st, sp.id), [x, z] = I.xz(home), spot = I.idx(x + 1, z + 1);
    st.residents[sp.id].hearts = EVOLVE_HEARTS - 1; st.residents[sp.id].req = { item: 'bench', text: 'A bench, please!' };
    st.items[spot] = { id: 'bench', rot: 0 };
    await H.afterChange([spot]);
    const pid = localStorage.getItem('wordwilds:activeProfile').replace(/"/g, '');
    return { from: sp.id, to: sp.evo, residents: Object.keys(st.residents), dex: Object.keys(JSON.parse(localStorage.getItem('wordwilds:save:' + pid)).dex) };
  });
  expect(r.residents).toContain(r.to);
  expect(r.residents).not.toContain(r.from);
  expect(r.dex).toContain(r.to);
  await expect(page.locator('#modal h2')).toContainText('evolved into', { timeout: 10_000 });
  expect(errors).toEqual([]);
});

test('a flower bed brings a visitor, who moves in and joins the Word Book', async ({ page }) => {
  const errors = await newPlayerThenHaven(page);
  await skipIntro(page);
  await knownQuestions(page);
  const made = await page.evaluate(async () => {
    const H = window.__haven, st = H.st, I = H.I; st.sparks = 40;
    const [sx, sz] = I.xz(I.SPAWN), spot = [[sx + 2, sz - 3], [sx + 3, sz - 3], [sx + 2, sz - 2], [sx + 3, sz - 2]].map(([x, z]) => I.idx(x, z));
    H.pick('bloom'); H.pick('bloom');
    if (H.ui.tool !== 'bloom') H.pick('bloom');
    for (const i of spot) if (st.fade[i]) await H.act(i);                        // Bloom wakes the grey ground…
    for (const i of spot) { delete st.items[i]; st.items[i] = { id: 'flowers', col: 1 }; H.world.syncItem(i); }   // …and flowers grow there
    await H.afterChange(spot);
    return { habs: st.habitats.map(h => h.id), woke: spot.every(i => !st.fade[i]) };
  });
  expect(made.woke).toBe(true);
  expect(made.habs).toContain('flowerbed');
  await page.evaluate(() => { const st = window.__haven.st; const k = st.habitats.findIndex(h => h.sight); window.__haven.world.opts.onTap({ kind: 'sighting', key: k }); });
  await expect(page.locator('#modal h2')).toContainText('Who’s that?', { timeout: 20_000 });
  await page.locator('#modal .btn.next').click();
  for (let i = 0; i < 6; i++) {
    await rightAnswer(page).click();
    const next = page.locator('#modal .btn.next'); await next.first().waitFor({ timeout: 6000 });
    if (/Yay/.test(await next.first().innerText())) break;
    await next.first().click();
  }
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

test('a Lost Page is read, answered and kept in the journal', async ({ page }) => {
  const errors = await newPlayerThenHaven(page);
  await skipIntro(page);
  const tile = await page.evaluate(() => {
    const H = window.__haven, st = H.st, I = H.I;
    for (let i = 0; i < st.fade.length; i++) if (I.ZONE[i] === 0) st.fade[i] = 0;
    H.world.rebuildTiles(); H.world.syncAllItems();
    return +Object.keys(st.items).find(k => st.items[k].id === 'page' && st.items[k].z === 0 && st.items[k].n === 0);
  });
  await page.evaluate(t => window.__haven.world.opts.onTap({ kind: 'tile', tile: t }), tile);   // walk there and pick it up
  await expect(page.locator('#modal .parch')).toBeVisible({ timeout: 90_000 });   // a 16-step walk on the bigger island
  const right = await page.evaluate(async () => (await import('./haven/story.js')).PAGES[0][0].q[1]);
  const wrong = page.locator('#modal .ans').filter({ hasNotText: right }).first();
  await wrong.click();
  await expect(page.locator('#modal .fb.no')).toContainText('Read the page again');
  await page.locator('#modal .ans', { hasText: right }).click();
  await expect(page.locator('#modal .fb.ok')).toContainText('Page saved');
  await expect(page.locator('#sparkN')).toHaveText('13');
  await page.locator('#modal .btn.next').click();
  await expect(page.locator('#quest')).toContainText('1/3');
  await page.locator('#btnJournal').click();
  await expect(page.locator('#modal .pg summary').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('waking the meadow guardian: the trial, the legendary power, and the beach opens', async ({ page }) => {
  test.setTimeout(300_000);   // a long cinematic (trial, colour wave, flight lap), drawn in software on CI
  const errors = await newPlayerThenHaven(page);
  await skipIntro(page);
  await knownQuestions(page);
  expect(await finishChapterOne(page)).toBe(true);
  await expect(page.locator('#quest .goal.ready')).toBeVisible();
  // Keeper Wren notices; close her note, then go to the shrine
  await page.locator('#modal .btn.next').click({ timeout: 10_000 }).catch(() => {});
  await page.evaluate(() => { const H = window.__haven; H.world.opts.onTap({ kind: 'tile', tile: H.I.SHRINES[0] }); });
  await page.locator('#modal .legendbtn').click({ timeout: 30_000 });
  await expect(page.locator('body')).toHaveClass(/cine/);
  await expect(page.locator('#modal .ribbon').first()).toContainText('Spelling');   // Catalogue the librarian asks spelling
  await page.locator('#modal .btn.next', { hasText: 'I’m ready' }).click({ timeout: 10_000 });
  for (let i = 0; i < 8; i++) {
    await rightAnswer(page).click();
    const next = page.locator('#modal.m-trial .btn.next');
    try { await next.waitFor({ timeout: 2500 }); } catch { break; }
    await next.click();
  }
  await expect(page.locator('#modal .legendcard h2')).toContainText('is awake', { timeout: 40_000 });
  expect(await page.evaluate(() => window.__asked)).toEqual({ cat: 'spelling' });
  await expect(page.locator('#modal .legendcard')).toContainText('Shelf Bridge');
  await page.locator('#modal .btn.next').click();
  const st = await page.evaluate(() => ({ awake: window.__haven.st.awake[0], known: window.__haven.me.known, legend: Object.values(window.__haven.st.residents).some(r => r.legend) }));
  expect(st.awake).toBe(true);
  expect(st.known).toContain('shelfbridge');
  expect(st.legend).toBe(true);
  await expect(page.locator('#tray .tool.legend[data-tool="shelfbridge"]')).toBeVisible();
  await expect(page.locator('#quest')).toContainText('Chapter 2');
  expect(errors).toEqual([]);
});

test('every guardian shrine can be reached once its biome is open', async ({ page }) => {
  await newPlayerThenHaven(page);
  const r = await page.evaluate(() => { const H = window.__haven; return { shrines: H.I.reachCheck(H.st).shrines, pages: Object.values(H.st.items).filter(v => v.id === 'page').length }; });
  expect(r.shrines).toEqual(Array(9).fill(true));
  expect(r.pages).toBe(24);
});

test('getting about: a bounce mushroom jumps, a spark cache pays out, Story Stones wake and carry you', async ({ page }) => {
  const errors = await newPlayerThenHaven(page);
  await skipIntro(page);
  const r = await page.evaluate(() => {
    const H = window.__haven, st = H.st, I = H.I, items = Object.entries(st.items).map(([k, v]) => [+k, v]);
    const [b, bo] = items.find(([k, v]) => v.id === 'bouncer' && I.ZONE[k] === 0);
    const jump = I.findPath(st, b, bo.to);
    const [c] = items.find(([k, v]) => v.id === 'cache' && I.ZONE[k] === 0);
    const [x, z] = I.xz(c); H.world.placePlayer(I.idx(x, z + 1), true); H.world.placePlayer([I.idx(x, z + 1), I.idx(x + 1, z), I.idx(x - 1, z), I.idx(x, z - 1)].find(j => I.walkable(st, j)), true);
    return { jump: jump && jump.length, cache: c, sparks: st.sparks, stones: items.filter(([, v]) => v.id === 'storystone').map(([k, v]) => ({ k, key: v.key })) };
  });
  expect(r.jump).toBe(2);                                                    // one hop from mushroom to mushroom
  await page.evaluate(t => window.__haven.world.opts.onTap({ kind: 'tile', tile: t }), r.cache);
  await expect.poll(() => page.evaluate(() => window.__haven.st.sparks), { timeout: 30_000 }).toBe(r.sparks + 5);
  // wake the camp stone and the meadow shrine's stone, then travel from one to the other
  const camp = r.stones.find(s => s.key === 'camp').k, meadow = r.stones.find(s => s.key === 0).k;
  for (const s of [meadow, camp]) {
    await page.evaluate(s => { const H = window.__haven, I = H.I, [x, z] = I.xz(s); H.world.placePlayer([I.idx(x, z + 1), I.idx(x + 1, z), I.idx(x - 1, z), I.idx(x, z - 1)].find(j => I.walkable(H.st, j)), true); H.world.opts.onTap({ kind: 'tile', tile: s }); }, s);
    await page.waitForTimeout(300);
  }
  await expect(page.locator('#modal h2')).toContainText('Travel by Story Stone');
  await page.locator('#modal .ans:not([disabled])').first().click();
  const at = await page.evaluate(s => { const H = window.__haven, [ax, az] = H.I.xz(H.world.player.userData.at), [sx, sz] = H.I.xz(s); return { stones: H.st.stones, near: Math.max(Math.abs(ax - sx), Math.abs(az - sz)) }; }, meadow);
  expect(at.stones).toEqual({ camp: true, 0: true });
  expect(at.near).toBe(1);
  expect(errors).toEqual([]);
});

test('the island is saved and comes back after a reload', async ({ page }) => {
  await newPlayerThenHaven(page);
  await skipIntro(page);
  const tile = await page.evaluate(async () => {
    const H = window.__haven, I = H.I, st = H.st; st.sparks = 20;
    const [sx, sz] = I.xz(I.SPAWN), t = [I.idx(sx + 2, sz - 3), I.idx(sx - 2, sz - 3), I.idx(sx + 3, sz + 1)].find(i => st.fade[i]);
    H.pick('walk'); H.pick('bloom'); await H.act(t); return t;
  });
  await page.reload();
  await page.waitForFunction(() => window.__haven, null, { timeout: 90_000 });
  const st = await page.evaluate(t => ({ sparks: window.__haven.st.sparks, fade: window.__haven.st.fade[t], intro: window.__haven.st.intro }), tile);
  expect(st).toEqual({ sparks: 19, fade: 0, intro: true });
  await expect(page.locator('#modal')).toBeHidden();
});

test('an island saved on the old smaller map keeps its progress on the bigger one', async ({ page }) => {
  await newPlayerThenHaven(page);
  await page.evaluate(() => {   // a save from before the island grew: 72 × 72 tiles
    const H = window.__haven, pid = localStorage.getItem('wordwilds:activeProfile').replace(/"/g, ''), old = 72 * 72;
    const save = { ...H.I.pack(H.st), surf: '1'.repeat(old), h: '1'.repeat(old), fade: '1'.repeat(old), items: {}, habitats: [{ id: 'flowerbed', x: 36, z: 47, res: ['x'], sight: null }],
      sparks: 77, pages: { '0-0': true }, intro: true, residents: { x: { hab: 0, hut: null, shiny: false, hearts: 2, req: null } } };
    localStorage.setItem('wordwilds:haven2:' + pid, JSON.stringify(save));
    localStorage.setItem = () => {};   // so leaving the page doesn't save over it
  });
  await page.reload();
  await page.waitForFunction(() => window.__haven, null, { timeout: 90_000 });
  const st = await page.evaluate(() => { const st = window.__haven.st; return { tiles: st.surf.length, sparks: st.sparks, page: st.pages['0-0'], pageStillOnMap: Object.values(st.items).some(v => v.id === 'page' && v.z === 0 && v.n === 0), res: st.residents.x }; });
  expect(st).toEqual({ tiles: 162 * 162, sparks: 77, page: true, pageStillOnMap: false, res: { hab: null, hut: null, shiny: false, hearts: 2, req: null } });
  const rafts = await page.evaluate(() => { const st = window.__haven.st; return { rivers: st.rivers.length, docks: Object.values(st.items).filter(v => v.id === 'dock').length }; });
  expect(rafts).toEqual({ rivers: 6, docks: 6 });   // older saves get the raft rivers too
});

test('a friend visits: they join with the code, help with their own sparks and sign the book', async ({ browser }) => {
  // two tabs in one browser talk over BroadcastChannel (?net=local), never the internet
  test.setTimeout(330_000);   // two 3D pages boot, drawn in software on CI
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 760 } });
  const host = await ctx.newPage();
  const hostErrors = await newPlayerThenHaven(host, 'Ava', '?net=local');
  await skipIntro(host);
  await host.locator('#btnVisit').click();
  await host.locator('#modal .openisle').click();
  const code = (await host.locator('#modal .bigcode').innerText()).trim();
  expect(code).toMatch(/^[A-Z0-9]{4}$/);
  await host.locator('#modal .btn.next').click();

  const guest = await ctx.newPage();
  const guestErrors = await newPlayerThenHaven(guest, 'Ben', `?visit=${code}&net=local`);
  await expect(guest.locator('#quest')).toContainText('Visiting');
  await expect(guest.locator('#meterText')).toContainText('Ava’s island');
  await expect(host.locator('#hostchip')).toContainText('1 👥', { timeout: 15_000 });

  const tile = await guest.evaluate(async () => {
    const H = window.__haven, I = H.I, st = H.st; H.me.sparks = 20;
    const t = [...st.fade.keys()].find(i => st.fade[i] && I.ZONE[i] === 0 && I.isLand(st, i));
    if (H.ui.tool !== 'bloom') H.pick('bloom');
    await H.act(t); return t;
  });
  await expect.poll(() => host.evaluate(t => window.__haven.st.fade[t], tile), { timeout: 15_000 }).toBe(0);
  await expect.poll(() => guest.evaluate(() => window.__haven.me.sparks), { timeout: 15_000 }).toBe(19);
  expect(await host.evaluate(() => window.__haven.st.sparks)).toBe(8);      // the host’s own sparks are untouched by the visitor’s building

  await guest.locator('#visitbar [data-gift]').click();
  await expect.poll(() => host.evaluate(() => window.__haven.st.sparks), { timeout: 15_000 }).toBe(13);
  expect(await guest.evaluate(() => window.__haven.me.sparks)).toBe(14);

  // the Friendship Chest opens only with someone on each pad
  for (const [p, k] of [[host, 0], [guest, 1]]) await p.evaluate(k => { const H = window.__haven; H.pick('walk'); H.world.opts.onTap({ kind: 'tile', tile: H.I.CHEST_PADS[k] }); }, k);
  await expect(host.locator('#modal h2')).toContainText('Friendship Chest', { timeout: 30_000 });
  await expect(guest.locator('#modal h2')).toContainText('Friendship Chest', { timeout: 15_000 });
  for (const p of [host, guest]) await p.locator('#modal .x').click();

  await guest.locator('#visitbar [data-sign]').click();
  await guest.locator('#modal [data-l]').first().click();
  await expect.poll(() => host.evaluate(() => (window.__haven.st.visitors || []).map(v => v.name)), { timeout: 15_000 }).toContain('Ben');
  expect(hostErrors).toEqual([]);
  expect(guestErrors).toEqual([]);
  await ctx.close();
});

test('after tricky answers Wildhaven gives extra help, and a teacher can switch it off in the journal', async ({ page }) => {
  const errors = await newPlayerThenHaven(page);
  await skipIntro(page);
  await knownQuestions(page);
  await page.evaluate(() => { window.__haven.me.stats.recent = [0, 1, 0, 0, 1, 0]; });   // mostly wrong lately
  // three choices instead of four
  await page.getByRole('button', { name: /Get sparks/ }).click();
  await expect(page.locator('#modal .ans')).toHaveCount(3);
  await rightAnswer(page).click();
  await page.locator('#modal .x').click();
  // a wrong answer on a Lost Page lights up the sentence with the answer
  const tile = await page.evaluate(() => { const st = window.__haven.st; return +Object.keys(st.items).find(k => st.items[k].id === 'page' && st.items[k].z === 0 && st.items[k].n === 0); });
  await page.evaluate(t => window.__haven.readPage(t), tile);
  const right = await page.evaluate(async () => (await import('./haven/story.js')).PAGES[0][0].q[1]);
  await page.locator('#modal .ans').filter({ hasNotText: right }).first().click();
  await expect(page.locator('#modal mark.clue')).toHaveText('The shape said: hello.');
  await page.locator('#modal .x').dispatchEvent('click');   // the page card scrolls, so the close button can sit out of reach of a real click
  // the journal shows the help level; Standard brings back four choices
  await page.locator('#btnJournal').click();
  await page.locator('#modal [data-tab="island"]').click();
  await expect(page.locator('#modal')).toContainText('Right now: extra help');
  await page.locator('#modal [data-help="normal"]').click();
  await page.locator('#modal .x').click();
  await page.getByRole('button', { name: /Get sparks/ }).click();
  await expect(page.locator('#modal .ans')).toHaveCount(4);
  expect(errors).toEqual([]);
});

// ---------- the fun stuff: fishing, rafts, creatures, daily surprises, dress-up ----------
const standBy = (page, tile) => page.evaluate(t => { const H = window.__haven, I = H.I, [x, z] = I.xz(t);
  const j = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => I.idx(x + a, z + b)).find(j => I.walkable(H.st, j) && H.st.surf[j] !== 5);
  H.world.placePlayer(j, true); return j; }, tile);

test('word fishing, the travelling merchant and a raft ride all pay out sparks', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await newPlayerThenHaven(page, 'Ava', '?event=merchant');
  await skipIntro(page);
  // map markers stay over their tile while they bob (they used to swing to the corner)
  const drift = await page.evaluate(async () => {
    const H = window.__haven, m = [...document.querySelectorAll('#markers .mark')].find(e => /Shop/.test(e.textContent)); let worst = 0;
    for (let k = 0; k < 8; k++) { await new Promise(r => setTimeout(r, 200)); const p = H.world.worldOf(H.ui.merchant); p.y += 2.4; const s = H.world.screenOf(p), b = m.getBoundingClientRect(); worst = Math.max(worst, Math.abs((b.left + b.right) / 2 - s.x)); }
    return worst;
  });
  expect(drift).toBeLessThan(30);
  // fishing: tap water beside you, then catch the letters of the word in order
  const water = await page.evaluate(() => {
    const H = window.__haven, st = H.st, I = H.I, [sx, sz] = I.xz(I.SPAWN); H.pick('walk');
    H.B.question = () => ({ id: 'test', cat: 'spelling', q: 'Which word is spelt correctly?', a: 'river', w: ['rivver'], stars: 1 });
    let best = null, bd = 1e9;
    for (let i = 0; i < st.surf.length; i++) if (st.surf[i] === 5 && I.isOpen(st, i) && !I.walkable(st, i)) { const [x, z] = I.xz(i), d = Math.hypot(x - sx, z - sz); if (d < bd) { bd = d; best = i; } }
    return best;
  });
  await standBy(page, water);
  const s0 = await page.evaluate(() => window.__haven.me.sparks);
  await page.evaluate(t => window.__haven.world.opts.onTap({ kind: 'tile', tile: t }), water);
  await expect(page.locator('#modal h2')).toContainText('Word Fishing');
  for (const c of 'river') await page.locator(`#modal .lfish[data-c="${c}"]:not([disabled])`).first().click({ force: true });
  await expect(page.locator('#modal .row')).toContainText('river');
  expect(await page.evaluate(() => ({ fish: window.__haven.me.fish, sparks: window.__haven.me.sparks }))).toEqual({ fish: { river: 1 }, sparks: s0 + 2 });
  await page.locator('#modal .btn.next').click();
  // the merchant sells a rare plan, which then shows in the Workshop
  await page.evaluate(() => { window.__haven.me.sparks = 50; });
  await standBy(page, await page.evaluate(() => window.__haven.ui.merchant));
  await page.evaluate(() => window.__haven.world.opts.onTap({ kind: 'tile', tile: window.__haven.ui.merchant }));
  await page.locator('#modal [data-id="starlamp"]').click();
  expect(await page.evaluate(() => ({ rare: window.__haven.me.rare, sparks: window.__haven.me.sparks }))).toEqual({ rare: { starlamp: true }, sparks: 30 });
  await page.locator('#modal .btn.next').click();
  await page.evaluate(() => window.__haven.pick('craft'));
  await expect(page.locator('#subbar [data-v="starlamp"]')).toBeEnabled();
  // a raft ride to the sea: pop one right bubble on the way
  await page.evaluate(() => { const H = window.__haven; H.pick('walk'); const [d] = Object.entries(H.st.items).find(([, v]) => v.id === 'dock'); H.world.placePlayer(+d, true); H.world.opts.onTap({ kind: 'tile', tile: +d }); });
  await expect(page.locator('#raftbar .bubble').first()).toBeVisible();
  await page.locator('#raftbar .bubble[data-ok="1"]').first().dispatchEvent('click');   // bubbles float, so a click by position can miss
  await page.waitForFunction(() => !window.__haven.ui.busy, null, { timeout: 90_000 });
  const end = await page.evaluate(() => { const H = window.__haven; return { rafts: H.me.fun.rafts, onLand: H.I.walkable(H.st, H.world.player.userData.at), sparks: H.me.sparks }; });
  expect(end).toEqual({ rafts: 1, onLand: true, sparks: 31 });
  expect(errors).toEqual([]);
});

test('creatures nap, love pats and snacks, and a companion sniffs out a cache; the wardrobe makes a postcard', async ({ page }) => {
  test.setTimeout(200_000);
  const errors = await newPlayerThenHaven(page, 'Ava', '?event=meteor');
  await skipIntro(page);
  const id = await page.evaluate(() => { const H = window.__haven, st = H.st, I = H.I, id = H.B.species.find(s => s.stage === 1).id;
    st.residents[id] = { hab: null, hut: null, hearts: 1 }; H.world.addResident(id, I.residentHome(st, id)); H.pick('walk'); st.clock = 0.93; return id; });
  // night: the resident naps, and fallen stars give sparks
  await page.waitForFunction(() => window.__haven.ui.stars.size > 0, null, { timeout: 40_000 });
  expect(await page.evaluate(id => window.__haven.world.residentObjs.get(id).userData.napping, id)).toBe(true);
  const s0 = await page.evaluate(() => window.__haven.me.sparks);
  await page.evaluate(() => { const H = window.__haven, [t] = [...H.ui.stars.keys()]; H.world.opts.onTap({ kind: 'tile', tile: t }); });
  await expect.poll(() => page.evaluate(() => window.__haven.me.fun.stars), { timeout: 30_000 }).toBe(1);
  expect(await page.evaluate(() => window.__haven.me.sparks)).toBe(s0 + 3);
  // pat, snack, take along
  await page.evaluate(id => window.__haven.world.opts.onTap({ kind: 'resident', id }), id);
  await page.locator('#modal .pat').click();
  await page.locator('#modal .snack').click();
  await expect(page.locator('#modal .say')).toContainText(/!/);
  await page.locator('#modal .along').click();
  expect(await page.evaluate(() => ({ c: window.__haven.me.companion, sparks: window.__haven.me.sparks, res: window.__haven.world.residentObjs.size }))).toEqual({ c: id, sparks: s0 + 2, res: 0 });
  // the companion smells a cache nearby
  await page.evaluate(() => { const H = window.__haven, st = H.st, I = H.I, [c] = Object.entries(st.items).find(([k, v]) => v.id === 'cache' && I.ZONE[+k] === 0), [x, z] = I.xz(+c);
    const s = [[6, 0], [-6, 0], [0, 6], [0, -6], [5, 5], [-5, -5]].map(([a, b]) => I.idx(x + a, z + b)).find(j => I.walkable(st, j)); H.world.placePlayer(s, true); H.world.opts.onStep(s); });
  await expect(page.locator('#hint')).toContainText(/sniffs a hidden spark cache to the/);
  // the wardrobe: an unlocked hat goes on, then a postcard
  await page.evaluate(() => { window.__haven.me.caches = { a: 1, b: 1, c: 1, d: 1, e: 1 }; });
  await page.locator('#btnWardrobe').click();
  await expect(page.locator('#modal [data-hat="wizard"]')).toBeDisabled();
  await page.locator('#modal [data-hat="crown"]').click();
  expect(await page.evaluate(() => window.__haven.me.outfit.hat)).toBe('crown');
  await page.locator('#modal .btn.photo').click();
  await page.locator('#photobar .snap').click();
  await expect(page.locator('#modal img.postcard')).toHaveAttribute('src', /^data:image\/png/);
  expect(errors).toEqual([]);
});

test('a lost baby creature follows you home to camp and joins the Word Book', async ({ page }) => {
  const errors = await newPlayerThenHaven(page, 'Ava', '?event=baby');
  await skipIntro(page);
  await page.waitForFunction(() => window.__haven.ui.baby, null, { timeout: 20_000 });
  const baby = await page.evaluate(() => window.__haven.ui.baby.id);
  await standBy(page, await page.evaluate(() => window.__haven.ui.baby.tile));
  await page.evaluate(() => window.__haven.world.opts.onTap({ kind: 'tile', tile: window.__haven.ui.baby.tile }));
  await page.waitForFunction(() => window.__haven.ui.baby.tile == null, null, { timeout: 20_000 });
  const s0 = await page.evaluate(() => window.__haven.me.sparks);
  await page.evaluate(() => { const H = window.__haven, I = H.I, [x, z] = I.xz(I.SPAWN); H.world.walk(I.findPath(H.st, H.world.player.userData.at, I.idx(x, z + 1))); });
  await expect(page.locator('#modal h2')).toContainText('Home safe', { timeout: 90_000 });
  expect(await page.evaluate(() => window.__haven.me.sparks)).toBe(s0 + 12);
  const dex = await page.evaluate(id => { const pid = JSON.parse(localStorage.getItem('wordwilds:activeProfile')); return JSON.parse(localStorage.getItem('wordwilds:save:' + pid)).dex[id]; }, baby);
  expect(dex).toBe(true);
  expect(errors).toEqual([]);
});

test('Word Wilds has a button to Wildhaven', async ({ page }) => {
  await serveSite(page);
  await page.goto(SITE + 'index.html');
  await startNewPlayer(page);
  await page.getByRole('button', { name: /Wildhaven island/ }).click();
  await page.waitForURL(/haven\.html/);
  await page.waitForFunction(() => window.__haven, null, { timeout: 90_000 });
});
