// art.js — 연필로 그리고 색연필로 칠한 듯한 손그림. 모든 그림은 가로세로 1인 칸 안에 그린다.
// 선은 일부러 삐뚤게 두 번 긋고, 색은 선과 살짝 어긋나게 칠한다. 씨앗값이 바뀔 때마다 선이 새로 떨린다.
// o = { t: 흐른 시간(초), blink: 눈 깜빡임, look: 바라보는 방향(-1·0·1) }
const INK = '#4f3d33';
const BLUSH = '#ff9d9d';
const SHAKE = 0.026;          // 선이 떨리는 정도

let penSeed = 1;
function setPen(n) { penSeed = (Math.imul(n | 0, 2654435761) >>> 0) || 1; }
function rnd() {             // -0.5 ~ 0.5, 씨앗이 같으면 같은 값이 나온다
  penSeed ^= penSeed << 13; penSeed >>>= 0; penSeed ^= penSeed >>> 17; penSeed ^= penSeed << 5; penSeed >>>= 0;
  return penSeed / 4294967296 - 0.5;
}

// 점들을 조금씩 흔든 뒤 부드러운 곡선으로 잇는다.
function trace(ctx, pts, amp, closed, ox = 0, oy = 0) {
  const q = pts.map(([x, y]) => [x + ox + rnd() * amp * 2, y + oy + rnd() * amp * 2]);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  ctx.beginPath();
  if (closed) {
    const start = mid(q[q.length - 1], q[0]); ctx.moveTo(start[0], start[1]);
    q.forEach((p, i) => { const m = mid(p, q[(i + 1) % q.length]); ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]); });
    ctx.closePath();
  } else {
    ctx.moveTo(q[0][0], q[0][1]);
    for (let i = 1; i < q.length - 1; i++) { const m = mid(q[i], q[i + 1]); ctx.quadraticCurveTo(q[i][0], q[i][1], m[0], m[1]); }
    ctx.lineTo(q[q.length - 1][0], q[q.length - 1][1]);
  }
}
// 손그림 도형: 색은 어긋나게 한 번, 선은 떨리게 두 번.
function sketch(ctx, pts, fill, stroke = true, closed = true) {
  if (fill) { ctx.fillStyle = fill; trace(ctx, pts, SHAKE * 0.6, true, rnd() * 0.03, rnd() * 0.03); ctx.fill(); }
  if (stroke) for (let i = 0; i < 2; i++) { trace(ctx, pts, SHAKE, closed); ctx.stroke(); }
}
function ovalPts(x, y, rx, ry, n = 9) { return Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * rx * 1.06, y + Math.sin((i / n) * 6.283) * ry * 1.06]); }
function boxPts(x, y, w, h, r) {
  return [[x + r, y], [x + w / 2, y], [x + w - r, y], [x + w, y + r], [x + w, y + h / 2], [x + w, y + h - r],
    [x + w - r, y + h], [x + w / 2, y + h], [x + r, y + h], [x, y + h - r], [x, y + h / 2], [x, y + r]];
}
const oval = (ctx, x, y, rx, ry, fill, stroke = true) => sketch(ctx, ovalPts(x, y, rx, ry), fill, stroke);
const box = (ctx, x, y, w, h, r, fill, stroke = true) => sketch(ctx, boxPts(x, y, w, h, r), fill, stroke);
const line = (ctx, pts) => sketch(ctx, pts, null, true, false);

function dot(ctx, x, y, r, color = INK) { ctx.beginPath(); ctx.ellipse(x + rnd() * 0.008, y + rnd() * 0.008, r, r * 1.2, 0, 0, 7); ctx.fillStyle = color; ctx.fill(); }
function eyes(ctx, x, y, gap, blink, r = 0.032) {
  for (const s of [-1, 1]) { if (blink) line(ctx, [[x + s * gap - r, y], [x + s * gap, y + 0.008], [x + s * gap + r, y]]); else dot(ctx, x + s * gap, y, r); }
}
// 볼 터치: 색연필로 쓱쓱 그은 빗금
function cheeks(ctx, x, y, gap) {
  ctx.save(); ctx.strokeStyle = BLUSH; ctx.lineWidth = 0.022;
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) {
    const cx = x + s * gap + i * 0.03; ctx.beginPath(); ctx.moveTo(cx - 0.012 + rnd() * 0.01, y + 0.028); ctx.lineTo(cx + 0.016 + rnd() * 0.01, y - 0.028); ctx.stroke();
  }
  ctx.restore();
}
function smile(ctx, x, y, w = 0.04) { line(ctx, [[x - w, y], [x - w / 2, y + w * 0.7], [x, y + w * 0.1], [x + w / 2, y + w * 0.7], [x + w, y]]); }
// 색연필 빗금(칠한 자국)
function hatch(ctx, x, y, w, h, color, n = 4) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 0.03;
  for (let i = 0; i < n; i++) { const px = x + (w * (i + 0.5)) / n + rnd() * 0.04; ctx.beginPath(); ctx.moveTo(px - h * 0.25, y + h + rnd() * 0.03); ctx.lineTo(px + h * 0.25, y + rnd() * 0.03); ctx.stroke(); }
  ctx.restore();
}

