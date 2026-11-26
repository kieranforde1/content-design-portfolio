/* Feedback strip for case study pages. Posts to Formspree.
   Set ENDPOINT to your form URL (https://formspree.io/f/xxxxxxxx). While it is empty, nothing is shown. */
(function () {
  var ENDPOINT = 'https://formspree.io/f/mzeroqdk';
  if (!ENDPOINT) return;
  var main = document.querySelector('main');
  if (!main) return;

  var css = [
    '.fb{max-width:720px;margin:48px auto 0;padding:24px 28px;background:#fff;border:1.5px solid rgba(28,43,58,.08);border-radius:12px;font-family:var(--font-sans,system-ui,sans-serif);color:var(--col-neutral,#141414)}',
    '.fb h2{font-family:var(--font-serif,Georgia,serif);font-weight:400;font-size:1.25rem;margin:0 0 4px;color:var(--col-primary,#1C2B3A)}',
    '.fb p{margin:0 0 14px;font-size:.9375rem;line-height:1.5}',
    '.fb fieldset{border:0;margin:0;padding:0}',
    '.fb legend{padding:0;font-size:.9375rem;margin-bottom:10px}',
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
    '.fb button{margin-top:12px;font:inherit;font-size:.9375rem;font-weight:700;padding:10px 20px;border:0;border-radius:8px;background:var(--col-primary,#1C2B3A);color:#fff;cursor:pointer}',
    '.fb button:hover{background:#000}',
    '.fb button:focus-visible{outline:3px solid var(--col-accent,#B07846);outline-offset:2px}',
    '.fb button[disabled]{opacity:.6;cursor:default}',
    '.fb-status{margin:12px 0 0;font-size:.9375rem}',
    '.fb-trap{position:absolute;left:-9999px}',
    '@media(max-width:720px){.fb{margin:40px 20px 0;padding:20px}}',
    '@media print{.fb{display:none}}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var opts = [
    ['helpful', 'Helpful'],
    ['too-long', 'Too long'],
    ['unclear', 'Unclear'],
    ['not-relevant', 'Not what I was after']
  ];
  var radios = opts.map(function (o) {
    return '<label><input type="radio" name="rating" value="' + o[0] + '" required><span>' + o[1] + '</span></label>';
  }).join('');

  var box = document.createElement('section');
  box.className = 'fb';
  box.setAttribute('aria-labelledby', 'fb-h');
  box.innerHTML =
    '<h2 id="fb-h">Was this case study useful?</h2>' +
    '<p>One click is plenty. It helps me make these pages better.</p>' +
    '<form novalidate>' +
      '<fieldset><legend class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)">How did you find this page?</legend>' +
      '<div class="fb-opts">' + radios + '</div></fieldset>' +
      '<div class="fb-more" hidden>' +
        '<label class="fb-l" for="fb-msg">Which part? (optional)</label>' +
        '<textarea id="fb-msg" name="message" maxlength="1000"></textarea>' +
      '</div>' +
      '<input class="fb-trap" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="submit">Send feedback</button>' +
      '<p class="fb-status" role="status" aria-live="polite"></p>' +
    '</form>';
  main.appendChild(box);

  var form = box.querySelector('form');
  var more = box.querySelector('.fb-more');
  var status = box.querySelector('.fb-status');
  var btn = box.querySelector('button');
  var maxScroll = 0;
  window.addEventListener('scroll', function () {
    var h = document.documentElement;
    var p = Math.round(((window.scrollY + window.innerHeight) / h.scrollHeight) * 100);
    if (p > maxScroll) maxScroll = Math.min(p, 100);
  }, { passive: true });

  form.addEventListener('change', function (e) {
    if (e.target.name !== 'rating') return;
    var v = e.target.value;
    more.hidden = !(v === 'too-long' || v === 'unclear' || v === 'not-relevant');
    status.textContent = '';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var picked = form.querySelector('input[name="rating"]:checked');
    if (!picked) { status.textContent = 'Pick one option first.'; return; }
    if (form.elements._gotcha.value) return;
    btn.disabled = true;
    status.textContent = 'Sending…';
    var data = {
      rating: picked.value,
      message: form.elements.message.value,
      page: location.pathname,
      title: document.title,
      scroll_depth_percent: maxScroll,
      referrer: document.referrer || ''
    };
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) {
      if (!r.ok) throw new Error('bad status');
      form.querySelector('fieldset').hidden = true;
      more.hidden = true;
      btn.hidden = true;
      status.textContent = 'Thank you. That helps.';
    }).catch(function () {
      btn.disabled = false;
      status.textContent = 'Sorry, that did not send. Please try again, or email me.';
    });
  });
})();
