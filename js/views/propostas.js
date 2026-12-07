import { store, salvar, atualizar, apagar, registrar } from '../db.js';
import { esc, brl, hoje, addDias, dataBR, toast, copiar, waLink, confirmar } from '../util.js';
import { precos, mudarStatus, fecharNegocio } from '../lead.js';
import { ofertaPrincipal } from '../servicos.js';

const PAG = ['50% de entrada e 50% na entrega', 'À vista no Pix', 'Em até 3x sem juros', 'Entrada + parcelas mensais'];
let P = null;
const vazia = () => ({ leadId: '', cliente: '', itens: [], desconto: 0, prazoDias: 15, pagamento: PAG[0], validadeDias: 10, obs: 'Inclui: layout responsivo (celular e computador), botão de WhatsApp, otimização para o Google e 30 dias de ajustes após a entrega.' });

function total(p) {
  const sub = p.itens.reduce((s, i) => s + (+i.valor || 0) * (+i.qtd || 1), 0);
  const desc = Math.round(sub * (+p.desconto || 0) / 100);
  const mensal = p.itens.filter(i => i.mensal).reduce((s, i) => s + (+i.valor || 0) * (+i.qtd || 1), 0);
  return { sub, desc, total: sub - desc, mensal };
}
function textoWhats(p) {
  const t = total(p), eu = store.config.seuNome || 'João Gabriel';
  return `Olá! Segue a proposta para ${p.cliente}:\n\n${p.itens.map(i => `• ${i.nome}${+i.qtd > 1 ? ` (x${i.qtd})` : ''}: ${brl(i.valor * (i.qtd || 1))}${i.mensal ? '/mês' : ''}`).join('\n')}\n${p.desconto ? `\nDesconto de ${p.desconto}%: -${brl(t.desc)}` : ''}\nTotal: ${brl(t.total)}\n\nPrazo de entrega: ${p.prazoDias} dias após a aprovação\nPagamento: ${p.pagamento}\nValidade: ${p.validadeDias} dias\n\n${p.obs}\n\nQualquer dúvida, é só me chamar. ${eu}`;
}

