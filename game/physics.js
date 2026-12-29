/* 球的物理。固定步長，同樣的出手一定得到同樣的結果，所以能重播、能讓阿嬤先在心裡算一遍。 */
const PH = (() => {
  const W = 420, FLOOR = 690, R = 14, G = 1150, DT = 1 / 240, REL = 140, VMAX = 1250, WALL = 410, HALF = 31;
  /* 機關：box 方形、ball 圓形、bar 斜板。e 彈性，f 摩擦 */
  const NAME = { tank: '水塔', vent: '通風球', mat: '彈簧床', ac: '冷氣', dish: '小耳朵', lamp: '燈籠', floor: '地板', wall: '牆壁' };
  const hut = { id: 'wall', kind: 'box', x: -400, y: 470, w: 432, h: 300, e: .62, f: .92 };
  const wall = { id: 'wall', kind: 'box', x: WALL, y: -900, w: 400, h: 1800, e: .66, f: .94 };
  const ROOFS = [
    { key: 'dusk', name: '黃昏', rim: 335, props: [
      { id: 'tank', kind: 'box', x: 4, y: 336, w: 76, h: 112, e: .8, f: .96 },
      { id: 'vent', kind: 'ball', x: 196, y: 452, r: 25, e: .9, f: 1, spin: 230 },
      { id: 'mat', kind: 'box', x: 262, y: 650, w: 104, h: 40, e: .5, f: .96, spring: 640 },
      { id: 'ac', kind: 'box', x: 366, y: 178, w: 44, h: 40, e: .5, f: .9 }] },
    { key: 'night', name: '夜晚', rim: 310, props: [
      { id: 'dish', kind: 'bar', x1: 14, y1: 300, x2: 62, y2: 392, r: 6, e: .86, f: .98 },
      { id: 'lamp', kind: 'ball', x: 232, y: 250, r: 27, e: .72, f: .98 },
      { id: 'mat', kind: 'box', x: 214, y: 650, w: 104, h: 40, e: .5, f: .96, spring: 690 },
      { id: 'ac', kind: 'box', x: 366, y: 160, w: 44, h: 40, e: .5, f: .9 }] },
    { key: 'morning', name: '早晨', rim: 360, props: [
      { id: 'tank', kind: 'box', x: 118, y: 196, w: 92, h: 104, e: .8, f: .96 },
      { id: 'vent', kind: 'ball', x: 262, y: 520, r: 25, e: .9, f: 1, spin: -230 },
      { id: 'dish', kind: 'bar', x1: 12, y1: 330, x2: 54, y2: 424, r: 6, e: .86, f: .98 },
      { id: 'mat', kind: 'box', x: 296, y: 650, w: 104, h: 40, e: .5, f: .96, spring: 600 }] }];
  const CX = 358;
  const solids = r => r.solids || (r.solids = [
    ...r.props, wall, hut, { id: 'floor', kind: 'box', x: -900, y: FLOOR, w: 2400, h: 400, e: .7, f: .9 },
    { id: 'board', kind: 'box', x: 396, y: r.rim - 78, w: 14, h: 92, e: .62, f: .95 },
    { id: 'rim', kind: 'ball', x: CX - HALF, y: r.rim, r: 3, e: .55, f: .98 }, { id: 'rim', kind: 'ball', x: CX + HALF, y: r.rim, r: 3, e: .55, f: .98 }]);
  const start = (x, vx, vy) => ({ x, y: FLOOR - REL, vx, vy, a: 0, w: vx / 40, t: 0, chain: [], made: false, dead: false, floors: 0, low: 0 });
  function step(b, r, hit) {
    if (b.dead) return;
    b.t += DT; b.vy += G * DT; const py = b.y; b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT;
    if (b.made) { if (b.y > r.rim + 55) b.free = true; if (!b.free) { b.vx += (CX - b.x) * 90 * DT; b.vx *= .985; b.vy = Math.min(b.vy, 330) } }
    if (!b.made && b.vy > 0 && py < r.rim && b.y >= r.rim && Math.abs(b.x - CX) < HALF - 3) { b.made = true; b.madeT = b.t; hit && hit('net', b, Math.hypot(b.vx, b.vy)) }
    for (const s of solids(r)) {
      if (b.made && !b.free && (s.id === 'rim' || s.id === 'board')) continue;
      let nx, ny, d, rr = R;
      if (s.kind === 'box') { const qx = Math.max(s.x, Math.min(b.x, s.x + s.w)), qy = Math.max(s.y, Math.min(b.y, s.y + s.h)); nx = b.x - qx; ny = b.y - qy; d = nx * nx + ny * ny; if (d >= rr * rr) continue; d = Math.sqrt(d);
        if (d === 0) { const l = b.x - s.x, t = b.y - s.y, ri = s.x + s.w - b.x, bo = s.y + s.h - b.y, m = Math.min(l, t, ri, bo); nx = m === l ? -1 : m === ri ? 1 : 0; ny = m === t ? -1 : m === bo ? 1 : 0; if (nx) ny = 0; d = 1; rr = R + m + 1 } }
      else { let qx = s.x, qy = s.y; if (s.kind === 'bar') { const dx = s.x2 - s.x1, dy = s.y2 - s.y1, k = Math.max(0, Math.min(1, ((b.x - s.x1) * dx + (b.y - s.y1) * dy) / (dx * dx + dy * dy))); qx = s.x1 + dx * k; qy = s.y1 + dy * k } nx = b.x - qx; ny = b.y - qy; rr = R + s.r; d = nx * nx + ny * ny; if (d >= rr * rr) continue; d = Math.sqrt(d) || .01 }
      if (d >= rr) continue;
      nx /= d; ny /= d; b.x += nx * (rr - d); b.y += ny * (rr - d); const vn = b.vx * nx + b.vy * ny; if (vn >= 0) continue;
      const tx = -ny, ty = nx; let vt = b.vx * tx + b.vy * ty, out = -vn * s.e;
      if (s.spring && ny < -.7) { out = -vn * s.e + s.spring * [1, .55, .2][Math.min(2, b.sp || 0)]; b.sp = (b.sp || 0) + 1; out = Math.min(1080, out) } if (s.spin) { vt += s.spin; out = Math.max(out, 260) }
      vt *= s.f; b.vx = nx * out + tx * vt; b.vy = ny * out + ty * vt; b.w = vt / 14 * .6;
      if (-vn > 30) { if (!b.made && s.id !== 'rim' && s.id !== 'board' && !b.chain.includes(s.id)) b.chain.push(s.id); hit && hit(s.id, b, -vn, s) }
      if (s.id === 'floor') { b.floors++; if (b.made || b.floors > 3 || -vn < 60) b.dead = true }
    }
    if (b.vx * b.vx + b.vy * b.vy < 676) b.low += DT; else b.low = 0;
    if (b.x < -60 || b.x > 480 || b.t > 6 || b.low > .35 || b.y > 900) b.dead = true;
  }
  /* 能量已經到不了籃框就不必再算 */
  const spent = (b, r) => b.floors > 1 && b.y > r.rim && (b.vx * b.vx + b.vy * b.vy) / 2 < G * (b.y - r.rim);
  const run = (x, vx, vy, r) => { const b = start(x, vx, vy); while (!b.dead && !b.made) { step(b, r); if (spent(b, r)) b.dead = true } return b };
  const full = (x, vx, vy, r) => { const b = start(x, vx, vy); while (!b.dead && !b.made) step(b, r); return b };
  const key = (chain, x) => chain.length ? chain.join('>') : x > 215 ? 'near' : 'far';
  const title = (chain, x) => { const u = chain.map(c => NAME[c]); return !u.length ? (x > 215 ? '近投' : '遠投') : u.length === 1 ? u[0] + '球' : u.length <= 3 ? u.join('、') + '球' : u.length + ' 連彈' };
  return { W, FLOOR, R, G, DT, REL, VMAX, WALL, HALF, CX, ROOFS, NAME, start, step, run, full, key, title };
})();
if (typeof module !== 'undefined') module.exports = PH;
