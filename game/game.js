{
const { W, FLOOR, R, DT, REL, VMAX, CX, ROOFS } = PH, $ = i => document.getElementById(i), cv = $('c'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a);
const EXTRA = 300;
let vw, vh, s, ox, oy, bg, cam = 0, camTo = 0, T = 0, last = 0, roofI = 0, roof = ROOFS[0], net = ART.net(roof.rim), shake = 0, zoom = 1, hitAt = {}, parts = [], trail = [];
/* st：title 開頭、aim 瞄準、fly 飛行、wait 過場、end 結束 */
let st = 'title', P = null, turn = 0, role = 'set', tries = 0, dry = 0, dares = 0, rounds = 0, dare = null, used = new Set(), aim = null, ball = null, best = null, walk = 0, after = null, think = null, replay = null, stepT = 0;
const cur = () => P[turn], foe = () => P[1 - turn];

function size() {
  if (innerWidth < 50 || innerHeight < 50) return;   // 剛載入時尺寸可能是 0，等下一格再量
  const d = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight; cv.width = vw * d; cv.height = vh * d; s = Math.min(vw / W, vh / (vh < 480 ? 640 : 770)); ox = (vw - W * s) / 2; oy = vh - 770 * s;
  bg = document.createElement('canvas'); bg.width = cv.width; bg.height = (vh + EXTRA) * d; paintBg(); lift() }
/* 開頭與結尾：鏡頭往下看，讓人物站在卡片上方 */
const lift = () => { const e = st === 'title' ? document.querySelector('.pick') : st === 'end' ? $('again') : st === 'zoo' ? $('z0') : null; camTo = e ? clamp(vh - e.getBoundingClientRect().top - 60 * s + 8, 0, EXTRA) : 0 };
function paintBg() { if (!bg) return; const b = bg.getContext('2d'), d = cv.width / vw; b.setTransform(s * d, 0, 0, s * d, ox * d, oy * d); ART.scene(b, roof, -ox / s, (vw - ox) / s, -oy / s, (vh + EXTRA - oy) / s) }
function setRoof(i) { roofI = i % ROOFS.length; roof = ROOFS[roofI]; net = ART.net(roof.rim); hitAt = {}; $('roof').textContent = '換個頂樓：現在是' + roof.name; paintBg() }

/* ---------- 流程 ---------- */
const later = (t, f) => { after = { t: T + t, f } };
const pop = (t, bad) => { const e = $('pop'); e.textContent = e.dataset.t = t; e.style.fontSize = t.length > 5 ? 'clamp(30px,' + Math.floor(82 / t.length) + 'vw,84px)' : ''; e.className = 'big'; void e.offsetWidth; e.className = bad ? 'big go bad' : 'big go' };
function hud() { P.forEach((p, i) => { const e = $('p' + i); e.className = 'pl' + (i === turn && st !== 'end' ? ' on' : ''); e.innerHTML = '<span></span>' + ART.badge(p.cat, p.ani); e.firstChild.textContent = ART.WHO[p.who].name; e.setAttribute('aria-label', ART.WHO[p.who].name + '，' + '長了 ' + p.cat + ' 塊' + ART.ANI[p.ani].name) }) }
const say = (a, b = '') => { const e = $('say'); e.textContent = a; if (b) { const m = document.createElement('small'); m.textContent = b; e.append(m) } };
const left = () => (role === 'set' ? 3 : 2) - tries;
function start(who) {
  after = think = ball = loose = aim = drag = null; $('pop').className = 'big';  SND.boot(); P = [{ who: 'kid', ani: mine[0], x: 150, cat: 0, mood: 'calm' }, { who, ani: mine[1], x: 236, cat: 0, mood: 'calm', ai: who === 'gran' }]; used = new Set(); best = null; replay = null; dry = dares = rounds = 0; turn = 0; role = 'set'; tries = 0; dare = null; parts = [];
  $('title').hidden = $('end').hidden = $('zoo').hidden = true; $('game').hidden = false; camTo = 0; paintBg(); ready(true) }
/* 開場前各選一種動物，記在這台裝置 */
const KEYS = Object.keys(ART.ANI), mine = (() => { try { const v = JSON.parse(localStorage.getItem('wildshot')); if (Array.isArray(v) && v.length === 2 && v.every(k => KEYS.includes(k))) return v } catch (_) { } return ['dog', 'cat'] })();
function zoo(who) {
  SND.boot(); st = 'zoo'; ball = loose = after = null; $('title').hidden = $('end').hidden = $('game').hidden = true; $('zoo').hidden = false;
  P = [{ who: 'kid', ani: mine[0], x: 122, tx: 122, cat: 3, mood: 'happy' }, { who, ani: mine[1], x: 262, tx: 262, cat: 3, mood: 'happy' }];
  pick(0, true); lift() }
/* 十二種放在一張表，兩個人輪流選 */
let picker = 0, seen = false;
function pick(i, first) {
  if (first) seen = false; picker = i; if (i) seen = true; const p = P[i], other = ART.WHO[P[1].who].name;
  const names = () => P.forEach((q, n) => { const b = $('z' + n); b.textContent = ART.WHO[q.who].name + '：' + ART.ANI[q.ani].name; b.setAttribute('aria-pressed', n === picker) }); names(); $('play').textContent = seen ? '開始' : '換' + other + '選';
  $('zg').replaceChildren(...KEYS.map(k => { const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'); c.width = c.height = 168; const q = c.getContext('2d', { willReadFrequently: true }), tall = !/dog|bear|dino/.test(k), z = tall ? 1.8 : 2.1; q.scale(z, z); ART.guy(q, p.who, 84 / z, { kid: 129, gran: 143 }[p.who] + (tall ? 8 : 0) || (tall ? 158 : 148), { cat: 2, ani: k, mood: 'happy', t: 1 }); t.textContent = ART.ANI[k].name; b.append(c, t); b.dataset.k = k; b.setAttribute('aria-pressed', p.ani === k);
    b.onclick = () => { mine[i] = p.ani = k; p.grow = 0; p.jump = 1; try { localStorage.setItem('wildshot', JSON.stringify(mine)) } catch (_) { } SND.voice(k); puff(p.x, FLOOR - 90); names(); for (const x of $('zg').children) x.setAttribute('aria-pressed', x === b) }; return b })) }
function place() { const a = cur(), b = foe(); if (a.ai && role === 'set') a.go = rand(90, 255); a.tx = clamp(role === 'copy' ? dare.x : a.ai ? a.go : a.x, 82, 262); if (Math.abs(b.x - a.tx) < 74) b.tx = a.tx > 170 ? a.tx - 88 : a.tx + 88; else b.tx = b.x }
function ready(first) {
  if (rounds >= 14 && role === 'set') { const [p, q] = P; if (p.cat === q.cat) { p.cat = q.cat = 3 } else turn = p.cat > q.cat ? 0 : 1; return over() }
  st = 'aim'; demo = !!first && !cur().ai; ball = null; trail = []; aim = null; walk = 0; think = null; place(); cur().mood = role === 'copy' ? 'worry' : 'calm'; foe().mood = role === 'copy' ? 'happy' : 'calm'; hud(); const n = ART.WHO[cur().who].name;
  if (role === 'set') say(n + '出招', tries ? '還有 ' + left() + ' 次' : rounds > 7 ? '最後幾球，沒投成也會長一塊' : first || !used.size ? '投進一球，給' + ART.WHO[foe().who].name + '學' : '這招不能跟前面一樣');
  else say('換' + n + '學', need() + (tries ? '，最後 1 次' : rounds > 8 ? '，沒進長兩塊' : ''));
  $('L').disabled = $('Rt').disabled = role === 'copy' || !!cur().ai; $('tip').textContent = cur().ai ? '' : role === 'copy' ? '站在一樣的地方，往後拉再放開' : first ? '按住畫面，往後拉再放開' : '走到你想投的地方，往後拉再放開';
  if (cur().ai) { $('tip').textContent = '阿嬤在算…'; think = { t: T + 1.1, best: [], n: 0 } } }
const need = () => { const c = dare.chain; return c.length ? '要先碰到' + c.map(i => PH.NAME[i]).join('和') : '從這裡投進就好' };
/* 只幫孩子，而且只幫一點點：修正後的球路不能離開畫面上看到的瞄準線。大人和阿嬤都不幫 */
const guide = who => (who === 'kid' ? .85 : .6) + Math.min(3, dry) * .3;
const early = (x, vx, vy, lim) => { const b = PH.start(x, vx, vy), o = []; while (b.t < lim && !b.dead) { PH.step(b, roof); o.push(b.x, b.y) } return o };
function assist(vx, vy) { const a = cur(), p = Math.hypot(vx, vy), th = Math.atan2(vy, vx), good = b => b.made && (role === 'set' ? !used.has(PH.key(b.chain, a.tx)) : dare.chain.every(c => b.chain.includes(c))); if (a.who !== 'kid' || good(PH.full(a.tx, vx, vy, roof))) return [vx, vy];
  const seen = early(a.tx, vx, vy, guide('kid')), t0 = performance.now(); for (let i = 1; i <= 4; i++) for (let j = 0; j < 8 && performance.now() - t0 < 40; j++) { const q = j * Math.PI / 4 + i * .4, t = th + Math.cos(q) * .024 * i / 4, v = Math.min(VMAX, p * (1 + Math.sin(q) * .02 * i / 4)), w = [Math.cos(t) * v, Math.sin(t) * v]; if (!good(PH.run(a.tx, ...w, roof))) continue; const e = early(a.tx, ...w, guide('kid')); let far = 0; for (let k = 0; k < Math.min(e.length, seen.length); k += 2) far = Math.max(far, Math.abs(e[k] - seen[k]) + Math.abs(e[k + 1] - seen[k + 1])); if (far < 22) return w } return [vx, vy] }
function shoot(vx, vy) { const a = cur(); a.x = a.tx; if (!a.ai) [vx, vy] = assist(vx, vy); st = 'fly'; ball = PH.start(a.x, vx, vy); ball.v0 = [vx, vy]; ball.acc = 0; const b = PH.full(a.x, vx, vy, roof); ball.when = b.made ? b.t : 0; loose = null; fast = false; ball.cut = b.made ? 9 : cutAt(a.x, vx, vy); a.jump = 1; a.up = 1; trail = []; aim = null; SND.whoosh(Math.hypot(vx, vy) / VMAX); $('tip').textContent = ''; $('L').disabled = $('Rt').disabled = true; navigator.vibrate && navigator.userActivation?.hasBeenActive && navigator.vibrate(12) }
/* 沒進的球：確定沒戲就算結束，不等它滾完 */
const cutAt = (x, vx, vy) => { const b = PH.start(x, vx, vy); while (!b.dead) { PH.step(b, roof); if (b.floors > 0 || (b.t > .5 && (b.x < -20 || b.x > 440))) return b.t + .12 } return b.t };
let loose = null, fast = false;
function result() {
  st = 'wait'; const b = ball, a = cur(), o = foe(), made = b.made, key = PH.key(b.chain, a.x), nm = PH.title(b.chain, a.x);
  if (role === 'set') {
    if (made && !used.has(key)) { used.add(key); dry = 0; dares++; rounds++; dare = { x: a.x, v: b.v0, chain: b.chain, name: nm, path: path(a.x, ...b.v0) }; if (!best || b.chain.length >= best.chain.length) best = { ...dare, who: a.who, roof: roofI }; pop(nm); SND.win(); burst(CX, roof.rim + 20, 26); a.mood = 'happy'; o.mood = 'shock'; say(ART.WHO[a.who].name + '進了！', o.ai ? '看阿嬤學不學得會' : '手機交給' + ART.WHO[o.who].name); later(2, () => { turn = 1 - turn; role = 'copy'; tries = 0; ready() }) }
    else { tries++; if (made) { pop('這招用過了', 1); SND.miss() } else { SND.miss(); a.mood = 'worry' } loose = b; if (tries >= 3) { dry++; rounds++; if (dry > 1) used.clear(); if (rounds > 8) { later(.3, () => catty(a, 1)); return hud() } say('沒投成', '換' + ART.WHO[o.who].name + '出招' + (dry > 1 ? '，用過的招可以再用' : '')); later(1, () => { turn = 1 - turn; tries = 0; ready() }) } else later(made ? 1.2 : .28, ready) } }
  else {
    const ok = made && dare.chain.every(c => b.chain.includes(c));
    if (ok) { pop('學起來了'); SND.win(); burst(CX, roof.rim + 20, 20); a.mood = 'happy'; o.mood = 'shock'; say('學會了' + dare.name, '換' + ART.WHO[a.who].name + '出招'); later(1.9, () => { role = 'set'; tries = 0; ready() }) }
    else { tries++; if (made) pop('要碰到' + dare.chain.filter(c => !b.chain.includes(c)).map(i => PH.NAME[i]).join('、'), 1); SND.miss(); a.mood = 'worry'; loose = b;
      if (tries >= 2) later(made ? 1.2 : .3, () => catty(a)); else later(made ? 1.3 : .28, ready) } } hud() }
function catty(a, swap) { const two = !swap && rounds > 8 && a.cat < 2; a.cat += two ? 2 : 1; a.grow = 0; a.mood = 'shock'; foe().mood = 'happy'; ball = null; SND.poof(); SND.voice(a.ani, .12); puff(a.x, FLOOR - 105); shake = 8; hud(); const q = ART.ANI[a.ani].parts, w = two ? q[a.cat - 2] + '和' + q[a.cat - 1] : q[a.cat - 1], n = ART.WHO[a.who].name; pop(w + '！'); say(n + '長出' + w); later(2, () => { if (a.cat > 2) return over(); if (swap) turn = 1 - turn; role = 'set'; tries = 0; ready() }) }
function over() {
  cur().cat = 3;  st = 'end'; ball = null; const l = cur(), w = foe(); l.mood = 'happy'; w.mood = 'happy'; l.tx = 130; w.tx = 222; $('game').hidden = true; $('end').hidden = false; $('eT').textContent = $('eT').dataset.t = (l.cat > 2 && w.cat > 2 ? '兩個都變身了' : ART.WHO[l.who].name + '變成' + ART.ANI[l.ani].name + '了'); $('eT').style.fontSize = $('eT').textContent.length > 6 ? 'min(11vw,72px)' : ''; $('pop').className = 'big'; SND.end(); SND.voice(l.ani, 1);
  $('eP').textContent = best ? '最妙的一球：' + ART.WHO[best.who].name + '的' + best.name + '。下次到球場，也用真的球玩這個。' : '下次到球場，也用真的球玩這個。'; replay = best ? { t: T + 1.4 } : null; lift() }
function home() { st = 'title'; ball = loose = aim = drag = null; $('pop').className = 'big'; replay = null; after = null; think = null; parts = []; $('game').hidden = $('end').hidden = $('zoo').hidden = true; $('title').hidden = false; P = null; lift() }

/* ---------- 阿嬤：先在心裡試投，再決定要不要手滑 ---------- */
function ponder() {
  const a = cur(), t0 = performance.now(); if (Math.abs(a.x - a.tx) > 2) return;
  while (performance.now() - t0 < 9 && think.n < 1500 && think.best.length < 5) { think.n++; const x = role === 'copy' ? dare.x : a.tx, near = think.best[0]; let v;
    if (role === 'copy' && think.n % 3 === 0) v = [dare.v[0] + rand(-40, 40), dare.v[1] + rand(-40, 40)]; else { const th = Math.random() < .25 ? rand(0, Math.PI) : -rand(.15, 2.9), p = rand(480, VMAX); v = [Math.cos(th) * p, Math.sin(th) * p] }
    const b = PH.run(x, v[0], v[1], roof); if (!b.made) { if (b.t > .5 && Math.random() < .05) think.bad = v; continue } if (role === 'copy' ? dare.chain.every(c => b.chain.includes(c)) : !used.has(PH.key(b.chain, x)) && b.chain.length < 3) think.best.push({ v, c: b.chain.length }) }
  if (T < think.t || (think.best.length < 5 && think.n < 1500)) return;
  const L = think.best.sort((p, q) => q.c - p.c), good = Math.random() < (role === 'copy' ? .5 : .72) && L.length; let v = good ? L[Math.floor(Math.random() ** 1.6 * L.length)].v : null;
  if (!v) { const base = L.length ? L[0].v : [420, -900]; for (let i = 0; i < 30; i++) { v = [base[0] + rand(-90, 90), base[1] + rand(-90, 90)]; if (!PH.run(a.tx, v[0], v[1], roof).made) break } }
  think = null; aim = { vx: v[0], vy: v[1], k: 0, ai: T } }
const path = (x, vx, vy) => { const b = PH.start(x, vx, vy), o = []; let i = 0; while (!b.dead && !b.made) { PH.step(b, roof); if (i++ % 6 === 0) o.push([b.x, b.y]) } o.push([b.x, b.y]); return o };

/* ---------- 操作 ---------- */
const human = () => st === 'aim' && !cur().ai;
const pull = (dx, dy) => { const l = Math.hypot(dx, dy) / s, p = clamp(l / 165, 0, 1); if (l < 14) return null; const v = 330 + p * (VMAX - 330), a = Math.atan2(-dy, -dx); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: p } };
let drag = null, demo = false;
cv.addEventListener('pointerdown', e => { SND.boot(); if (st === 'fly') fast = true; if (st === 'wait' && after && $('pop').classList.contains('go') === false) after.t = Math.min(after.t, T + .05); if (!human() || drag) return; e.preventDefault(); demo = false; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, n: 0 }; try { cv.setPointerCapture(e.pointerId) } catch (_) { } });
cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const o = aim && aim.k; aim = pull(e.clientX - drag.x, e.clientY - drag.y); if (aim && Math.floor((o || 0) * 9) !== Math.floor(aim.k * 9)) SND.creak(aim.k) });
cv.addEventListener('pointerup', e => { if (!drag || e.pointerId !== drag.id) return; drag = null; if (human() && aim && settled()) shoot(aim.vx, aim.vy); else aim = null });
cv.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) { drag = null; if (aim && !aim.ai) aim = null } }); cv.addEventListener('contextmenu', e => e.preventDefault());
const settled = () => Math.abs(cur().x - cur().tx) < 3;
for (const [i, d] of [['L', -1], ['Rt', 1]]) { const e = $(i); e.addEventListener('pointerdown', () => { if (human() && role === 'set') { walk = d; SND.boot() } }); for (const v of ['pointerup', 'pointerleave', 'pointercancel']) e.addEventListener(v, () => { walk = 0 }); e.addEventListener('click', ev => { if (ev.detail === 0 && human() && role === 'set') cur().tx = clamp(cur().tx + d * 18, 82, 262) }) }
/* 鍵盤：左右走、上下調角度、+/- 調力道、空白鍵投 */
const kb = { a: -62, p: .6 };
addEventListener('keydown', e => { if (!human() || e.target.closest && e.target.closest('button') && [' ', 'Enter'].includes(e.key)) return; const k = e.key; if (k === 'ArrowLeft' || k === 'ArrowRight') { if (role === 'set') cur().tx = clamp(cur().tx + (k === 'ArrowLeft' ? -8 : 8), 82, 262) } else if (k === 'ArrowUp') kb.a -= 2; else if (k === 'ArrowDown') kb.a += 2; else if (k === '+' || k === '=') kb.p = Math.min(1, kb.p + .02); else if (k === '-') kb.p = Math.max(0, kb.p - .02); else if (k === ' ' || k === 'Enter') { if (aim && settled()) { e.preventDefault(); shoot(aim.vx, aim.vy) } return } else return; e.preventDefault(); const v = 330 + kb.p * (VMAX - 330), r = kb.a * Math.PI / 180; aim = { vx: Math.cos(r) * v, vy: Math.sin(r) * v, k: kb.p }; $('tip').textContent = '上下調角度，＋－調力道，空白鍵投' });
document.querySelectorAll('.pick button').forEach(b => b.onclick = () => zoo(b.dataset.p));
$('roof').onclick = () => { SND.boot(); setRoof(roofI + 1) }; $('home').onclick = home; $('back').onclick = home; $('play').onclick = () => seen ? start(P[1].who) : pick(1); $('z0').onclick = () => pick(0); $('z1').onclick = () => pick(1); $('exit').onclick = home; $('pop').addEventListener('animationend', () => { $('pop').className = 'big' }); $('again').onclick = () => { setRoof(roofI + 1); start(P[1].who) };
const sndBtn = () => { $('snd').setAttribute('aria-pressed', SND.on); $('snd').querySelector('.on').style.display = SND.on ? '' : 'none'; $('snd').querySelector('.off').style.display = SND.on ? 'none' : '' }; $('snd').onclick = () => { SND.on = !SND.on; sndBtn() }; sndBtn();

