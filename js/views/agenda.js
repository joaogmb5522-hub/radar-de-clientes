import { store, salvar, atualizar, apagar } from '../db.js';
import { esc, hoje, addDias, dataBR, toast } from '../util.js';
import { abrirLead, precisaFollowup } from '../lead.js';
import { ofertaPrincipal } from '../servicos.js';

export default {
  render(el) {
    el.innerHTML = `
      <div class="vhead"><div><h1>Agenda</h1><p>Suas tarefas e os follow-ups que o sistema calcula sozinho (${store.config.diasFollowup || 3} dias depois do primeiro contato).</p></div></div>
      <form class="card row" id="agForm" style="margin-bottom:16px">
        <input class="in" id="agT" placeholder="Nova tarefa. Ex.: ligar para a Odonto Centter" style="flex:3 1 240px" required>
        <input class="in" id="agL" list="agLeads" placeholder="Lead (opcional)" style="flex:2 1 180px"><datalist id="agLeads">${store.leads.map(l => `<option value="${esc(l.nome)}">`).join('')}</datalist>
        <input class="in" id="agD" type="date" value="${hoje()}" style="flex:1 1 150px">
        <button class="btn y" type="submit">Agendar</button>
      </form>
      <div class="grid g2" style="align-items:start"><div id="agTar"></div><div id="agFu"></div></div>`;
    const q = s => el.querySelector(s);
    q('#agForm').onsubmit = async e => {
      e.preventDefault();
      const t = q('#agT').value.trim(); if (!t) return;
      const l = store.leads.find(x => x.nome === q('#agL').value.trim());
      await salvar('tarefas', null, { titulo: t, data: q('#agD').value || hoje(), leadId: l ? l.id : null, leadNome: l ? l.nome : q('#agL').value.trim(), feita: false });
      q('#agT').value = ''; q('#agL').value = ''; toast('Tarefa agendada');
    };
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-lead]'); if (a) { abrirLead(a.dataset.lead); return; }
      const d = e.target.closest('[data-del]'); if (d) { await apagar('tarefas', d.dataset.del); return; }
      const ad = e.target.closest('[data-adiar]'); if (ad) { const t = store.tarefas.find(x => x.id === ad.dataset.adiar); await atualizar('tarefas', t.id, { data: addDias(hoje(), 1) }); toast('Adiada para amanhã'); }
    });
    el.addEventListener('change', e => { const c = e.target.closest('[data-ok]'); if (c) atualizar('tarefas', c.dataset.ok, { feita: c.checked, feitaEm: c.checked ? hoje() : null }); });
    const linha = t => `<div class="li"><input type="checkbox" data-ok="${esc(t.id)}" ${t.feita ? 'checked' : ''} style="width:22px;height:22px;accent-color:#0d0d0d" aria-label="Concluir"><div style="flex:1"><div class="t" ${t.feita ? 'style="text-decoration:line-through;opacity:.6"' : ''}>${esc(t.titulo)}</div><div class="sm mut">${dataBR(t.data)}${t.leadNome ? ' · ' + esc(t.leadNome) : ''}</div></div>
      ${t.leadId ? `<button class="btn sm" data-lead="${esc(t.leadId)}">Lead</button>` : ''}${!t.feita ? `<button class="btn sm ghost" data-adiar="${esc(t.id)}">Amanhã</button>` : ''}<button class="btn sm ghost" data-del="${esc(t.id)}" aria-label="Excluir">×</button></div>`;
    const up = () => {
      const h = hoje(), sem = addDias(h, 7), T = store.tarefas.slice().sort((a, b) => String(a.data).localeCompare(String(b.data)));
      const grupos = [['Atrasadas', T.filter(t => !t.feita && t.data < h)], ['Hoje', T.filter(t => !t.feita && t.data === h)], ['Próximos 7 dias', T.filter(t => !t.feita && t.data > h && t.data <= sem)], ['Mais pra frente', T.filter(t => !t.feita && t.data > sem)], ['Concluídas recentes', T.filter(t => t.feita).sort((a, b) => String(b.feitaEm || b.data).localeCompare(String(a.feitaEm || a.data))).slice(0, 10)]];
      q('#agTar').innerHTML = grupos.filter(g => g[1].length).map(([n, l]) => `<div class="card" style="margin-bottom:14px"><h2 ${n === 'Atrasadas' ? 'style="color:var(--bad)"' : ''}>${n} <span class="mut sm">${l.length}</span></h2><div class="list">${l.map(linha).join('')}</div></div>`).join('') || '<div class="card"><div class="empty">Nenhuma tarefa. Use o campo acima para agendar.</div></div>';
      const fu = store.leads.filter(precisaFollowup).sort((a, b) => String(a.contatadoEm).localeCompare(String(b.contatadoEm)));
      const resp = store.leads.filter(l => l.status === 'respondeu');
      q('#agFu').innerHTML = `<div class="card" style="margin-bottom:14px"><h2>Follow-ups pendentes <span class="mut sm">${fu.length}</span></h2><div class="list">${fu.map(l => `<div class="li"><div style="flex:1"><div class="t">${esc(l.nome)}</div><div class="sm mut">contatado em ${dataBR(l.contatadoEm)} · ${esc(l.categoriaLabel)}</div></div><button class="btn sm y" data-lead="${esc(l.id)}">Enviar</button></div>`).join('') || '<div class="empty">Nenhum follow-up atrasado.</div>'}</div></div>
        <div class="card"><h2>Responderam e esperam você <span class="mut sm">${resp.length}</span></h2><div class="list">${resp.map(l => `<div class="li"><div style="flex:1"><div class="t">${esc(l.nome)}</div><div class="sm mut">${esc(ofertaPrincipal(l).nome)}</div></div><button class="btn sm k" data-lead="${esc(l.id)}">Responder</button></div>`).join('') || '<div class="empty">Ninguém esperando resposta.</div>'}</div></div>`;
    };
    up(); return up;
  },
};
