// Run node scripts/sync-metropolis.cjs after changing metropolis.js.
// Commit both files so opening index.html alone always works.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = path.join(root, 'index.html');
const source = fs.readFileSync(path.join(root, 'metropolis.js'), 'utf8');
if (/<\/script/i.test(source)) throw Error('Escape closing script tags before embedding.');
const before = fs.readFileSync(html, 'utf8');
const block = /<script (?:src="metropolis.js"|id="metropolis-bundle")>[\s\S]*?<\/script>/g;
if (before.match(block)?.length !== 1) throw Error('Expected one Metropolis script');
const after = before.replace(block, () => '<script id="metropolis-bundle">\n' + source + '</script>');
if (after !== before) fs.writeFileSync(html, after);
