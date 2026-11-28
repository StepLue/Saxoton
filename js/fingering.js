// Saxophon-Griffe (geschriebene Noten, gilt für Alt- und Tenorsaxophon) und Griffbild-Grafik
const NS = 'http://www.w3.org/2000/svg';

// ---------- Klappen ----------
// Geometrie im viewBox 0 0 140 370: [id, x, y, w, h, Hand, Beschriftung]
const KEYS = [
  ['o', 6, 64, 16, 24, 'L', 'O'],
  ['pD', 102, 18, 14, 24, 'L', 'D'],
  ['pEs', 118, 40, 14, 24, 'L', 'Es'],
  ['pF', 102, 62, 14, 24, 'L', 'F'],
  ['ff', 42, 60, 16, 11, 'L', 'F'],
  ['1', 55, 81, 30, 30, 'L', '1'],
  ['bis', 65, 116, 10, 10, 'L', ''],
  ['2', 55, 131, 30, 30, 'L', '2'],
  ['3', 55, 169, 30, 30, 'L', '3'],
  ['gis', 96, 170, 28, 12, 'L', 'Gis'],
  ['lcis', 96, 186, 13, 22, 'L', 'Cis'],
  ['lh', 111, 186, 13, 22, 'L', 'H'],
  ['lb', 96, 212, 28, 12, 'L', 'B'],
  ['sE', 26, 238, 13, 22, 'R', 'E'],
  ['sC', 26, 264, 13, 22, 'R', 'C'],
  ['sB', 26, 290, 13, 22, 'R', 'B'],
  ['fis', 8, 262, 13, 24, 'R', 'Fis'],
  ['4', 55, 241, 30, 30, 'R', '4'],
  ['5', 55, 279, 30, 30, 'R', '5'],
  ['6', 55, 317, 30, 30, 'R', '6'],
  ['es', 96, 322, 28, 12, 'R', 'Es'],
  ['lc', 96, 338, 28, 12, 'R', 'C'],
];
export const KEY_IDS = KEYS.map(k => k[0]);

export const KEY_NAMES = {
  o: 'Oktavklappe', bis: 'Bis-Klappe', ff: 'vordere F-Klappe',
  pD: 'Handballenklappe D', pEs: 'Handballenklappe Es', pF: 'Handballenklappe F',
  gis: 'Gis-Klappe', lcis: 'tiefe Cis-Klappe', lh: 'tiefe H-Klappe', lb: 'tiefe B-Klappe',
  sE: 'Seitenklappe hohes E', sC: 'Seitenklappe C', sB: 'Seitenklappe B', fis: 'Hoch-Fis-Klappe',
  es: 'Es-Klappe', lc: 'tiefe C-Klappe',
};

// ---------- Grifftabelle (geschriebene MIDI-Tonhöhe) ----------
// Jeder Eintrag: Liste von Griffen, der erste ist der Hauptgriff.
const LOW = {
  58: [{ k: '1 2 3 4 5 6 lb' }],
  59: [{ k: '1 2 3 4 5 6 lh' }],
  60: [{ k: '1 2 3 4 5 6 lc' }],
  61: [{ k: '1 2 3 4 5 6 lcis' }],
  62: [{ k: '1 2 3 4 5 6' }],
  63: [{ k: '1 2 3 4 5 6 es' }],
  64: [{ k: '1 2 3 4 5' }],
  65: [{ k: '1 2 3 4' }],
  66: [{ k: '1 2 3 5' }],
  67: [{ k: '1 2 3' }],
  68: [{ k: '1 2 3 gis' }],
  69: [{ k: '1 2' }],
  70: [{ k: '1 bis', n: 'Bis-Klappe' }, { k: '1 4', n: '1 + 1' }, { k: '1 sB', n: 'Seitenklappe B' }],
  71: [{ k: '1' }],
  72: [{ k: '2' }, { k: '1 sC', n: 'Seitenklappe C' }],
  73: [{ k: '' }],
};
const FING = {};
for (const m in LOW) {
  FING[m] = LOW[m];
  if (+m >= 62) FING[+m + 12] = LOW[m].map(f => ({ k: ('o ' + f.k).trim(), n: f.n }));
}
Object.assign(FING, {
  86: [{ k: 'o pD' }],
  87: [{ k: 'o pD pEs' }],
  88: [{ k: 'o pD pEs sE' }, { k: 'o ff 1 2', n: 'vordere F-Klappe' }],
  89: [{ k: 'o pD pEs pF' }, { k: 'o ff 1', n: 'vordere F-Klappe' }],
  90: [{ k: 'o pD pEs pF fis' }],
});
for (const m in FING) FING[m] = FING[m].map((f, i) => ({ keys: f.k ? f.k.split(' ') : [], name: f.n || (i === 0 ? 'Hauptgriff' : 'Alternative') }));
if (FING[73]) FING[73][0].name = 'Hauptgriff (alles offen)';
if (FING[85]) FING[85][0].name = 'Hauptgriff (nur Oktavklappe)';
FING[70][0].name = 'Bis-Klappe'; FING[82][0].name = 'Bis-Klappe';