// 그림 파일로 그리는 사물. 가로로 장면이 이어진 그림이며(장면 수 = 가로 ÷ 세로) 장면을 번갈아 보여 준다.
// 아직 못 불러왔거나 불러오지 못하면 false를 돌려주어 손그림으로 대신하게 한다.
const SHEETS = {};
const SHEET_FILES = { 돌: 'rock', 얼음: 'ice', 꽃: 'flower', 임금: 'king', 물: 'water', 용암: 'lava' };
const SHEET_FULL = new Set(['벽', '물', '용암']);        // 칸을 가득 채우는 그림(그림자 없음)
if (typeof Image !== 'undefined') for (const [name, file] of Object.entries(SHEET_FILES)) SHEETS[name] = Object.assign(new Image(), { src: `img/${file}.png?v=2` });
function drawSheet(ctx, name, o) {
  const im = SHEETS[name];
  if (!im || !im.complete || !im.naturalWidth) return false;
  const n = Math.max(1, Math.round(im.naturalWidth / im.naturalHeight)), w = im.naturalWidth / n;
  const [x, y, size] = SHEET_FULL.has(name) ? [0.01, 0.01, 0.98] : [0.07, 0.01, 0.86];   // 서 있는 사물은 아래에 그림자 자리를 남긴다
  ctx.drawImage(im, ((o.tick || 0) % n) * w, 0, w, im.naturalHeight, x, y, size, size);
  return true;
}

