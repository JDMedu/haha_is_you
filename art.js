// art.js — 손그림 느낌의 그림. 모든 그림은 가로세로 1인 칸 안에 그린다(호출하는 쪽에서 칸 크기만큼 확대).
// o = { t: 흐른 시간(초), blink: 눈 깜빡임, look: 바라보는 방향(-1·0·1) }
const INK = '#5b4636';
const BLUSH = '#ffb0b0';

function oval(ctx, x, y, rx, ry, fill, stroke = true) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) ctx.stroke();
}
function box(ctx, x, y, w, h, r, fill, stroke = true) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) ctx.stroke();
}
function eyes(ctx, x, y, gap, blink, r = 0.03) {
  for (const s of [-1, 1]) {
    if (blink) { ctx.beginPath(); ctx.moveTo(x + s * gap - r, y); ctx.lineTo(x + s * gap + r, y); ctx.stroke(); }
    else oval(ctx, x + s * gap, y, r, r * 1.15, INK, false);
  }
}
function cheeks(ctx, x, y, gap) { for (const s of [-1, 1]) oval(ctx, x + s * gap, y, 0.05, 0.03, BLUSH, false); }
function smile(ctx, x, y, w = 0.035) { ctx.beginPath(); ctx.arc(x, y, w, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }

const ART = {
  // 주인공: 머리에 붓털이 난 떡 같은 아이
  글이(ctx, o) {
    const lx = (o.look || 0) * 0.035;
    oval(ctx, 0.38, 0.86, 0.07, 0.04, '#fff3dc'); oval(ctx, 0.62, 0.86, 0.07, 0.04, '#fff3dc');
    oval(ctx, 0.5, 0.6, 0.31, 0.27, '#fff7e6');
    ctx.beginPath(); ctx.moveTo(0.5, 0.12); ctx.quadraticCurveTo(0.62, 0.28, 0.5, 0.35); ctx.quadraticCurveTo(0.38, 0.28, 0.5, 0.12);
    ctx.fillStyle = INK; ctx.fill(); ctx.stroke();
    eyes(ctx, 0.5 + lx, 0.58, 0.1, o.blink);
    cheeks(ctx, 0.5 + lx, 0.66, 0.19);
    smile(ctx, 0.5 + lx, 0.62);
  },
  벽(ctx) {
    box(ctx, 0.04, 0.04, 0.92, 0.92, 0.14, '#f6cdbd');
    ctx.save(); ctx.strokeStyle = '#e2a48f'; ctx.lineWidth = 0.035; ctx.beginPath();
    ctx.moveTo(0.1, 0.35); ctx.lineTo(0.9, 0.35); ctx.moveTo(0.1, 0.66); ctx.lineTo(0.9, 0.66);
    ctx.moveTo(0.5, 0.1); ctx.lineTo(0.5, 0.35); ctx.moveTo(0.3, 0.35); ctx.lineTo(0.3, 0.66);
    ctx.moveTo(0.7, 0.35); ctx.lineTo(0.7, 0.66); ctx.moveTo(0.5, 0.66); ctx.lineTo(0.5, 0.9);
    ctx.stroke(); ctx.restore();
  },
  돌(ctx, o) {
    ctx.beginPath(); ctx.moveTo(0.18, 0.7); ctx.quadraticCurveTo(0.12, 0.42, 0.36, 0.32);
    ctx.quadraticCurveTo(0.6, 0.2, 0.78, 0.42); ctx.quadraticCurveTo(0.92, 0.62, 0.8, 0.8);
    ctx.quadraticCurveTo(0.5, 0.92, 0.18, 0.7); ctx.fillStyle = '#d5d9dd'; ctx.fill(); ctx.stroke();
    oval(ctx, 0.4, 0.42, 0.07, 0.035, '#eef1f3', false);
    eyes(ctx, 0.5, 0.62, 0.11, true, 0.035);
    cheeks(ctx, 0.5, 0.69, 0.2);
  },
  깃발(ctx, o) {
    const wave = Math.sin(o.t * 4) * 0.03;
    oval(ctx, 0.32, 0.88, 0.12, 0.045, '#e9dcc3');
    ctx.save(); ctx.lineWidth = 0.07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0.32, 0.86); ctx.lineTo(0.32, 0.14); ctx.stroke(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(0.34, 0.16); ctx.quadraticCurveTo(0.6, 0.1 + wave, 0.86, 0.22 - wave);
    ctx.quadraticCurveTo(0.74, 0.34, 0.86, 0.5 + wave); ctx.quadraticCurveTo(0.6, 0.42 - wave, 0.34, 0.52); ctx.closePath();
    ctx.fillStyle = '#ff9fb5'; ctx.fill(); ctx.stroke();
    oval(ctx, 0.56, 0.32, 0.055, 0.055, '#fff3a8', false);
  },
  물(ctx, o) {
    ctx.save(); ctx.strokeStyle = '#7fc6e8'; box(ctx, 0.02, 0.02, 0.96, 0.96, 0.12, '#b4e3f7');
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.04; ctx.lineCap = 'round';
    for (const [y, ph] of [[0.34, 0], [0.66, 1.6]]) {
      const s = Math.sin(o.t * 2 + ph) * 0.06;
      ctx.beginPath(); ctx.moveTo(0.2 + s, y); ctx.quadraticCurveTo(0.33 + s, y - 0.07, 0.46 + s, y); ctx.quadraticCurveTo(0.6 + s, y + 0.07, 0.74 + s, y); ctx.stroke();
    }
    ctx.restore();
  },
  해골(ctx, o) {
    box(ctx, 0.36, 0.62, 0.28, 0.2, 0.07, '#fbfaf3');
    oval(ctx, 0.5, 0.48, 0.3, 0.26, '#fbfaf3');
    for (const s of [-1, 1]) { oval(ctx, 0.5 + s * 0.12, 0.5, 0.065, o.blink ? 0.012 : 0.075, INK, false); if (!o.blink) oval(ctx, 0.5 + s * 0.12 - 0.02, 0.47, 0.018, 0.018, '#fff', false); }
    ctx.beginPath(); ctx.moveTo(0.45, 0.7); ctx.lineTo(0.45, 0.8); ctx.moveTo(0.55, 0.7); ctx.lineTo(0.55, 0.8); ctx.stroke();
    cheeks(ctx, 0.5, 0.6, 0.2);
  },
  용암(ctx, o) {
    ctx.save(); ctx.strokeStyle = '#f08a4b'; box(ctx, 0.02, 0.02, 0.96, 0.96, 0.12, '#ffbd8a');
    for (const [x, y, ph] of [[0.3, 0.36, 0], [0.68, 0.6, 2], [0.4, 0.74, 4]]) {
      const r = 0.07 + 0.04 * Math.abs(Math.sin(o.t * 2 + ph));
      oval(ctx, x, y, r, r, '#ff7d5c', false); oval(ctx, x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, '#ffd9a8', false);
    }
    ctx.restore();
  },
  얼음(ctx) {
    ctx.save(); ctx.strokeStyle = '#86bfe2'; box(ctx, 0.08, 0.08, 0.84, 0.84, 0.16, '#e2f5ff');
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.06; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0.24, 0.42); ctx.lineTo(0.42, 0.24); ctx.moveTo(0.26, 0.62); ctx.lineTo(0.34, 0.54); ctx.stroke();
    ctx.restore();
  },
  꽃(ctx, o) {
    const sway = Math.sin(o.t * 2) * 0.02;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2 + sway; oval(ctx, 0.5 + Math.cos(a) * 0.2, 0.52 + Math.sin(a) * 0.2, 0.14, 0.14, '#ffc4d6'); }
    oval(ctx, 0.5, 0.52, 0.14, 0.14, '#ffe58f');
    eyes(ctx, 0.5, 0.51, 0.05, o.blink, 0.02); smile(ctx, 0.5, 0.54, 0.025);
  },
};

