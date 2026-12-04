'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const { shareFile, safeName } = require('../lib/sharefile');
const mk = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mq-sf-'));
const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');
test('safeName keeps a .pdf, strips path / shell characters', () => {
  assert.equal(safeName('فاتورة_13.pdf'), 'فاتورة_13.pdf');
  assert.equal(safeName('..\\..\\evil\'; calc.exe'), 'evil__ calc.pdf');
  assert.equal(safeName('a/b/c.txt'), 'c.pdf'); assert.equal(safeName(''), 'invoice.pdf'); assert.equal(safeName('$(x)`y`.pdf'), '__x__y_.pdf');
});
test('writes the file and calls PowerShell Set-Clipboard on win32 only', async () => {
  const dir = mk(); const calls = [];
  const r = await shareFile({ name: 'inv 13.pdf', bytes: pdf }, { dir, platform: 'win32', run: async (c, a) => { calls.push([c, a]); } });
  assert.equal(r.ok, true); assert.ok(fs.existsSync(r.path)); assert.equal(path.dirname(r.path), dir);
  assert.equal(calls.length, 1); assert.equal(calls[0][0], 'powershell.exe'); assert.match(calls[0][1].join(' '), /Set-Clipboard -LiteralPath '.*inv 13\.pdf'/);
  const m = await shareFile({ name: 'x.pdf', bytes: pdf }, { dir, platform: 'darwin', run: async () => { throw new Error('must not run'); } });
  assert.equal(m.ok, false); assert.equal(m.error, 'unsupported');
});
test('rejects non-PDF, empty, oversized and malformed requests; clipboard failure is reported not thrown', async () => {
  const dir = mk(), env = { dir, platform: 'win32', run: async () => {} };
  for (const q of [null, {}, { name: 'a.pdf', bytes: Buffer.from('MZ not a pdf') }, { name: 'a.pdf', bytes: Buffer.alloc(0) }, { name: 'a.pdf', bytes: 5 }]) assert.equal((await shareFile(q, env)).ok, false);
  assert.equal((await shareFile({ name: 'a.pdf', bytes: Buffer.concat([pdf, Buffer.alloc(26 * 1024 * 1024)]) }, env)).error, 'size');
  const r = await shareFile({ name: 'a.pdf', bytes: pdf }, { dir, platform: 'win32', run: async () => { throw new Error('ps failed'); } });
  assert.equal(r.ok, false); assert.equal(r.error, 'clipboard');
});
test('old copies (> 24 h) are removed, fresh ones kept', async () => {
  const dir = mk(); const old = path.join(dir, 'old.pdf'), fresh = path.join(dir, 'fresh.pdf'); fs.writeFileSync(old, pdf); fs.writeFileSync(fresh, pdf);
  const t = Date.now() - 48 * 3600e3; fs.utimesSync(old, t / 1000, t / 1000);
  await shareFile({ name: 'n.pdf', bytes: pdf }, { dir, platform: 'win32', run: async () => {} });
  assert.equal(fs.existsSync(old), false); assert.equal(fs.existsSync(fresh), true);
});
