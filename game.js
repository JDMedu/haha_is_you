// game.js — 「말이 되는 나라」 규칙 엔진. 화면과 무관하며 브라우저와 Node에서 함께 쓴다.

// 사물: 판 글자 → 이름
const NOUNS = { g: '햄찌', w: '벽', r: '돌', f: '깃발', m: '물', s: '해골', l: '용암', i: '얼음', c: '꽃' };

// 서술어 블록: 판 글자 → [낱말, 효과, 품사(V 동사 · A 형용사 · N 체언+이다), 목적어 필요 여부]
const PREDS = {
  1: ['나다', 'you', 'N'], 2: ['승리다', 'win', 'N'],
  3: ['막는다', 'stop', 'V'], 4: ['밀린다', 'push', 'V'],
  5: ['깊다', 'sink', 'A'], 6: ['위험하다', 'defeat', 'A'],
  7: ['뜨겁다', 'hot', 'A'], 8: ['녹는다', 'melt', 'V'],
  9: ['먹는다', 'eat', 'V', true],
};
// '무엇이다' 서술어(변신)와 목적어 블록: 판 글자 → 사물 글자
const BECOME = { p: 'f', q: 'c', d: 'r', b: 'w' };
const OBJECT = { x: 'w', y: 'r', z: 's' };

const batchim = (word) => (word.charCodeAt(word.length - 1) - 0xac00) % 28 !== 0;

// 판 글자 하나를 개체로 바꾼다. 모르는 글자면 null.
function makeEntity(ch, x, y, id) {
  const base = { id, x, y };
  if (NOUNS[ch]) return { ...base, k: 'o', n: NOUNS[ch] };
  const subj = NOUNS[ch.toLowerCase()];
  if (subj && ch !== ch.toLowerCase()) return { ...base, k: 't', role: 'S', noun: subj, text: subj + (batchim(subj) ? '은' : '는') };
  if (PREDS[ch]) { const [text, prop, cls, needsObj] = PREDS[ch]; return { ...base, k: 't', role: 'P', prop, cls, needsObj: !!needsObj, text }; }
  if (BECOME[ch]) { const n = NOUNS[BECOME[ch]]; return { ...base, k: 't', role: 'P', to: n, cls: 'N', text: n + (batchim(n) ? '이다' : '다') }; }
  if (OBJECT[ch]) { const n = NOUNS[OBJECT[ch]]; return { ...base, k: 't', role: 'O', noun: n, text: n + (batchim(n) ? '을' : '를') }; }
  return null;
}

// 판 정의(문자열 줄 배열)를 게임 상태로 바꾼다. 잘못된 판이면 오류를 던진다.
function loadLevel(def) {
  if (!def || !Array.isArray(def.map) || !def.map.length) throw new Error('판 데이터가 없습니다.');
  const w = def.map[0].length, ents = [];
  def.map.forEach((row, y) => {
    if (row.length !== w) throw new Error(`"${def.name}" ${y + 1}번째 줄의 길이가 다릅니다.`);
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const e = makeEntity(ch, x, y, ents.length);
      if (!e) throw new Error(`"${def.name}"에 모르는 글자 '${ch}'가 있습니다.`);
      ents.push(e);
    });
  });
  return { w, h: def.map.length, ents, won: false };
}

const cloneState = (S) => ({ ...S, ents: S.ents.map((e) => ({ ...e })) });

