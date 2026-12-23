(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var C = window.COURSES, T = window.T, HANDLE = 'farobiy';
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var S = { lang: 'uz', course: 'data', time: null, ask: null, name: '' };
  try { var l = localStorage.getItem('farobiy-lang'); if (l === 'ru' || l === 'uz') S.lang = l; } catch (e) {}
  var cur = function () { return C.filter(function (c) { return c.id === S.course; })[0]; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };

  var nb = function (s) { return esc(s).replace(/(\d) (?=[a-zа-яё])/gi, '$1\u00a0').replace(/\d–\d(?:\u00a0[^\s<,]+)?/g, '<i class="nw">$&</i>'); };

  /* ---------- text ---------- */
  function applyLang() {
    var t = T[S.lang];
    document.documentElement.lang = S.lang; document.title = t.title;
    $('meta[name=description]').content = t.desc;
    $$('[data-t]').forEach(function (n) { n.textContent = t[n.dataset.t]; });
    $$('[data-aria]').forEach(function (n) { n.setAttribute('aria-label', t[n.dataset.aria]); });
    $$('[data-alt]').forEach(function (n) { n.alt = t[n.dataset.alt]; });
    $$('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === S.lang); });
    $('#name').placeholder = t.namePh;
    $('#fleet').innerHTML = C.map(function (c) {
      return '<button type="button" data-c="' + c.id + '" style="--d:' + c.months + '" aria-label="' + esc(c[S.lang].name + ', ' + c[S.lang].dur) + '"><span>' + c[S.lang].short.map(esc).join('<br>') + '</span></button>';
    }).join('');
    $('#tabs').innerHTML = C.map(function (c) { return '<button type="button" data-c="' + c.id + '">' + esc(c[S.lang].name) + '</button>'; }).join('');
    $('.bands').innerHTML = [3, 6, 9, 12, 15].map(function (n) { return '<div><span>' + t.depth(n) + '</span></div>'; }).join('');
    $('#qs').innerHTML = t.qs.map(function (q) { return '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('');
    renderCourse(); renderForm();
  }
  function renderCourse() {
    var c = cur(), x = c[S.lang], t = T[S.lang];
    $$('#fleet button, #tabs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.c === c.id); });
    $('#rName').textContent = x.name; $('#rLine').innerHTML = nb(x.line);
    $('#dName').textContent = x.name; $('#dAbout').textContent = x.about; $('#dTip').textContent = x.tip;
    $('#dTopics').innerHTML = x.topics.map(function (p, i) { return '<li data-i="' + i + '"' + (c.stages ? ' style="--h:' + c.stages[i] + '"' : '') + '><b>' + nb(p[0]) + '</b><span>' + nb(p[1]) + '</span></li>'; }).join('');
    $('#dFacts').innerHTML = x.facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + nb(f[1]) + '</dd></div>'; }).join('');
    $('#dSign').textContent = t.signThis(x.name); $('#barName').textContent = x.name;
    hot = -1; layoutBerg();
  }
  function opts(box, list, val, name) {
    box.innerHTML = list.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + esc(o[0]) + '"' + (o[0] === val ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('');
  }
  function renderForm() {
    var t = T[S.lang], a = cur().ask;
    opts($('#oCourse'), C.map(function (c) { return [c.id, c[S.lang].name]; }), S.course, 'course');
    opts($('#oTime'), [['09:00', '09:00'], ['17:00', '17:00'], ['19:00', '19:00'], ['any', t.any]], S.time, 'time');
    $('#askBox').hidden = !a;
    if (a) { $('#askL').textContent = t[a]; opts($('#oAsk'), t[a + 'O'].map(function (o, i) { return [String(i), o]; }), S.ask, 'ask'); }
    renderMsg();
  }
  function message() {
    var t = T[S.lang], m = t.m, a = cur().ask, r = [m.hi, '', m.course + ': ' + cur()[S.lang].name];
    if (S.time) r.push(m.time + ': ' + (S.time === 'any' ? t.any.toLowerCase() : S.time));
    if (a && S.ask !== null) r.push(m[a] + ': ' + t[a + 'O'][+S.ask].replace(/^[A-ZА-ЯЁ](?=[a-zа-яё‘])/, function (x) { return x.toLowerCase(); }));
    if (S.name.trim()) r.push(m.name + ': ' + S.name.trim());
    r.push('', m.end);
    return r.join('\n');
  }
  function renderMsg() {
    var t = T[S.lang], a = cur().ask, n = $('#askN');
    var show = a && S.ask !== null && S.ask !== '0';
    n.hidden = !show; if (show) n.textContent = t[a + 'Note'];
    $('#msg').textContent = message();
  }
  function pick(id, from) {
    if (id === S.course) { spin.v += .05; return; }
    var old = cur().ask; S.course = id; if (cur().ask !== old) S.ask = null;
    spin.v = still.matches ? 0 : .16; rise = still.matches ? 0 : 1;
    renderCourse(); if (from !== 'form') renderForm(); else { var a = cur().ask; $('#askBox').hidden = !a; if (a) { $('#askL').textContent = T[S.lang][a]; opts($('#oAsk'), T[S.lang][a + 'O'].map(function (o, i) { return [String(i), o]; }), S.ask, 'ask'); } renderMsg(); }
    kick();
  }

  /* ---------- links ---------- */
  var tg = null;
  function openTg(url) {
    if (tg && tg.openTelegramLink) { try { tg.openTelegramLink(url); return; } catch (e) {} }
    var w = window.open(url, '_blank'); if (w) { try { w.opener = null; } catch (e) {} } else location.href = url;
  }
  var chat = function (text) { return 'https://t.me/' + HANDLE + '?text=' + encodeURIComponent(text); };
  function initTg() {
    var w = window.Telegram && window.Telegram.WebApp; if (!w || (!w.initData && (!w.platform || w.platform === 'unknown'))) return;
    tg = w; document.documentElement.classList.add('tg');
    [function () { w.ready(); }, function () { w.expand(); }, function () { w.setHeaderColor('#CFE6F6'); }, function () { w.setBackgroundColor('#CFE6F6'); }, function () { w.setBottomBarColor('#052C63'); }, function () { if (w.disableVerticalSwipes) w.disableVerticalSwipes(); }]
      .forEach(function (f) { try { f(); } catch (e) {} });
    function safe() { var a = w.safeAreaInset || {}, b = w.contentSafeAreaInset || {}; document.documentElement.style.setProperty('--sat', ((a.top || 0) + (b.top || 0)) + 'px'); document.documentElement.style.setProperty('--sab', ((a.bottom || 0) + (b.bottom || 0)) + 'px'); }
    safe(); try { w.onEvent('safeAreaChanged', safe); w.onEvent('contentSafeAreaChanged', safe); } catch (e) {}
  }
  if (window.Telegram) initTg(); else $('#tgjs').addEventListener('load', initTg);

  /* ---------- drawing ---------- */
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var fC = $('#fleetC'), bC = $('#bergC'), fx = fC.getContext('2d'), bx = bC.getContext('2d');
  var F = null, B = null, hot = -1, spin = { a: .4, v: 0 }, rise = 0, t0 = performance.now(), raf = 0, vis = { f: true, b: false };
  var even = function (c) { var n = c.uz.topics.length, tot = 0, s = 0; if (c.stages) { c.stages.forEach(function (x) { tot += x; }); return c.stages.map(function (x) { s += x; return s / tot; }); } return c.uz.topics.map(function (_, i) { return (i + 1) / n; }); };
  C.forEach(function (c, i) { c.seed = [11, 7, 23, 5, 42, 17][i]; c.mini = Berg.mesh(c.seed, [1], c.months > 8); });

  function size(cv, w, h) { cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  function layoutFleet() {
    var box = $('.sea-in').getBoundingClientRect(), cs = getComputedStyle($('.sea')), m = $('.bands div').getBoundingClientRect().height / 3, sky = parseFloat(cs.getPropertyValue('--sky')), pad = 26;
    size(fC, box.width, sky + pad + 15 * m + 10); fC.style.top = -(sky + pad) + 'px';
    F = { m: m, sky: sky, y: sky + pad, w: box.width, h: sky + pad + 15 * m + 10, cols: $$('#fleet button').map(function (b) { var r = b.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, w: r.width }; }) };
  }
  function layoutBerg() {
    var c = cur(), li = $$('#dTopics li'); if (!li.length) return;
    var box = $('.d-berg').getBoundingClientRect(), body = $('#diveBody').getBoundingClientRect(), wy = parseFloat(getComputedStyle($('#diveBody')).getPropertyValue('--tip'));
    var f = li[0].getBoundingClientRect(), z = li[li.length - 1].getBoundingClientRect(), first = f.top - body.top, end = z.bottom - body.top, depth = end - wy;
    var cuts = li.map(function (n) { return (n.getBoundingClientRect().bottom - body.top - wy) / depth; }); cuts[cuts.length - 1] = 1;
    size(bC, box.width, end + 12);
    B = { w: box.width, h: end + 12, y: wy, tip: Math.min(wy - 46, box.width * .72), depth: depth, half: Math.min(box.width * .43, 170), cuts: cuts, m: Berg.mesh(c.seed, cuts, true) };
    kick();
  }
  var ease = function (x) { return 1 - Math.pow(1 - x, 4); };
  function frame(now) {
    raf = 0; var t = (now - t0) / 1000, R = still.matches;
    if (vis.f && F) {
      fx.setTransform(DPR, 0, 0, DPR, 0, 0); fx.clearRect(0, 0, F.w, F.h);
      C.forEach(function (c, i) {
        var k = F.cols[i], on = c.id === S.course, g = R ? 1 : ease(Math.max(0, Math.min(1, (t - .1 - i * .09) / 1.1)));
        c.rot = (c.rot === undefined ? i * 1.3 : c.rot) + (R ? 0 : (on ? .009 : .0022));
        var half = Math.min(k.w * .43, 74), bob = R ? 0 : Math.sin(t * .9 + i * 1.7) * .012, tip = F.sky * (.62 + (i * 37 % 10) / 32);
        if (g <= 0) return;
        Berg.draw(fx, c.mini, { x: k.x, y: F.y, w: half, tip: tip * (g + bob), depth: c.months * F.m * g, rot: c.rot, hot: -1 });
        if (on && g > .9) { var p = c.mini.air[0].v[0]; Berg.flag(fx, k.x + (p[0] * Math.cos(c.rot) - p[2] * Math.sin(c.rot)) * half, F.y - tip * (1 + bob), F.sky * .3, R ? 0 : t); }
      });
    }
    if (vis.b && B) {
      if (!drag) { spin.a += spin.v + (R ? 0 : .0028); spin.v *= .955; }
      rise *= .9; if (rise < .002) rise = 0;
      bx.setTransform(DPR, 0, 0, DPR, 0, 0); bx.clearRect(0, 0, B.w, B.h);
      var x = B.w / 2, gd = 1 - rise * .5;
      Berg.draw(bx, B.m, { x: x, y: B.y, w: B.half, tip: B.tip * gd, depth: B.depth * gd, rot: spin.a, hot: hot });
      // slices, like the cut line in the logo
      if (!rise) { bx.globalCompositeOperation = 'destination-out'; bx.fillStyle = '#000'; [0].concat(B.cuts.slice(0, -1)).forEach(function (c) { bx.fillRect(0, B.y + c * B.depth - 1, B.w, 2.5); }); bx.globalCompositeOperation = 'source-over'; }
      var q = B.m.air[0].v[0]; Berg.flag(bx, x + (q[0] * Math.cos(spin.a) - q[2] * Math.sin(spin.a)) * B.half, B.y - B.tip * gd, 34, R ? 0 : t);
    }
    if (!R && !document.hidden && (vis.f || vis.b)) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { vis[e.target === fC ? 'f' : 'b'] = e.isIntersecting; }); kick(); });
    io.observe(fC); io.observe(bC);
    var seen = {}, bar = $('#bar'), bo = new IntersectionObserver(function (es) { es.forEach(function (e) { seen[e.target.id || e.target.className] = e.isIntersecting; }); bar.hidden = !seen.dive || !!seen.sign || !!seen.readout || !!seen.dSign; }, { rootMargin: '-10% 0px -8% 0px' });
    ['#dive', '#sign', '.readout', '#dSign'].forEach(function (q) { bo.observe($(q)); });
  } else vis.b = true;
  document.addEventListener('visibilitychange', kick);

  var drag = null;
  bC.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, a: spin.a }; try { bC.setPointerCapture(e.pointerId); } catch (x) {} });
  bC.addEventListener('pointermove', function (e) { if (!drag) return; var d = (e.clientX - drag.x) / B.half; spin.v = -(d * .9) * .06; spin.v = Math.max(-.12, Math.min(.12, (drag.a - d * .9) - spin.a)); spin.a = drag.a - d * .9; kick(); });
  ['pointerup', 'pointercancel'].forEach(function (n) { bC.addEventListener(n, function () { drag = null; kick(); }); });

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-c]'); if (b) return pick(b.dataset.c);
    b = e.target.closest('[data-lang]'); if (b) { S.lang = b.dataset.lang; try { localStorage.setItem('farobiy-lang', S.lang); } catch (x) {} $('#nameErr').textContent = ''; $('#name').removeAttribute('aria-invalid'); applyLang(); layoutFleet(); kick(); return; }
    b = e.target.closest('[data-tg]'); if (b && tg) { e.preventDefault(); openTg(b.href); return; }
    b = e.target.closest('a[href^="#"]'); if (b) { var n = $(b.getAttribute('href')); if (n) { e.preventDefault(); n.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); } }
  });
  var tl = $('#dTopics');
  ['pointerover', 'click'].forEach(function (n) { tl.addEventListener(n, function (e) { var li = e.target.closest('li'); if (!li) return; hot = +li.dataset.i; mark(); }); });
  tl.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hot = -1; mark(); } });
  function mark() { $$('#dTopics li').forEach(function (n, i) { n.classList.toggle('on', i === hot); }); kick(); }

  $('#form').addEventListener('change', function (e) {
    var n = e.target.name, v = e.target.value;
    if (n === 'course') pick(v, 'form'); else if (n === 'time') { S.time = v; renderMsg(); } else if (n === 'ask') { S.ask = v; renderMsg(); }
  });
  $('#name').addEventListener('input', function (e) { S.name = e.target.value; if (S.name.trim()) { $('#nameErr').textContent = ''; e.target.removeAttribute('aria-invalid'); } renderMsg(); });
  $('#form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!S.name.trim()) { $('#nameErr').textContent = T[S.lang].nameErr; $('#name').setAttribute('aria-invalid', 'true'); $('#name').focus(); return; }
    openTg(chat(message()));
  });
  $('#backB').addEventListener('click', function () { openTg(chat(T[S.lang].backM)); });
  var ct;
  $('#copy').addEventListener('click', function () {
    var b = this, text = message(), done = function (ok) { b.textContent = T[S.lang][ok ? 'copied' : 'copyFail']; clearTimeout(ct); ct = setTimeout(function () { b.textContent = T[S.lang].copy; }, 2200); };
    function old() { var a = document.createElement('textarea'), ok = false; a.value = text; a.style.position = 'fixed'; a.style.opacity = 0; document.body.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); done(ok); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, old); else old();
  });

  var rs; addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { layoutFleet(); layoutBerg(); kick(); }, 80); });
  applyLang(); layoutFleet(); kick();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layoutFleet(); layoutBerg(); });
})();