/* ---------- 粒子 ---------- */
const burst = (x, y, n) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rand(-190, 190), vy: rand(-330, 40), r: rand(3, 7), c: ['#FFD23F', '#F0532D', '#fff', '#3F7FC4', '#F58CA5'][i % 5], t: 0, life: rand(.7, 1.3), g: 520, a: rand(0, 6), sq: 1 }) };
const puff = (x, y) => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; parts.push({ x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, r: rand(10, 18), c: '#FFE2E8', t: 0, life: .55, g: 0 }) } };
const dust = (x, y, c, n = 6) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rand(-90, 90), vy: rand(-90, 10), r: rand(2, 4.5), c, t: 0, life: rand(.25, .5), g: 260 }) };
const onHit = (id, b, v) => { if (id === 'net') { SND.net(); return } hitAt[id] = T; SND.hit(id, v); shake = Math.max(shake, calm ? 0 : Math.min(7, v / 140)); b.sq = Math.min(.3, v / 2200); dust(b.x, b.y, { mat: '#F6F2E4', tank: '#fff', vent: '#fff', lamp: '#FFD463' }[id] || '#ffffffaa'); if (id !== 'rim' && id !== 'board' && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8) };

/* ---------- 每一格 ---------- */
function update(dt) {
  T += dt; let sp = calm ? 1 : 1.25; cam = calm ? camTo : lerp(cam, camTo, 1 - Math.exp(-dt * 4.5));
  if (ball && ball !== loose && !ball.dead) { const toGo = ball.when ? ball.when - ball.t : 9; if (ball.when && toGo < .34 && toGo > -.12) sp = calm ? .8 : .36; zoom = lerp(zoom, ball.when && toGo < .5 && !calm ? 1.14 : 1, 1 - Math.exp(-dt * 7));
    if (fast && !(ball.when && toGo < .5)) sp = 3; ball.acc += dt * sp; while (ball.acc >= DT && !ball.dead) { ball.acc -= DT; PH.step(ball, roof, onHit); if (++stepT % 5 === 0) { trail.push([ball.x, ball.y]); if (trail.length > 26) trail.shift() } } ball.sq = (ball.sq || 0) * Math.exp(-dt * 14); if (ball.dead || (st === 'fly' && ball.t > ball.cut)) { if (st === 'fly') result(); else if (replay) { replay.t = T + 1.6; ball = null } } }
  else zoom = lerp(zoom, 1, 1 - Math.exp(-dt * 5));
  if (st === 'end' && replay && !ball && T > replay.t && best.roof === roofI) { ball = PH.start(best.x, ...best.v); ball.acc = 0; ball.when = PH.run(best.x, ...best.v, roof).t; trail = [] }
  if (P) for (const p of P) { if (p === cur() && walk && human() && role === 'set' && !aim) p.tx = clamp(p.tx + walk * dt * 150, 82, 262); const d = (p.tx ?? p.x) - p.x; p.mv = Math.abs(d) > 1.5; if (p.mv) { const o = Math.floor(p.x / 22); p.x += Math.sign(d) * Math.min(Math.abs(d), dt * 230); if (Math.floor(p.x / 22) !== o) SND.step() } p.jump = Math.max(0, (p.jump || 0) - dt * 2.1); p.up = Math.max(0, (p.up || 0) - dt * .9); p.grow = Math.min(1, (p.grow ?? 1) + dt * 2.6) }
  if (loose) { loose.acc += dt; while (loose.acc >= DT && !loose.dead) { loose.acc -= DT; PH.step(loose, roof) } if (loose.dead) loose = null }
  if (think) ponder(); if (aim && aim.ai) { aim.k = clamp((T - aim.ai) / .7, 0, 1); if (T - aim.ai > .95) shoot(aim.vx, aim.vy) }
  if (after && T >= after.t) { const f = after.f; after = null; f() }
  ART.netStep(net, ball && ball.made ? ball : null, dt); shake *= Math.exp(-dt * 11); for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt } parts = parts.filter(p => p.t < p.life) }