export default {
  render(el) {
    const pre = sessionStorage.getItem('radar-prop-lead'); sessionStorage.removeItem('radar-prop-lead');
    if (pre || !P) {
      P = vazia();
      const l = store.leads.find(x => x.id === pre);
      if (l) { P.leadId = l.id; P.cliente = l.nome; const o = ofertaPrincipal(l), pr = precos().find(x => x.servico === o.id || x.nome === o.nome); if (pr) P.itens.push({ nome: pr.nome, valor: pr.valor, qtd: 1, mensal: !!pr.mensal }); }
    }
    el.innerHTML = `
      <div class="vhead noprint"><div><h1>Propostas</h1><p>Monte a proposta com a sua tabela de preços, mande pelo WhatsApp ou salve em PDF.</p></div></div>
      <div class="grid g2" style="align-items:start">
        <div class="card noprint">
          <div class="fgrid">
            <div class="full"><label class="lbl" for="prCli">Cliente</label><input class="in" id="prCli" list="prLeads" placeholder="Digite o nome do negócio"><datalist id="prLeads">${store.leads.map(l => `<option value="${esc(l.nome)}">`).join('')}</datalist></div>
            <div class="full"><label class="lbl" for="prAdd">Adicionar serviço</label><div class="row"><select class="in" id="prAdd" style="flex:1">${precos().map((x, i) => `<option value="${i}">${esc(x.nome)} · ${brl(x.valor)}${x.mensal ? '/mês' : ''}</option>`).join('')}</select><button class="btn" id="prAddBtn" type="button">Adicionar</button></div></div>
            <div class="full" id="prItens"></div>
            <div><label class="lbl" for="prDesc">Desconto (%)</label><input class="in" id="prDesc" type="number" min="0" max="90"></div>
            <div><label class="lbl" for="prPrazo">Entrega em (dias)</label><input class="in" id="prPrazo" type="number" min="1"></div>
            <div><label class="lbl" for="prPag">Pagamento</label><select class="in" id="prPag">${PAG.map(x => `<option>${x}</option>`).join('')}</select></div>
            <div><label class="lbl" for="prVal">Validade (dias)</label><input class="in" id="prVal" type="number" min="1"></div>
            <div class="full"><label class="lbl" for="prObs">O que está incluso / observações</label><textarea class="in" id="prObs"></textarea></div>
          </div>
          <div class="row" style="margin-top:16px"><button class="btn y" id="prSalvar">Salvar proposta</button><button class="btn k" id="prWa">Enviar no WhatsApp</button><button class="btn" id="prCopy">Copiar texto</button><button class="btn" id="prPrint">PDF / imprimir</button><button class="btn ghost" id="prNova">Limpar</button></div>
        </div>
        <div id="prDoc"></div>
      </div>
      <div class="card noprint" style="margin-top:16px"><h2>Propostas salvas</h2><div id="prLista"></div></div>`;
    const q = s => el.querySelector(s);
    const lerForm = () => { P.cliente = q('#prCli').value.trim(); const l = store.leads.find(x => x.nome === P.cliente); P.leadId = l ? l.id : ''; P.desconto = +q('#prDesc').value || 0; P.prazoDias = +q('#prPrazo').value || 15; P.pagamento = q('#prPag').value; P.validadeDias = +q('#prVal').value || 10; P.obs = q('#prObs').value; };
    const encher = () => { q('#prCli').value = P.cliente; q('#prDesc').value = P.desconto; q('#prPrazo').value = P.prazoDias; q('#prPag').value = P.pagamento; q('#prVal').value = P.validadeDias; q('#prObs').value = P.obs; };
    const doc = () => { itens(); preview(); };
    const itens = () => {
      q('#prItens').innerHTML = P.itens.map((i, k) => `<div class="row" style="margin-bottom:6px"><span style="flex:2 1 160px;font-weight:600">${esc(i.nome)}</span><input class="in" type="number" min="1" value="${esc(i.qtd)}" data-qtd="${k}" style="flex:0 0 70px" aria-label="Quantidade"><input class="in" type="number" min="0" step="10" value="${esc(i.valor)}" data-val="${k}" style="flex:0 0 110px" aria-label="Valor"><button class="btn sm ghost" data-rm="${k}" aria-label="Remover">×</button></div>`).join('') || '<p class="sm mut" style="margin:0">Adicione pelo menos um serviço.</p>';
    };
    const preview = () => {
      const t = total(P), eu = store.config.seuNome || 'João Gabriel';
      q('#prDoc').innerHTML = `<div class="doc">
        <div class="dh"><div><div class="disp" style="font-size:24px;font-weight:800">Proposta comercial</div><div class="sm" style="color:#555">${dataBR(hoje())} · válida até ${dataBR(addDias(hoje(), P.validadeDias))}</div></div><svg width="40" height="40"><use href="#i-logo"/></svg></div>
        <p style="margin:0 0 4px;color:#555" class="sm">Para</p><h2 style="margin:0 0 14px">${esc(P.cliente || 'Nome do cliente')}</h2>
        <table><thead><tr><th>Serviço</th><th class="r">Qtd</th><th class="r">Valor</th></tr></thead><tbody>
          ${P.itens.map(i => `<tr><td>${esc(i.nome)}</td><td class="r">${esc(i.qtd)}</td><td class="r nw">${brl(i.valor * (i.qtd || 1))}${i.mensal ? '/mês' : ''}</td></tr>`).join('')}
          ${P.desconto ? `<tr><td>Desconto (${esc(P.desconto)}%)</td><td></td><td class="r nw">- ${brl(t.desc)}</td></tr>` : ''}
          <tr class="tot"><td>Total</td><td></td><td class="r nw">${brl(t.total)}</td></tr></tbody></table>
        ${t.mensal ? `<p class="sm" style="color:#555;margin:0 0 10px">Inclui ${brl(t.mensal)} por mês de manutenção, cobrados mensalmente.</p>` : ''}
        <p><b>Prazo:</b> ${esc(P.prazoDias)} dias após a aprovação e o envio do material.<br><b>Pagamento:</b> ${esc(P.pagamento)}.</p>
        <p style="white-space:pre-line">${esc(P.obs)}</p>
        <p style="margin-top:26px"><b>${esc(eu)}</b><br><span class="sm" style="color:#555">Sites, landing pages e sistemas</span></p></div>`;
    };
    const lista = () => {
      const L = store.propostas.slice().sort((a, b) => String(b.criadaEm).localeCompare(String(a.criadaEm)));
      q('#prLista').innerHTML = L.length ? `<div class="scroll"><table class="tb"><thead><tr><th>Cliente</th><th>Data</th><th class="r">Total</th><th>Situação</th><th></th></tr></thead><tbody>${L.map(p => `<tr><td><b>${esc(p.cliente)}</b><div class="sm mut">${esc(p.itens.map(i => i.nome).join(', '))}</div></td><td class="nw">${dataBR(p.criadaEm)}</td><td class="r num nw">${brl(total(p).total)}</td>
        <td><select class="in" data-sit="${esc(p.id)}" style="min-height:36px;max-width:150px">${['Enviada', 'Aceita', 'Recusada'].map(s => `<option ${p.situacao === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
        <td class="nw"><button class="btn sm" data-abr="${esc(p.id)}">Abrir</button> <button class="btn sm ghost" data-del="${esc(p.id)}" aria-label="Excluir">×</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhuma proposta salva.</div>';
    };
    encher(); doc(); lista();
    el.addEventListener('input', e => { if (e.target.closest('#prDoc,#prLista')) return; const k = e.target.dataset.qtd ?? e.target.dataset.val; if (k != null) { P.itens[k][e.target.dataset.qtd != null ? 'qtd' : 'valor'] = +e.target.value || 0; } else lerForm(); preview(); });
    q('#prItens').addEventListener('click', e => { const r = e.target.closest('[data-rm]'); if (r) { P.itens.splice(+r.dataset.rm, 1); doc(); } });
    q('#prAddBtn').onclick = () => { const x = precos()[q('#prAdd').value]; if (x) { P.itens.push({ nome: x.nome, valor: x.valor, qtd: 1, mensal: !!x.mensal }); doc(); } };
    q('#prNova').onclick = () => { P = vazia(); encher(); doc(); };
    q('#prPrint').onclick = () => window.print();
    q('#prCopy').onclick = () => { lerForm(); copiar(textoWhats(P)); };
    const salvarP = async () => {
      lerForm(); if (!P.cliente || !P.itens.length) { toast('Preencha o cliente e pelo menos um serviço'); return false; }
      const id = await salvar('propostas', P.id || null, { ...P, situacao: P.situacao || 'Enviada', criadaEm: P.criadaEm || hoje() }); P.id = id;
      const l = store.leads.find(x => x.id === P.leadId);
      if (l && ['novo', 'contatado', 'respondeu'].includes(l.status)) await mudarStatus(l, 'negociando');
      registrar('proposta', P.leadId || null, `Proposta para ${P.cliente}: ${brl(total(P).total)}`);
      return true;
    };
    q('#prSalvar').onclick = async () => { if (await salvarP()) toast('Proposta salva'); };
    q('#prWa').onclick = async () => {
      if (!(await salvarP())) return;
      const l = store.leads.find(x => x.id === P.leadId), w = waLink(l && l.whatsapp, textoWhats(P));
      if (w) window.open(w, '_blank', 'noopener'); else { copiar(textoWhats(P)); toast('Cliente sem WhatsApp: texto copiado'); }
    };
    q('#prLista').addEventListener('click', async e => {
      const a = e.target.closest('[data-abr]'); if (a) { P = JSON.parse(JSON.stringify(store.propostas.find(p => p.id === a.dataset.abr))); encher(); doc(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const d = e.target.closest('[data-del]'); if (d && await confirmar('Excluir esta proposta?', { ok: 'Excluir', perigo: true })) { await apagar('propostas', d.dataset.del); toast('Proposta excluída'); }
    });
    q('#prLista').addEventListener('change', async e => {
      const s = e.target.closest('[data-sit]'); if (!s) return;
      const p = store.propostas.find(x => x.id === s.dataset.sit);
      await atualizar('propostas', p.id, { situacao: s.value });
      if (s.value === 'Aceita') { toast('Boa! Agora crie o projeto'); fecharNegocio(p.leadId || null); }
      if (s.value === 'Recusada' && p.leadId) { const l = store.leads.find(x => x.id === p.leadId); if (l) mudarStatus(l, 'semint'); }
    });
    return () => lista();
  },
};
