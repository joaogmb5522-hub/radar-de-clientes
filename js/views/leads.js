import { store, atualizar, registrar } from '../db.js';
import { STATUS, CATS, statusLabel } from '../const.js';
import { esc, nota, brl, baixar, csv, hoje, debounce, toast } from '../util.js';
import { abrirLead, novoLead, precisaFollowup, valorLead, tagTemp, tagStatus } from '../lead.js';
import { SERVICOS, servicosDoLead, ofertaPrincipal, mensagemDoLead } from '../servicos.js';

export const F = { q: '', cat: '', cid: '', st: '', temp: '', serv: '', wa: false, fu: false, ord: 'score', modo: 'cards', mostrar: 60 };
const sel = new Set();

export function filtrar() {
  const q = F.q.trim().toLowerCase();
  const r = store.leads.filter(l => (!q || [l.nome, l.categoriaLabel, l.endereco, l.notas, l.cidade, l.telefone].join(' ').toLowerCase().includes(q))
    && (!F.cat || l.categoria === F.cat) && (!F.cid || l.cidade === F.cid) && (!F.st || l.status === F.st)
    && (!F.temp || l.temperatura === F.temp) && (!F.serv || servicosDoLead(l).some(s => s.id === F.serv)) && (!F.wa || l.whatsapp) && (!F.fu || precisaFollowup(l)));
  const o = {
    score: (a, b) => (b.score || 0) - (a.score || 0), aval: (a, b) => (b.avaliacoes || 0) - (a.avaliacoes || 0),
    nota: (a, b) => (b.nota || 0) - (a.nota || 0) || (b.avaliacoes || 0) - (a.avaliacoes || 0), nome: (a, b) => a.nome.localeCompare(b.nome, 'pt'),
    valor: (a, b) => valorLead(b) - valorLead(a), recente: (a, b) => String(b.atualizadoEm || '').localeCompare(String(a.atualizadoEm || '')),
  }[F.ord];
  return r.sort(o);
}

