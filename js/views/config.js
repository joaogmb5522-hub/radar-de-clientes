import { store, salvarConfig, gravarLote, apagarTudo, modo, usuario, sair, COLS, vincularEmail, entrarPorLink } from '../db.js';
import { PRECOS_PADRAO } from '../const.js';
import { esc, toast, baixar, hoje, confirmar } from '../util.js';
import { importarLeads } from '../importar.js';

export default {
  render(el) {
    el.innerHTML = `
      <div class="vhead"><div><h1>Configurações</h1><p>Seus dados, metas, tabela de preços e cópias de segurança.</p></div></div>
      <div class="grid g2" style="align-items:start">
        <form class="card" id="cPerfil"><h2>Você</h2><div class="fgrid">
          <div><label class="lbl" for="cNome">Seu nome nas mensagens</label><input class="in" id="cNome"></div>
          <div><label class="lbl" for="cAss">Assinatura das propostas</label><input class="in" id="cAss"></div>
          <div><label class="lbl" for="cMeta">Meta de mensagens por dia</label><input class="in" id="cMeta" type="number" min="1" max="200"></div>
          <div><label class="lbl" for="cFu">Follow-up depois de (dias)</label><input class="in" id="cFu" type="number" min="1" max="30"></div>
          <div class="full row"><span class="sp"></span><button class="btn y">Salvar</button></div></div></form>
        <div class="card"><h2>Conta e aparelhos</h2>
          <dl class="facts"><dt>Banco</dt><dd>${modo() === 'supabase' ? 'Supabase (Postgres na nuvem, em tempo real)' : '<b>Demonstração</b>: dados só neste navegador.'}</dd>
          <dt>Conta</dt><dd id="cConta"></dd></dl>
          <div id="cAparelhos" style="margin-top:14px"></div>
          <p class="sm mut" id="cContaMsg" style="margin:10px 0 0"></p>
        </div>
      </div>
      <div class="card" style="margin-top:16px"><div class="row" style="margin-bottom:10px"><h2 style="margin:0">Tabela de preços</h2><span class="sp"></span><button class="btn sm" id="cPrAdd">+ Serviço</button><button class="btn sm ghost" id="cPrRes">Restaurar padrão</button></div>
        <p class="sm mut" style="margin:0 0 12px">Os valores iniciais são exemplos: ajuste para os seus preços. Eles alimentam as propostas, o valor estimado dos leads e o funil.</p>
        <div id="cPr"></div><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn y" id="cPrSave">Salvar preços</button></div></div>
      <div class="card" style="margin-top:16px"><h2>Dados</h2>
        <div class="row"><button class="btn y" id="cImp">Importar leads da região</button><button class="btn" id="cBak">Baixar backup (JSON)</button>
        <label class="btn" for="cRest">Restaurar backup</label><input type="file" id="cRest" accept=".json,application/json" hidden>
        <span class="sp"></span><button class="btn danger" id="cZerar">Apagar todos os meus dados</button></div>
        <p class="sm mut" id="cMsg" style="margin:10px 0 0">A importação só acrescenta os leads que ainda não estão no sistema.</p></div>`;
    const q = s => el.querySelector(s);
    let pr = null;
    const desenharPrecos = () => {
      q('#cPr').innerHTML = `<div class="scroll"><table class="tb"><thead><tr><th>Serviço</th><th class="r">Valor (R$)</th><th>Mensal</th><th></th></tr></thead><tbody>${pr.map((p, i) => `<tr><td><input class="in" data-n="${i}" value="${esc(p.nome)}" aria-label="Nome do serviço"></td><td style="width:140px"><input class="in" type="number" min="0" step="10" data-v="${i}" value="${esc(p.valor)}" aria-label="Valor"></td><td style="width:80px;text-align:center"><input type="checkbox" data-m="${i}" ${p.mensal ? 'checked' : ''} style="width:20px;height:20px;accent-color:#0d0d0d" aria-label="Cobrança mensal"></td><td style="width:50px"><button class="btn sm ghost" data-x="${i}" aria-label="Remover">×</button></td></tr>`).join('')}</tbody></table></div>`;
    };
    const up = () => {
      const c = store.config;
      if (document.activeElement?.closest('#cPerfil') == null) { q('#cNome').value = c.seuNome || ''; q('#cAss').value = c.assinatura || ''; q('#cMeta').value = c.metaDiaria || 25; q('#cFu').value = c.diasFollowup || 3; }
      if (!pr && c.precos) { pr = c.precos.map(x => ({ ...x })); desenharPrecos(); }
    };
    q('#cPerfil').onsubmit = async e => { e.preventDefault(); await salvarConfig({ seuNome: q('#cNome').value.trim(), assinatura: q('#cAss').value.trim(), metaDiaria: +q('#cMeta').value || 25, diasFollowup: +q('#cFu').value || 3 }); toast('Salvo'); };
    q('#cPr').addEventListener('input', e => { const t = e.target; if (t.dataset.n) pr[t.dataset.n].nome = t.value; if (t.dataset.v) pr[t.dataset.v].valor = +t.value || 0; if (t.dataset.m) pr[t.dataset.m].mensal = t.checked; });
    q('#cPr').addEventListener('change', e => { if (e.target.dataset.m) pr[e.target.dataset.m].mensal = e.target.checked; });
    q('#cPr').addEventListener('click', e => { const x = e.target.closest('[data-x]'); if (x) { pr.splice(+x.dataset.x, 1); desenharPrecos(); } });
    q('#cPrAdd').onclick = () => { pr = pr || []; pr.push({ nome: 'Novo serviço', valor: 0 }); desenharPrecos(); };
    q('#cPrRes').onclick = () => { pr = PRECOS_PADRAO.map(x => ({ ...x })); desenharPrecos(); toast('Clique em "Salvar preços" para confirmar'); };
    q('#cPrSave').onclick = async () => { await salvarConfig({ precos: pr.filter(p => p.nome.trim()) }); toast('Preços salvos'); };
    const desenharConta = () => {
      const u = usuario() || {};
      q('#cConta').textContent = modo() !== 'supabase' ? '—' : u.anonimo ? 'Sem e-mail (os dados ficam ligados a este navegador)' : (u.email || '—');
      if (modo() !== 'supabase') { q('#cAparelhos').innerHTML = ''; return; }
      q('#cAparelhos').innerHTML = u.anonimo ? `
        <label class="lbl" for="cEmailV">Usar no celular ou em outro computador</label>
        <p class="sm mut" style="margin:0 0 8px">Cadastre seu e-mail uma vez. Depois, no outro aparelho, é só pedir um link de acesso.</p>
        <div class="row"><input class="in" id="cEmailV" type="email" placeholder="seu@email.com" style="flex:1 1 200px"><button class="btn y" id="cVinc">Salvar com e-mail</button></div>
        <details style="margin-top:14px"><summary class="sm" style="cursor:pointer;font-weight:600">Já cadastrei meu e-mail em outro aparelho</summary>
        <div class="row" style="margin-top:8px"><input class="in" id="cEmailL" type="email" placeholder="seu@email.com" style="flex:1 1 200px"><button class="btn" id="cLink">Receber link de acesso</button></div></details>`
        : `<div class="row"><button class="btn" id="cLink2">Enviar link de acesso para outro aparelho</button><button class="btn ghost" id="cSair">Sair desta conta</button></div>`;
      const msg = t => q('#cContaMsg').textContent = t;
      const v = q('#cVinc'); if (v) v.onclick = async () => { const e = q('#cEmailV').value.trim(); if (!e) return; v.disabled = true; const err = await vincularEmail(e); v.disabled = false; msg(err || `Enviei um link para ${e}. Clique nele para confirmar e pronto: seus dados ficam salvos nesse e-mail.`); };
      const l = q('#cLink'); if (l) l.onclick = async () => { const e = q('#cEmailL').value.trim(); if (!e) return; l.disabled = true; const err = await entrarPorLink(e); l.disabled = false; msg(err || `Enviei um link para ${e}. Abra o e-mail neste aparelho e clique no link.`); };
      const l2 = q('#cLink2'); if (l2) l2.onclick = async () => { const err = await entrarPorLink(usuario().email); msg(err || `Enviei um link de acesso para ${usuario().email}. Abra esse e-mail no outro aparelho.`); };
      const s = q('#cSair'); if (s) s.onclick = () => sair();
    };
    desenharConta();
    q('#cImp').onclick = async () => { const b = q('#cImp'); b.disabled = true; try { await importarLeads((f, t) => q('#cMsg').textContent = `Importando ${f} de ${t}…`); } catch (e) { q('#cMsg').textContent = 'Não consegui importar: ' + e.message; } b.disabled = false; };
    q('#cBak').onclick = () => { const o = { versao: 1, geradoEm: new Date().toISOString(), config: store.config }; COLS.forEach(c => o[c] = store[c]); baixar(`radar-backup-${hoje()}.json`, JSON.stringify(o, null, 1), 'application/json'); };
    q('#cRest').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const o = JSON.parse(await f.text());
        if (!(await confirmar(`Restaurar o backup de ${String(o.geradoEm || '').slice(0, 10)}? Os itens com o mesmo código serão substituídos.`, { ok: 'Restaurar' }))) return;
        for (const c of COLS) if (Array.isArray(o[c]) && o[c].length) await gravarLote(c, o[c].filter(x => x && typeof x.id === 'string'), (a, b) => q('#cMsg').textContent = `${c}: ${a} de ${b}`);
        if (o.config && typeof o.config === 'object') await salvarConfig(o.config);
        toast('Backup restaurado');
      } catch (err) { toast('Arquivo de backup inválido'); }
      e.target.value = '';
    };
    q('#cZerar').onclick = async () => {
      if (!(await confirmar('Apagar TODOS os leads, projetos, propostas, tarefas e modelos desta conta? Baixe um backup antes. Não dá para desfazer.', { ok: 'Apagar tudo', perigo: true }))) return;
      q('#cMsg').textContent = 'Apagando…'; await apagarTudo(); q('#cMsg').textContent = 'Tudo apagado.'; toast('Dados apagados');
    };
    up(); return up;
  },
};
