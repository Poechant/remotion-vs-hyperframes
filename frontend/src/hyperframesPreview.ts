/**
 * Inject a tiny bridge into the saved/generated Hyperframes HTML so the
 * outer page can control its GSAP timeline via postMessage. The actual
 * play/pause/restart UI is rendered OUTSIDE the iframe (so it isn't
 * affected by the iframe's CSS transform: scale(...)).
 *
 * Protocol:
 *   parent → iframe: { type: "hf-cmd", action: "play" | "pause" | "restart" }
 *   iframe → parent: { type: "hf-state", status: "playing" | "paused" | "complete" }
 */
const BRIDGE_SCRIPT = `
<script>
(function () {
  function init() {
    var tlMap = window.__timelines || {};
    var ids = Object.keys(tlMap);
    if (ids.length === 0) return;
    var tl = tlMap[ids[0]];
    if (!tl || typeof tl.play !== 'function') return;

    function notify(status) {
      try { parent.postMessage({ type: 'hf-state', status: status }, '*'); } catch (e) {}
    }

    tl.eventCallback('onComplete', function () { notify('complete'); });

    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.type !== 'hf-cmd') return;
      if (d.action === 'play')    { tl.play();    notify('playing'); }
      if (d.action === 'pause')   { tl.pause();   notify('paused'); }
      if (d.action === 'restart') { tl.restart(); notify('playing'); }
    });

    tl.play();
    notify('playing');
  }

  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init);
})();
</script>
`;

export function injectHyperframesController(html: string): string {
  if (!html) return html;
  if (html.includes("</body>")) {
    return html.replace("</body>", BRIDGE_SCRIPT + "\n</body>");
  }
  return html + BRIDGE_SCRIPT;
}
