// Makes the downloadable Kundli (assets/inkarmiq-kundali-en.pdf and -hi.pdf) from the pages in index.html.
// Run it after any change to those pages, with the local preview running:  node tools/make-kundli-pdf.js [address]
// Uses the installed Microsoft Edge or Chrome and nothing else. The name on the cover is left blank here:
// script.js writes it in when somebody downloads the file.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const site = process.argv[2] || 'http://localhost:4310/';
const browser = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'
].find(p => fs.existsSync(p));
if (!browser) { console.error('Edge or Chrome is needed to make the PDF'); process.exit(1); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'kundli-pdf-'));
const app = spawn(browser, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--window-size=1440,900', '--no-first-run', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const address = await new Promise((ok, no) => {
    let out = '';
    app.stderr.on('data', d => { out += d; const m = /ws:\/\/\S+/.exec(out); if (m) ok(m[0]); });
    setTimeout(() => no(new Error('The browser did not start')), 20000).unref();
  });
  const tabs = await (await fetch('http://' + new URL(address).host + '/json')).json();
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0;
  const waiting = {};
  ws.onmessage = m => { const d = JSON.parse(m.data), w = waiting[d.id]; if (w) { delete waiting[d.id]; d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); } };
  const send = (method, params) => new Promise((ok, no) => { waiting[++id] = { ok, no }; ws.send(JSON.stringify({ id, method, params })); });
  const run = async code => {
    const r = await send('Runtime.evaluate', { expression: '(async()=>{' + code + '})()', awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description);
    return r.result.value;
  };
  // loads the site and waits until it is really ready, instead of a fixed time
  const load = async () => {
    await send('Page.navigate', { url: site });
    for (let i = 0; i < 100; i++) {
      await wait(100);
      if (await run(`return document.readyState === 'complete' && !!document.querySelector('#coverWheel svg')`).catch(() => false)) return;
    }
    throw new Error('The site did not load: ' + site);
  };
  for (const lang of ['en', 'hi']) {
    await load();
    await run(`localStorage.setItem('inkarmiq-layout', '1.5'); localStorage.setItem('inkarmiq-lang', '${lang}'); localStorage.setItem('inkarmiq-mode', 'light');`);
    await load();
    // open without the pop-up layer, so the pages can flow over several sheets
    await run(`const d = document.getElementById('reading'); d.setAttribute('open', ''); d.dataset.blank = ''; 
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      await document.fonts.ready; await Promise.all([...d.querySelectorAll('img')].map(i => i.decode()));
      const bg = new Image(); bg.src = 'assets/golden-light.webp'; await bg.decode();`);
    // nothing may run into a page's last line
    const tight = await run(`return [...document.querySelectorAll('.r-page')].map((p, i) => {
      const foot = p.querySelector('.r-foot'), last = [...p.querySelector('.r-in').children].filter(e => e !== foot).pop().getBoundingClientRect();
      return [i + 1, Math.round(((foot || p).getBoundingClientRect()[foot ? 'top' : 'bottom'] - last.bottom) / p.offsetHeight * 520)];
    });`);
    console.log(lang, 'room left on each page:', tight.map(p => p.join(': ')).join(', '));
    if (tight.some(p => p[1] < 8)) throw new Error(lang + ': a page is too full, shorten it or make its text smaller');
    const { data } = await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false });
    const file = path.join(__dirname, '..', 'assets', 'inkarmiq-kundali-' + lang + '.pdf'), pdf = Buffer.from(data, 'base64');
    const sheets = (pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
    if (sheets !== 5) throw new Error(lang + ': expected 5 pages, got ' + sheets);
    fs.writeFileSync(file, pdf);
    console.log(path.basename(file), sheets + ' pages', Math.round(pdf.length / 1024) + ' KB');
  }
  await send('Browser.close').catch(() => {});
  ws.close();
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(async () => {
  app.kill();
  await wait(1500);
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) {}
  process.exit();
});
