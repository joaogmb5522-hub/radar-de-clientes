import { store } from '../db.js';
import { STATUS } from '../const.js';
import { esc, brl, hoje, addDias, dataBR, nota } from '../util.js';
import { abrirLead, precisaFollowup, valorLead, tagTemp } from '../lead.js';
import { importarLeads, contarNovos } from '../importar.js';
import { ofertaPrincipal } from '../servicos.js';

export default {
  render(el) {
    el.innerHTML = `<div id="pnl"></div>`;
    const box = el.querySelector('#pnl');
    box.addEventListener('click', async e => {
      const a = e.target.closest('[data-lead]'); if (a) { abrirLead(a.dataset.lead); return; }
      if (e.target.closest('#impBtn')) {
        const b = e.target.closest('#impBtn'); b.disabled = true; b.textContent = 'Importando…';
        try { await importarLeads((f, t) => b.textContent = `Importando ${f} de ${t}…`); novosDisp = 0; up(); } catch (err) { b.disabled = false; b.textContent = 'Tentar de novo'; }
      }
    });
    let novosDisp = 0, contado = false;
    const up = () => {
      const L = store.leads, h = hoje();
      if (store.carregado && L.length && !contado) { contado = true; contarNovos().then(n => { novosDisp = n; if (n) up(); }); }
      if (!store.carregado) { box.innerHTML = '<div class="empty">Carregando seus dados…</div>'; return; }
      const cont = s => L.filter(l => l.status === s).length;
      const contatados = L.filter(l => l.status !== 'novo').length;
      const responderam = L.filter(l => ['respondeu', 'negociando', 'fechado'].includes(l.status)).length;
      const envHoje = store.atividades.filter(a => a.tipo === 'mensagem' && (a.em || '').slice(0, 10) === h).length;
      const meta = store.config.metaDiaria || 25;
      const proj = store.projetos;
      const vendido = proj.reduce((s, p) => s + (Number(p.valor) || 0), 0);
      const recebido = proj.reduce((s, p) => s + (Number(p.recebido) || 0), 0);
      const mensal = proj.reduce((s, p) => s + (Number(p.mensal) || 0), 0);
      const emJogo = L.filter(l => ['respondeu', 'negociando'].includes(l.status)).reduce((s, l) => s + valorLead(l), 0);
      const tarefas = store.tarefas.filter(t => !t.feita && t.data <= h).sort((a, b) => a.data.localeCompare(b.data));
      const fus = L.filter(precisaFollowup);
      const top = L.filter(l => l.status === 'novo').sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 6);
      const dias = Array.from({ length: 14 }, (_, i) => addDias(h, i - 13));
      const porDia = dias.map(d => store.atividades.filter(a => a.tipo === 'mensagem' && (a.em || '').slice(0, 10) === d).length);
      const maxD = Math.max(1, ...porDia);

      if (!L.length) {
        box.innerHTML = `<div class="hero"><div class="tape"></div><h1>Vamos começar a <b>caçar clientes</b>.</h1>
          <p>Seu banco ainda está vazio. Importe os 186 negócios de Janaúba, Porteirinha e Nova Porteirinha que eu levantei no Google Maps, com mensagem pronta para cada um.</p>
          <div class="row" style="margin-top:18px"><button class="btn y" id="impBtn">Importar os leads da região</button><button class="btn" style="background:transparent;color:#fff;border-color:#444" onclick="location.hash='#leads'">Cadastrar à mão</button></div></div>`;
        return;
      }
      box.innerHTML = `${novosDisp ? `<div class="card" style="margin-bottom:16px;border-color:var(--y);display:flex;flex-wrap:wrap;gap:12px;align-items:center"><div style="flex:1 1 260px"><h2 style="margin:0">${novosDisp} clientes novos para prospectar</h2><p class="sm mut" style="margin:4px 0 0">Negócios de Montes Claros e região, com os serviços certos para oferecer a cada um.</p></div><button class="btn y" id="impBtn">Adicionar ao meu Radar</button></div>` : ''}
      <div class="hero"><div class="tape"></div>
        <h1>${top.length ? `<b>${L.filter(l => l.status === 'novo' && l.temperatura === 'quente').length}</b> leads quentes esperando sua mensagem` : 'Todos os leads já foram abordados'}</h1>
        <p>${envHoje >= meta ? 'Meta de hoje batida. Agora foque em responder quem respondeu.' : `Hoje você enviou ${envHoje} de ${meta} mensagens.`} ${fus.length ? `${fus.length} lead${fus.length > 1 ? 's' : ''} pedindo follow-up.` : ''}</p>
        <div class="kpis">
          <div class="kpi"><div class="n num">${contatados}</div><div class="l">contatados de ${L.length}</div></div>
          <div class="kpi"><div class="n num">${contatados ? Math.round(responderam / contatados * 100) : 0}%</div><div class="l">taxa de resposta</div></div>
          <div class="kpi"><div class="n num">${cont('fechado')}</div><div class="l">clientes fechados</div></div>
          <div class="kpi"><div class="n num nw">${brl(vendido)}</div><div class="l">vendido · ${brl(mensal)}/mês recorrente</div></div>
        </div>
      </div>
      <div class="grid g3" style="margin-top:16px">
        <div class="card">
          <h2>Meta de hoje</h2>
          <div class="row" style="align-items:baseline"><span class="disp num" style="font-size:40px;font-weight:800">${envHoje}</span><span class="mut">de ${meta} mensagens</span></div>
          <div class="meter" style="margin:10px 0 14px"><i style="width:${Math.min(100, envHoje / meta * 100)}%"></i></div>
          <div class="spark" aria-label="Mensagens por dia nos últimos 14 dias">${porDia.map((n, i) => `<div class="${n ? '' : 'zero'}" style="height:${Math.max(3, n / maxD * 100)}%" title="${dataBR(dias[i])}: ${n}"></div>`).join('')}</div>
          <div class="sparkx"><span>${dataBR(dias[0]).slice(0, 5)}</span><span>últimos 14 dias</span><span>hoje</span></div>
        </div>
        <div class="card">
          <h2>Para fazer hoje</h2>
          <div class="list">${[
            ...tarefas.map(t => `<div class="li"><div style="flex:1"><div class="t">${esc(t.titulo)}</div><div class="sm mut">${t.data < h ? '<b style="color:var(--bad)">Atrasada</b> · ' : ''}${esc(t.leadNome || '')} · ${dataBR(t.data)}</div></div>${t.leadId ? `<button class="btn sm" data-lead="${esc(t.leadId)}">Abrir</button>` : ''}</div>`),
            ...fus.slice(0, 8).map(l => `<div class="li"><div style="flex:1"><div class="t">Follow-up: ${esc(l.nome)}</div><div class="sm mut">contatado em ${dataBR(l.contatadoEm)}</div></div><button class="btn sm y" data-lead="${esc(l.id)}">Enviar</button></div>`),
          ].join('') || '<div class="empty">Nada pendente. Bora abordar leads novos!</div>'}</div>
          ${tarefas.length + fus.length > 8 ? '<a class="btn sm" href="#agenda" style="margin-top:8px">Ver agenda completa</a>' : ''}
        </div>
        <div class="card">
          <h2>Dinheiro</h2>
          <dl class="facts" style="font-size:15px">
            <dt>Vendido</dt><dd class="num"><b>${brl(vendido)}</b></dd>
            <dt>Recebido</dt><dd class="num">${brl(recebido)}</dd>
            <dt>A receber</dt><dd class="num">${brl(vendido - recebido)}</dd>
            <dt>Recorrente</dt><dd class="num">${brl(mensal)} por mês</dd>
            <dt>Em negociação</dt><dd class="num">${brl(emJogo)} <span class="sm mut">(estimado)</span></dd>
          </dl>
          <a class="btn sm" href="#projetos" style="margin-top:14px">Ver projetos</a>
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="row" style="margin-bottom:12px"><h2 style="margin:0">Funil</h2><span class="sp"></span><a class="btn sm" href="#funil">Abrir quadro</a></div>
        <div class="funil">${STATUS.map(s => { const c = cont(s.id); return c ? `<div style="flex-grow:${c};background:${s.cor};color:${s.txt}" title="${s.label}: ${c}">${c / L.length > .07 ? s.label + ' · ' : ''}${c}</div>` : ''; }).join('')}</div>
        <div class="legend">${STATUS.map(s => `<span><i style="background:${s.cor}"></i>${s.label} ${cont(s.id)}</span>`).join('')}</div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="row" style="margin-bottom:6px"><h2 style="margin:0">Melhores leads para abordar agora</h2><span class="sp"></span><a class="btn sm" href="#leads">Ver todos</a></div>
        <div class="list">${top.map(l => `<div class="li"><div style="flex:1"><div class="t">${esc(l.nome)}</div><div class="sm mut">${esc(l.categoriaLabel)} · ${esc(l.cidade)} · ${l.nota ? nota(l.nota) + ' ★ (' + esc(l.avaliacoes) + ')' : 'sem nota'} · <b>${esc(ofertaPrincipal(l).curto)}</b></div></div>${tagTemp(l.temperatura)}<button class="btn sm y" data-lead="${esc(l.id)}">Abordar</button></div>`).join('') || '<div class="empty">Nenhum lead novo.</div>'}</div>
      </div>`;
    };
    up();
    return up;
  },
};