// 가로(→)와 세로(↓)로 블록을 읽어 성립한 문장을 찾는다.
// 주어+서술어, 또는 주어+목적어+(목적어가 필요한)서술어만 문장이 된다.
function parse(S) {
  const cell = new Map();
  for (const e of S.ents) if (e.k === 't' && !cell.has(e.x + ',' + e.y)) cell.set(e.x + ',' + e.y, e);
  const R = { props: {}, becomes: [], eats: [], active: new Set(), sentences: [] };
  const use = (...blocks) => { blocks.forEach((b) => R.active.add(b.id)); R.sentences.push(blocks.map((b) => b.text).join(' ')); };
  for (const a of cell.values()) {
    if (a.role !== 'S') continue;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const b = cell.get(a.x + dx + ',' + (a.y + dy));
      if (!b) continue;
      if (b.role === 'P' && !b.needsObj) {
        if (b.to) R.becomes.push([a.noun, b.to]);
        else (R.props[a.noun] ||= new Set()).add(b.prop);
        use(a, b);
      } else if (b.role === 'O') {
        const c = cell.get(a.x + 2 * dx + ',' + (a.y + 2 * dy));
        if (c && c.role === 'P' && c.needsObj) { R.eats.push([a.noun, b.noun]); use(a, b, c); }
      }
    }
  }
  return R;
}

// 한 칸 움직인다. 바뀐 것이 있으면 새 상태를, 없으면 null을 돌려준다.
function step(S0, dx, dy) {
  if (S0.won) return null;
  const S = cloneState(S0);
  let R = parse(S), changed = false;
  const has = (e, p) => (e.k === 't' ? p === 'push' : !!R.props[e.n]?.has(p));
  const at = (x, y) => S.ents.filter((e) => e.x === x && e.y === y);
  const eats = (a, b) => a.k === 'o' && b.k === 'o' && R.eats.some(([p, q]) => p === a.n && q === b.n);
  // 뜨거운 것이 녹는 것에 닿으면 막혀 있어도 녹이며 지나간다. 먹는 것도 마찬가지.
  const clears = (a, b) => eats(a, b) || (has(a, 'hot') && has(b, 'melt'));

  const can = (e) => {
    const x = e.x + dx, y = e.y + dy;
    if (x < 0 || y < 0 || x >= S.w || y >= S.h) return false;
    return at(x, y).every((t) => clears(e, t) || (has(t, 'push') ? can(t) : !has(t, 'stop')));
  };
  const moved = new Set();
  const go = (e) => {
    for (const t of at(e.x + dx, e.y + dy)) if (!clears(e, t) && has(t, 'push')) go(t);
    e.x += dx; e.y += dy; moved.add(e); changed = true;
  };
  // 가는 방향의 맨 앞에 있는 것부터 움직여야 서로 막지 않는다.
  const yous = S.ents.filter((e) => has(e, 'you')).sort((a, b) => (b.x - a.x) * dx + (b.y - a.y) * dy);
  for (const e of yous) if (!moved.has(e) && can(e)) go(e);
  if (!changed) return null;

  R = parse(S);
  for (const [from, to] of R.becomes) for (const e of S.ents) if (e.k === 'o' && e.n === from) e.n = to;

  const cells = new Map();
  for (const e of S.ents) { const key = e.x + ',' + e.y; cells.set(key, [...(cells.get(key) || []), e]); }
  const dead = new Set();
  for (const group of cells.values()) {
    if (group.length < 2) continue;
    for (const a of group) for (const b of group) if (eats(a, b)) dead.add(b);
    if (group.some((e) => has(e, 'sink'))) group.forEach((e) => dead.add(e));
    if (group.some((e) => has(e, 'hot'))) group.filter((e) => has(e, 'melt')).forEach((e) => dead.add(e));
    if (group.some((e) => has(e, 'defeat'))) group.filter((e) => has(e, 'you')).forEach((e) => dead.add(e));
  }
  S.ents = S.ents.filter((e) => !dead.has(e));
  for (const e of S.ents) {
    if (has(e, 'you') && at(e.x, e.y).some((t) => has(t, 'win'))) S.won = true;
  }
  return S;
}

// 조종할 대상이 남아 있는가
const hasYou = (S) => { const R = parse(S); return S.ents.some((e) => e.k === 'o' && R.props[e.n]?.has('you')); };

if (typeof module !== 'undefined') module.exports = { loadLevel, parse, step, hasYou };
