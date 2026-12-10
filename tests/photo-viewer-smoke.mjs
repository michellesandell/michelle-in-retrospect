// Exercise the generated Hugo output in Chrome using its local DevTools pipe.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, extname } from 'node:path';

const chrome = ['google-chrome', 'chromium'].find(name => spawnSync('which', [name]).status === 0);
if (!chrome) throw Error('Chrome is required for the browser smoke test');
const root = resolve('public');
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp', '.svg':'image/svg+xml'};
const server = createServer(async (req, res) => {
  try {
    let path = new URL(req.url, 'http://localhost').pathname;
    if (path.endsWith('/')) path += 'index.html';
    const file = resolve(root, '.' + path);
    if (!file.startsWith(root + '/')) throw Error('Invalid path');
    const body = await readFile(file);
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'});
    res.end(body);
  } catch (_) { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const profile = await mkdtemp(join(tmpdir(), 'memorial-chrome-'));
const browser = spawn(chrome, ['--headless','--no-sandbox','--disable-dev-shm-usage',
  '--disable-gpu','--no-first-run','--remote-debugging-pipe','--user-data-dir='+profile,
  '--window-size=1280,900','about:blank'], {stdio:['ignore','ignore','inherit','pipe','pipe']});
let id = 0, buffer = '';
const pending = new Map();
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data', chunk => {
  buffer += chunk;
  let end;
  while ((end = buffer.indexOf('\0')) !== -1) {
    const message = JSON.parse(buffer.slice(0, end)); buffer = buffer.slice(end + 1);
    const callback = pending.get(message.id);
    if (callback) { pending.delete(message.id); callback(message); }
  }
});
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const key = ++id;
    const timer = setTimeout(() => { pending.delete(key); reject(Error('Timeout: '+method)); }, 20000);
    pending.set(key, message => {
      clearTimeout(timer);
      if (message.error) reject(Error(message.error.message)); else resolve(message.result);
    });
    browser.stdio[3].write(JSON.stringify({id:key,method,params,...(sessionId ? {sessionId} : {})})+'\0');
  });
}
let session;
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', {expression, awaitPromise:true, returnByValue:true}, session);
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const check = async (value, message) => { if (!await evaluate(value)) throw Error(message); };
try {
  const {targetId} = await send('Target.createTarget', {url:'about:blank'});
  ({sessionId:session} = await send('Target.attachToTarget',{targetId,flatten:true}));
  await send('Page.enable',{},session);
  // Confirm the interior spacing and typography on all routes, leaving the cover untouched.
  for (const [width,height] of [[1280,900],[390,844],[320,667]]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600},session);
    for (const route of ['','life-history/','life-stories/','favourites/','photo-gallery/','michelles-wishes/']) {
      await send('Page.navigate',{url:origin+'/'+route},session);
      let ready = false;
      for(let attempt=0;attempt<100;attempt++) {
        try {ready=await evaluate("location.pathname==="+JSON.stringify('/'+route)+" && document.readyState==='complete'");} catch (_) {}
        if(ready)break;
        await sleep(100);
      }
      if(!ready)throw Error('Layout page failed to load: '+route);
      await check("document.documentElement.scrollWidth<=innerWidth+2",'Page horizontal overflow: '+route);
      if(!route){
        await check("getComputedStyle(document.querySelector('.hero-copy h1')).letterSpacing!=='normal'",'Cover typography preserved');
        continue;
      }
      await check("getComputedStyle(document.querySelector('.pagehead h1')).letterSpacing==='normal'",'Natural page heading spacing');
      await check("getComputedStyle(document.querySelector('.pagehead')).marginBottom==='20px' && getComputedStyle(document.querySelector('.pagehead .botanical-ornament')).marginTop==='12px'",'Compact heading margins');
      await check("getComputedStyle(document.querySelector('.interior-header')).paddingBottom==='"+(width>850?7:8)+"px'",'Compact navigation spacing');
      if(route==='life-history/'){
        await check("getComputedStyle(document.querySelector('.reading .byline')).marginBottom==='20px' && getComputedStyle(document.querySelector('.pagehead p')).marginTop==='6px'",'Memoir spacing');
        await check("getComputedStyle(document.querySelector('.reading')).fontSize==='"+(width>850?20:18)+"px'",'Reading font preserved');
      }
    }
    console.log('PASS interior layout and cover typography: all six pages at '+width+'px');
  }
  for (const [route, width, height] of [
    ['life-history',1280,900],['photo-gallery',1280,900],['favourites',1280,900],
    ['photo-gallery',390,844],['photo-gallery',320,667]
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {width,height,deviceScaleFactor:1,mobile:width<600},session);
    await send('Page.navigate',{url:origin+'/'+route+'/'},session);
    let ready = false;
    for (let attempt=0; attempt<100; attempt++) {
      try { ready = await evaluate("location.pathname==='/"+route+"/' && document.readyState==='complete' && !!document.querySelector('[data-photo-open][aria-haspopup=dialog]')"); } catch (_) {}
      if (ready) break;
      await sleep(100);
    }
    if (!ready) throw Error('Viewer failed to initialise: '+route);
    await evaluate("(" + function() {
      const d = document.querySelector('#photo-viewer'), q = s => d.querySelector(s);
      const first = document.querySelector('figure[data-photo-id]');
      const toggle = first.querySelector('.photo-toggle');
      if (toggle) { toggle.checked=true; toggle.dispatchEvent(new Event('change')); }
      const opener = first.querySelector(toggle?'.photo-full-colour':'a[data-photo-open]');
      opener.focus();
      window.smoke = {d,q,first,toggle,opener,scroll:window.scrollY};
      opener.click();
    }.toString() + ")()");
    await check("smoke.d.open && document.activeElement===smoke.q('.viewer-close')", 'Open and focus');
    await check("smoke.q('.viewer-download').href===smoke.opener.href", 'Selected download');
    await check("smoke.q('.viewer-close').textContent.trim()==='×' && smoke.q('.viewer-close').getAttribute('aria-label')==='Close photograph viewer'", 'Accessible close icon');
    await check("!smoke.toggle || (" + (width>700 ? "Math.abs(smoke.q('.viewer-versions').getBoundingClientRect().top-smoke.q('.viewer-tools').getBoundingClientRect().top)<2" : "smoke.q('.viewer-versions').getBoundingClientRect().bottom<=smoke.q('.viewer-tools').getBoundingClientRect().top") + ")", 'Responsive toolbar layout');
    await evaluate("smoke.q('img').decode()");
    await sleep(100);
    await check("!smoke.q('img').hidden && smoke.q('img').src===smoke.opener.href", 'Selected image');
    await evaluate("smoke.toggle && smoke.q('[data-version=original]').click()");
    await evaluate("smoke.q('img').decode()");
    await sleep(100);
    await check("!smoke.toggle || (smoke.toggle.checked && smoke.q('.viewer-download').href===smoke.first.querySelector('.photo-full-original').href && smoke.q('[data-version=original]').getAttribute('aria-pressed')==='true')", 'Switch version and preserve inline selection');
    if (width>700 && await evaluate("Boolean(smoke.toggle)")) {
      for (const variant of ['original','colourised']) {
        await evaluate("smoke.q('[data-version="+variant+"]').click()");
        await evaluate("smoke.q('img').decode()");
        await sleep(100);
        const point = await evaluate("(()=>{const r=smoke.q('[data-version="+variant+"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
        await send('Input.dispatchMouseEvent',{type:'mouseMoved',...point},session);
        await check("smoke.q('[data-version="+variant+"]').matches(':hover')", 'Actual selected button hover');
        await check("getComputedStyle(smoke.q('[data-version="+variant+"]')).backgroundColor==='rgb(244, 239, 223)' && getComputedStyle(smoke.q('[data-version="+variant+"]')).color==='rgb(52, 66, 44)'", 'Selected hover contrast');
      }
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:5,y:5},session);
      await evaluate("smoke.q('[data-version=original]').click()");
      await evaluate("smoke.q('img').decode()");
      await sleep(100);
    }
    await check("smoke.q('.viewer-download svg') && smoke.q('.viewer-minus').parentElement===smoke.q('.viewer-plus').parentElement", 'Grouped zoom and download icon');
    await evaluate("smoke.q('.viewer-plus').click()");
    await check("smoke.q('.viewer-stage').classList.contains('is-zoomed')", 'Zoom');
    await evaluate("smoke.q('.viewer-fit').click()");
    await check("!smoke.q('.viewer-stage').classList.contains('is-zoomed')", 'Fit');
    await check("smoke.d.scrollWidth<=smoke.d.clientWidth+2", 'No horizontal viewer overflow');
    const count = await evaluate("document.querySelectorAll('figure[data-photo-id]').length");
    if(count>1) {
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39},session);
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39},session);
      await check("smoke.q('.viewer-count').textContent==='2 of "+count+"'", 'Keyboard next');
      await evaluate("smoke.q('img').decode()");
      await sleep(100);
      await check("smoke.q('.viewer-download').href===document.querySelectorAll('figure[data-photo-id]')[1].querySelector('a[data-photo-open]').href", 'Next download');
      await evaluate("smoke.q('.viewer-prev').click()");
      await check("smoke.q('.viewer-count').textContent==='1 of "+count+"'", 'Previous');
    } else {
      await check("smoke.q('.viewer-prev').hidden && smoke.q('.viewer-next').hidden && smoke.q('.viewer-count').hidden", 'Single photo controls');
    }
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27},session);
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27},session);
    await sleep(150);
    await check("!smoke.d.open && document.activeElement===smoke.opener", 'Escape and return focus');
    await check("Math.abs(window.scrollY-smoke.scroll)<2 && (!smoke.toggle || smoke.toggle.checked)", 'Return scroll and selection');
    console.log('PASS browser viewer: /'+route+'/ '+width+'px, version, download target, zoom, navigation, Escape, focus and scroll');
  }
} finally {
  browser.kill();
  await new Promise(resolve => server.close(resolve));
  await rm(profile,{recursive:true,force:true,maxRetries:3}).catch(()=>{});
}
