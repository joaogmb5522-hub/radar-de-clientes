import * as db from './db.js';
import { $, $$, toast, openPane, esc } from './util.js';
import { novoLead, precisaFollowup } from './lead.js';
import { hoje } from './util.js';
import painel from './views/painel.js';
import servicos from './views/servicos.js';
import fila, { montarFila, pendentes, disponiveis } from './views/fila.js';
import leads from './views/leads.js';
import funil from './views/funil.js';
import projetos from './views/projetos.js';
import propostas from './views/propostas.js';
import agenda from './views/agenda.js';
import modelos from './views/modelos.js';
import relatorios from './views/relatorios.js';
import config from './views/config.js';

const ROTAS = [
  { id: 'painel', nome: 'Painel', icone: 'home', view: painel },
  { id: 'fila', nome: 'Fila de envio', curto: 'Fila', icone: 'msg', view: fila, badge: () => pendentes().length },
  { id: 'servicos', nome: 'Serviços', icone: 'star', view: servicos },
  { id: 'leads', nome: 'Leads', icone: 'leads', view: leads, badge: s => s.leads.filter(l => l.status === 'novo' && l.temperatura === 'quente').length },
  { id: 'funil', nome: 'Funil de vendas', curto: 'Funil', icone: 'pipe', view: funil },
  { id: 'agenda', nome: 'Agenda', icone: 'agenda', view: agenda, badge: s => s.tarefas.filter(t => !t.feita && t.data <= hoje()).length + s.leads.filter(precisaFollowup).length },
  { id: 'projetos', nome: 'Clientes e projetos', curto: 'Projetos', icone: 'proj', view: projetos },
  { id: 'propostas', nome: 'Propostas', icone: 'prop', view: propostas },
  { id: 'modelos', nome: 'Modelos de mensagem', curto: 'Modelos', icone: 'msg', view: modelos },
  { id: 'relatorios', nome: 'Relatórios', icone: 'chart', view: relatorios },
  { id: 'config', nome: 'Configurações', icone: 'cog', view: config },
];
const MOB = ['painel', 'fila', 'leads', 'agenda'];
let atual = null, atualizarView = null;

function rotaAtual() { const h = location.hash.slice(1); return ROTAS.find(r => r.id === h) || ROTAS[0]; }

function desenharNav() {
  const r = rotaAtual();
  $('#nav').innerHTML = ROTAS.map(x => {
    const b = x.badge ? x.badge(db.store) : 0;
    return `<a href="#${x.id}" ${x === r ? 'aria-current="page"' : ''}><svg><use href="#i-${x.icone}"/></svg>${x.nome}${b ? `<span class="badge">${b}</span>` : ''}</a>`;
  }).join('');
  const maisAtivo = !MOB.includes(r.id);
  $('#mobnav').innerHTML = MOB.map(id => { const x = ROTAS.find(y => y.id === id); return `<a href="#${x.id}" ${x === r ? 'aria-current="page"' : ''}><svg><use href="#i-${x.icone}"/></svg>${x.curto || x.nome}</a>`; }).join('')
    + `<button id="maisBtn" ${maisAtivo ? 'aria-current="page"' : ''}><svg><use href="#i-more"/></svg>Mais</button>`;
  $('#maisBtn').onclick = () => {
    const p = openPane({ title: 'Mais', center: true, body: `<div class="list">${ROTAS.filter(x => !MOB.includes(x.id)).map(x => `<a class="btn" style="justify-content:flex-start" href="#${x.id}"><svg width="20" height="20"><use href="#i-${x.icone}"/></svg>${x.nome}</a>`).join('')}<button class="btn" id="mTema" style="justify-content:flex-start">Trocar tema claro/escuro</button></div>` });
    p.body.querySelector('.list').style.gap = '8px';
    p.body.querySelectorAll('a').forEach(a => a.addEventListener('click', () => p.close()));
    p.body.querySelector('#mTema').onclick = trocarTema;
  };
}

function navegar() {
  const r = rotaAtual();
  if (r !== atual) {
    atual = r;
    const el = $('#view'); el.innerHTML = '';
    atualizarView = r.view.render(el) || null;
    document.title = r.nome + ' · Radar de Clientes';
    el.focus({ preventScroll: true }); window.scrollTo(0, 0);
  }
  desenharNav();
}

function trocarTema() {
  const r = document.documentElement, novo = r.dataset.theme === 'dark' ? 'light' : 'dark';
  r.dataset.theme = novo; try { localStorage.setItem('radar-tema', novo); } catch { }
}

/* ---------- sincronização ---------- */
db.onSync((estado, err) => {
  const d = $('#dot'), t = $('#syncTxt');
  d.className = 'dot' + (estado === 'ok' || estado === 'salvando' ? ' on' : estado === 'demo' ? ' demo' : '');
  t.textContent = { ok: 'Banco de dados sincronizado', salvando: 'Salvando…', cache: 'Sem internet: salvando no aparelho', lento: 'O banco está demorando a responder', demo: 'Modo demonstração: dados só neste navegador', erro: 'Erro no banco: ' + (err && (err.code || err.message) || '') }[estado] || '';
});
db.onChange(s => { if (atualizarView) atualizarView(s); desenharNav(); db.garantirPadroes().catch(() => {}); });

$('#themeBtn').onclick = trocarTema;
$('#quickAdd').onclick = novoLead;
window.addEventListener('hashchange', navegar);

db.iniciar(u => {
  $('#appView').hidden = false;
  $('#userName').textContent = (db.store.config && db.store.config.seuNome) || u.displayName || 'João Gabriel';
  $('#userMail').textContent = db.modo() === 'supabase' ? 'Uso pessoal · sem login' : 'Modo demonstração';
  atual = null; navegar();
}).catch(e => {
  console.error(e);
  document.body.insertAdjacentHTML('afterbegin', `<div style="background:#c2372f;color:#fff;padding:12px 16px">Não consegui conectar ao banco. Confira a internet e recarregue a página. (${esc(e.message || e)})</div>`);
});

// Usado pela tarefa agendada (09:00, 12:00 e 15:00): monta a fila sem enviar nada.
window.radar = {
  pronto: () => db.store.carregado && db.modo() === 'supabase',
  montarFila: (n = 5) => montarFila(n),
  resumo: () => ({ naFila: pendentes().length, disponiveis: disponiveis().length }),
};
