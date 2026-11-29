// game.js — 「감자는 나다!」 규칙 엔진. 화면과 무관하며 브라우저와 Node에서 함께 쓴다.

// 사물: 판 글자 → 이름
const NOUNS = { g: '감자', w: '벽', r: '돌', f: '깃발', m: '물', s: '해골', l: '용암', i: '얼음', c: '꽃', k: '임금' };
const ALL_NOUNS = Object.values(NOUNS);
const HONORED = new Set(['임금']);       // 높여야 하는 대상

const batchim = (word) => (word.charCodeAt(word.length - 1) - 0xac00) % 28 !== 0;

// ── 낱말 사전: 블록에 적힌 글 → 문법 정보 ──
// role: N 체언 · S 주어(체언+은/는) · O 목적어(체언+을/를) · J 조사 · ADV 부사 · DET 관형사
//       P 서술어(종결형) · C 서술어(연결형 -고) · IF 서술어(연결형 -면)
// cls : V 동사 · A 형용사 · N 체언+이다
const WORDS = {};
for (const n of [...ALL_NOUNS, '것', '글자']) {   // '글자'는 판 위의 낱말 블록 전부를 가리킨다
  WORDS[n] = { role: 'N', noun: n };
  WORDS[n + (batchim(n) ? '은' : '는')] = { role: 'S', noun: n };
  WORDS[n + (batchim(n) ? '을' : '를')] = { role: 'O', noun: n };
  if (n !== '것' && n !== '글자') WORDS[n + (batchim(n) ? '이다' : '다')] = { role: 'P', to: n, cls: 'N' };
}
// 조사: [하는 일, 앞말에 받침이 있어야 하는가(null이면 상관없음), 높임 전용]
for (const [t, kind, bat, hon] of [
  ['은', 'subj', true], ['는', 'subj', false], ['이', 'subj', true], ['가', 'subj', false], ['께서', 'subj', null, true],
  ['을', 'obj', true], ['를', 'obj', false], ['와', 'and', false], ['과', 'and', true], ['에게', 'by', null],
]) WORDS[t] = { role: 'J', kind, batchim: bat, hon: !!hon };
WORDS['안'] = { role: 'ADV' }; WORDS['못'] = { role: 'ADV' }; WORDS['모든'] = { role: 'DET' };
// 주어 앞에 붙는 조건: "돌 위의 감자는…" · "돌 옆의 감자는…"
WORDS['위의'] = { role: 'LOC', kind: 'on' }; WORDS['옆의'] = { role: 'LOC', kind: 'near' };
// 서술어: [글, 효과, 품사, 그 밖]
//   needs: 'obj' 목적어가 꼭 필요(타동사) · 'by' "~에게"가 꼭 필요(피동사)   rel: 두 대상 사이의 일   hon: 주체 높임 -시-
for (const [t, prop, cls, more] of [
  ['나다', 'you', 'N'], ['승리다', 'win', 'N'],
  ['막는다', 'stop', 'V'], ['밀린다', 'push', 'V'], ['녹는다', 'melt', 'V'], ['걷는다', 'move', 'V'], ['떨어진다', 'fall', 'V'],
  ['뜬다', 'float', 'V'], ['연다', 'open', 'V'], ['잠겼다', 'shut', 'V'], ['끌린다', 'pull', 'V'], ['민다', 'shift', 'V'],
  ['바뀐다', 'swap', 'V'], ['불어난다', 'more', 'V'],
  ['가진다', 'has', 'V', { rel: true, needs: 'obj' }], ['만든다', 'make', 'V', { rel: true, needs: 'obj' }],
  ['깊다', 'sink', 'A'], ['위험하다', 'defeat', 'A'], ['뜨겁다', 'hot', 'A'], ['약하다', 'weak', 'A'],
  ['먹는다', 'eat', 'V', { rel: true, needs: 'obj' }], ['먹힌다', 'eat', 'V', { rel: true, needs: 'by' }],
  ['녹인다', 'eat', 'V', { rel: true, needs: 'obj' }],
  ['막으신다', 'stop', 'V', { hon: true }], ['밀리신다', 'push', 'V', { hon: true }],
  ['뜨겁고', 'hot', 'A', { role: 'C' }], ['밀리고', 'push', 'V', { role: 'C' }], ['위험하면', 'defeat', 'A', { role: 'IF' }],
  ['위험하고', 'defeat', 'A', { role: 'C' }], ['뜨거우면', 'hot', 'A', { role: 'IF' }],
]) WORDS[t] = { role: 'P', prop, cls, ...more };

