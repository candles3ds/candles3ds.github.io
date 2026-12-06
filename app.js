// Candles 3DS website: shows candles lit on 3DS consoles.
(function () {
  var BURN = [3600, 6 * 3600, 24 * 3600];
  var SIZE_NAME = ['small', 'medium', 'large'];
  var HEIGHT = [0.55, 0.75, 1.0];
  var SLOTS = 12;
  var cfg = window.CANDLES_CONFIG || {};

  // same ring of holders as on the 3DS (400x240 photo coordinates)
  function slotPos(i) {
    var a = (i / SLOTS) * 2 * Math.PI + 0.3;
    return { x: 308 + 70 * Math.cos(a), y: 111 + 8 * Math.sin(a) };
  }

  function remaining(c, now) {
    var r = 1 - (now - c.t) / BURN[c.size];
    return Math.max(0, Math.min(1, r));
  }

  function fmtLeft(sec) {
    if (sec <= 0) return 'burned out';
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return (h ? h + 'h ' : '') + m + 'min left';
  }

  function ago(sec) {
    if (sec < 60) return 'just now';
    if (sec < 3600) return Math.floor(sec / 60) + ' min ago';
    if (sec < 86400) return Math.floor(sec / 3600) + ' h ago';
    return Math.floor(sec / 86400) + ' days ago';
  }

  function demoCandles() {
    var n = Date.now() / 1000;
    return [
      { id: 1, t: n - 600, type: 0, size: 2, name: 'Grandma (demo)' },
      { id: 2, t: n - 3000, type: 1, size: 1, name: 'Tamagotchi (demo)' },
      { id: 3, t: n - 120, type: 0, size: 0, name: 'my 3DS battery (demo)' },
    ];
  }

  function load() {
    if (!cfg.url || !cfg.key) return Promise.resolve({ demo: true, list: demoCandles() });
    var since = new Date(Date.now() - BURN[2] * 1000).toISOString();
    var q = cfg.url + '/rest/v1/candles?select=id,created_at,type,size,slot,name&removed=eq.false' +
      '&created_at=gt.' + encodeURIComponent(since) + '&order=created_at.desc&limit=200';
    return fetch(q, { headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) {
        return {
          demo: false,
          list: rows.map(function (r) {
            return { id: r.id, t: Date.parse(r.created_at) / 1000, type: r.type, size: r.size, name: r.name, slot: r.slot };
          }),
        };
      });
  }

  var stand = document.getElementById('stand');
  var tip = document.getElementById('tip');

  function render(res) {
    var now = Date.now() / 1000;
    var live = res.list.filter(function (c) { return remaining(c, now) > 0; });
    stand.querySelectorAll('.candle').forEach(function (e) { e.remove(); });

    // same holder as on the 3DS; newest candle wins a taken holder, the rest fill free ones
    var taken = {}, placed = [];
    live.forEach(function (c) {
      if (c.slot != null && c.slot >= 0 && c.slot < SLOTS && !taken[c.slot]) { taken[c.slot] = 1; placed.push([c, c.slot]); }
    });
    live.forEach(function (c) {
      if (placed.some(function (p) { return p[0] === c; })) return;
      for (var k = 0; k < SLOTS; k++) if (!taken[k]) { taken[k] = 1; placed.push([c, k]); return; }
    });
    placed.forEach(function (pc) {
      var c = pc[0], p = slotPos(pc[1]);
      var img = document.createElement('img');
      img.src = 'img/candle.gif';
      img.className = 'candle';
      var h = 172 * HEIGHT[c.size] * (0.3 + 0.7 * remaining(c, now)) / 2; // px on the 400x240 photo
      img.style.left = (p.x / 400 * 100) + '%';
      img.style.top = ((p.y - h) / 240 * 100) + '%';
      img.style.height = (h / 240 * 100) + '%';
      img.style.zIndex = Math.round(p.y);
      img.alt = c.name;
      img.addEventListener('mousemove', function (ev) {
        var b = stand.getBoundingClientRect();
        tip.textContent = (c.type ? 'In memory of ' : 'For the health of ') + c.name;
        tip.style.left = (ev.clientX - b.left + 12) + 'px';
        tip.style.top = (ev.clientY - b.top + 12) + 'px';
        tip.style.display = 'block';
      });
      img.addEventListener('mouseleave', function () { tip.style.display = 'none'; });
      stand.appendChild(img);
    });

    var tb = document.getElementById('rows');
    tb.textContent = '';
    if (!live.length) {
      var tr = tb.insertRow();
      var td = tr.insertCell();
      td.colSpan = 5;
      td.textContent = 'No candles burning right now :( Light one from your 3DS!';
    }
    live.forEach(function (c) {
      var tr = tb.insertRow();
      tr.className = c.type ? 'rip' : 'health';
      [c.type ? '† In memory' : '+ Health', c.name, SIZE_NAME[c.size], ago(now - c.t),
        fmtLeft(BURN[c.size] - (now - c.t))].forEach(function (s) { tr.insertCell().textContent = s; });
    });

    document.getElementById('status').textContent = res.demo
      ? 'DEMO MODE: the candle database is not connected yet. These candles are fake.'
      : live.length + ' candle(s) burning right now. Updates every 30 seconds.';
  }

  function stats() {
    if (!cfg.url || !cfg.key) return Promise.resolve({ candles: 0, fund_cents: 0 });
    return fetch(cfg.url + '/rest/v1/rpc/stats', {
      method: 'POST', body: '{}',
      headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' },
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  function showStats(st) {
    document.getElementById('total').textContent = String(st.candles).padStart(6, '0');
    var c = st.fund_cents;
    document.getElementById('fund').textContent = '$' + Math.floor(c / 100).toLocaleString('en-US') + '.' + String(c % 100).padStart(2, '0');
    document.getElementById('fundbar').style.width = Math.min(100, c / 100000000 * 100) + '%';
  }

  function refresh() {
    stats().then(showStats).catch(function () {});
    load().then(render).catch(function (e) {
      document.getElementById('status').textContent = 'Could not reach the heavens (' + e.message + '). Retrying...';
    });
  }
  refresh();
  setInterval(refresh, 30000);

  // DONATE / ABOUT ME lead to the author's site (set in config.js)
  if (cfg.donateUrl) document.getElementById('donateBtn').href = cfg.donateUrl;
  if (cfg.aboutUrl) document.getElementById('aboutBtn').href = cfg.aboutUrl;
  else document.getElementById('aboutBtn').href = 'https://github.com/candles3ds';

  // fake visitor counter that only goes up
  var v = parseInt(localStorage.getItem('c3ds_visitor') || '0', 10) || (13000 + Math.floor(Math.random() * 9000));
  v += 1 + Math.floor(Math.random() * 7);
  localStorage.setItem('c3ds_visitor', v);
  document.getElementById('counter').textContent = String(v).padStart(6, '0');

  // music
  var audio = null;
  window.playSnd = function (n) {
    if (audio) audio.pause();
    audio = new Audio('snd/' + n + '.mp3');
    audio.loop = n === 'kyrie';
    audio.play();
  };
  window.stopSnd = function () { if (audio) audio.pause(); };

  // glitter cursor trail, obviously
  var last = 0;
  document.addEventListener('mousemove', function (e) {
    var t = Date.now();
    if (t - last < 60) return;
    last = t;
    var s = document.createElement('img');
    s.src = 'img/sparkle.gif';
    s.className = 'spark';
    s.style.left = (e.clientX - 8) + 'px';
    s.style.top = (e.clientY - 8) + 'px';
    document.body.appendChild(s);
    setTimeout(function () { s.remove(); }, 700);
  });
})();
