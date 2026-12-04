import { store } from '../db.js';
import { STATUS } from '../const.js';
import { esc, brl, nota, debounce, toast } from '../util.js';
import { abrirLead, mudarStatus, valorLead, precisaFollowup, tagTemp } from '../lead.js';

const F = { q: '', temp: '', lim: {} };

export default {
  render(el) {
    el.innerHTML = `
      <div class="vhead"><div><h1>Funil de vendas</h1><p>Arraste os cards entre as colunas (no celular, use o seletor do card). Cada coluna mostra quanto dinheiro está ali.</p></div></div>
      <div class="row" style="margin-bottom:14px">
        <label class="search" style="max-width:360px"><svg><use href="#i-search"/></svg><input class="in" id="fQ" type="search" placeholder="Filtrar o quadro" aria-label="Filtrar"></label>
        <button class="chip" data-temp="" aria-pressed="true">Todos</button><button class="chip" data-temp="quente" aria-pressed="false">Quentes</button><button class="chip" data-temp="morno" aria-pressed="false">Mornos</button><button class="chip" data-temp="frio" aria-pressed="false">Frios</button>
      </div>
      <div class="board" id="fB"></div>`;
    const B = el.querySelector('#fB');
    el.querySelector('#fQ').value = F.q;
    const up = () => {
      const q = F.q.toLowerCase();
      const L = store.leads.filter(l => (!q || (l.nome + ' ' + l.categoriaLabel).toLowerCase().includes(q)) && (!F.temp || l.temperatura === F.temp));
      B.innerHTML = STATUS.map(s => {
        const it = L.filter(l => l.status === s.id).sort((a, b) => (b.score || 0) - (a.score || 0));
        const lim = F.lim[s.id] || 25, soma = it.reduce((t, l) => t + valorLead(l), 0);
        return `<section class="col" data-col="${s.id}" aria-label="${s.label}">
          <div class="colh"><i style="width:12px;height:12px;border-radius:3px;background:${s.cor};border:1px solid #0003"></i>${s.label}<span class="c">${it.length} · ${brl(soma)}</span></div>
          ${it.slice(0, lim).map(l => `<div class="kc" draggable="true" data-id="${esc(l.id)}">
            <div class="row" style="gap:6px"><span class="t" style="flex:1">${esc(l.nome)}</span>${tagTemp(l.temperatura)}</div>
            <div class="sm mut">${esc(l.categoriaLabel)} · ${l.nota ? nota(l.nota) + ' ★' : 'sem nota'} · ${brl(valorLead(l))}</div>
            ${precisaFollowup(l) ? '<span class="fu" style="display:inline-block;margin-top:6px">follow-up</span>' : ''}
            <select class="in mv" aria-label="Mover ${esc(l.nome)}">${STATUS.map(x => `<option value="${x.id}" ${x.id === s.id ? 'selected' : ''}>${x.id === s.id ? 'Mover para…' : x.label}</option>`).join('')}</select>
          </div>`).join('') || '<div class="sm mut" style="padding:10px 4px">Vazio</div>'}
          ${it.length > lim ? `<button class="btn sm" data-mais="${s.id}">+ ${it.length - lim} leads</button>` : ''}
        </section>`;
      }).join('');
    };
    el.querySelector('#fQ').addEventListener('input', debounce(e => { F.q = e.target.value; up(); }, 150));
    el.querySelectorAll('[data-temp]').forEach(b => b.onclick = () => { F.temp = b.dataset.temp; el.querySelectorAll('[data-temp]').forEach(x => x.setAttribute('aria-pressed', x === b)); up(); });
    B.addEventListener('click', e => {
      const m = e.target.closest('[data-mais]'); if (m) { F.lim[m.dataset.mais] = (F.lim[m.dataset.mais] || 25) + 50; up(); return; }
      if (e.target.closest('select')) return;
      const c = e.target.closest('.kc'); if (c) abrirLead(c.dataset.id);
    });
    B.addEventListener('change', async e => {
      if (!e.target.matches('.mv')) return;
      const l = store.leads.find(x => x.id === e.target.closest('.kc').dataset.id);
      await mudarStatus(l, e.target.value); toast('Movido');
    });
    let arrastando = null;
    B.addEventListener('dragstart', e => { const c = e.target.closest('.kc'); if (!c) return; arrastando = c.dataset.id; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', arrastando); });
    B.addEventListener('dragend', e => { e.target.closest?.('.kc')?.classList.remove('drag'); B.querySelectorAll('.drop').forEach(x => x.classList.remove('drop')); });
    B.addEventListener('dragover', e => { const col = e.target.closest('.col'); if (!col || !arrastando) return; e.preventDefault(); B.querySelectorAll('.drop').forEach(x => x !== col && x.classList.remove('drop')); col.classList.add('drop'); });
    B.addEventListener('drop', async e => {
      const col = e.target.closest('.col'); if (!col || !arrastando) return; e.preventDefault();
      const l = store.leads.find(x => x.id === arrastando); arrastando = null; col.classList.remove('drop');
      if (l && l.status !== col.dataset.col) { await mudarStatus(l, col.dataset.col); toast('Movido para ' + STATUS.find(s => s.id === col.dataset.col).label); }
    });
    up();
    return up;
  },
};
