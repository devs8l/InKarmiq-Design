// Makes brand/InKarmiq-Design-System.pdf from brand/design-system.html, with fresh pictures of the real site.
// Run it with the local preview running:  node tools/make-brand-pdf.js [folder for page pictures, to check them]
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const site = 'http://localhost:4310/', look = process.argv[2];
const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
if (!browser) { console.error('Edge or Chrome is needed'); process.exit(1); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'brand-pdf-'));
const app = spawn(browser, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const address = await new Promise((ok, no) => { let out = ''; app.stderr.on('data', d => { out += d; const m = /ws:\/\/\S+/.exec(out); if (m) ok(m[0]); }); setTimeout(() => no(new Error('The browser did not start')), 20000).unref(); });
  const tabs = await (await fetch('http://' + new URL(address).host + '/json')).json();
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const waiting = {};
  ws.onmessage = m => { const d = JSON.parse(m.data), w = waiting[d.id]; if (w) { delete waiting[d.id]; d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); } };
  const send = (method, params) => new Promise((ok, no) => { waiting[++id] = { ok, no }; ws.send(JSON.stringify({ id, method, params })); });
  const run = async code => { const r = await send('Runtime.evaluate', { expression: '(async()=>{' + code + '})()', awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
  const size = (width, height, deviceScaleFactor = 1.5) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
  const open = async (url, ms = 3500) => { await send('Page.navigate', { url: site + url }); await wait(400); for (let i = 0; i < 80 && !(await run('return document.readyState === "complete"').catch(() => false)); i++) await wait(100); await run('await document.fonts.ready'); await wait(ms); };
  const shot = async clip => 'data:image/jpeg;base64,' + (await send('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip, captureBeyondViewport: !!clip })).data;
  const store = o => run(`localStorage.clear(); const o = ${JSON.stringify(o)}; for (const k in o) localStorage.setItem(k, o[k]);`);
  const base = { 'inkarmiq-lang': 'en', 'inkarmiq-mode': 'light', 'inkarmiq-sound': 'off' }, S = {};
  const me = { me: 'asha@example.com', accounts: { 'asha@example.com': { email: 'asha@example.com', name: 'Asha Kulkarni', photo: '', via: 'email', people: [], questions: [] } } };
  await size(1440, 900); await open('', 500); await store(base);
  await open(''); S.home = await shot();
  await run(`const d = document.getElementById('reading'); d.setAttribute('open', ''); await document.fonts.ready; await Promise.all([...d.querySelectorAll('img')].map(i => i.decode())); d.style.cssText = 'position:absolute;inset:0 auto auto 0;width:600px;max-height:none;height:auto;overflow:visible'; const b = document.getElementById('readingBody'); b.style.cssText = 'overflow:visible;height:auto;max-height:none'; await new Promise(r => setTimeout(r, 600));`);
  for (let i = 0; i < 5; i++) { const r = await run(`const r = document.querySelectorAll('.r-page')[${i}].getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }`); S['r' + i] = await shot({ ...r, scale: 1 }); }
  await store({ ...base, 'inkarmiq-mode': 'dark' }); await open(''); S.dark = await shot();
  await store(base); await open('todays-sky/'); S.sky = await shot();
  await store({ ...base, 'inkarmiq-accounts': JSON.stringify(me) }); await open(''); S.dash = await shot();
  await run(`document.querySelector('.dash-do .btn').click()`); await wait(2500); S.form = await shot();
  await store(base); await size(390, 844, 2); await open(''); S.phone = await shot();

  await size(794, 1123, 1.4); await open('brand/design-system.html', 300);
  const bad = await run(`await window.ready; const S = ${JSON.stringify(S)}; await Promise.all([...document.querySelectorAll('[data-shot]')].map(i => { i.src = S[i.dataset.shot]; return i.decode(); })); await document.fonts.ready;
    await new Promise(r => setTimeout(r, 400)); const out = [];
    document.querySelectorAll('.pg').forEach((p, i) => { const f = p.querySelector('.ft'), box = p.getBoundingClientRect(); if (!f) return;
      const room = Math.round(f.getBoundingClientRect().top - Math.max(...[...p.children].filter(e => e !== f).map(e => e.getBoundingClientRect().bottom))); if (room < 8) out.push('page ' + (i + 1) + ' too full: ' + room);
      p.querySelectorAll('td, pre, .btn, li').forEach(e => { if (e.getBoundingClientRect().right > box.right - 50) out.push('page ' + (i + 1) + ' too wide: ' + e.textContent.slice(0, 40)); }); });
    // the crowded chart: every line of planets inside its house, clear of the sign number
    const inside = (x, y, q) => { let s = 0; for (let i = 0; i < q.length; i += 2) { const j = (i + 2) % q.length, c = (q[j] - q[i]) * (y - q[i + 1]) - (q[j + 1] - q[i + 1]) * (x - q[i]); if (!s) s = Math.sign(c); else if (Math.sign(c) !== s) return false; } return true; };
    const nums = [...document.querySelectorAll('#busy .s')].map(t => t.getBBox());
    document.querySelectorAll('#busy [data-h]').forEach(t => { const b = t.getBBox(), m = b.y + b.height / 2, q = H[t.dataset.h - 1].split(' ').map(Number), k = parseFloat(getComputedStyle(t).fontSize) * 0.36;
      if (![[b.x, m - k], [b.x + b.width, m - k], [b.x, m + k], [b.x + b.width, m + k]].every(c => inside(...c, q))) out.push('house ' + t.dataset.h + ': "' + t.textContent + '" crosses a line');
      nums.forEach(n => { if (b.x < n.x + n.width && b.x + b.width > n.x && m - k < n.y + n.height / 2 + 3.6 && m + k > n.y + n.height / 2 - 3.6) out.push('house ' + t.dataset.h + ': "' + t.textContent + '" touches a number'); }); });
    return out;`);
  console.log(bad.length ? bad.join('\n') : 'layout checks passed');
  const { data } = await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false });
  const pdf = Buffer.from(data, 'base64'), pages = (pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length, want = await run('return document.querySelectorAll(".pg").length');
  fs.writeFileSync(path.join(__dirname, '..', 'brand', 'InKarmiq-Design-System.pdf'), pdf);
  console.log(pages + ' pages (expected ' + want + '),', Math.round(pdf.length / 1024) + ' KB');
  if (look) for (let i = 0; i < want; i += 2) fs.writeFileSync(path.join(look, 'p' + String(i + 1).padStart(2, '0') + '.jpg'), Buffer.from((await shot({ x: 0, y: i * 1123, width: 794, height: 2246, scale: 0.72 })).split(',')[1], 'base64'));
  if (bad.length || pages !== want) process.exitCode = 1;
  await send('Browser.close').catch(() => {}); ws.close();
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(async () => { app.kill(); await wait(1200); try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) {} process.exit(); });
