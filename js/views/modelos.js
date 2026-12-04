import { store, salvar, apagar } from '../db.js';
import { esc, openPane, toast, copiar, confirmar } from '../util.js';
import { preencher } from '../lead.js';

const USOS = { abordagem: 'Primeira abordagem', followup: 'Follow-up', resposta: 'Depois que responde', pos: 'Pós-venda' };
const VARS = ['{nome}', '{ramo}', '{servico}', '{cidade}', '{nota}', '{avaliacoes}', '{seunome}'];

function editar(m) {
  const novo = !m; m = m || { nome: '', uso: 'abordagem', texto: '' };
  const p = openPane({ title: novo ? 'Novo modelo' : m.nome, sub: 'Use as variáveis para personalizar', center: true, body: `
    <form class="fgrid" id="mf">
      <div><label class="lbl" for="mfN">Nome</label><input class="in" id="mfN" required></div>
      <div><label class="lbl" for="mfU">Quando usar</label><select class="in" id="mfU">${Object.entries(USOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div class="full"><label class="lbl" for="mfT">Texto</label><textarea class="in" id="mfT" style="min-height:200px" required></textarea>
        <div class="row" style="margin-top:8px">${VARS.map(v => `<button type="button" class="chip" data-v="${v}">${v}</button>`).join('')}</div></div>
      <div class="full row">${novo ? '' : '<button class="btn danger sm" type="button" id="mfDel">Excluir</button>'}<span class="sp"></span><button class="btn y">Salvar</button></div>
    </form>` });
  const q = s => p.body.querySelector(s), ta = q('#mfT');
  q('#mfN').value = m.nome; q('#mfU').value = m.uso; ta.value = m.texto;
  p.body.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const s = ta.selectionStart; ta.setRangeText(b.dataset.v, s, ta.selectionEnd, 'end'); ta.focus(); });
  q('#mf').onsubmit = async e => { e.preventDefault(); await salvar('modelos', m.id || null, { nome: q('#mfN').value.trim(), uso: q('#mfU').value, texto: ta.value }); p.close(); toast('Modelo salvo'); };
  const d = q('#mfDel'); if (d) d.onclick = async () => { if (await confirmar(`Excluir o modelo "${m.nome}"?`, { ok: 'Excluir', perigo: true })) { await apagar('modelos', m.id); p.close(); } };
}

export default {
  render(el) {
    el.innerHTML = `<div class="vhead"><div><h1>Modelos de mensagem</h1><p>Textos prontos para cada momento da venda. Na ficha do lead, escolha um modelo e as variáveis (como {nome}) viram os dados dele.</p></div><span class="sp"></span><button class="btn y" id="mNovo">+ Novo modelo</button></div><div id="mBox"></div>`;
    el.querySelector('#mNovo').onclick = () => editar();
    const box = el.querySelector('#mBox');
    box.addEventListener('click', e => {
      const ed = e.target.closest('[data-ed]'); if (ed) editar(store.modelos.find(m => m.id === ed.dataset.ed));
      const cp = e.target.closest('[data-cp]'); if (cp) copiar(store.modelos.find(m => m.id === cp.dataset.cp).texto);
    });
    const exemplo = () => store.leads.find(l => l.nota && l.avaliacoes > 50) || store.leads[0] || { nome: 'Odonto Exemplo', categoriaLabel: 'Odontologia', servico: 'Site com agendamento online', cidade: 'Janaúba', nota: 4.9, avaliacoes: 120 };
    const up = () => {
      const ex = exemplo();
      box.innerHTML = Object.entries(USOS).map(([k, v]) => {
        const M = store.modelos.filter(m => (m.uso || 'abordagem') === k);
        return M.length ? `<h2 style="margin:22px 0 10px">${v}</h2><div class="grid g2">${M.map(m => `<article class="card"><div class="row"><h3 style="margin:0;flex:1">${esc(m.nome)}</h3><button class="btn sm ghost" data-cp="${esc(m.id)}">Copiar</button><button class="btn sm" data-ed="${esc(m.id)}">Editar</button></div>
          <p class="sm mut" style="margin:10px 0 4px">Exemplo com ${esc(ex.nome)}:</p><p style="white-space:pre-line;margin:0;font-size:14.5px;background:var(--soft);border-radius:8px;padding:10px 12px">${esc(preencher(m.texto, ex))}</p></article>`).join('')}</div>` : '';
      }).join('') || '<div class="empty">Carregando modelos…</div>';
    };
    up(); return up;
  },
};
