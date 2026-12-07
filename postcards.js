// Postcards tab: glitter greeting cards sent from Blestyashki 3DS, grouped by recipient name.
(function () {
  var cfg = window.CANDLES_CONFIG || {};
  var CARDS = window.CARDS || [];
  var $ = function (id) { return document.getElementById(id); };
  var namesBox = $('pcNames'), feed = $('pcFeed'), title = $('pcTitle'), search = $('pcSearch');
  var allNames = [];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function ago(iso) {
    var sec = (Date.now() - Date.parse(iso)) / 1000;
    if (sec < 60) return 'just now';
    if (sec < 3600) return Math.floor(sec / 60) + ' min ago';
    if (sec < 86400) return Math.floor(sec / 3600) + ' h ago';
    return Math.floor(sec / 86400) + ' days ago';
  }

  function api(path, opts) {
    if (!cfg.url || !cfg.key) return Promise.reject(new Error('no config'));
    opts = opts || {};
    opts.headers = { apikey: cfg.key, 'Content-Type': 'application/json' };
    return fetch(cfg.url + path, opts).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function cardHtml(row) {
    var c = CARDS[row.card] || CARDS[0];
    return '<div class="pc">' +
      '<div class="pcimg"><img src="cards/' + c.key + '.jpg" alt="' + esc(c.ru) + '" loading="lazy">' +
      '<div class="pcsub">' + esc(c.en) + '</div></div>' +
      '<div class="pcto">To: <b>' + esc(row.name) + '</b>' +
      (row.sender ? ' &nbsp;&bull;&nbsp; From: <b>' + esc(row.sender) + '</b>' : '') +
      ' &nbsp;&bull;&nbsp; <span class="small">' + ago(row.created_at) + '</span></div></div>';
  }

  function showRows(rows, heading) {
    title.innerHTML = heading;
    feed.innerHTML = rows.length ? rows.map(cardHtml).join('') : '<p class="center">No cards yet... be the first!!!</p>';
  }

  function loadLatest() {
    api('/rest/v1/cards?select=card,name,sender,created_at&order=created_at.desc&limit=12')
      .then(function (rows) { showRows(rows, '&#10024; FRESH CARDS &#10024;'); })
      .catch(demo);
  }

  function loadName(name) {
    title.innerHTML = 'Loading cards for ' + esc(name) + '...';
    // case-insensitive exact match; ilike needs * and _ escaped
    var pat = name.replace(/[\\%_*]/g, function (c) { return '\\' + c; });
    api('/rest/v1/cards?select=card,name,sender,created_at&name=ilike.' + encodeURIComponent(pat) +
        '&order=created_at.desc&limit=100')
      .then(function (rows) { showRows(rows, '&#128140; CARDS FOR <span class="pcname">' + esc(name) + '</span> (' + rows.length + ')'); })
      .catch(function () { title.textContent = 'Could not load. Try again later.'; });
    feed.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderNames() {
    var q = (search.value || '').trim().toLowerCase();
    var list = allNames.filter(function (n) { return !q || n.name.toLowerCase().indexOf(q) >= 0; });
    namesBox.innerHTML = list.length ? list.map(function (n) {
      return '<a class="pcbtn" href="#cards/' + encodeURIComponent(n.name) + '">' + esc(n.name) + ' <sup>' + n.n + '</sup></a>';
    }).join(' ') : '<span class="small">nobody with that name yet</span>';
  }

  function loadNames() {
    api('/rest/v1/rpc/card_names', { method: 'POST', body: '{}' })
      .then(function (rows) { allNames = rows; renderNames(); })
      .catch(function () { namesBox.textContent = '(names unavailable)'; });
    api('/rest/v1/rpc/card_total', { method: 'POST', body: '{}' })
      .then(function (n) { $('pcTotal').textContent = String(n).padStart(6, '0'); })
      .catch(function () {});
  }

  function demo() {
    var now = new Date().toISOString();
    showRows([
      { card: 0, name: 'Mom (demo)', sender: 'your son', created_at: now },
      { card: 4, name: 'Everyone (demo)', sender: '', created_at: now },
      { card: 19, name: 'Grandma (demo)', sender: 'Lena', created_at: now },
    ], '&#10024; DEMO CARDS &#10024;');
  }

  function route() {
    var tab = location.hash.indexOf('#cards') === 0 ? 'cards' : 'candles';
    document.body.classList.toggle('on-cards', tab === 'cards');
    var tabs = document.querySelectorAll('.tabs a');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-tab') === tab);
    if (tab !== 'cards') return;
    var m = location.hash.match(/^#cards\/(.+)$/);
    if (m) loadName(decodeURIComponent(m[1]));
    else loadLatest();
  }

  // gallery of every card at the bottom of the tab
  $('pcAll').innerHTML = CARDS.map(function (c) {
    return '<div class="pcmini"><div class="pcimg"><img src="cards/' + c.key + '.jpg" alt="' + esc(c.ru) + '" loading="lazy">' +
      '<div class="pcsub">' + esc(c.en) + '</div></div></div>';
  }).join('');
  search.addEventListener('input', renderNames);
  window.addEventListener('hashchange', route);
  loadNames();
  route();
  setInterval(loadNames, 60000);
})();
