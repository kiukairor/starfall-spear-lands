const t0 = performance.now();
function poll() {
  document.title = 'H ready=' + HUMANS.ready + ' failed=' + HUMANS.failed + ' bases=' + Object.keys(HUMANS.bases).join(',') + ' t=' + Math.round(performance.now() - t0) + ' errs=' + (window.__errs || []).join(';') + ' log=' + HUMANS.log.join(', ');
  if (!HUMANS.ready && !HUMANS.failed) setTimeout(poll, 200);
}
poll();