// 판 글자 → 블록에 적힌 글. 여기 없는 대문자는 "사물+은/는"(G 감자는 · W 벽은 …)이다.
const KEYS = {
  1: '나다', 2: '승리다', 3: '막는다', 4: '밀린다', 5: '깊다', 6: '위험하다', 7: '뜨겁다', 8: '녹는다', 9: '먹는다',
  p: '깃발이다', q: '꽃이다', d: '돌이다', b: '벽이다', x: '벽을', y: '돌을', z: '해골을', O: '얼음을',
  감: '감자', 벽: '벽', 돌: '돌', 물: '물', 용: '용암', 깃: '깃발', 해: '해골', 얼: '얼음', 임: '임금', 것: '것',
  은: '은', 는: '는', 이: '이', 가: '가', 을: '을', 를: '를', 와: '와', 과: '과', 에: '에게', 께: '께서',
  안: '안', 못: '못', 모: '모든', 글: '글자', 꽃: '꽃', 위: '위의', 옆: '옆의',
  뜬: '뜬다', 연: '연다', 잠: '잠겼다', 끌: '끌린다', 민: '민다', 바: '바뀐다', 불: '불어난다', 갖: '가진다', 만: '만든다', 걷: '걷는다', 떨: '떨어진다', 약: '약하다',
  P: '먹힌다', N: '녹인다', J: '막으신다', K: '밀리신다', D: '뜨겁고', B: '밀리고', H: '위험하면', E: '위험하고', T: '뜨거우면',
};

// 판 글자 하나를 개체로 바꾼다. 모르는 글자면 null.
function makeEntity(ch, x, y, id) {
  if (NOUNS[ch]) return { id, x, y, k: 'o', n: NOUNS[ch], d: [1, 0] };   // d = 바라보는 쪽(처음에는 오른쪽)
  const lower = ch.toLowerCase();
  const text = KEYS[ch] || (ch !== lower && NOUNS[lower] ? NOUNS[lower] + (batchim(NOUNS[lower]) ? '은' : '는') : null);
  return WORDS[text] ? { id, x, y, k: 't', text, ...WORDS[text] } : null;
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
  // 고정 규칙: 판 위에 놓이지 않아 끊을 수 없는 문장들
  const fixed = (def.fixed || []).map((line, n) => {
    const run = [...line].map((ch, k) => makeEntity(ch, -1, -1, -1 - n * 10 - k));
    if (run.some((t) => !t || t.k !== 't') || readSentence(run, 0)?.end !== run.length) throw new Error(`"${def.name}"의 고정 규칙 '${line}'이 문장이 아닙니다.`);
    return run;
  });
  for (const e of ents) if (e.k === 'o' && def.face?.[e.n]) e.d = def.face[e.n];   // 판에서 따로 정한 처음 방향
  return { w, h: def.map.length, ents, fixed, won: false };
}

const cloneState = (S) => ({ ...S, ents: S.ents.map((e) => ({ ...e })) });