// 주인공 그림 파일. 아직 못 불러왔거나 불러오지 못하면 아래 손그림으로 대신한다.
const HERO = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: 'img/hero.png' });
// 사진인 주인공을 다른 손그림과 어울리게 하려고, 같은 모양을 연필색으로 채운 그림을 만들어 둘레에 깔아 외곽선으로 쓴다.
let HERO_INK = null;
if (HERO) HERO.onload = () => {
  const c = document.createElement('canvas'); c.width = HERO.naturalWidth; c.height = HERO.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(HERO, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = INK; g.fillRect(0, 0, c.width, c.height);
  HERO_INK = c;
};

const ART = {
  감자(ctx, o) {
    if (HERO && HERO.complete && HERO.naturalWidth) {
      const h = 0.9, w = (h * HERO.naturalWidth) / HERO.naturalHeight, x = 0.5 - w / 2, y = 0.06;
      if (HERO_INK) for (let i = 0; i < 10; i++) {          // 떨리는 연필 외곽선
        const a = (i / 10) * 6.283, r = 0.024 + rnd() * 0.014;
        ctx.drawImage(HERO_INK, x + Math.cos(a) * r, y + Math.sin(a) * r, w, h);
      }
      ctx.drawImage(HERO, x, y, w, h);
      return;
    }
    const lx = (o.look || 0) * 0.035;
    oval(ctx, 0.37, 0.87, 0.07, 0.04, '#fff1d6'); oval(ctx, 0.63, 0.87, 0.07, 0.04, '#fff1d6');
    sketch(ctx, [[0.5, 0.33], [0.72, 0.38], [0.82, 0.58], [0.74, 0.8], [0.5, 0.87], [0.26, 0.8], [0.18, 0.58], [0.28, 0.38]], '#fff6e2');
    sketch(ctx, [[0.5, 0.1], [0.58, 0.22], [0.56, 0.34], [0.5, 0.37], [0.44, 0.34], [0.42, 0.22]], INK);
    eyes(ctx, 0.5 + lx, 0.58, 0.105, o.blink);
    cheeks(ctx, 0.5 + lx, 0.67, 0.2);
    smile(ctx, 0.5 + lx, 0.63, 0.035);
  },
  벽(ctx) {
    box(ctx, 0.05, 0.05, 0.9, 0.9, 0.12, '#f7c9b6');
    ctx.save(); ctx.strokeStyle = '#d99a84'; ctx.lineWidth = 0.028;
    line(ctx, [[0.1, 0.36], [0.5, 0.35], [0.9, 0.36]]); line(ctx, [[0.1, 0.66], [0.5, 0.67], [0.9, 0.66]]);
    line(ctx, [[0.5, 0.1], [0.5, 0.35]]); line(ctx, [[0.3, 0.37], [0.3, 0.65]]); line(ctx, [[0.7, 0.37], [0.7, 0.65]]); line(ctx, [[0.5, 0.68], [0.5, 0.9]]);
    ctx.restore();
  },
  돌(ctx) {
    sketch(ctx, [[0.2, 0.74], [0.14, 0.5], [0.34, 0.32], [0.6, 0.26], [0.8, 0.42], [0.88, 0.66], [0.72, 0.84], [0.42, 0.86]], '#d3d7da');
    hatch(ctx, 0.3, 0.34, 0.2, 0.1, '#eef0f2', 3);
    eyes(ctx, 0.5, 0.62, 0.11, true, 0.04);
    cheeks(ctx, 0.5, 0.7, 0.2);
  },
  깃발(ctx, o) {
    const w = Math.sin(o.t * 4) * 0.03;
    oval(ctx, 0.32, 0.89, 0.12, 0.04, '#eadcc0');
    ctx.save(); ctx.lineWidth = 0.05; line(ctx, [[0.32, 0.87], [0.31, 0.5], [0.32, 0.13]]); ctx.restore();
    sketch(ctx, [[0.34, 0.17], [0.6, 0.12 + w], [0.86, 0.22 - w], [0.76, 0.34], [0.86, 0.5 + w], [0.6, 0.44 - w], [0.34, 0.52]], '#ff9fb5');
    dot(ctx, 0.57, 0.32, 0.05, '#fff3a8');
  },
  물(ctx, o) {
    ctx.save(); ctx.strokeStyle = '#6fb8dd'; box(ctx, 0.03, 0.03, 0.94, 0.94, 0.1, '#b9e4f6');
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.035;
    for (const [y, ph] of [[0.34, 0], [0.66, 1.6]]) {
      const s = Math.sin(o.t * 2 + ph) * 0.06;
      line(ctx, [[0.2 + s, y], [0.33 + s, y - 0.06], [0.47 + s, y], [0.6 + s, y + 0.06], [0.75 + s, y]]);
    }
    ctx.restore();
  },
  해골(ctx, o) {
    box(ctx, 0.36, 0.62, 0.28, 0.2, 0.06, '#fbfaf2');
    sketch(ctx, ovalPts(0.5, 0.47, 0.3, 0.26), '#fbfaf2');
    for (const s of [-1, 1]) {
      if (o.blink) line(ctx, [[0.5 + s * 0.12 - 0.06, 0.5], [0.5 + s * 0.12 + 0.06, 0.5]]);
      else { sketch(ctx, ovalPts(0.5 + s * 0.12, 0.5, 0.06, 0.07, 7), INK, false); dot(ctx, 0.5 + s * 0.12 - 0.02, 0.47, 0.016, '#fff'); }
    }
    line(ctx, [[0.45, 0.7], [0.45, 0.8]]); line(ctx, [[0.55, 0.7], [0.55, 0.8]]);
    cheeks(ctx, 0.5, 0.61, 0.21);
  },
  용암(ctx, o) {
    ctx.save(); ctx.strokeStyle = '#e97c3f'; box(ctx, 0.03, 0.03, 0.94, 0.94, 0.1, '#ffbf8c');
    for (const [x, y, ph] of [[0.3, 0.36, 0], [0.68, 0.58, 2], [0.4, 0.74, 4]]) {
      const r = 0.07 + 0.04 * Math.abs(Math.sin(o.t * 2 + ph));
      sketch(ctx, ovalPts(x, y, r, r, 7), '#ff7d5c');
    }
    ctx.restore();
  },
  얼음(ctx) {
    ctx.save(); ctx.strokeStyle = '#78b4da'; box(ctx, 0.08, 0.08, 0.84, 0.84, 0.14, '#e0f4ff');
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.05;
    line(ctx, [[0.24, 0.42], [0.42, 0.24]]); line(ctx, [[0.26, 0.62], [0.34, 0.54]]);
    ctx.restore();
  },
  임금(ctx, o) {
    sketch(ctx, [[0.5, 0.42], [0.74, 0.5], [0.82, 0.74], [0.7, 0.9], [0.5, 0.93], [0.3, 0.9], [0.18, 0.74], [0.26, 0.5]], '#c9b6f2');
    oval(ctx, 0.5, 0.5, 0.22, 0.19, '#fff1dc');
    sketch(ctx, [[0.3, 0.34], [0.28, 0.14], [0.4, 0.24], [0.5, 0.1], [0.6, 0.24], [0.72, 0.14], [0.7, 0.34]], '#ffd84d');
    eyes(ctx, 0.5, 0.5, 0.08, o.blink, 0.026); cheeks(ctx, 0.5, 0.57, 0.15); smile(ctx, 0.5, 0.55, 0.028);
  },
  꽃(ctx, o) {
    const sway = Math.sin(o.t * 2) * 0.03;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 - 1.571 + sway; sketch(ctx, ovalPts(0.5 + Math.cos(a) * 0.2, 0.52 + Math.sin(a) * 0.2, 0.13, 0.13, 7), '#ffc4d6'); }
    sketch(ctx, ovalPts(0.5, 0.52, 0.14, 0.14, 8), '#ffe58f');
    eyes(ctx, 0.5, 0.51, 0.05, o.blink, 0.02); smile(ctx, 0.5, 0.54, 0.022);
  },
};

