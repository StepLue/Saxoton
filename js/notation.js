// SVG-Notensatz im Violinschlüssel (geschriebene Noten)
import { diaOf, keyAccFor, noteName, midiOf } from './music.js';
import { mainFingering, drawGriff } from './fingering.js';

const NS = 'http://www.w3.org/2000/svg';
const SP = 10;           // Linienabstand
const HALF = SP / 2;
const MID = 34;          // h′ (B4) = Mittellinie
// Notenlinien: e′ (30) … f″ (38)
export const LINE_LO = 30, LINE_HI = 38;

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

export function clefPath(g, x, yG) {
  // Violinschlüssel: Spirale um die G-Linie (yG), Bogen nach oben, Stamm mit Haken unten
  const P = (dx, dy) => `${x + dx} ${yG + dy}`;
  el('path', {
    d: `M ${P(15, 3)} C ${P(8, 3)} ${P(7, -6)} ${P(15, -7.5)} C ${P(24, -8.5)} ${P(27, 2)} ${P(21, 8.5)} C ${P(14, 14)} ${P(2, 12)} ${P(1, 1)} C ${P(0, -9)} ${P(10, -16)} ${P(16, -23)} C ${P(22, -30)} ${P(23, -39)} ${P(19, -42)} C ${P(14, -44)} ${P(11, -36)} ${P(12.5, -28)} L ${P(18, 17)} C ${P(19, 24)} ${P(13, 26)} ${P(9.5, 23)}`,
    fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }, g);
  el('circle', { cx: x + 10.5, cy: yG + 21, r: 3.4, fill: 'currentColor' }, g);
}

export function drawAccidental(g, acc, x, y, natural = false) {
  const s = { stroke: 'currentColor', 'stroke-linecap': 'butt', fill: 'none' };
  if (natural || acc === 0) {
    el('line', { x1: x - 3, y1: y - 11, x2: x - 3, y2: y + 5, ...s, 'stroke-width': 1.3 }, g);
    el('line', { x1: x + 3, y1: y - 5, x2: x + 3, y2: y + 11, ...s, 'stroke-width': 1.3 }, g);
    el('line', { x1: x - 3, y1: y - 1.5, x2: x + 3, y2: y - 3.5, ...s, 'stroke-width': 3 }, g);
    el('line', { x1: x - 3, y1: y + 3.5, x2: x + 3, y2: y + 1.5, ...s, 'stroke-width': 3 }, g);
    return;
  }
  if (acc === 1) {
    el('line', { x1: x - 2.2, y1: y - 10, x2: x - 2.2, y2: y + 11, ...s, 'stroke-width': 1.3 }, g);
    el('line', { x1: x + 2.2, y1: y - 11, x2: x + 2.2, y2: y + 10, ...s, 'stroke-width': 1.3 }, g);
    el('line', { x1: x - 5.5, y1: y - 2, x2: x + 5.5, y2: y - 4.5, ...s, 'stroke-width': 2.8 }, g);
    el('line', { x1: x - 5.5, y1: y + 4.5, x2: x + 5.5, y2: y + 2, ...s, 'stroke-width': 2.8 }, g);
    return;
  }
  if (acc === 2) {
    el('path', { d: `M ${x - 4} ${y - 4} L ${x + 4} ${y + 4} M ${x + 4} ${y - 4} L ${x - 4} ${y + 4}`, ...s, 'stroke-width': 2 }, g);
    return;
  }
  const flat = (fx) => {
    el('line', { x1: fx - 3, y1: y - 15, x2: fx - 3, y2: y + 4.5, ...s, 'stroke-width': 1.4 }, g);
    el('path', { d: `M ${fx - 3} ${y + 4.5} C ${fx + 7} ${y - 0.5} ${fx + 6} ${y - 8} ${fx - 3} ${y - 2}`, ...s, 'stroke-width': 1.9 }, g);
  };
  if (acc === -1) flat(x);
  else { flat(x - 4); flat(x + 4); }
}

export function drawKeySig(g, sig, x, yOf) {
  if (!sig || !sig.count) return 0;
  const SH = { 3: 38, 0: 35, 4: 39, 1: 36, 5: 33, 2: 37, 6: 34 };
  const FL = { 6: 34, 2: 37, 5: 33, 1: 36, 4: 32, 0: 35, 3: 31 };
  sig.letters.forEach((l, i) => {
    const d = sig.type > 0 ? SH[l] : FL[l];
    drawAccidental(g, sig.type, x + 6 + i * 10, yOf(d));
  });
  return sig.count * 10 + 6;
}

function noteHead(g, x, y, color) {
  el('ellipse', { cx: x, cy: y, rx: 6.4, ry: 4.6, fill: color || 'currentColor', transform: `rotate(-20 ${x} ${y})` }, g);
}

/**
 * items: Array von { note, color?, label?, sub?, pos?:bool } oder { bar:true }
 * opts: { sig, accMode:'sig'|'each', spacing, onTap(i), selected, names:bool, zug:bool, minWidth, padTop, padBottom, fixedRange:[lo,hi] }
 */
