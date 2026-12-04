import { store, salvar, atualizar, apagar, registrar } from '../db.js';
import { ETAPAS } from '../const.js';
import { esc, brl, dataBR, hoje, addDias, diasDesde, openPane, toast, confirmar, waLink, safeUrl } from '../util.js';
import { precos } from '../lead.js';

function formProjeto(p = null) {
  const novo = !p; p = p || { cliente: '', servico: (precos()[0] || {}).nome, valor: (precos()[0] || {}).valor || 0, recebido: 0, mensal: 0, prazo: addDias(hoje(), 15), etapa: ETAPAS[0], notas: '', link: '' };
  const pane = openPane({ title: novo ? 'Novo projeto' : p.cliente, sub: novo ? 'Cliente que fechou fora do Radar' : p.servico, center: true, body: `
    <form class="fgrid" id="pf">
      <div class="full"><label class="lbl" for="pfCli">Cliente</label><input class="in" id="pfCli" list="pfLeads" required><datalist id="pfLeads">${store.leads.map(l => `<option value="${esc(l.nome)}">`).join('')}</datalist></div>
      <div class="full"><label class="lbl" for="pfServ">Serviço</label><select class="in" id="pfServ">${precos().map(x => `<option>${esc(x.nome)}</option>`).join('')}${p.servico && !precos().some(x => x.nome === p.servico) ? `<option>${esc(p.servico)}</option>` : ''}</select></div>
      <div><label class="lbl" for="pfVal">Valor total (R$)</label><input class="in" id="pfVal" type="number" min="0" step="10"></div>
      <div><label class="lbl" for="pfRec">Já recebido (R$)</label><input class="in" id="pfRec" type="number" min="0" step="10"></div>
      <div><label class="lbl" for="pfMen">Manutenção por mês (R$)</label><input class="in" id="pfMen" type="number" min="0" step="10"></div>
      <div><label class="lbl" for="pfPra">Entrega até</label><input class="in" id="pfPra" type="date"></div>
      <div><label class="lbl" for="pfEt">Etapa</label><select class="in" id="pfEt">${ETAPAS.map(e => `<option>${e}</option>`).join('')}</select></div>
      <div><label class="lbl" for="pfTel">WhatsApp do cliente</label><input class="in" id="pfTel" inputmode="tel"></div>
      <div class="full"><label class="lbl" for="pfLink">Link do site (quando publicar)</label><input class="in" id="pfLink" type="url" placeholder="https://"></div>
      <div class="full"><label class="lbl" for="pfNot">Anotações do projeto</label><textarea class="in" id="pfNot" placeholder="Acessos, cores, o que falta receber do cliente…"></textarea></div>
      <div class="full row">${novo ? '' : '<button class="btn danger sm" type="button" id="pfDel">Excluir</button>'}<span class="sp"></span><button class="btn y" type="submit">Salvar</button></div>
    </form>` });
  const q = s => pane.body.querySelector(s);
  q('#pfCli').value = p.cliente; q('#pfServ').value = p.servico; q('#pfVal').value = p.valor; q('#pfRec').value = p.recebido; q('#pfMen').value = p.mensal;
  q('#pfPra').value = p.prazo || ''; q('#pfEt').value = p.etapa; q('#pfTel').value = p.telefone || ''; q('#pfLink').value = p.link || ''; q('#pfNot').value = p.notas || '';
  if (novo) q('#pfServ').onchange = () => { q('#pfVal').value = (precos().find(x => x.nome === q('#pfServ').value) || {}).valor || 0; };
  q('#pf').onsubmit = async e => {
    e.preventDefault();
    const tel = q('#pfTel').value.replace(/\D/g, '');
    const d = { cliente: q('#pfCli').value.trim(), servico: q('#pfServ').value, valor: +q('#pfVal').value || 0, recebido: +q('#pfRec').value || 0, mensal: +q('#pfMen').value || 0, prazo: q('#pfPra').value, etapa: q('#pfEt').value, telefone: q('#pfTel').value.trim(), whatsapp: tel.length >= 10 ? (tel.startsWith('55') ? tel : '55' + tel) : null, link: q('#pfLink').value.trim(), notas: q('#pfNot').value };
    if (!d.cliente) return;
    if (novo) { const lead = store.leads.find(l => l.nome === d.cliente); await salvar('projetos', null, { ...d, leadId: lead ? lead.id : null, criadoEm: hoje() }); registrar('venda', lead ? lead.id : null, `Projeto fechado: ${d.cliente} (${d.servico}, ${brl(d.valor)})`); }
    else await atualizar('projetos', p.id, d);
    pane.close(); toast('Projeto salvo');
  };
  const del = q('#pfDel'); if (del) del.onclick = async () => { if (await confirmar(`Excluir o projeto de ${p.cliente}?`, { ok: 'Excluir', perigo: true })) { await apagar('projetos', p.id); pane.close(); toast('Projeto excluído'); } };
}