/* 第一球：一根手指示範往後拉、放開 */
function hint() { const c = T % 2.6, k = clamp((c - .4) / .9, 0, 1), e = k * k * (3 - 2 * k), up = c > 1.7, X = 300 - e * 62, Y = 425 + e * 92; if (!up) { g.beginPath(); g.moveTo(300, 425); g.lineTo(X, Y); g.setLineDash([2, 10]); g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); g.setLineDash([]) } else { const q = clamp((c - 1.7) / .7, 0, 1), b = 300 + q * 40; g.globalAlpha = 1 - q; ART.ball(g, b, 425 - q * 90 + q * q * 30, q * 5); g.globalAlpha = 1 }
  g.save(); g.globalAlpha = c > 2.2 ? Math.max(0, 1 - (c - 2.2) * 4) : 1; g.translate(X, Y); if (!up) { g.globalAlpha *= .35; ART.circ(g, 0, 0, 20, '#fff'); g.globalAlpha = 1 } g.rotate(-.3); g.scale(up ? 1.1 : 1, up ? 1.1 : 1); g.beginPath(); g.roundRect(-8, -5, 16, 40, 8); g.roundRect(-10, 24, 42, 34, 13); g.strokeStyle = ART.INK; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.moveTo(9, 27); g.lineTo(9, 38); g.moveTo(20, 26); g.lineTo(20, 38); g.lineWidth = 2.4; g.stroke(); g.restore() }