// 문장 성분 하나를 읽는다: "감자는" · "돌을" · "돌 과 얼음 은" · "모든 것 은" · "벽 에게" …
function readPhrase(run, k) {
  const t = run[k];
  if (!t) return null;
  if (t.role === 'S') return { kind: 'subj', nouns: [t.noun], end: k + 1 };
  if (t.role === 'O') return { kind: 'obj', nouns: [t.noun], end: k + 1 };
  const nouns = [];
  for (;;) {
    const det = run[k]?.role === 'DET';
    if (det) k++;                                             // 관형사 뒤에는 반드시 체언이 온다
    const n = run[k], j = run[k + 1];
    if (!n || n.role !== 'N' || !j || j.role !== 'J') return null;
    if (n.noun === '것' && !det) return null;                 // 의존 명사는 꾸며 주는 말이 있어야 한다
    if (j.batchim !== null && j.batchim !== batchim(n.noun)) return null;   // 받침에 맞는 조사
    if (j.hon && !HONORED.has(n.noun)) return null;           // "께서"는 높일 대상에만
    nouns.push(...(n.noun === '것' ? ALL_NOUNS : [n.noun]));   // "모든 것"에 글자(낱말 블록)는 들지 않는다
    k += 2;
    if (j.kind !== 'and') return { kind: j.kind, nouns, end: k };
  }
}

// run[i]에서 시작하는 문장 하나를 읽는다. 문장이 아니면 null.
// 문장 = 절 (+ 연결형으로 이어진 절)… 이고, 반드시 종결형 서술어로 끝나야 한다.
function readSentence(run, i) {
  const rules = [];
  let conds = [], prev = null, k = i;
  // 주어 앞의 조건(위의·옆의)
  let where = null;
  if (run[k]?.role === 'N' && run[k + 1]?.role === 'LOC') where = { kind: run[k + 1].kind, noun: run[k].noun }, k += 2;
  for (;;) {
    const part = {};
    for (let ph; (ph = readPhrase(run, k)); k = ph.end) {
      if (part[ph.kind]) return null;                         // 같은 성분이 두 번 나오면 문장이 아니다
      part[ph.kind] = ph.nouns;
    }
    const adv = run[k]?.role === 'ADV' ? run[k++].text : null;
    const t = run[k++];
    if (!t || !['P', 'C', 'IF'].includes(t.role)) return null;
    const subj = part.subj || prev;                           // 뒤 절의 주어는 생략할 수 있다
    if (!subj) return null;
    if (!!part.obj !== (t.needs === 'obj') || !!part.by !== (t.needs === 'by')) return null;   // 서술어의 자릿수
    if (subj.every((n) => HONORED.has(n)) !== !!t.hon) return null;                            // 높임의 호응
    if (adv && (t.role !== 'P' || t.rel || t.cls === 'N' || (adv === '못' && t.cls !== 'V'))) return null;   // 부정 부사는 용언 앞, "못"은 동사 앞
    if (t.role === 'IF') conds = [...conds, { nouns: subj, prop: t.prop }];
    else if (t.to) rules.push({ type: 'become', a: subj, to: t.to, conds });
    else if (t.rel) rules.push({ type: 'rel', verb: t.prop, a: part.by || subj, b: part.by ? subj : part.obj, conds });
    else rules.push({ type: 'prop', a: subj, prop: t.prop, neg: !!adv, conds, where });
    if (t.role === 'P') {
      // 조건이 붙은 문장은 "조건 + 주어 + 서술어" 한 가지 꼴만 받는다.
      if (where && (rules.length !== 1 || rules[0].type !== 'prop' || adv || conds.length)) return null;
      return { rules, end: k };
    }
    prev = subj;
  }
}

