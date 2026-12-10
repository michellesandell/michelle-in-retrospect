"""Exercise the generated viewer in runner-provided Chrome; never deploy test pages."""
from pathlib import Path
import http.server
import functools
import shutil
import subprocess
import tempfile
import threading
import re

chrome = shutil.which("google-chrome") or shutil.which("chromium")
if not chrome:
    print("SKIP browser smoke test: Chrome not installed")
    raise SystemExit(0)

script = """
<script>
window.addEventListener('load', async () => {
  const assert = (value, message) => { if (!value) throw Error(message); };
  const pause = () => new Promise(resolve => setTimeout(resolve, 60));
  const d = document.querySelector('#photo-viewer');
  const q = s => d.querySelector(s);
  const first = document.querySelector('figure[data-photo-id]');
  const toggle = first.querySelector('.photo-toggle');
  const opener = first.querySelector(toggle ? '.photo-full-colour' : 'a[data-photo-open]');
  try {
    if (toggle) { toggle.checked = true; toggle.dispatchEvent(new Event('change')); }
    opener.focus();
    const initialScroll = window.scrollY;
    opener.click();
    assert(d.open && document.activeElement === q('.viewer-close'), 'open and focus');
    assert(q('.viewer-download').href === opener.href, 'selected download');
    await q('img').decode(); await pause();
    assert(!q('img').hidden && q('img').src === opener.href, 'selected image');
    if (toggle) {
      q('[data-version="original"]').click();
      await q('img').decode(); await pause();
      assert(q('.viewer-download').href === first.querySelector('.photo-full-original').href, 'switch download');
      assert(toggle.checked, 'inline state unchanged');
      assert(q('[data-version="original"]').getAttribute('aria-pressed') === 'true', 'version state');
    }
    q('.viewer-plus').click();
    assert(q('.viewer-stage').classList.contains('is-zoomed'), 'zoom');
    q('.viewer-fit').click();
    assert(!q('.viewer-stage').classList.contains('is-zoomed'), 'reset zoom');
    const entries = document.querySelectorAll('figure[data-photo-id]');
    if (entries.length > 1) {
      d.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowRight', bubbles:true}));
      assert(q('.viewer-count').textContent === '2 of ' + entries.length, 'keyboard navigation');
      await q('img').decode(); await pause();
      assert(q('.viewer-download').href === entries[1].querySelector('a[data-photo-open]').href, 'navigation download');
      q('.viewer-prev').click();
      assert(q('.viewer-count').textContent === '1 of ' + entries.length, 'previous');
    } else {
      assert(q('.viewer-prev').hidden && q('.viewer-next').hidden, 'single photograph navigation hidden');
    }
    q('.viewer-close').click(); await pause();
    assert(!d.open && document.activeElement === opener, 'close and return focus');
    assert(Math.abs(window.scrollY - initialScroll) < 2, 'return scroll');
    assert(!toggle || toggle.checked, 'preserve inline version');
    document.body.dataset.viewerSmoke = 'pass';
  } catch (error) {
    document.body.dataset.viewerSmoke = 'fail';
    document.body.dataset.viewerError = error.message;
  }
});
</script>
"""
with tempfile.TemporaryDirectory() as tmp:
    preview = Path(tmp) / "site"
    shutil.copytree("public", preview)
    routes = ["life-history", "photo-gallery", "favourites"]
    for route in routes:
        file = preview / route / "index.html"
        html = file.read_text(encoding="utf-8")
        file.write_text(html.replace("</body>", script + "</body>"), encoding="utf-8")
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(preview))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            for route in routes:
                url = f"http://127.0.0.1:{server.server_port}/{route}/"
                result = subprocess.run([chrome, "--headless", "--no-sandbox", "--disable-dev-shm-usage",
                    "--disable-gpu", "--no-first-run", "--window-size=1280,900",
                    "--virtual-time-budget=12000", "--dump-dom", url],
                    capture_output=True, text=True, timeout=45)
                if result.returncode or 'data-viewer-smoke="pass"' not in result.stdout:
                    message = re.search(r'data-viewer-error="([^"]*)"', result.stdout)
                    raise RuntimeError(f"Browser smoke failed: {route}: {message.group(1) if message else result.stderr[-1000:]}")
                print(f"PASS browser viewer open, version, download target, zoom, navigation, close and focus: /{route}/")
        finally:
            server.shutdown()
