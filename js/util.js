export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Tudo que vem do banco é texto: sempre escapar antes de juntar em HTML.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const safeUrl = u => (typeof u === 'string' && u.startsWith('https://')) ? u : null;

export const brl = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
export const nota = n => n ? Number(n).toFixed(1).replace('.', ',') : '—';

export const hoje = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return hoje(d); };
export const diasDesde = iso => iso ? Math.floor((new Date(hoje() + 'T12:00:00') - new Date(iso.slice(0, 10) + 'T12:00:00')) / 864e5) : null;
export const dataBR = iso => iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—';
export const agoraISO = () => new Date().toISOString();
export const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function toast(t) {
  const e = $('#toast'); e.textContent = t; e.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2600);
}

// Gaveta lateral ou janela central. Retorna { el, close }.
export function openPane({ title, sub = '', body, center = false, onClose }) {
  const root = $('#overlays');
  const ov = document.createElement('div');
  ov.className = 'ov' + (center ? ' center' : '');
  ov.innerHTML = `<section class="pane" role="dialog" aria-modal="true"><div class="ph"><h2></h2><div class="mut sm"></div><button class="x" aria-label="Fechar">×</button></div><div class="pb"></div></section>`;
  ov.querySelector('h2').textContent = title;
  ov.querySelector('.ph .mut').textContent = sub;
  const pb = ov.querySelector('.pb');
  if (typeof body === 'string') pb.innerHTML = body; else if (body) pb.append(body);
  const prev = document.activeElement;
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); onClose && onClose(); prev && prev.focus && prev.focus(); };
  const onKey = e => { if (e.key === 'Escape' && root.lastElementChild === ov) close(); };
  document.addEventListener('keydown', onKey);
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  ov.querySelector('.x').onclick = close;
  root.append(ov);
  ov.querySelector('.x').focus();
  return { el: ov, body: pb, close, setTitle: (t, s) => { ov.querySelector('h2').textContent = t; if (s != null) ov.querySelector('.ph .mut').textContent = s; } };
}

// Confirmação sem usar window.confirm.
export function confirmar(msg, { ok = 'Confirmar', perigo = false } = {}) {
  return new Promise(res => {
    const p = openPane({ title: 'Confirmar', center: true, body: `<p style="margin:0"></p><div class="row"><span class="sp"></span><button class="btn" data-a="n">Cancelar</button><button class="btn ${perigo ? 'danger' : 'y'}" data-a="s"></button></div>`, onClose: () => res(false) });
    p.body.querySelector('p').textContent = msg;
    p.body.querySelector('[data-a=s]').textContent = ok;
    p.body.querySelector('[data-a=n]').onclick = () => p.close();
    p.body.querySelector('[data-a=s]').onclick = () => { res(true); p.close(); };
  });
}

export async function copiar(txt) {
  try { await navigator.clipboard.writeText(txt); toast('Copiado'); return true; }
  catch { toast('Não consegui copiar automaticamente'); return false; }
}

export function baixar(nome, conteudo, tipo = 'text/plain') {
  const b = new Blob([conteudo], { type: tipo + ';charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function csv(linhas, colunas) {
  const cel = v => '"' + String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"';
  return '﻿' + [colunas.map(c => cel(c[1])).join(';')].concat(linhas.map(l => colunas.map(c => cel(typeof c[0] === 'function' ? c[0](l) : l[c[0]])).join(';'))).join('\n');
}

export const waLink = (numero, texto) => numero ? `https://wa.me/${String(numero).replace(/\D/g, '')}?text=${encodeURIComponent(texto || '')}` : null;

export function telInfo(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('55') && d.length > 11) d = d.slice(2);
  if (d.length < 10) return { tel: null, wa: null };
  const tel = `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`;
  return { tel, wa: d.length === 11 && d[2] === '9' ? '55' + d : null };
}

export const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