export function fingeringsOf(midi) { return FING[midi] || null; }
export function mainFingering(midi) { return FING[midi]?.[0] || null; }
export const sig = (keys) => [...keys].sort().join(' ');
export function matches(midi, keys) {
  const s = sig(keys);
  return (FING[midi] || []).some(f => sig(f.keys) === s);
}

// Beschreibung in Worten: "Links 1 2 3 · Rechts 4 5 · Oktavklappe"
export function describe(keys) {
  const set = new Set(keys);
  const L = ['1', '2', '3'].filter(k => set.has(k)), R = ['4', '5', '6'].filter(k => set.has(k));
  const parts = [];
  parts.push(L.length ? `Links ${L.join(' ')}` : 'Links offen');
  if (R.length) parts.push(`Rechts ${R.join(' ')}`);
  const extra = keys.filter(k => !/^[1-6]$/.test(k)).sort((a, b) => KEY_IDS.indexOf(a) - KEY_IDS.indexOf(b)).map(k => KEY_NAMES[k]);
  return [...parts, ...extra].join(' · ');
}

// ---------- Antwortauswahl ----------
// 1 richtiger Griff (Hauptgriff) + 3 ähnliche falsche Griffe
export function griffChoices(midi, lo = 58, hi = 90, k = 4) {
  const own = (FING[midi] || []).map(f => sig(f.keys));
  const right = mainFingering(midi);
  const cand = [];
  const seen = new Set(own);
  for (let m = 58; m <= 90; m++) for (const f of FING[m] || []) {
    const s = sig(f.keys);
    if (seen.has(s)) continue; seen.add(s);
    const a = new Set(right.keys), b = new Set(f.keys);
    let diff = 0; for (const x of a) if (!b.has(x)) diff++; for (const x of b) if (!a.has(x)) diff++;
    cand.push({ keys: f.keys, diff: diff + Math.random() * 0.9, inLv: m >= lo && m <= hi });
  }
  cand.sort((x, y) => x.diff - y.diff);
  const out = [];
  const near = cand.slice(0, 6);
  while (out.length < 2 && near.length) out.push(near.splice(Math.floor(Math.random() * Math.min(3, near.length)), 1)[0]);
  const rest = cand.filter(c => !out.includes(c) && c.inLv);
  while (out.length < k - 1 && rest.length) out.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
  const all = [{ keys: right.keys, ok: true }, ...out.map(c => ({ keys: c.keys, ok: false }))];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
}

// ---------- Griffbild ----------
function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

// Zeichnet die Klappen in eine Gruppe (auch für Mini-Griffbilder im Notensatz)
export function drawGriff(parent, keys, { labels = true, interactive = false, onToggle } = {}) {
  const g = el('g', { class: 'griff' }, parent);
  el('rect', { x: 60, y: 70, width: 20, height: 286, rx: 10, class: 'gf-body' }, g);
  el('line', { x1: 34, y1: 232, x2: 106, y2: 232, class: 'gf-sep' }, g);
  const set = new Set(keys);
  const nodes = {};
  for (const [id, x, y, w, h, hand, lbl] of KEYS) {
    const kg = el('g', { class: `gf-key ${hand === 'L' ? 'lh' : 'rh'}${set.has(id) ? ' on' : ''}`, 'data-k': id }, g);
    el('rect', { x, y, width: w, height: h, rx: Math.min(w, h) / 2 }, kg);
    if (labels && lbl) {
      const t = el('text', { x: x + w / 2, y: y + h / 2 + (w >= 30 ? 5 : 3), 'text-anchor': 'middle', class: w >= 30 ? 'gf-num' : 'gf-lbl' }, kg);
      t.textContent = lbl;
    }
    if (interactive) {
      // größere Tippfläche für kleine Klappen
      el('rect', { x: x - 3, y: y - 3, width: w + 6, height: h + 6, rx: 6, class: 'gf-hit' }, kg);
      kg.addEventListener('click', (e) => { e.stopPropagation(); kg.classList.toggle('on'); onToggle && onToggle(id, kg.classList.contains('on')); });
    }
    nodes[id] = kg;
  }
  g.setKeys = (ks) => { const s = new Set(ks); for (const id in nodes) nodes[id].classList.toggle('on', s.has(id)); };
  return g;
}

export function renderGriff(keys = [], opts = {}) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 140 370');
  svg.setAttribute('class', 'griffbild' + (opts.interactive ? ' interactive' : '') + (opts.cls ? ' ' + opts.cls : ''));
  svg.setAttribute('role', 'img');
  const g = drawGriff(svg, keys, opts);
  svg.setKeys = g.setKeys;
  svg.getKeys = () => [...svg.querySelectorAll('.gf-key.on')].map(n => n.dataset.k);
  return svg;
}