// 낱말 블록의 바탕(글자는 호출하는 쪽에서 따로 쓴다).
// 성분은 색과 함께 테두리 모양으로도 구분한다: 주어 실선 · 목적어 점선 · 서술어 밑줄.
const WORD_COLOR = { S: '#8fc0ff', O: '#93dcae', V: '#ffa093', A: '#ffc56e', N: '#c9b3ff' };
function drawWordTile(ctx, e, active) {
  const color = WORD_COLOR[e.role === 'P' ? e.cls : e.role];
  if (active) box(ctx, 0.07, 0.1, 0.86, 0.86, 0.2, 'rgba(91,70,54,.22)', false);
  ctx.save();
  if (e.role === 'O') ctx.setLineDash([0.11, 0.08]);
  box(ctx, 0.07, active ? 0.04 : 0.07, 0.86, 0.86, 0.2, active ? color : '#fffaf0');
  ctx.restore();
  if (!active) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 0.035; box(ctx, 0.13, 0.13, 0.74, 0.74, 0.15, null); ctx.restore(); }
  if (e.role === 'P') { ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 0.045; ctx.beginPath(); ctx.moveTo(0.26, active ? 0.8 : 0.82); ctx.lineTo(0.74, active ? 0.8 : 0.82); ctx.stroke(); ctx.restore(); }
}

// 반짝이(문장 성립)와 연기(사라짐)
function drawSpark(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, d = i % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
