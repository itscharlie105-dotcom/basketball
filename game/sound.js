/* 聲音全部現場合成，不載入檔案 */
const SND = (() => {
  let c = null, out, noise, on = true;
  const boot = () => { try { if (!c) { c = new (self.AudioContext || self.webkitAudioContext)(); out = c.createDynamicsCompressor(); const g = c.createGain(); g.gain.value = .7; out.connect(g).connect(c.destination); const b = noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1 } if (c.state !== 'running') c.resume().catch(() => { }) } catch (_) { c = null } };
  const T = (f, dur, v = .3, type = 'sine', to = f, at = 0) => { if (!c || !on) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02) };
  const N = (f, dur, v = .3, q = 1, to = f, at = 0, type = 'bandpass') => { if (!c || !on) return; const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + dur + .02) };
  const meow = (at = 0) => { T(520, .16, .16, 'sawtooth', 860, at); T(860, .34, .18, 'sawtooth', 430, at + .15); T(1040, .12, .07, 'triangle', 1700, at); T(1700, .32, .08, 'triangle', 860, at + .15) };
  const VOICE = { cat: meow,
    dog(a = 0) { for (const d of [0, .2]) { T(310, .11, .3, 'sawtooth', 150, a + d); N(900, .09, .35, 1.4, 500, a + d) } },
    rabbit(a = 0) { for (const d of [0, .12, .24]) T(1250, .08, .13, 'triangle', 1900, a + d) },
    bear(a = 0) { T(120, .55, .3, 'sawtooth', 62, a); N(300, .55, .4, 1.2, 160, a) },
    tiger(a = 0) { T(170, .16, .22, 'sawtooth', 260, a); T(260, .55, .28, 'sawtooth', 75, a + .15); N(700, .6, .45, .9, 220, a + .1) },
    lion(a = 0) { T(210, .9, .3, 'sawtooth', 70, a); T(140, .9, .2, 'square', 60, a); N(500, .9, .45, .8, 180, a) },
    deer(a = 0) { T(900, .28, .16, 'triangle', 1500, a); T(1500, .22, .13, 'triangle', 1000, a + .28) },
    frog(a = 0) { for (const d of [0, .26]) for (let i = 0; i < 5; i++) T(170 + i * 22, .03, .26, 'square', 200 + i * 22, a + d + i * .034) },
    shark(a = 0) { for (const [d, f] of [[0, 82], [.22, 87], [.6, 82], [.82, 87]]) T(f, .18, .34, 'sawtooth', f, a + d) },
    rooster(a = 0) { for (const [d, f, e, l] of [[0, 520, 620, .13], [.16, 620, 700, .13], [.32, 700, 980, .2], [.52, 980, 560, .5]]) T(f, l, .2, 'sawtooth', e, a + d) },
    unicorn(a = 0) { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => T(f, .3, .12, 'triangle', f, a + i * .07)) },
    dino(a = 0) { T(420, .8, .22, 'sawtooth', 70, a); T(437, .8, .16, 'square', 66, a); N(1200, .75, .4, .8, 200, a) } };
  return {
    boot, voice(k, a = 0) { (VOICE[k] || meow)(a) }, get on() { return on }, set on(v) { on = v; if (v) boot() },
    hit(id, v) { const k = Math.min(1, v / 700) * .5 + .12;
      if (id === 'tank') { T(196, 1.3, k * .7); T(431, .9, k * .42); T(742, .6, k * .25); N(1500, .05, k * .5) }
      else if (id === 'vent') { T(880, .35, k * .35, 'triangle', 620); T(1320, .22, k * .2); for (let i = 0; i < 5; i++)N(2400, .03, k * .3, 4, 2000, .06 + i * .055) }
      else if (id === 'mat') { T(110, .4, k, 'sine', 330); T(165, .3, k * .5, 'triangle', 480, .02) }
      else if (id === 'ac') { T(130, .16, k * .8, 'square', 90); N(900, .12, k * .8, 1.4) }
      else if (id === 'dish') { T(620, .5, k * .5, 'triangle', 590); T(985, .4, k * .25) }
      else if (id === 'lamp') { T(150, .16, k * .7, 'sine', 90); N(500, .09, k * .5) }
      else if (id === 'rim') { T(1180, .5, k * .28); T(1770, .35, k * .16); T(420, .1, k * .4) }
      else if (id === 'board') { T(210, .13, k * .9, 'triangle', 140); N(700, .06, k * .5) }
      else { T(120, .13, k, 'sine', 62); N(320, .06, k * .5) } },
    net() { N(2600, .32, .55, .8, 900); N(5200, .18, .22, .7, 2600, .03) }, whoosh(p) { N(500, .22, .1 + p * .2, .8, 1700) }, creak(p) { T(150 + p * 170, .05, .05, 'triangle') }, step() { N(260, .05, .22, 1, 180) },
    win() { [523, 659, 784, 1047].forEach((f, i) => T(f, .26, .2, 'triangle', f, i * .075)) }, ok() { T(587, .12, .2, 'triangle'); T(880, .22, .2, 'triangle', 880, .1) }, miss() { T(300, .2, .16, 'triangle', 240); T(225, .34, .16, 'triangle', 150, .17) },
    poof() { N(900, .3, .4, .6, 300) }, end() { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => T(f, .24, .19, 'triangle', f, i * .12)) }
  };
})();