// 낱말 블록의 바탕(글자는 호출하는 쪽에서 따로 쓴다). 종이쪽지에 색연필로 칠한 모습.
// 색과 함께 모양으로도 구분한다: 체언·주어 실선 · 목적어 점선 · 조사 작은 쪽지 · 꾸미는 말 겹테두리
//   서술어 밑줄(끝맺는 말은 한 줄, 이어 주는 말 "-고/-면"은 끊긴 줄)
const WORD_COLOR = { S: '#8cbcff', O: '#8fd9a9', V: '#ff9a8c', A: '#ffc060', N: '#c5adff', J: '#ffe27a', M: '#8fded2' };
const WORD_SHADE = { S: '#6a9fe8', O: '#69bf88', V: '#ee7565', A: '#eda233', N: '#a487ee', J: '#e3bd35', M: '#5cbdae' };
const wordKind = (e) => ({ S: 'S', N: 'S', O: 'O', J: 'J', ADV: 'M', DET: 'M', LOC: 'M' })[e.role] || e.cls;
function drawWordTile(ctx, e, active) {
  const kind = wordKind(e), pred = ['P', 'C', 'IF'].includes(e.role);
  const m = e.role === 'J' ? 0.15 : 0.07, s = 1 - 2 * m;
  ctx.save();
  if (e.role === 'O') ctx.setLineDash([0.1, 0.07]);
  box(ctx, m, m, s, s, 0.16, active ? WORD_COLOR[kind] : '#fffdf6');
  ctx.restore();
  if (active) { ctx.save(); ctx.globalAlpha = 0.45; hatch(ctx, 0.24, 0.2, 0.52, 0.6, WORD_SHADE[kind], 4); ctx.restore(); }
  else { ctx.save(); ctx.strokeStyle = WORD_COLOR[kind]; ctx.lineWidth = 0.04; trace(ctx, boxPts(m + 0.07, m + 0.07, s - 0.14, s - 0.14, 0.12), SHAKE, true); ctx.stroke(); ctx.restore(); }
  if (kind === 'M') { trace(ctx, boxPts(0.13, 0.13, 0.74, 0.74, 0.12), SHAKE, true); ctx.stroke(); }
  if (pred) {
    ctx.save(); ctx.lineWidth = 0.04;
    if (e.role === 'P') line(ctx, [[0.26, 0.83], [0.5, 0.84], [0.74, 0.83]]);
    else { line(ctx, [[0.24, 0.83], [0.42, 0.84]]); line(ctx, [[0.58, 0.84], [0.76, 0.83]]); }
    ctx.restore();
  }
}

// 반짝이(문장 성립)
function drawSpark(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, d = i % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

// 연필 눈금이 그려진 종이 바탕을 한 번 그려 둔다.
function makePaper(w, h, tile, dpr) {
  const c = document.createElement('canvas'); c.width = w * tile * dpr; c.height = h * tile * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  g.fillStyle = '#fffaee'; g.fillRect(0, 0, w * tile, h * tile);
  setPen(w * 131 + h);
  for (let i = 0; i < w * h * 14; i++) { g.fillStyle = `rgba(120,90,60,${0.03 + (rnd() + 0.5) * 0.05})`; g.fillRect((rnd() + 0.5) * w * tile, (rnd() + 0.5) * h * tile, 1.2, 1.2); }
  g.strokeStyle = 'rgba(150,120,90,.22)'; g.lineWidth = 1; g.scale(tile, tile); g.lineWidth = 1 / tile;
  for (let x = 1; x < w; x++) { trace(g, Array.from({ length: h + 1 }, (_, y) => [x, y]), 0.015, false); g.stroke(); }
  for (let y = 1; y < h; y++) { trace(g, Array.from({ length: w + 1 }, (_, x) => [x, y]), 0.015, false); g.stroke(); }
  return c;
}