export function renderStaff(items, opts = {}) {
  const spacing = opts.spacing || 48;
  const sig = opts.accMode === 'sig' ? opts.sig : null;
  const showNames = !!opts.names, showZug = !!opts.zug; // zug = Mini-Griffbild
  const dias = items.filter(i => i.note).map(i => diaOf(i.note));
  const stemUp = (d) => !opts.noStem && d < MID;
  let maxD = Math.max(LINE_HI + 3, ...dias.map(d => d + (stemUp(d) ? 7 : 1)), ...(opts.fixedRange ? [opts.fixedRange[1]] : []));
  let minD = Math.min(LINE_LO - 3, ...dias.map(d => d - (!opts.noStem && !stemUp(d) ? 7 : 1)), ...(opts.fixedRange ? [opts.fixedRange[0]] : []));
  const top = 8;
  const yOf = (d) => top + (maxD - d) * HALF;
  const staffBottom = yOf(minD);
  const labelY = staffBottom + 2;
  const labelH = (showNames ? 22 : 0) + (showZug ? 74 : 0) + (items.some(i => i.sub) ? 20 : 0);
  const height = labelY + labelH + 6;
  const clefW = 44;
  const g0 = document.createElementNS(NS, 'svg');
  const startX = opts.noClef ? (opts.startX ?? 0) : clefW + (sig ? sig.count * 10 + 10 : 0) + 22;
  let width = startX + items.length * spacing + 10;
  if (opts.minWidth) width = Math.max(width, opts.minWidth);
  g0.setAttribute('viewBox', `0 0 ${width} ${height}`);
  g0.setAttribute('class', 'staff');
  g0.style.width = opts.fit ? '100%' : `${width * (opts.scale || 1)}px`;
  if (!opts.fit) g0.style.height = `${height * (opts.scale || 1)}px`;
  g0.setAttribute('role', 'img');

  const lines = el('g', { class: 'staff-lines' }, g0);
  const lx0 = opts.noClef ? 0 : 4, lx1 = opts.openEnd ? width : width - 4;
  for (let d = LINE_LO; d <= LINE_HI; d += 2) el('line', { x1: lx0, y1: yOf(d), x2: lx1, y2: yOf(d) }, lines);
  if (!opts.openEnd) el('line', { x1: width - 4, y1: yOf(LINE_LO), x2: width - 4, y2: yOf(LINE_HI), class: 'barline' }, lines);
  const ink = el('g', { class: 'ink' }, g0);
  if (!opts.noClef) {
    clefPath(ink, 10, yOf(32));
    if (sig) drawKeySig(ink, sig, clefW, yOf);
  }
  g0.xOf = (i) => startX + i * spacing + spacing / 2 - 10;
  g0.vbWidth = width; g0.vbHeight = height;

  items.forEach((it, i) => {
    const x = startX + i * spacing + spacing / 2 - 10;
    if (it.bar) { el('line', { x1: x, y1: yOf(LINE_LO), x2: x, y2: yOf(LINE_HI), class: 'barline' }, lines); return; }
    const n = it.note, d = diaOf(n), y = yOf(d);
    const grp = el('g', { class: 'note' + (opts.selected === i ? ' sel' : '') + (it.cls ? ' ' + it.cls : ''), 'data-i': i }, ink);
    if (opts.onTap) {
      el('rect', { x: x - spacing / 2 + 2, y: 0, width: spacing - 4, height, class: 'hit', rx: 8 }, grp);
      grp.addEventListener('click', () => opts.onTap(i));
    }
    // Hilfslinien
    for (let k = LINE_LO - 2; k >= d; k -= 2) el('line', { x1: x - 11, y1: yOf(k), x2: x + 11, y2: yOf(k), class: 'ledger' }, grp);
    for (let k = LINE_HI + 2; k <= d; k += 2) el('line', { x1: x - 11, y1: yOf(k), x2: x + 11, y2: yOf(k), class: 'ledger' }, grp);
    // Vorzeichen
    const kAcc = sig ? keyAccFor(sig, n.letter) : 0;
    if (n.acc !== kAcc) drawAccidental(grp, n.acc, x - 17 - (Math.abs(n.acc) === 2 && n.acc < 0 ? 4 : 0), y, n.acc === 0);
    else if (it.forceNatural && n.acc === 0) drawAccidental(grp, 0, x - 17, y, true);
    noteHead(grp, x, y, it.color);
    if (!opts.noStem) {
      if (d >= MID) el('line', { x1: x - 5.9, y1: y + 1.5, x2: x - 5.9, y2: y + 34, class: 'stem', stroke: it.color || 'currentColor' }, grp);
      else el('line', { x1: x + 5.9, y1: y - 1.5, x2: x + 5.9, y2: y - 34, class: 'stem', stroke: it.color || 'currentColor' }, grp);
    }
    let ly = labelY;
    if (showNames) {
      const t = el('text', { x, y: ly + 14, class: 'lbl-name', 'text-anchor': 'middle' }, grp);
      t.textContent = it.label ?? noteName(n);
      ly += 22;
    }
    if (showZug) {
      const f = mainFingering(midiOf(n));
      if (f) {
        const mini = el('g', { transform: `translate(${x - 13} ${ly + 3}) scale(0.19)`, class: 'mini' }, grp);
        drawGriff(mini, f.keys, { labels: false });
      }
      ly += 74;
    }
    if (it.sub) {
      const t = el('text', { x, y: ly + 14, class: 'lbl-sub', 'text-anchor': 'middle' }, grp);
      t.textContent = it.sub;
    }
  });
  return g0;
}