export default {
  render(el) {
    el.innerHTML = `<div class="vhead"><div><h1>Clientes e projetos</h1><p>Tudo o que você vendeu: etapa, prazo, quanto já entrou e quanto ainda falta receber.</p></div><span class="sp"></span><button class="btn y" id="pNovo">+ Novo projeto</button></div><div id="pBox"></div>`;
    el.querySelector('#pNovo').onclick = () => formProjeto();
    const box = el.querySelector('#pBox');
    box.addEventListener('click', async e => {
      const ed = e.target.closest('[data-ed]'); if (ed) { formProjeto(store.projetos.find(p => p.id === ed.dataset.ed)); return; }
      const av = e.target.closest('[data-av]');
      if (av) { const p = store.projetos.find(x => x.id === av.dataset.av); const i = ETAPAS.indexOf(p.etapa); if (i < ETAPAS.length - 1) { await atualizar('projetos', p.id, { etapa: ETAPAS[i + 1] }); registrar('projeto', p.leadId, `${p.cliente}: etapa ${ETAPAS[i + 1]}`); toast('Etapa: ' + ETAPAS[i + 1]); } return; }
      const pg = e.target.closest('[data-pg]');
      if (pg) { const p = store.projetos.find(x => x.id === pg.dataset.pg); await atualizar('projetos', p.id, { recebido: p.valor }); registrar('pagamento', p.leadId, `${p.cliente} quitou ${brl(p.valor)}`); toast('Pagamento registrado'); }
    });
    const up = () => {
      const P = store.projetos.slice().sort((a, b) => (ETAPAS.indexOf(a.etapa) >= 4) - (ETAPAS.indexOf(b.etapa) >= 4) || String(a.prazo).localeCompare(String(b.prazo)));
      const vend = P.reduce((s, p) => s + (+p.valor || 0), 0), rec = P.reduce((s, p) => s + (+p.recebido || 0), 0), men = P.reduce((s, p) => s + (+p.mensal || 0), 0);
      box.innerHTML = `
        <div class="hero" style="margin-bottom:16px"><div class="tape"></div><h1><b>${brl(vend)}</b> vendidos em ${P.length} projeto${P.length === 1 ? '' : 's'}</h1>
          <div class="kpis"><div class="kpi"><div class="n num">${brl(rec)}</div><div class="l">recebido</div></div><div class="kpi"><div class="n num">${brl(vend - rec)}</div><div class="l">a receber</div></div><div class="kpi"><div class="n num">${brl(men)}</div><div class="l">recorrente por mês</div></div><div class="kpi"><div class="n num">${P.filter(p => ETAPAS.indexOf(p.etapa) < 4).length}</div><div class="l">em andamento</div></div></div></div>
        ${P.length ? `<div class="grid g2">${P.map(p => {
          const i = ETAPAS.indexOf(p.etapa), atras = p.prazo && i < 4 && diasDesde(p.prazo) > 0, falta = (+p.valor || 0) - (+p.recebido || 0);
          const w = waLink(p.whatsapp, `Oi! Aqui é o ${store.config.seuNome || 'João Gabriel'}. Passando para atualizar sobre o site: estamos na etapa de ${p.etapa.toLowerCase()}.`), link = safeUrl(p.link);
          return `<article class="card">
            <div class="row" style="align-items:flex-start"><div style="flex:1"><h2 style="margin:0">${esc(p.cliente)}</h2><div class="sm mut">${esc(p.servico)} · desde ${dataBR(p.criadoEm)}</div></div><span class="st ${i >= 4 ? 's-fechado' : 's-contatado'}">${esc(p.etapa)}</span></div>
            <div class="row" style="gap:4px;margin:14px 0 6px">${ETAPAS.map((e, k) => `<div title="${e}" style="flex:1;height:8px;border-radius:4px;background:${k <= i ? 'var(--y)' : 'var(--soft)'}"></div>`).join('')}</div>
            <dl class="facts"><dt>Valor</dt><dd class="num"><b>${brl(p.valor)}</b>${+p.mensal ? ` + ${brl(p.mensal)}/mês` : ''}</dd><dt>Recebido</dt><dd class="num">${brl(p.recebido)}${falta > 0 ? ` · <b>falta ${brl(falta)}</b>` : ' · quitado'}</dd>
            <dt>Entrega</dt><dd>${dataBR(p.prazo)}${atras ? ' · <b style="color:var(--bad)">atrasado</b>' : ''}</dd>${link ? `<dt>Site</dt><dd><a href="${esc(link)}" target="_blank" rel="noopener">${esc(link.replace('https://', ''))}</a></dd>` : ''}</dl>
            ${p.notas ? `<p class="sm mut" style="margin:10px 0 0">${esc(p.notas)}</p>` : ''}
            <div class="row" style="margin-top:14px">${i < ETAPAS.length - 1 ? `<button class="btn sm y" data-av="${esc(p.id)}">Avançar para ${ETAPAS[i + 1]}</button>` : ''}${falta > 0 ? `<button class="btn sm" data-pg="${esc(p.id)}">Marcar como pago</button>` : ''}${w ? `<a class="btn sm" href="${esc(w)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<span class="sp"></span><button class="btn sm ghost" data-ed="${esc(p.id)}">Editar</button></div>
          </article>`; }).join('')}</div>` : '<div class="empty">Nenhum projeto ainda. Quando um lead fechar, clique em "Fechou! Virar projeto" na ficha dele.</div>'}`;
    };
    up(); return up;
  },
};
