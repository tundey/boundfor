// Intended major: a box you type in to search, or open to browse the whole list.
// The chosen code sits in a hidden field, so forms read it as `major`. One set of listeners serves every form.
import { COMMON, OTHER, majorName } from './majors.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plain = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Words people type that are not in the official name.
const ALSO = { 1107: 'cs coding programming software', 1110: 'it information technology', 5111: 'premed predental medicine medical doctor', 3105: 'sports',
  2200: 'prelaw lawyer', 4510: 'prelaw politics government', 1312: 'teaching teacher', 1313: 'teacher education', 5202: 'management', 5208: 'banking', 4201: 'counseling therapist',
  4301: 'police', 5123: 'pt ot therapist', 1108: 'video games', '0901': 'communications', 5006: 'movies cinema', 5005: 'theatre drama acting', 5138: 'nurse rn', '0180': 'vet veterinarian' };
const ALL = [['undecided', 'Undecided', 0], ...COMMON.map(m => [...m, 1]), ...OTHER.map(m => [...m, 2])].map(([code, name, group]) => ({ code, name, group, n: plain(name), also: plain(ALSO[code] || '').split(' ') }));
const nameOf = code => code === 'undecided' ? 'Undecided' : majorName(code);

export function findMajors(text) {
  const q = plain(text), words = q.split(' ');
  if (!q) return ALL;
  const score = m => {
    const own = m.n.split(' '), hit = w => own.concat(m.also).some(x => x.startsWith(w));
    if (m.group < 2 && m.n.startsWith(q)) return m.group;
    if (m.also.includes(q.replaceAll(' ', ''))) return 1.2;
    if (m.n.startsWith(q)) return 2;
    if (words.every(hit)) return m.group === 1 ? 1.5 : 3;
    return q.length > 2 && m.n.includes(q) ? 6 : 9;
  };
  return ALL.map(m => [score(m), m]).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0]).map(([, m]) => m);
}

let count = 0;
export const majorField = v => { const id = 'major' + ++count, code = nameOf(v) ? v : 'undecided';
  return `<div class="combo"><label>Intended major<input type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type to search" value="${esc(nameOf(code))}"></label><input type="hidden" name="major" value="${esc(code)}"><div class="options" id="${id}" role="listbox" aria-label="Majors" hidden></div></div>`; };

const parts = el => { const box = el.closest?.('.combo'); return box && { box, input: box.querySelector('[role=combobox]'), value: box.querySelector('[name=major]'), list: box.querySelector('.options') }; };
let open = null;   // the one list showing now

function place() {
  if (!open) return;
  const r = open.input.getBoundingClientRect(), v = window.visualViewport, top = v?.offsetTop || 0, bottom = top + (v?.height || innerHeight);
  const below = bottom - r.bottom - 12, above = r.top - top - 12, up = below < 190 && above > below;
  Object.assign(open.list.style, { left: r.left + 'px', width: r.width + 'px', maxHeight: Math.max(110, Math.min(320, up ? above : below)) + 'px', top: up ? 'auto' : r.bottom + 4 + 'px', bottom: up ? innerHeight - r.top + 4 + 'px' : 'auto' });
}
function mark(el) {
  open.list.querySelector('.on')?.classList.remove('on');
  if (!el) { open.input.removeAttribute('aria-activedescendant'); return; }
  el.classList.add('on'); open.input.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' });
}
function show(c, text) {
  open = c; const found = findMajors(text), all = !plain(text), id = c.list.id;
  let group = 0;
  c.list.innerHTML = found.map(m => { const head = all && m.group !== group ? `<div class="group" role="presentation">${m.group === 1 ? 'Common majors' : 'All other fields'}</div>` : ''; group = m.group;
    return `${head}<div role="option" id="${id}-${m.code}" data-code="${m.code}" aria-selected="${m.code === c.value.value}">${esc(m.name)}</div>`; }).join('') || '<p role="status">No majors match. Try a shorter word, or choose Undecided.</p>';
  c.list.hidden = false; c.input.setAttribute('aria-expanded', 'true'); place(); c.list.scrollTop = 0;
  mark(all ? c.list.querySelector('[aria-selected=true]') : c.list.querySelector('[role=option]'));
}
function hide() { if (!open) return; open.list.hidden = true; open.input.setAttribute('aria-expanded', 'false'); open.input.removeAttribute('aria-activedescendant'); open = null; }
function choose(c, code) { c.value.value = code; c.input.value = nameOf(code); c.input.setCustomValidity(''); hide(); }
// Leaving the box: keep a full match, put the last choice back if it was emptied, and otherwise ask for a choice.
function settle(c) {
  hide(); const t = plain(c.input.value), hits = findMajors(t);
  if (!t || t === plain(nameOf(c.value.value))) return choose(c, c.value.value);
  const m = hits.find(x => x.n === t) || (hits.length === 1 && hits[0]);
  if (m) choose(c, m.code); else c.input.setCustomValidity('Choose one from the list, or choose Undecided.');
}

document.addEventListener('click', e => {
  const c = parts(e.target); if (!c || e.target !== c.input) return;
  if (!open) { const typed = plain(c.input.value) !== plain(nameOf(c.value.value)); if (!typed) c.input.select(); show(c, typed ? c.input.value : ''); }
});
document.addEventListener('mousedown', e => { const c = parts(e.target); if (c && c.list.contains(e.target)) e.preventDefault(); });   // keep the cursor in the box
document.addEventListener('click', e => { const o = e.target.closest?.('.options [role=option]'); if (o) choose(parts(o), o.dataset.code); });
document.addEventListener('input', e => { const c = parts(e.target); if (c && e.target === c.input) { c.input.setCustomValidity(''); show(c, c.input.value); } });
document.addEventListener('focusout', e => { const c = parts(e.target); if (c && e.target === c.input) settle(c); });
document.addEventListener('keydown', e => {
  const c = parts(e.target); if (!c || e.target !== c.input || e.isComposing) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!open) return show(c, '');
    const o = [...c.list.querySelectorAll('[role=option]')], i = o.findIndex(x => x.classList.contains('on'));
    mark(o[Math.max(0, Math.min(o.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]);
  } else if (e.key === 'Enter' && open) { e.preventDefault(); const o = c.list.querySelector('.on'); if (o) choose(c, o.dataset.code); }
  else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); choose(c, c.value.value); }
});
addEventListener('scroll', e => { if (open && e.target !== open.list) place(); }, true);
addEventListener('resize', place); window.visualViewport?.addEventListener('resize', place); window.visualViewport?.addEventListener('scroll', place);
