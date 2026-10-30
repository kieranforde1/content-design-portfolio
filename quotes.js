/* Hangs .tq--aside quotes in the right margin, level with the paragraph above, when they fit.
   Falls back to inline (the default) if there is no room or the aside would overlap another aside or a visual. */
(function () {
  var body = document.querySelector('.page-body');
  var asides = Array.prototype.slice.call(document.querySelectorAll('.tq--aside'));
  if (!body || !asides.length) return;

  var WIDTH = 240, GAP = 24, PAD = 40, SPACING = 12;
  var BLOCKERS = 'figure.visual, figure.embed, figure.flow, figure.es-compare, .glance, .table-wrap';
  var queued = false;

  function overlaps(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  function reset() {
    asides.forEach(function (el) {
      el.classList.remove('tq--placed');
      el.style.top = el.style.left = '';
    });
  }

  function layout() {
    queued = false;
    reset();
    if (window.matchMedia('print').matches) return;

    var box = body.getBoundingClientRect();
    var room = document.documentElement.clientWidth - (box.right + WIDTH + GAP - PAD);
    if (room < 0) return;

    if (getComputedStyle(body).position === 'static') body.style.position = 'relative';
    var candidates = asides.filter(function (el) {
      var anchor = el.previousElementSibling;
      return anchor && /^(P|UL|OL)$/.test(anchor.tagName);
    });

    // Take every candidate out of the flow, then place each level with its paragraph.
    candidates.forEach(function (el) { el.classList.add('tq--placed'); });
    var origin = body.getBoundingClientRect();
    candidates.forEach(function (el) {
      el.style.left = (origin.width - PAD + GAP) + 'px';
      el.style.top = (el.previousElementSibling.getBoundingClientRect().top - origin.top) + 'px';
    });

    var blockers = Array.prototype.slice.call(body.querySelectorAll(BLOCKERS));
    var kept = [];
    candidates.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var clash = kept.some(function (k) {
        var kr = k.getBoundingClientRect();
        return r.top < kr.bottom + SPACING && r.bottom + SPACING > kr.top;
      }) || blockers.some(function (b) { return overlaps(r, b.getBoundingClientRect()); });
      if (clash) {
        el.classList.remove('tq--placed');
        el.style.top = el.style.left = '';
        if (window.console) console.info('Quote kept inline: it would overlap another aside or a visual.', el);
      } else {
        kept.push(el);
      }
    });
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(layout);
  }

  layout();
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  window.addEventListener('beforeprint', layout);
  window.addEventListener('afterprint', queue);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  Array.prototype.forEach.call(document.querySelectorAll('figure.embed iframe'), function (f) {
    f.addEventListener('load', queue);
  });
  if (window.ResizeObserver) new ResizeObserver(queue).observe(body);
})();
