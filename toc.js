/* Sticky table of contents for case study pages: lists every H2.section-title. */
(function () {
  var body = document.querySelector('.page-body');
  var h2s = document.querySelectorAll('.page-body h2.section-title');
  if (!body || h2s.length < 2) return;

  var css = document.createElement('style');
  css.textContent =
    '.toc{display:none}' +
    '@media (min-width:1340px){' +
    '.toc{display:block;position:fixed;top:120px;width:200px;left:calc(50% - 622px);' +
    'max-height:calc(100vh - 160px);overflow-y:auto;opacity:0;pointer-events:none;transition:opacity .2s}' +
    '.toc.is-visible,.toc:focus-within{opacity:1;pointer-events:auto}' +
    '.toc-heading{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;' +
    'color:var(--col-primary,#1C2B3A);margin:0 0 12px}' +
    '.toc ol{list-style:none;margin:0;padding:0;border-left:2px solid rgba(28,43,58,.15)}' +
    '.toc a{display:block;padding:6px 0 6px 14px;margin-left:-2px;border-left:2px solid transparent;' +
    'font-size:13px;line-height:1.4;font-weight:500;color:rgba(20,20,20,.75);text-decoration:none}' +
    '.toc a:hover{color:var(--col-primary,#1C2B3A)}' +
    '.toc a[aria-current="location"]{color:var(--col-primary,#1C2B3A);font-weight:700;' +
    'border-left-color:var(--col-accent,#B07846)}' +
    '.toc a:focus-visible{outline:2px solid var(--col-accent,#B07846);outline-offset:2px}' +
    '}' +
    'h2.section-title{scroll-margin-top:84px}';
  document.head.appendChild(css);

  // A div, not <nav>: the pages style the bare `nav` element as the site header.
  var toc = document.createElement('div');
  toc.className = 'toc';
  toc.setAttribute('role', 'navigation');
  toc.setAttribute('aria-label', 'Table of contents');
  toc.innerHTML = '<p class="toc-heading">On this page</p><ol></ol>';
  var list = toc.querySelector('ol');
  var links = [];

  h2s.forEach(function (h, i) {
    if (!h.id) h.id = 'section-' + (i + 1);
    var a = document.createElement('a');
    a.href = '#' + h.id;
    a.textContent = h.textContent.trim();
    var li = document.createElement('li');
    li.appendChild(a);
    list.appendChild(li);
    links.push({ a: a, h: h });
  });
  body.parentNode.insertBefore(toc, body);

  function update() {
    toc.classList.toggle('is-visible', body.getBoundingClientRect().top < 200);
    var current = links[0];
    links.forEach(function (l) {
      if (l.h.getBoundingClientRect().top <= 140) current = l;
    });
    links.forEach(function (l) {
      if (l === current) l.a.setAttribute('aria-current', 'location');
      else l.a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();
