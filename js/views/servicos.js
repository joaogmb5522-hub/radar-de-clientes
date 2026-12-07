import { store } from '../db.js';
import { esc, brl } from '../util.js';
import { GRUPOS, SERVICOS, servicosDoLead, faixa } from '../servicos.js';
import { F } from './leads.js';

export default {
  render(el) {
    el.innerHTML = `<div class="vhead"><div><h1>Serviços</h1><p>O que você vende, quanto cobrar e quantos leads do Radar combinam com cada serviço. Clique em "Ver leads" para abordar quem tem perfil.</p></div></div><div id="svBox"></div>`;
    const box = el.querySelector('#svBox');
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-ver]'); if (!b) return;
      Object.assign(F, { q: '', cat: '', cid: '', st: '', temp: '', serv: b.dataset.ver, wa: false, fu: false, ord: 'score', mostrar: 60 });
      location.hash = '#leads';
    });
    const up = () => {
      const L = store.leads.filter(l => l.status !== 'semint');
      const cont = id => L.filter(l => servicosDoLead(l).some(s => s.id === id)).length;
      const prin = id => L.filter(l => servicosDoLead(l)[0].id === id).length;
      box.innerHTML = GRUPOS.map(g => `
        <h2 style="margin:24px 0 4px">${g.nome}</h2><p class="mut" style="margin:0 0 12px">${g.sub}</p>
        <div class="grid g3">${SERVICOS.filter(s => s.grupo === g.id).map(s => {
          const n = s.semLead ? 0 : cont(s.id), p = s.semLead ? 0 : prin(s.id);
          return `<article class="card" style="display:flex;flex-direction:column;gap:8px">
            <div class="row" style="align-items:flex-start"><span class="tag t-quente">${s.n}</span><h3 style="margin:0;flex:1">${esc(s.nome)}</h3></div>
            <div class="disp" style="font-size:20px;font-weight:800">${esc(faixa(s))}</div>
            ${s.exemplo ? '<div class="sm mut">Faixa de exemplo: ajuste em Configurações.</div>' : ''}
            <p style="margin:0">${esc(s.desc)}</p>
            <p class="sm mut" style="margin:0"><b>Como entregar:</b> ${esc(s.como)}</p>
            <div class="row" style="margin-top:auto;padding-top:8px">${s.semLead ? '<span class="sm mut">Não depende de leads locais</span>' : `<span class="sm"><b>${n}</b> leads com perfil · <b>${p}</b> como 1ª oferta</span><span class="sp"></span><button class="btn sm y" data-ver="${s.id}">Ver leads</button>`}</div>
          </article>`; }).join('')}</div>`).join('');
    };
    up(); return up;
  },
};