// 가로(→)와 세로(↓)로 블록을 읽어 성립한 문장을 찾고, 그 문장들이 만드는 규칙을 계산한다.
function parse(S) {
  const cell = new Map(), key = (x, y) => x + ',' + y;
  for (const e of S.ents) if (e.k === 't' && !cell.has(key(e.x, e.y))) cell.set(key(e.x, e.y), e);
  const say = (blocks) => blocks.map((b) => (b.role === 'J' ? '' : ' ') + b.text).join('').trim();
  const rules = [], R = { props: {}, cprops: [], becomes: [], eats: [], has: [], makes: [], active: new Set(), sentences: [], fixed: [] };
  for (const run of S.fixed || []) { rules.push(...readSentence(run, 0).rules); R.fixed.push(say(run)); }
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    for (const head of cell.values()) {
      if (cell.has(key(head.x - dx, head.y - dy))) continue;  // 줄의 맨 앞 블록에서만 읽기 시작
      const run = [];
      for (let t = head; t; t = cell.get(key(t.x + dx, t.y + dy))) run.push(t);
      for (let i = 0; i < run.length;) {
        // 연결형(-고, -면) 바로 뒤에서는 새 문장을 시작할 수 없다(끝맺지 못한 문장의 일부이므로).
        const s = ['C', 'IF'].includes(run[i - 1]?.role) ? null : readSentence(run, i);
        if (!s) { i++; continue; }
        rules.push(...s.rules);
        const blocks = run.slice(i, s.end);
        blocks.forEach((b) => R.active.add(b.id));
        R.sentences.push(say(blocks));
        i = s.end;
      }
    }
  }
  const holds = (r) => r.conds.every((c) => c.nouns.every((n) => R.props[n]?.has(c.prop)));
  for (let again = true, n = 0; again && n < 8; n++) {        // 조건(-면)이 서로 물릴 수 있어 되풀이해서 계산
    again = false;
    for (const r of rules) if (r.type === 'prop' && !r.neg && !r.where && holds(r)) for (const a of r.a) {
      const set = (R.props[a] ||= new Set());
      if (!set.has(r.prop)) { set.add(r.prop); again = true; }
    }
  }
  for (const r of rules.filter((r) => r.type === 'prop' && r.neg && holds(r))) for (const a of r.a) R.props[a]?.delete(r.prop);
  for (const r of rules) {
    if (!holds(r)) continue;
    if (r.type === 'become') for (const a of r.a) R.becomes.push([a, r.to]);
    if (r.type === 'rel') for (const a of r.a) for (const b of r.b) (r.verb === 'has' ? R.has : r.verb === 'make' ? R.makes : R.eats).push([a, b]);
    if (r.type === 'prop' && r.where) R.cprops.push({ nouns: r.a, prop: r.prop, where: r.where });   // 자리에 따라 달라지는 규칙
  }
  return R;
}

