/* Keep preview, displayed version and native toggle in sync. */
const hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll('.photo-pair').forEach((figure) => {
  const toggle = figure.querySelector('.photo-toggle');
  const stage = figure.querySelector('.photo-stage');
  let preview = false;
  const endPreview = () => {
    if (preview) toggle.checked = false;
    preview = false;
  };
  stage.addEventListener('pointerenter', (event) => {
    if (hoverCapable.matches && event.pointerType !== 'touch' && !toggle.checked) {
      preview = true;
      toggle.checked = true;
    }
  });
  stage.addEventListener('pointerleave', endPreview);
  stage.addEventListener('pointercancel', endPreview);
  toggle.addEventListener('change', () => { preview = false; });
  hoverCapable.addEventListener('change', endPreview);
});
