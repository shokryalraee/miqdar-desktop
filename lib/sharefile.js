'use strict';
// «Send invoice PDF» on Windows: write the PDF to a private temp folder and put it on the clipboard AS A FILE (CF_HDROP via PowerShell Set-Clipboard),
// so the cashier opens the customer's WhatsApp chat and presses Ctrl+V + Enter — no save dialog, no dragging. WhatsApp offers no API to attach a file, this is the closest.
const path = require('path'), fs = require('fs');
const MAX = 25 * 1024 * 1024;
const safeName = n => {
  let b = String(n || 'invoice.pdf').split(/[\\/]/).pop().replace(/[\\/:*?"<>|'`$%&;(){}\[\]!^~#@,\u0000-\u001f]/g, '_').trim().slice(0, 80);
  b = b.replace(/\.[^.]*$/, '') || 'invoice';
  return b + '.pdf';
};
const isPdf = buf => buf.length > 8 && buf.slice(0, 5).toString('latin1') === '%PDF-';
// req = { name, bytes (ArrayBuffer | Uint8Array | Buffer) }; env = { dir, platform, run(cmd, args) -> Promise, now }
async function shareFile(req, env) {
  if (!req || typeof req !== 'object') return { ok: false, error: 'bad request' };
  let buf; try { buf = Buffer.from(req.bytes instanceof ArrayBuffer ? new Uint8Array(req.bytes) : req.bytes); } catch (e) { return { ok: false, error: 'bad bytes' }; }
  if (!buf.length || buf.length > MAX) return { ok: false, error: 'size' };
  if (!isPdf(buf)) return { ok: false, error: 'not a pdf' };
  const name = safeName(req.name);
  try { fs.mkdirSync(env.dir, { recursive: true }); } catch (e) { return { ok: false, error: 'dir' }; }
  try { const now = (env.now || Date.now)(); for (const f of fs.readdirSync(env.dir)) { const p = path.join(env.dir, f); try { if (now - fs.statSync(p).mtimeMs > 24 * 3600e3) fs.unlinkSync(p); } catch (e) {} } } catch (e) {}   // yesterday's copies are cleaned up
  const file = path.join(env.dir, name);
  try { fs.writeFileSync(file, buf); } catch (e) { return { ok: false, error: 'write' }; }
  if (env.platform !== 'win32') return { ok: false, error: 'unsupported', path: file };
  try {
    await env.run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', "Set-Clipboard -LiteralPath '" + file.replace(/'/g, "''") + "'"]);
    return { ok: true, path: file, name };
  } catch (e) { return { ok: false, error: 'clipboard', path: file }; }
}
module.exports = { shareFile, safeName, isPdf, MAX };