export default {
  render(el) {
    el.innerHTML = `
      <div class="vhead"><div><h1>Leads</h1><p>Negócios para abordar. Clique em um card para ver a mensagem pronta, mandar no WhatsApp e anotar.</p></div><span class="sp"></span>
        <button class="btn" id="lExp">Exportar planilha</button><button class="btn y" id="lAdd">+ Novo lead</button></div>
      <div class="filters">
        <div class="row">
          <label class="search"><svg><use href="#i-search"/></svg><input class="in" id="lQ" type="search" placeholder="Buscar nome, ramo, bairro, anotação…" aria-label="Buscar"></label>
          <select class="in" id="lCat" aria-label="Ramo"><option value="">Todos os ramos</option>${Object.entries(CATS).sort((a, b) => a[1].l.localeCompare(b[1].l, 'pt')).map(([k, v]) => `<option value="${k}">${esc(v.l)}</option>`).join('')}</select>
          <select class="in" id="lCid" aria-label="Cidade"><option value="">Todas as cidades</option></select>
          <select class="in" id="lServ" aria-label="Serviço"><option value="">Todos os serviços</option>${SERVICOS.filter(s => !s.semLead).map(s => `<option value="${s.id}">${esc(s.curto)}</option>`).join('')}</select>
          <select class="in" id="lSt" aria-label="Status"><option value="">Todos os status</option>${STATUS.map(s => `<option value="${s.id}">${s.label}</option>`).join('')}</select>
          <select class="in" id="lOrd" aria-label="Ordenar"><option value="score">Maior prioridade</option><option value="valor">Maior valor</option><option value="aval">Mais avaliações</option><option value="nota">Melhor nota</option><option value="recente">Mexidos por último</option><option value="nome">Nome A–Z</option></select>
        </div>
        <div class="row">
          <button class="chip" data-temp="" aria-pressed="true">Todos</button><button class="chip" data-temp="quente" aria-pressed="false">Quentes</button><button class="chip" data-temp="morno" aria-pressed="false">Mornos</button><button class="chip" data-temp="frio" aria-pressed="false">Frios</button>
          <button class="chip" id="lWa" aria-pressed="false">Com WhatsApp</button><button class="chip" id="lFu" aria-pressed="false">Follow-up pendente</button>
          <span class="sp"></span><span class="sm mut" id="lCount"></span>
          <button class="chip" id="lModo" aria-pressed="false">Ver em tabela</button>
        </div>
      </div>
      <div id="lBox"></div>
      <div class="row" style="justify-content:center;margin-top:18px"><button class="btn" id="lMais" hidden>Mostrar mais</button></div>
      <div class="bulk" id="lBulk" hidden><b id="lSelN"></b><select class="in" id="lBulkSt"><option value="">Mudar status para…</option>${STATUS.map(s => `<option value="${s.id}">${s.label}</option>`).join('')}</select><button class="btn sm y" id="lBulkOk">Aplicar</button><span class="sp"></span><button class="btn sm" style="background:transparent;color:#fff;border-color:#555" id="lBulkX">Limpar seleção</button></div>`;
    const $ = s => el.querySelector(s);
    $('#lQ').value = F.q; $('#lCat').value = F.cat; $('#lServ').value = F.serv; $('#lSt').value = F.st; $('#lOrd').value = F.ord;
    el.querySelectorAll('[data-temp]').forEach(b => b.setAttribute('aria-pressed', b.dataset.temp === F.temp));
    $('#lWa').setAttribute('aria-pressed', F.wa); $('#lFu').setAttribute('aria-pressed', F.fu); $('#lModo').setAttribute('aria-pressed', F.modo === 'tabela');

    const up = () => {
      const cids = [...new Set(store.leads.map(l => l.cidade))].sort();
      const sc = $('#lCid'); if (sc.options.length - 1 !== cids.length) { sc.innerHTML = '<option value="">Todas as cidades</option>' + cids.map(c => `<option>${esc(c)}</option>`).join(''); }
      sc.value = F.cid;
      const r = filtrar(), vis = r.slice(0, F.mostrar);
      $('#lCount').textContent = `${r.length} de ${store.leads.length}`;
      $('#lMais').hidden = r.length <= F.mostrar;
      if (!store.leads.length) { $('#lBox').innerHTML = `<div class="empty">Nenhum lead ainda. Vá ao <a href="#painel">Painel</a> para importar os leads da região ou clique em "+ Novo lead".</div>`; }
      else if (!r.length) $('#lBox').innerHTML = '<div class="empty">Nenhum lead com esses filtros.</div>';
      else if (F.modo === 'tabela') {
        $('#lBox').innerHTML = `<div class="scroll"><table class="tb"><thead><tr><th style="width:34px"></th><th>Negócio</th><th>Ramo</th><th>Oferecer</th><th>Cidade</th><th class="r">Nota</th><th>Contato</th><th>Status</th><th class="r">Valor</th><th class="r">Prior.</th></tr></thead><tbody>${vis.map(l => `
          <tr class="click" data-id="${esc(l.id)}"><td><input type="checkbox" class="ckb" data-id="${esc(l.id)}" ${sel.has(l.id) ? 'checked' : ''} aria-label="Selecionar"></td>
          <td><b>${esc(l.nome)}</b>${precisaFollowup(l) ? ' <span class="fu">follow-up</span>' : ''}</td><td>${esc(l.categoriaLabel)}</td><td>${esc(ofertaPrincipal(l).curto)}</td><td class="nw">${esc(l.cidade)}</td>
          <td class="r num nw">${l.nota ? nota(l.nota) + ' (' + esc(l.avaliacoes) + ')' : '—'}</td><td class="nw">${l.whatsapp ? 'WhatsApp' : l.telefone ? 'Fixo' : 'No Maps'}</td>
          <td>${tagStatus(l.status)}</td><td class="r num nw">${brl(valorLead(l))}</td><td class="r num">${esc(l.score)}</td></tr>`).join('')}</tbody></table></div>`;
      } else {
        $('#lBox').innerHTML = `<div class="cards">${vis.map(l => `
          <article class="lc ${sel.has(l.id) ? 'sel' : ''}" tabindex="0" data-id="${esc(l.id)}">
            <div class="hd"><div><h3>${esc(l.nome)}</h3><div class="sm mut">${esc(l.categoriaLabel)} · ${esc(l.cidade)}</div></div>${tagTemp(l.temperatura)}</div>
            <div class="hd"><span class="stars sm">${l.nota ? `<b>★</b> ${nota(l.nota)} <span class="mut">(${esc(l.avaliacoes)})</span>` : '<span class="mut">Sem nota</span>'}</span><span class="sm mut">${l.whatsapp ? 'WhatsApp' : l.telefone ? 'Telefone fixo' : 'Contato no Maps'}</span></div>
            <div class="of"><span class="mut">Ofereça:</span> <b>${esc(ofertaPrincipal(l).curto)}</b>${servicosDoLead(l).slice(1).map(s => ' · ' + esc(s.curto)).join('')}</div>
            ${l.notas ? `<div class="sm mut" style="overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">📝 ${esc(l.notas)}</div>` : ''}
            <div class="ft">${tagStatus(l.status)}${precisaFollowup(l) ? '<span class="fu">Hora do follow-up</span>' : ''}<span class="sp"></span><span class="sm mut" style="margin-right:30px">Prioridade ${esc(l.score)}</span></div>
            <input type="checkbox" class="ck ckb" data-id="${esc(l.id)}" ${sel.has(l.id) ? 'checked' : ''} aria-label="Selecionar ${esc(l.nome)}">
          </article>`).join('')}</div>`;
      }
      $('#lBulk').hidden = !sel.size; $('#lSelN').textContent = `${sel.size} selecionado${sel.size > 1 ? 's' : ''}`;
    };

    const go = () => { F.mostrar = 60; up(); };
    $('#lQ').addEventListener('input', debounce(e => { F.q = e.target.value; go(); }, 150));
    $('#lCat').onchange = e => { F.cat = e.target.value; go(); };
    $('#lCid').onchange = e => { F.cid = e.target.value; go(); };
    $('#lSt').onchange = e => { F.st = e.target.value; go(); };
    $('#lServ').onchange = e => { F.serv = e.target.value; go(); };
    $('#lOrd').onchange = e => { F.ord = e.target.value; go(); };
    el.querySelectorAll('[data-temp]').forEach(b => b.onclick = () => { F.temp = b.dataset.temp; el.querySelectorAll('[data-temp]').forEach(x => x.setAttribute('aria-pressed', x === b)); go(); });
    $('#lWa').onclick = () => { F.wa = !F.wa; $('#lWa').setAttribute('aria-pressed', F.wa); go(); };
    $('#lFu').onclick = () => { F.fu = !F.fu; $('#lFu').setAttribute('aria-pressed', F.fu); go(); };
    $('#lModo').onclick = () => { F.modo = F.modo === 'tabela' ? 'cards' : 'tabela'; $('#lModo').setAttribute('aria-pressed', F.modo === 'tabela'); up(); };
    $('#lMais').onclick = () => { F.mostrar += 60; up(); };
    $('#lAdd').onclick = novoLead;
    $('#lBox').addEventListener('click', e => {
      const ck = e.target.closest('.ckb');
      if (ck) { ck.checked ? sel.add(ck.dataset.id) : sel.delete(ck.dataset.id); up(); return; }
      const c = e.target.closest('[data-id]'); if (c) abrirLead(c.dataset.id);
    });
    $('#lBox').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.lc')) abrirLead(e.target.dataset.id); });
    $('#lBulkX').onclick = () => { sel.clear(); up(); };
    $('#lBulkOk').onclick = async () => {
      const s = $('#lBulkSt').value; if (!s) return;
      const ids = [...sel];
      for (const id of ids) { const l = store.leads.find(x => x.id === id); if (l && l.status !== s) await atualizar('leads', id, { status: s, ...(s === 'contatado' && !l.contatadoEm ? { contatadoEm: hoje() } : {}) }); }
      registrar('status', null, `${ids.length} leads movidos para ${statusLabel(s)}`);
      sel.clear(); toast('Status atualizado'); up();
    };
    $('#lExp').onclick = () => {
      baixar(`leads-${hoje()}.csv`, csv(filtrar(), [['nome', 'Nome'], ['categoriaLabel', 'Ramo'], ['cidade', 'Cidade'], ['telefone', 'Telefone'], ['whatsapp', 'WhatsApp'], ['nota', 'Nota'], ['avaliacoes', 'Avaliações'], ['temperatura', 'Temperatura'], ['score', 'Prioridade'], [l => servicosDoLead(l).map(s => s.curto).join(', '), 'Serviços'], [l => valorLead(l), 'Valor estimado'], [l => statusLabel(l.status), 'Status'], ['contatadoEm', 'Contatado em'], ['notas', 'Anotações'], ['endereco', 'Endereço'], [l => mensagemDoLead(l), 'Mensagem'], ['maps', 'Google Maps']]), 'text/csv');
    };
    up();
    return up;
  },
};