function person(p, i) {
  const act = st === 'aim' && p === cur(), h = act && (aim || !p.ai || !p.mv), k = act && aim ? aim.k : 0, look = ball ? [ball.x - p.x, ball.y - (p.x, FLOOR - 105)] : act && aim ? [aim.vx, aim.vy] : [CX - p.x, roof.rim - FLOOR + 105], j = p.mv ? Math.abs(Math.sin(p.x / 9)) * 5 : (p.jump > 0 ? Math.sin((1 - p.jump) * Math.PI) * 24 : 0), joy = st === 'end' || (st === 'wait' && p.mood === 'happy') ? Math.abs(Math.sin(T * 7 + i)) * 12 : 0;
  const up = h && !p.mv ? 1 : p.up > .4 ? 1 : 0; ART.guy(g, p.who, p.x, FLOOR + (act || !P ? 6 : -1), { dir: look[0] < 0 ? -1 : 1, look, mood: p.mood, crouch: k * .9, up, jump: j + joy, cat: p.cat, ani: p.ani, t: T + i * 1.7, grow: p.grow === undefined ? 1 : Math.min(1, p.grow) * (1 + Math.sin(Math.min(1, p.grow) * Math.PI) * .7), wave: st === 'end' || st === 'zoo' });
  if (act && up && !ball) { const q = aim ? aim.k * 15 : 0, a = aim ? Math.atan2(aim.vy, aim.vx) : 0; ART.ball(g, p.x - Math.cos(a) * q, FLOOR - REL - Math.sin(a) * q * .6 + (aim ? 0 : Math.sin(T * 2.4)), aim ? 0 : .3) } }
