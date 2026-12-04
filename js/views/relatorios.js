import { store } from '../db.js';
import { STATUS, statusLabel } from '../const.js';
import { esc, brl, hoje, addDias, baixar, csv } from '../util.js';
import { valorLead } from '../lead.js';

const respondeu = l => ['respondeu', 'negociando', 'fechado'].includes(l.status);

function tabela(titulo, grupos) {
  const linhas = Object.entries(grupos).map(([k, L]) => {
    const c = L.filter(l => l.status !== 'novo').length, r = L.filter(respondeu).length, f = L.filter(l => l.status === 'fechado').length;
    return { k, n: L.length, c, r, f, tx: c ? Math.round(r / c * 100) : 0, pot: L.filter(l => l.status === 'novo').reduce((s, l) => s + valorLead(l), 0) };
  }).sort((a, b) => b.n - a.n);
  return `<div class="card"><h2>${titulo}</h2><div class="scroll"><table class="tb"><thead><tr><th>${titulo.split(' ').pop()}</th><th class="r">Leads</th><th class="r">Contatados</th><th class="r">Responderam</th><th class="r">Fechados</th><th>Taxa de resposta</th><th class="r">Potencial a abordar</th></tr></thead><tbody>
    ${linhas.map(x => `<tr><td><b>${esc(x.k)}</b></td><td class="r num">${x.n}</td><td class="r num">${x.c}</td><td class="r num">${x.r}</td><td class="r num">${x.f}</td><td style="min-width:120px"><div class="row" style="gap:8px;flex-wrap:nowrap"><div class="meter" style="flex:1"><i style="width:${x.tx}%"></i></div><span class="sm num">${x.tx}%</span></div></td><td class="r num nw">${brl(x.pot)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
const agrupar = (L, f) => L.reduce((o, l) => ((o[f(l)] = o[f(l)] || []).push(l), o), {});

export default {
  render(el) {
    el.innerHTML = `<div class="vhead"><div><h1>Relatórios</h1><p>Onde estão as respostas e o dinheiro. Use para decidir qual ramo abordar primeiro.</p></div><span class="sp"></span><button class="btn" id="rCsv">Baixar atividades (CSV)</button></div><div id="rBox"></div>`;
    el.querySelector('#rCsv').onclick = () => baixar(`atividades-${hoje()}.csv`, csv(store.atividades.slice().sort((a, b) => String(b.em).localeCompare(String(a.em))), [[a => (a.em || '').slice(0, 16).replace('T', ' '), 'Quando'], ['tipo', 'Tipo'], ['texto', 'Descrição']]), 'text/csv');
    const box = el.querySelector('#rBox');
    const up = () => {
      const L = store.leads, A = store.atividades, h = hoje();
      const env = A.filter(a => a.tipo === 'mensagem');
      const sem = d => env.filter(a => (a.em || '').slice(0, 10) > addDias(h, -d)).length;
      const cont = L.filter(l => l.status !== 'novo').length, resp = L.filter(respondeu).length, fech = L.filter(l => l.status === 'fechado').length;
      const vend = store.projetos.reduce((s, p) => s + (+p.valor || 0), 0);
      const semanas = Array.from({ length: 8 }, (_, i) => { const fim = addDias(h, -7 * i), ini = addDias(fim, -6); return { r: `${ini.slice(8)}/${ini.slice(5, 7)}`, n: env.filter(a => { const d = (a.em || '').slice(0, 10); return d >= ini && d <= fim; }).length }; }).reverse();
      const mx = Math.max(1, ...semanas.map(s => s.n));
      box.innerHTML = `
        <div class="hero"><div class="tape"></div><h1>${cont ? `<b>${Math.round(resp / cont * 100)}%</b> dos contatados responderam` : 'Comece a abordar para ver os números'}</h1>
          <div class="kpis"><div class="kpi"><div class="n num">${sem(7)}</div><div class="l">mensagens em 7 dias</div></div><div class="kpi"><div class="n num">${sem(30)}</div><div class="l">mensagens em 30 dias</div></div><div class="kpi"><div class="n num">${cont ? (fech / cont * 100).toFixed(1).replace('.', ',') : 0}%</div><div class="l">contatado → cliente</div></div><div class="kpi"><div class="n num">${fech ? brl(vend / fech) : brl(0)}</div><div class="l">ticket médio</div></div></div></div>
        <div class="grid g2" style="margin:16px 0">
          <div class="card"><h2>Mensagens por semana</h2><div class="spark" style="height:150px">${semanas.map(s => `<div class="${s.n ? '' : 'zero'}" style="height:${Math.max(3, s.n / mx * 100)}%" title="Semana de ${s.r}: ${s.n}"></div>`).join('')}</div><div class="sparkx">${semanas.map(s => `<span>${s.r}</span>`).join('')}</div></div>
          <div class="card"><h2>Funil em números</h2>${STATUS.map(s => { const n = L.filter(l => l.status === s.id).length; return `<div class="hbar"><span>${s.label}</span><div class="meter"><i style="width:${L.length ? n / L.length * 100 : 0}%;background:${s.id === 'novo' ? '#bdbdb6' : s.id === 'semint' ? '#9a9a94' : 'var(--y)'}"></i></div><b class="num">${n}</b></div>`; }).join('')}</div>
        </div>
        ${tabela('Desempenho por ramo', agrupar(L, l => l.categoriaLabel))}
        <div class="grid g2" style="margin-top:16px">${tabela('Por cidade', agrupar(L, l => l.cidade))}${tabela('Por temperatura', agrupar(L, l => l.temperatura[0].toUpperCase() + l.temperatura.slice(1)))}</div>`;
    };
    up(); return up;
  },
};
