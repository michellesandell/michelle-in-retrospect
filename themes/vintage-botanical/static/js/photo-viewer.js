/* Native, local photograph viewer. Inline colour controls stay independent. */
(() => {
  const dialog = document.getElementById('photo-viewer');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const find = selector => dialog.querySelector(selector);
  const stage = find('.viewer-stage');
  const canvas = find('.viewer-canvas');
  const picture = document.createElement('img');
  picture.draggable = false;
  picture.hidden = true;
  canvas.append(picture);
  const close = find('.viewer-close'), prev = find('.viewer-prev'), next = find('.viewer-next');
  const minus = find('.viewer-minus'), plus = find('.viewer-plus'), fit = find('.viewer-fit');
  const download = find('.viewer-download'), versions = find('.viewer-versions');
  const caption = find('.viewer-caption'), detail = find('.viewer-detail'), count = find('.viewer-count');
  const error = find('.viewer-error');
  const originalButton = find('[data-version="original"]'), colourButton = find('[data-version="colourised"]');
  const entries = Array.from(document.querySelectorAll('figure[data-photo-id]')).map(figure => {
    const original = figure.querySelector('.photo-full-original, a[data-photo-open]');
    const colourised = figure.querySelector('.photo-full-colour');
    const image = figure.querySelector('img');
    return {figure, original, colourised, alt: image.alt,
      caption: (figure.querySelector('.photo-caption') || figure.querySelector('figcaption')).textContent.trim(),
      detail: figure.querySelector('.photo-caption-detail')?.textContent.trim() || ''};
  }).filter(entry => entry.original);
  if (!entries.length) return;
  let index = 0, version = 'original', zoom = 1, opener = null, scroll = [0, 0], request = 0;
  let drag = null, touch = null;
  const centre = () => [(stage.scrollLeft + stage.clientWidth / 2) / Math.max(1, stage.scrollWidth),
    (stage.scrollTop + stage.clientHeight / 2) / Math.max(1, stage.scrollHeight)];
  function size(position = [0.5, 0.5]) {
    if (!dialog.open || picture.hidden || !picture.naturalWidth) return;
    const scale = Math.max(0.01, Math.min(1, (stage.clientWidth - 20) / picture.naturalWidth,
      (stage.clientHeight - 20) / picture.naturalHeight));
    const w = Math.round(picture.naturalWidth * scale * zoom);
    const h = Math.round(picture.naturalHeight * scale * zoom);
    picture.style.width = w + 'px';
    picture.style.height = h + 'px';
    canvas.style.width = Math.max(stage.clientWidth, w + 20) + 'px';
    canvas.style.height = Math.max(stage.clientHeight, h + 20) + 'px';
    stage.scrollLeft = position[0] * stage.scrollWidth - stage.clientWidth / 2;
    stage.scrollTop = position[1] * stage.scrollHeight - stage.clientHeight / 2;
  }
  function updateZoomControls() {
    minus.disabled = zoom <= 1 || picture.hidden;
    plus.disabled = zoom >= 3 || picture.hidden;
    fit.textContent = zoom === 1 ? 'Fit to screen' : Math.round(zoom * 100) + '% - Fit';
    stage.classList.toggle('is-zoomed', zoom > 1);
  }
  function setZoom(value) {
    if (picture.hidden) return;
    const position = centre();
    zoom = Math.max(1, Math.min(3, value));
    size(zoom === 1 ? [0.5, 0.5] : position);
    updateZoomControls();
  }
  function show(which, reset = true) {
    const entry = entries[index];
    const position = reset ? [0.5, 0.5] : centre();
    version = which === 'colourised' && entry.colourised ? 'colourised' : 'original';
    if (reset) zoom = 1;
    const link = version === 'colourised' ? entry.colourised : entry.original;
    const currentRequest = ++request;
    picture.hidden = true;
    error.hidden = true;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    caption.textContent = entry.caption;
    detail.textContent = entry.detail;
    detail.hidden = !entry.detail;
    versions.hidden = !entry.colourised;
    originalButton.setAttribute('aria-pressed', String(version === 'original'));
    colourButton.setAttribute('aria-pressed', String(version === 'colourised'));
    count.hidden = entries.length < 2;
    count.textContent = entries.length > 1 ? (index + 1) + ' of ' + entries.length : '';
    prev.hidden = next.hidden = entries.length < 2;
    prev.disabled = index === 0;
    next.disabled = index === entries.length - 1;
    download.href = link.href;
    download.download = new URL(link.href).pathname.split('/').pop();
    picture.alt = version === 'colourised' ? 'Colourised version of ' + entry.alt.replace(/^Black-and-white /i, '') : entry.alt;
    updateZoomControls();
    const loaded = () => {
      if (currentRequest !== request || !dialog.open) return;
      picture.hidden = false;
      size(position);
      updateZoomControls();
    };
    picture.onload = loaded;
    picture.onerror = () => {
      if (currentRequest !== request || !dialog.open) return;
      error.hidden = false;
      updateZoomControls();
    };
    picture.src = link.href;
    if (picture.complete && picture.naturalWidth) loaded();
  }
  function navigate(step) {
    const target = index + step;
    if (target < 0 || target >= entries.length) return;
    index = target;
    show('original');
    if (document.activeElement.disabled || document.activeElement.closest('[hidden]')) close.focus({preventScroll:true});
  }
  entries.forEach((entry, i) => {
    [entry.original, entry.colourised].filter(Boolean).forEach(link => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (dialog.open) return;
        opener = link;
        scroll = [window.scrollX, window.scrollY];
        index = i;
        try { dialog.showModal(); } catch (_) { return; }
        event.preventDefault();
        document.documentElement.classList.add('photo-viewer-open');
        show(link === entry.colourised ? 'colourised' : 'original');
        close.focus({preventScroll:true});
      });
    });
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    ++request;
    picture.hidden = true;
    picture.removeAttribute('src');
    document.documentElement.classList.remove('photo-viewer-open');
    if (opener?.getClientRects().length) opener.focus({preventScroll:true});
    else if (opener) Array.from(opener.closest('figure').querySelectorAll('a[data-photo-open]')).find(link => link.getClientRects().length)?.focus({preventScroll:true});
    window.scrollTo(...scroll);
    opener = null;
    touch = drag = null;
  });
  originalButton.addEventListener('click', () => { if (version !== 'original') show('original', false); });
  colourButton.addEventListener('click', () => { if (version !== 'colourised') show('colourised', false); });
  prev.addEventListener('click', () => navigate(-1));
  next.addEventListener('click', () => navigate(1));
  minus.addEventListener('click', () => setZoom(zoom - 1));
  plus.addEventListener('click', () => setZoom(zoom + 1));
  fit.addEventListener('click', () => setZoom(1));
  dialog.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || zoom > 1) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      navigate(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => size(centre())).observe(stage);
  else window.addEventListener('resize', () => size(centre()));
  stage.addEventListener('pointerdown', event => {
    if (zoom <= 1 || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, left:stage.scrollLeft, top:stage.scrollTop};
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
    event.preventDefault();
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    stage.scrollLeft = drag.left - (event.clientX - drag.x);
    stage.scrollTop = drag.top - (event.clientY - drag.y);
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(name => stage.addEventListener(name, () => {
    drag = null; stage.classList.remove('is-dragging');
  }));
  const distance = touches => Math.hypot(touches[0].clientX-touches[1].clientX, touches[0].clientY-touches[1].clientY);
  stage.addEventListener('touchstart', event => {
    if (event.touches.length === 2) {
      touch = {pinch:true, distance:distance(event.touches), zoom};
    } else if (event.touches.length === 1) {
      touch = {x:event.touches[0].clientX, y:event.touches[0].clientY, zoom};
    }
  }, {passive:true});
  stage.addEventListener('touchmove', event => {
    if (touch?.pinch && event.touches.length === 2 && touch.distance > 0) {
      if (event.cancelable) event.preventDefault();
      setZoom(touch.zoom * distance(event.touches) / touch.distance);
    }
  }, {passive:false});
  stage.addEventListener('touchend', event => {
    if (touch && !touch.pinch && touch.zoom === 1 && zoom === 1 && event.changedTouches.length) {
      const dx = event.changedTouches[0].clientX - touch.x;
      const dy = event.changedTouches[0].clientY - touch.y;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) navigate(dx < 0 ? 1 : -1);
    }
    if (!event.touches.length) touch = null;
  }, {passive:true});
  stage.addEventListener('touchcancel', () => { touch = null; });
})();