// 한 차례를 진행한다. (dx, dy)가 (0, 0)이면 제자리에서 기다린다.
// 차례의 순서는 원작과 같다: ① 내가 움직인다 ② 걷는 것이 한 칸 간다 ③ 떨어지는 것이 떨어진다 ④ 규칙을 다시 읽고 겹친 것들을 처리한다.
// 겹쳤을 때의 일(빠짐·위험 등)은 차례의 끝에만 따지므로, 한 차례에 두 칸을 가면 가운데 칸은 "지나가기만" 한다.
// 바뀐 것이 있으면 새 상태를, 없으면 null을 돌려준다.
function step(S0, dx, dy) {
  if (S0.won) return null;
  const S = cloneState(S0);
  let R = parse(S), changed = false;
  const at = (x, y) => S.ents.filter((e) => e.x === x && e.y === y);
  const kind = (e) => (e.k === 't' ? '글자' : e.n);
  // 조건(위의·옆의)이 지금 이 개체에게 참인가
  const meets = (e, w) => (S.ents.some((o) => o !== e && o.k === 'o' && o.n === w.noun && (w.kind === 'on' ? o.x === e.x && o.y === e.y : Math.abs(o.x - e.x) <= 1 && Math.abs(o.y - e.y) <= 1)));
  const has = (e, p) => (e.k === 't' && p === 'push') || !!R.props[kind(e)]?.has(p)
    || R.cprops.some((c) => c.prop === p && c.nouns.includes(kind(e)) && meets(e, c.where));
  let nextId = Math.max(0, ...S.ents.map((e) => e.id)) + 1;
  const spawn = (n, x, y) => { S.ents.push({ id: nextId++, x, y, k: 'o', n, d: [1, 0] }); changed = true; };
  const eats = (a, b) => a.k === 'o' && b.k === 'o' && R.eats.some(([p, q]) => p === a.n && q === b.n);
  // 그냥 들어갈 수 있는 경우: 먹거나 녹일 때, 뜨거운 것이 녹는 것에 닿을 때, 내가 승리에 닿을 때
  const opens = (a, b) => (has(a, 'open') && has(b, 'shut')) || (has(a, 'shut') && has(b, 'open'));
  const swaps = (a, b) => has(a, 'swap') || has(b, 'swap');
  const enters = (a, b) => eats(a, b) || opens(a, b) || (has(a, 'hot') && has(b, 'melt')) || (has(a, 'you') && has(b, 'win'));
  const inside = (x, y) => x >= 0 && y >= 0 && x < S.w && y < S.h;
  const dead = new Set();

  const can = (e, mx, my) => inside(e.x + mx, e.y + my)
    && at(e.x + mx, e.y + my).every((t) => enters(e, t) || swaps(e, t) || (has(t, 'push') ? can(t, mx, my) : !has(t, 'stop')));
  let moved = new Set();
  const go = (e, mx, my) => {
    const ox = e.x, oy = e.y;
    moved.add(e);                                            // 내가 민 것에게 도로 끌려가지 않게 먼저 표시한다
    for (const t of at(ox + mx, oy + my)) {
      if (enters(e, t)) continue;
      if (swaps(e, t)) t.x = ox, t.y = oy;                    // 자리를 바꾼다
      else if (has(t, 'push')) go(t, mx, my);
    }
    e.x += mx; e.y += my; moved.add(e); changed = true;
    for (const t of at(ox - mx, oy - my)) if (has(t, 'pull') && !moved.has(t)) go(t, mx, my);   // 끌리는 것이 뒤따라온다
  };
  // 가는 방향의 맨 앞에 있는 것부터 움직여야 서로 막지 않는다.
  const frontFirst = (list, dirOf) => list.sort((a, b) => { const [mx, my] = dirOf(b); return (b.x - a.x) * mx + (b.y - a.y) * my; });

  // ① 내가 움직인다. 누른 쪽을 바라보게 되고, 약한 것은 못 움직이면 부서진다.
  if (dx || dy) {
    for (const e of frontFirst(S.ents.filter((e) => has(e, 'you')), () => [dx, dy])) {
      e.d = [dx, dy];
      if (moved.has(e)) continue;
      if (can(e, dx, dy)) go(e, dx, dy); else if (has(e, 'weak')) dead.add(e);
    }
  }
  // ② 걷는 것은 바라보는 쪽으로 한 칸 간다. 막히면 돌아서서 반대쪽으로 간다.
  moved = new Set();
  for (const e of frontFirst(S.ents.filter((e) => has(e, 'move') && !dead.has(e)), (e) => e.d || [1, 0])) {
    if (moved.has(e)) continue;
    const [mx, my] = e.d || [1, 0];
    if (can(e, mx, my)) { go(e, mx, my); continue; }
    e.d = [-mx, -my]; changed = true;
    if (can(e, -mx, -my)) go(e, -mx, -my); else if (has(e, 'weak')) dead.add(e);
  }
  // 미는 것(흐르는 물 등)은 제 위에 있는 것을 바라보는 쪽으로 한 칸 민다.
  moved = new Set();
  for (const s of S.ents.filter((e) => has(e, 'shift'))) {
    const [mx, my] = s.d || [1, 0];
    for (const e of at(s.x, s.y)) if (e !== s && has(e, 'float') === has(s, 'float') && !has(e, 'shift') && !moved.has(e) && !dead.has(e) && can(e, mx, my)) go(e, mx, my);
  }
  // ③ 떨어지는 것은 막힐 때까지 아래로 떨어진다(밀지는 못한다).
  const falls = (e) => inside(e.x, e.y + 1) && at(e.x, e.y + 1).every((t) => enters(e, t) || (!has(t, 'push') && !has(t, 'stop')));
  for (const e of S.ents.filter((e) => has(e, 'fall') && !has(e, 'float') && !dead.has(e)).sort((a, b) => b.y - a.y)) {
    while (falls(e)) { e.y++; changed = true; }
  }
  if (dead.size) changed = true;
  // 차례마다 스스로 일이 벌어지는 규칙(만든다·불어난다)이 있으면 제자리에서도 차례가 흐른다.
  const restless = R.makes.length || Object.values(R.props).some((p) => p.has('more'));
  if (!changed && !restless) return null;
  // 사라진 것을 판에서 치운다. "가진다" 규칙이 있으면 그 자리에 가진 것을 남긴다.
  const bury = () => {
    for (const e of dead) if (e.k === 'o') for (const [a, b] of R.has) if (a === e.n) spawn(b, e.x, e.y);
    S.ents = S.ents.filter((e) => !dead.has(e));
    dead.clear();
  };
  bury();

  // ④ 규칙을 다시 읽는다.
  R = parse(S);
  for (const [from, to] of R.becomes) for (const e of S.ents) if (e.k === 'o' && e.n === from) e.n = to;

  // 같은 칸에 겹친 것들 사이의 일. 앞 단계에서 사라진 것은 뒤 단계에 끼지 않는다.
  // 뜬 것과 안 뜬 것은 높이가 달라 서로 닿지 않으므로 따로 묶는다.
  const cells = new Map();
  for (const e of S.ents) { const key = e.x + ',' + e.y + (has(e, 'float') ? '^' : ''); cells.set(key, [...(cells.get(key) || []), e]); }
  for (const all of cells.values()) {
    if (all.length < 2) continue;
    const alive = () => all.filter((e) => !dead.has(e));
    for (const a of all) for (const b of all) if (eats(a, b)) dead.add(b);
    for (const a of alive().filter((e) => has(e, 'open'))) { const b = alive().find((e) => e !== a && has(e, 'shut')); if (b) dead.add(a), dead.add(b); }   // 여는 것과 잠긴 것은 짝지어 사라진다
    alive().filter((e) => has(e, 'weak')).forEach((e) => { if (alive().length > 1) dead.add(e); });   // 약한 것은 무엇과 겹치기만 해도 부서진다
    const things = alive().filter((e) => e.k === 'o');        // 낱말 블록은 물에 빠지지 않고 떠 있다
    if (things.length > 1 && things.some((e) => has(e, 'sink'))) things.forEach((e) => dead.add(e));
    if (alive().some((e) => has(e, 'hot'))) alive().filter((e) => has(e, 'melt')).forEach((e) => dead.add(e));
    if (alive().some((e) => has(e, 'defeat'))) alive().filter((e) => has(e, 'you')).forEach((e) => dead.add(e));
  }
  bury();
  // 만드는 것은 제자리에 하나씩 만들어 놓고, 불어나는 것은 빈 옆 칸으로 퍼진다.
  for (const e of [...S.ents]) if (e.k === 'o') for (const [a, b] of R.makes) if (a === e.n && !at(e.x, e.y).some((t) => t.k === 'o' && t.n === b)) spawn(b, e.x, e.y);
  for (const e of S.ents.filter((e) => has(e, 'more'))) for (const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (inside(e.x + mx, e.y + my) && !at(e.x + mx, e.y + my).length) spawn(e.n, e.x + mx, e.y + my);
  }
  for (const e of S.ents) {
    if (has(e, 'you') && at(e.x, e.y).some((t) => has(t, 'win') && has(t, 'float') === has(e, 'float'))) S.won = true;
  }
  return S;
}

// 조종할 대상이 남아 있는가
const hasYou = (S) => { const R = parse(S); return R.cprops.some((c) => c.prop === 'you') || S.ents.some((e) => R.props[e.k === 't' ? '글자' : e.n]?.has('you')); };

if (typeof module !== 'undefined') module.exports = { loadLevel, parse, step, hasYou };
