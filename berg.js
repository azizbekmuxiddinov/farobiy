/* Low-poly iceberg in plain canvas: one mesh, flat shading, orthographic, spins about its vertical axis. */
(function () {
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var AIR = ['#7FA9CC', '#A3C6E1', '#C7DFF1', '#E6F2FB', '#FFFFFF'];
  var SEA = ['#2479D6', '#3F97EA', '#66B4F6', '#93CEFC', '#C4E6FF'];
  var HOT = ['#D9A800', '#F2BE05', '#FFD21F', '#FFE05C', '#FFEE9E'];

  // cuts: fractions 0..1 of the depth where one layer ends and the next begins (last is 1)
  function mesh(seed, cuts, tall) {
    var r = rng(seed), N = 9, rings = [], i, k;
    function ring(y, rad, jy, jr, layer) {
      var p = [], off = r() * .5;
      for (i = 0; i < N; i++) {
        var a = (i + off + (r() - .5) * .45) / N * Math.PI * 2, q = rad * (1 + (r() - .5) * jr);
        p.push([Math.cos(a) * q, y + (r() - .5) * jy, Math.sin(a) * q]);
      }
      rings.push({ p: p, layer: layer });
    }
    var ox = (r() - .5) * .3, oz = (r() - .5) * .3;
    // above water: y in -1..0 (scaled by tip height)
    var air = [];
    (function () {
      var top = [ox, -1, oz], keep = rings; rings = [];
      ring(-.58, .36, .34, .5, -1); ring(-.24, .74, .2, .34, -1); ring(0, 1, 0, .16, -1);
      rings[0].p.forEach(function (v) { v[0] += ox * .6; v[2] += oz * .6; });
      air = faces([{ pt: top }].concat(rings), N, true); rings.last = rings[2]; keep.water = rings[2];
      var w = rings[2]; rings = keep; rings.push({ p: w.p, layer: 0 });
    })();
    // below: profile like the logo, a shoulder and then a long taper
    function prof(t) { return t < .1 ? 1 + t * .7 : 1.07 * Math.pow(1 - (t - .1) / .9, .82) + .02; }
    var prev = 0;
    cuts.forEach(function (c, li) {
      var span = c - prev, sub = Math.max(1, Math.round(span * (tall ? 9 : 5)));
      for (k = 1; k <= sub; k++) {
        var t = prev + span * k / sub, last = k === sub;
        if (t > .985) break;
        ring(t, prof(t), last ? 0 : span / sub * .55, last ? .22 : .42, li);
      }
      prev = c;
    });
    var sea = faces(rings.concat([{ pt: [(r() - .5) * .1, 1, 0], layer: cuts.length - 1 }]), N, false);
    return { air: air, sea: sea };
    function faces(rs, n, up) {
      var out = [];
      for (var a = 0; a < rs.length - 1; a++) {
        var A = rs[a], B = rs[a + 1], ly = B.layer;
        for (var j = 0; j < n; j++) {
          var j2 = (j + 1) % n;
          if (A.pt) out.push(f([A.pt, B.p[j2], B.p[j]], ly));
          else if (B.pt) out.push(f([A.p[j], A.p[j2], B.pt], ly));
          else if (r() > .5) { out.push(f([A.p[j], A.p[j2], B.p[j2]], ly)); out.push(f([A.p[j], B.p[j2], B.p[j]], ly)); }
          else { out.push(f([A.p[j], A.p[j2], B.p[j]], ly)); out.push(f([A.p[j2], B.p[j2], B.p[j]], ly)); }
        }
      }
      return out;
    }
    function f(v, layer) { return { v: v, layer: layer, n: (r() - .5) * .28 }; }
  }

  var WIND = -1;
  // o: {x, y (waterline), w (half width), tip, depth, rot, hot (layer index), grow 0..1}
  function draw(c, m, o) {
    var cs = Math.cos(o.rot), sn = Math.sin(o.rot);
    [['air', o.tip], ['sea', o.depth]].forEach(function (part) {
      var list = [], H = part[1], pal0 = part[0] === 'air' ? AIR : SEA;
      m[part[0]].forEach(function (f) {
        var p = f.v.map(function (v) { return [(v[0] * cs - v[2] * sn) * o.w, v[1] * H, (v[0] * sn + v[2] * cs) * o.w]; });
        var ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], az = p[1][2] - p[0][2], bx = p[2][0] - p[0][0], by = p[2][1] - p[0][1], bz = p[2][2] - p[0][2];
        var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        var mz = (p[0][2] + p[1][2] + p[2][2]) / 3;
        nx *= WIND; ny *= WIND; nz *= WIND; // every face is wound the same way, so one sign makes all normals point out
        if (nz < 0.01) return;
        var lit = nx * -.62 + ny * -.38 + nz * .5;
        var s = Math.max(0, Math.min(4, Math.round((lit + .45 + f.n) * 3.1)));
        list.push({ p: p, z: mz, c: (o.hot === f.layer && f.layer >= 0 && part[0] === 'sea' ? HOT : pal0)[s] });
      });
      list.sort(function (a, b) { return a.z - b.z; });
      c.lineWidth = .8; c.lineJoin = 'round';
      list.forEach(function (f) {
        c.beginPath(); c.moveTo(o.x + f.p[0][0], o.y + f.p[0][1]); c.lineTo(o.x + f.p[1][0], o.y + f.p[1][1]); c.lineTo(o.x + f.p[2][0], o.y + f.p[2][1]); c.closePath();
        c.fillStyle = c.strokeStyle = f.c; c.fill(); c.stroke();
      });
    });
  }
  function flag(c, x, y, h, t) {
    c.strokeStyle = '#06214A'; c.lineWidth = Math.max(1.5, h / 22); c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x, y - h); c.stroke();
    var w = h * .8, k = Math.sin(t * 2.4) * h * .05;
    c.fillStyle = '#FFD21F'; c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + w * .5, y - h + k * 2, x + w, y - h * .76 + k); c.lineTo(x, y - h * .5); c.closePath(); c.fill();
  }
  window.Berg = { mesh: mesh, draw: draw, flag: flag };
})();