function draw() {
  const d = cv.width / vw; g.setTransform(1, 0, 0, 1, 0, 0); const sx = (Math.random() - .5) * shake * d, sy = (Math.random() - .5) * shake * d, fx = (ox + CX * s) * d, fy = (oy + roof.rim * s) * d; g.setTransform(zoom, 0, 0, zoom, fx - fx * zoom + sx, fy - fy * zoom + sy - cam * d); g.drawImage(bg, 0, 0); g.transform(s * d, 0, 0, s * d, ox * d, oy * d);
  const mk = id => { const e = T - (hitAt[id] ?? -9); return e < .6 ? 1 - e / .6 : 0 };
  for (const q of roof.props) if (q.id !== 'ac') ART.prop(g, q, T, mk(q.id), roof); for (const q of roof.props) if (q.id === 'ac') ART.prop(g, q, T, mk('ac'), roof); ART.hoopBack(g, roof);
  const pulse = .55 + Math.sin(T * 5) * .35;
  if (st === 'aim' && role === 'copy') for (const q of roof.props) if (dare.chain.includes(q.id)) ART.glow(g, q, pulse, '#FFD23F'); if (st === 'aim' && role === 'set' && !aim && !dares) for (const q of roof.props) ART.glow(g, q, pulse * .8);
  if (st === 'aim' && role === 'copy' && !cur().ai) { g.fillStyle = '#FFD23F'; dare.path.forEach(([x, y], i) => { if (i % 2) return; g.globalAlpha = .75; g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fill() }); g.globalAlpha = 1 }
  const inNet = ball && ball.made; if (P) { person(foe(), 1 - turn); if (st !== 'end' || !ball) person(cur(), turn); else person(cur(), turn) }
  if (!P) { ART.guy(g, 'dad', 232, FLOOR + 2, { dir: -1, look: [-1, -.3], mood: 'happy', cat: 3, ani: KEYS[Math.floor(T / 1.8) % KEYS.length], grow: Math.min(1, T % 1.8 * 4), t: T, wave: true }); ART.guy(g, 'kid', 140, FLOOR + 5, { dir: 1, look: [1, -.2], mood: 'happy', t: T + 1, up: 1 }); ART.ball(g, 140, FLOOR - REL + Math.sin(T * 2.4), .3) }
  if (st === 'aim' && aim) { const x0 = cur().x, b = PH.start(x0, aim.vx, aim.vy), lim = aim.ai ? 0 : guide(cur().who); let i = 0; while (b.t < lim && !b.dead) { PH.step(b, roof); if (++i % 11 === 0) { const r = 5.2 - b.t / lim * 2.4; ART.circ(g, b.x, b.y, r + 2, ART.INK); ART.circ(g, b.x, b.y, r, '#fff') } } }
  if (loose && loose !== ball) ART.ball(g, loose.x, loose.y, loose.a);
  if (ball && !(loose === ball && st === 'aim')) { trail.forEach(([x, y], i) => { g.globalAlpha = i / trail.length * .45; ART.circ(g, x, y, 3 + i / trail.length * 9, '#FFF1C4') }); g.globalAlpha = 1; const v = Math.hypot(ball.vx, ball.vy), q = ball.sq || 0; ART.ball(g, ball.x, ball.y, ball.a, 1 + q, 1 - q) }
  ART.hoopFront(g, roof, net);
  if (ball && ball.y < -oy / s - 6) { const X = clamp(ball.x, 14, W - 14), Y = -oy / s + 96 / s; g.beginPath(); g.moveTo(X, Y - 12); g.lineTo(X + 9, Y + 3); g.lineTo(X - 9, Y + 3); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = ART.INK; g.lineWidth = 3; g.stroke() }
  if (demo && st === 'aim' && !aim) hint();
  for (const p of parts) { const k = 1 - p.t / p.life; g.globalAlpha = Math.min(1, k * 1.6); if (p.sq) { g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.t * 6); g.fillStyle = p.c; g.fillRect(-p.r, -p.r * .5, p.r * 2, p.r); g.restore() } else ART.circ(g, p.x, p.y, p.r * (p.g ? 1 : 1.5 - k * .5), p.c) } g.globalAlpha = 1 }
function frame(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (innerWidth !== vw || innerHeight !== vh) { const first = !bg; size(); if (first) cam = camTo } update(dt); if (bg) draw(); requestAnimationFrame(frame) }

document.querySelectorAll('.pick button').forEach(b => { const c = b.querySelector('canvas'), q = c.getContext('2d', { willReadFrequently: true }); q.scale(3.4, 3.4); q.beginPath(); q.arc(37, 37, 37, 0, 7); q.fillStyle = { dad: '#F9A35F', mom: '#7CC4C0', gran: '#F6C8D6' }[b.dataset.p]; q.fill(); q.clip(); ART.guy(q, b.dataset.p, 35, 150, { mood: 'calm', t: 1 }) });
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (document.hidden) { walk = 0; drag = null; aim && !aim.ai && (aim = null) } else size() }); addEventListener('pageshow', e => e.persisted && size()); size(); cam = camTo; setRoof(0); requestAnimationFrame(frame);
window.__g = { get s() { return { st, dry, dares, turn, role, tries, dare, P, ball, aim, roofI, used: [...used], think: !!think, scale: s, ox, oy } }, shoot, start, over, catty, setRoof, adv(n) { for (let i = 0; i < n * 60; i++) update(1 / 60); if (bg) draw() } };
}
