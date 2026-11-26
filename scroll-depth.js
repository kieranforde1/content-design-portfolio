/* Cookie-free scroll depth. Logs how far down each page people get (25, 50, 75, 100%) to Supabase.
   No cookies, no local storage, no IP or user ID. view_id is random and lives only in memory for this page view.
   The key below is Supabase's public (anon) key. It can only insert rows into one table. */
(function () {
  var URL = 'https://zqerszetpkmsnpbfminh.supabase.co/rest/v1/portfolio_scroll_depth';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpxZXJzemV0cGttc25wYmZtaW5oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NDYwMDQsImV4cCI6MjA3NzMyMjAwNH0.dbsoMse78pe2sFbLwVQLWoYf6G8bt1_ceE8WOn_Mzqs';

  if (location.protocol === 'file:' || /^(localhost|127\.)/.test(location.hostname)) return;
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
  if (!window.fetch || !window.crypto || !crypto.getRandomValues) return;

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  var viewId = uuid();
  var start = Date.now();
  var sent = {};
  var page = (location.pathname.replace(/\/$/, '') || '/').slice(0, 200);
  var ref = '';
  try { if (document.referrer) ref = new window.URL(document.referrer).hostname.slice(0, 200); } catch (e) {}
  var device = window.matchMedia('(max-width: 720px)').matches ? 'mobile' : 'desktop';

  function send(depth) {
    if (sent[depth]) return;
    sent[depth] = true;
    var body = JSON.stringify({
      view_id: viewId,
      page: page,
      depth: depth,
      seconds_on_page: Math.min(Math.round((Date.now() - start) / 1000), 86400),
      device: device,
      referrer: ref || null
    });
    try {
      fetch(URL, {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', 'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Prefer': 'return=minimal' },
        body: body
      }).catch(function () {});
    } catch (e) {}
  }

  send(0);

  var ticking = false;
  function check() {
    ticking = false;
    var el = document.documentElement;
    var total = el.scrollHeight - window.innerHeight;
    var pct = total <= 0 ? 100 : (window.scrollY / total) * 100;
    [25, 50, 75].forEach(function (m) { if (pct >= m) send(m); });
    if (pct >= 98) send(100);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(check); }
  }, { passive: true });
})();
