/* Feedback on case study pages. Two entry points share one form:
   a floating "Feedback" button (appears after a little scrolling) and a strip at the end of the page.
   Posts to Formspree. While ENDPOINT is empty, nothing is shown. */
(function () {
  var ENDPOINT = 'https://formspree.io/f/mzeroqdk';
  if (!ENDPOINT) return;
  var main = document.querySelector('main');
  if (!main) return;

  var done = false;
  try { done = sessionStorage.getItem('fb-done') === '1'; } catch (e) {}

  var css = [
    '.fb{font-family:var(--font-sans,system-ui,sans-serif);color:var(--col-neutral,#141414)}',
    '.fb-strip{max-width:720px;margin:48px auto 0;padding:24px 28px;background:#fff;border:1.5px solid rgba(28,43,58,.08);border-radius:12px}',
    '.fb h2{font-family:var(--font-serif,Georgia,serif);font-weight:400;font-size:1.25rem;margin:0 0 4px;color:var(--col-primary,#1C2B3A)}',
    '.fb p{margin:0 0 14px;font-size:.9375rem;line-height:1.5}',
    '.fb fieldset{border:0;margin:0;padding:0}',
    '.fb-hide{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}',
    '.fb-opts{display:flex;flex-wrap:wrap;gap:8px}',
    '.fb-opts label{position:relative}',
    '.fb-opts input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}',
    '.fb-opts span{display:block;padding:9px 16px;border:1.5px solid rgba(28,43,58,.35);border-radius:999px;font-size:.9375rem;background:#fff}',
    '.fb-opts input:hover+span{background:var(--col-cream,#F7F4EF)}',
    '.fb-opts input:checked+span{background:var(--col-primary,#1C2B3A);border-color:var(--col-primary,#1C2B3A);color:#fff}',
    '.fb-opts input:focus-visible+span{outline:3px solid var(--col-accent,#B07846);outline-offset:2px}',
    '.fb-more{margin-top:16px}',
    '.fb-more[hidden]{display:none}',
    '.fb label.fb-l{display:block;font-size:.9375rem;margin-bottom:6px}',
    '.fb textarea{width:100%;min-height:84px;padding:10px 12px;font:inherit;font-size:.9375rem;border:1.5px solid rgba(28,43,58,.35);border-radius:8px;resize:vertical}',
    '.fb textarea:focus-visible{outline:3px solid var(--col-accent,#B07846);outline-offset:2px}',
    '.fb-send{margin-top:12px;font:inherit;font-size:.9375rem;font-weight:700;padding:10px 20px;border:0;border-radius:8px;background:var(--col-primary,#1C2B3A);color:#fff;cursor:pointer}',
    '.fb-send:hover{background:#000}',
    '.fb-send:focus-visible,.fb-fab:focus-visible,.fb-close:focus-visible{outline:3px solid var(--col-accent,#B07846);outline-offset:2px}',
    '.fb-send[disabled]{opacity:.6;cursor:default}',
    '.fb-status{margin:12px 0 0;font-size:.9375rem}',
    '.fb-trap{position:absolute;left:-9999px}',
    '.fb-fab{position:fixed;right:16px;bottom:16px;z-index:50;font:inherit;font-size:.9375rem;font-weight:700;padding:11px 18px;border:0;border-radius:999px;background:var(--col-primary,#1C2B3A);color:#fff;box-shadow:0 4px 16px rgba(0,0,0,.25);cursor:pointer;opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .2s,transform .2s}',
    '.fb-fab.is-on{opacity:1;transform:none;pointer-events:auto}',
    '.fb-fab:hover{background:#000}',
    '.fb-panel{position:fixed;right:16px;bottom:16px;z-index:60;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:20px;background:#fff;border:1.5px solid rgba(28,43,58,.15);border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.28)}',
    '.fb-panel[hidden]{display:none}',
    '.fb-close{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;border-radius:50%;background:transparent;font-size:1.25rem;line-height:1;cursor:pointer;color:var(--col-primary,#1C2B3A)}',
    '.fb-close:hover{background:var(--col-cream,#F7F4EF)}',
    '.fb-panel h2{padding-right:32px}',
    '@media(max-width:720px){.fb-strip{margin:40px 20px 0;padding:20px}}',
    '@media(prefers-reduced-motion:reduce){.fb-fab{transition:none}}',
    '@media print{.fb-strip,.fb-fab,.fb-panel{display:none!important}}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var opts = [['helpful', 'Helpful'], ['too-long', 'Too long'], ['unclear', 'Unclear'], ['not-relevant', 'Not what I was after']];
  var maxScroll = 0;
  window.addEventListener('scroll', function () {
    var h = document.documentElement;
    var p = Math.round(((window.scrollY + window.innerHeight) / h.scrollHeight) * 100);
    if (p > maxScroll) maxScroll = Math.min(p, 100);
  }, { passive: true });

  var forms = [];
  var n = 0;

  function build(where, headId) {
    n++;
    var id = 'fb' + n;
    var radios = opts.map(function (o) {
      return '<label><input type="radio" name="rating' + n + '" value="' + o[0] + '"><span>' + o[1] + '</span></label>';
    }).join('');
    var f = document.createElement('form');
    f.noValidate = true;
    f.innerHTML =
      '<fieldset><legend class="fb-hide">How did you find this page?</legend><div class="fb-opts">' + radios + '</div></fieldset>' +
      '<div class="fb-more" hidden><label class="fb-l" for="' + id + '-m">Which part? (optional)</label>' +
      '<textarea id="' + id + '-m" name="message" maxlength="1000"></textarea></div>' +
      '<input class="fb-trap" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button class="fb-send" type="submit">Send feedback</button>' +
      '<p class="fb-status" role="status" aria-live="polite"></p>';
    var more = f.querySelector('.fb-more');
    var status = f.querySelector('.fb-status');
    var btn = f.querySelector('.fb-send');

    f.addEventListener('change', function (e) {
      if (e.target.type !== 'radio') return;
      var v = e.target.value;
      more.hidden = v === 'helpful';
      status.textContent = '';
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var picked = f.querySelector('input[type=radio]:checked');
      if (!picked) { status.textContent = 'Pick one option first.'; return; }
      if (f.elements._gotcha.value) return;
      btn.disabled = true;
      status.textContent = 'Sending…';
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          rating: picked.value,
          message: f.elements.message.value,
          placement: where,
          page: location.pathname,
          title: document.title,
          scroll_depth_percent: maxScroll,
          referrer: document.referrer || ''
        })
      }).then(function (r) {
        if (!r.ok) throw new Error('bad status');
        thanks();
      }).catch(function () {
        btn.disabled = false;
        status.textContent = 'Sorry, that did not send. Please try again, or email me.';
      });
    });
    forms.push(f);
    return f;
  }

  /* Strip at the end of the page */
  var strip = document.createElement('section');
  strip.className = 'fb fb-strip';
  strip.setAttribute('aria-labelledby', 'fb-h');
  strip.innerHTML = '<h2 id="fb-h">Was this case study helpful?</h2><p>One click is plenty. It helps me make these pages better.</p>';
  strip.appendChild(build('end-of-page'));
  main.appendChild(strip);

  /* Floating button and panel */
  var fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'fb fb-fab';
  fab.textContent = 'Is this page helpful?';
  fab.setAttribute('aria-haspopup', 'dialog');
  fab.setAttribute('aria-expanded', 'false');

  var panel = document.createElement('div');
  panel.className = 'fb fb-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-labelledby', 'fb-ph');
  panel.innerHTML = '<button type="button" class="fb-close" aria-label="Close">×</button>' +
    '<h2 id="fb-ph">Is this page helpful?</h2><p>One click is plenty.</p>';
  panel.appendChild(build('floating'));
  document.body.appendChild(fab);
  document.body.appendChild(panel);

  function openPanel() {
    panel.hidden = false;
    fab.classList.remove('is-on');
    fab.setAttribute('aria-expanded', 'true');
    var first = panel.querySelector('input[type=radio]');
    if (first) first.focus();
  }
  function closePanel(refocus) {
    panel.hidden = true;
    fab.setAttribute('aria-expanded', 'false');
    if (!done) fab.classList.add('is-on');
    if (refocus) fab.focus();
  }
  fab.addEventListener('click', openPanel);
  panel.querySelector('.fb-close').addEventListener('click', function () { closePanel(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) closePanel(true);
  });

  function thanks() {
    done = true;
    try { sessionStorage.setItem('fb-done', '1'); } catch (e) {}
    forms.forEach(function (f) {
      f.querySelector('fieldset').hidden = true;
      f.querySelector('.fb-more').hidden = true;
      f.querySelector('.fb-send').hidden = true;
      f.querySelector('.fb-status').textContent = 'Thank you. That helps.';
    });
    fab.classList.remove('is-on');
    fab.hidden = true;
    setTimeout(function () { if (!panel.hidden) closePanel(false); }, 2500);
  }

  if (done) {
    fab.hidden = true;
    forms.forEach(function (f) {
      f.querySelector('fieldset').hidden = true;
      f.querySelector('.fb-send').hidden = true;
      f.querySelector('.fb-status').textContent = 'Thank you for your feedback.';
    });
  } else {
    /* Show the button once someone has read a little, or been here a while. */
    var show = function () { if (panel.hidden && !done) fab.classList.add('is-on'); };
    var onScroll = function () {
      if (window.scrollY > window.innerHeight * 0.6) { show(); window.removeEventListener('scroll', onScroll); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    setTimeout(show, 25000);
  }
})();
