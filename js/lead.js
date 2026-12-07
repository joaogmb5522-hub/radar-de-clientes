// Tudo que é compartilhado sobre um lead: mensagens, valor, follow-up, gaveta de detalhes e cadastro.
import { store, atualizar, salvar, apagar, registrar, onChange } from './db.js';
import { STATUS, CATS, statusLabel, ETAPAS } from './const.js';
import { esc, nota, brl, hoje, addDias, diasDesde, dataBR, openPane, toast, copiar, waLink, telInfo, confirmar, safeUrl, uid } from './util.js';
import { servicosDoLead, ofertaPrincipal, faixa, gerarMensagem, gerarFollowup, mensagemDoLead, followupDoLead, servicoPorId } from './servicos.js';

export const precos = () => store.config.precos || [];
export const valorLead = l => { const s = ofertaPrincipal(l); const p = precos().find(x => x.servico === s.id || x.nome === s.nome); return (p && p.valor) || s.valor || 0; };
export const precisaFollowup = l => l.status === 'contatado' && diasDesde(l.contatadoEm) >= (store.config.diasFollowup || 3);
export const leadPorId = id => store.leads.find(l => l.id === id);

export function preencher(texto, l = {}) {
  const c = store.config, cat = CATS[l.categoria] || {};
  const vars = {
    nome: l.nome, ramo: l.categoriaLabel || cat.l, ramo_lower: (l.categoriaLabel || cat.l || '').toLowerCase(),
    servico: ofertaPrincipal(l).nome, servico_lower: ofertaPrincipal(l).nome.toLowerCase(), cidade: l.cidade,
    nota: nota(l.nota), avaliacoes: l.avaliacoes, seunome: c.seuNome || 'João Gabriel', assinatura: c.assinatura || c.seuNome || 'João Gabriel',
  };
  return String(texto || '').replace(/\{(\w+)\}/g, (m, k) => vars[k] != null && vars[k] !== '' ? vars[k] : m);
}

export function mensagemNova(nome, catId) {
  const k = CATS[catId] || CATS.varejo, eu = store.config.seuNome || 'João Gabriel';
  return {
    mensagem: `Oi, tudo bem? Meu nome é ${eu}, eu crio sites e sistemas para negócios aqui da região.\n\nConheci a ${nome} e quis falar com vocês.\n\nSei que no dia a dia ${k.d}. Pensei em ${k.b}. Vocês já têm um site próprio hoje?\n\nSe fizer sentido, posso montar uma prévia sem compromisso pra você ver como ficaria. Pode ser?`,
    followup: `Oi! Passando só pra saber se você conseguiu ver minha mensagem sobre o site da ${nome}. Se agora não for o momento, tudo bem, fico à disposição. 🙂`,
  };
}

export function tagTemp(t) { return `<span class="tag t-${esc(t)}">${t === 'quente' ? 'Quente' : t === 'morno' ? 'Morno' : 'Frio'}</span>`; }
export function tagStatus(s) { return `<span class="st s-${esc(s)}">${esc(statusLabel(s))}</span>`; }

export async function mudarStatus(l, status) {
  if (l.status === status) return;
  const p = { status };
  if (status === 'contatado' && !l.contatadoEm) p.contatadoEm = hoje();
  if (status === 'respondeu' && !l.respondeuEm) p.respondeuEm = hoje();
  if (status === 'fechado' && !l.fechadoEm) p.fechadoEm = hoje();
  await atualizar('leads', l.id, p);
  registrar('status', l.id, `${l.nome}: ${statusLabel(l.status)} → ${statusLabel(status)}`);
}

/* ---------- Gaveta do lead ---------- */
export function abrirLead(id) {
  let l = leadPorId(id); if (!l) return;
  let aba = 'msg';
  const p = openPane({ title: l.nome, sub: '', body: '' });
  const desenhar = (manterTexto = false) => {
    l = leadPorId(id); if (!l) { p.close(); return; }
    p.setTitle(l.nome, `${l.categoriaLabel} · ${l.cidade} · prioridade ${l.score ?? '—'} · ${l.temperatura}`);
    const textoAtual = manterTexto ? p.body.querySelector('#ldMsg')?.value : null;
    const notasAtual = manterTexto ? p.body.querySelector('#ldNotas')?.value : null;
    const tarefaAtual = manterTexto ? p.body.querySelector('#ldTarefa')?.value : '';
    const scroll = p.el.querySelector('.pane').scrollTop;
    const modelos = store.modelos.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
    const ativ = store.atividades.filter(a => a.leadId === id).sort((a, b) => (b.em || '').localeCompare(a.em || '')).slice(0, 12);
    const tarefas = store.tarefas.filter(t => t.leadId === id && !t.feita);
    const tel = l.telefone ? `<a href="tel:+${esc(l.whatsapp || ('55' + String(l.telefone).replace(/\D/g, '')))}">${esc(l.telefone)}</a>` : '—';
    const maps = safeUrl(l.maps);
    p.body.innerHTML = `
      <div><span class="lbl">Status</span><div class="row" id="ldSt">${STATUS.map(s => `<button class="chip" data-s="${s.id}" aria-pressed="${l.status === s.id}">${s.label}</button>`).join('')}</div></div>
      <div>
        <div class="row"><button class="chip" data-aba="msg" aria-pressed="${aba === 'msg'}">1ª mensagem</button><button class="chip" data-aba="fu" aria-pressed="${aba === 'fu'}">Follow-up</button>
        <select class="in" id="ldModelo" style="max-width:220px;min-height:36px;font-size:14px"><option value="">Usar um modelo…</option>${modelos.map(m => `<option value="${esc(m.id)}">${esc(m.nome)}</option>`).join('')}</select></div>
        <label class="lbl" for="ldMsg" style="margin-top:10px">Revise e personalize antes de enviar</label>
        <textarea class="in" id="ldMsg" style="min-height:220px"></textarea>
      </div>
      <div class="card" style="padding:14px">
        <h3 style="margin-bottom:4px">Serviços para oferecer</h3>
        <p class="sm mut" style="margin:0 0 6px">Clique em "Mensagem" para trocar o texto acima pela abordagem daquele serviço.</p>
        ${servicosDoLead(l).map((s, i) => `<div class="li"><div style="flex:1"><div class="t">${i === 0 ? '⭐ ' : ''}${esc(s.nome)}</div><div class="sm mut">${esc(faixa(s))}${s.exemplo ? ' · valor de exemplo' : ''}</div></div><button class="btn sm ${i === 0 ? 'y' : ''}" data-svc="${s.id}">Mensagem</button></div>`).join('')}
      </div>
      <div class="row">
        <a class="btn y" id="ldWa" target="_blank" rel="noopener" style="flex:1 1 170px">Abrir no WhatsApp</a>
        <button class="btn k" id="ldCopy" style="flex:1 1 140px">Copiar</button>
        <button class="btn" id="ldSave" style="flex:1 1 120px">Salvar texto</button>
      </div>
      <p class="sm mut" style="margin:-6px 0 0">Ao abrir o WhatsApp, o lead passa para "Enviada" e entra no histórico.</p>
      <dl class="facts">
        <dt>No Google</dt><dd>${esc(l.nomeCompleto || l.nome)}</dd>
        <dt>Telefone</dt><dd>${l.telefone ? tel + (l.whatsapp ? ' · WhatsApp' : ' · fixo') : `<div class="row" style="gap:6px"><input class="in" id="ldTel" inputmode="tel" placeholder="Cole o WhatsApp do Maps" style="min-height:36px;flex:1 1 150px"><button class="btn sm" id="ldTelSave">Salvar</button></div>`}</dd>
        <dt>Endereço</dt><dd>${esc(l.endereco || '—')}</dd>
        <dt>Nota</dt><dd>${l.nota ? `${nota(l.nota)} ★ · ${esc(l.avaliacoes)} avaliações` : '—'}</dd>
        <dt>Elogios</dt><dd>${esc((l.elogios || []).join(', ') || '—')}</dd>
        <dt>Origem</dt><dd>${esc(l.origem || '—')}</dd>
        <dt>Mensagem enviada</dt><dd>${dataBR(l.contatadoEm)}${precisaFollowup(l) ? ' · <b>hora do follow-up</b>' : ''}</dd>
        ${maps ? `<dt>Maps</dt><dd><a href="${esc(maps)}" target="_blank" rel="noopener">Abrir no Google Maps</a></dd>` : ''}
      </dl>
      <div><label class="lbl" for="ldNotas">Anotações</label><textarea class="in" id="ldNotas" placeholder="Ex.: falei com a recepcionista, a dona volta segunda"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn sm" id="ldNotasSave">Salvar anotações</button></div></div>
      <div class="card" style="padding:14px">
        <h3 style="margin-bottom:8px">Próximo passo</h3>
        ${tarefas.map(t => `<div class="li"><input type="checkbox" data-t="${esc(t.id)}" style="width:20px;height:20px;accent-color:#0d0d0d"><div><div class="t">${esc(t.titulo)}</div><div class="sm mut">${dataBR(t.data)}</div></div></div>`).join('') || '<p class="sm mut" style="margin:0 0 8px">Nenhuma tarefa marcada.</p>'}
        <div class="row" style="margin-top:8px"><input class="in" id="ldTarefa" placeholder="Ex.: mandar a prévia" style="flex:2 1 180px"><input class="in" type="date" id="ldTarefaData" style="flex:1 1 140px" value="${addDias(hoje(), 1)}"><button class="btn sm" id="ldTarefaAdd">Agendar</button></div>
      </div>
      <div class="row">
        ${l.status !== 'fechado' ? '<button class="btn k" id="ldFechar">Fechou! Virar projeto</button>' : '<a class="btn" href="#projetos">Ver projetos</a>'}
        <a class="btn" href="#propostas" id="ldProp">Montar proposta</a>
        <span class="sp"></span><button class="btn danger sm" id="ldDel">Excluir lead</button>
      </div>
      <div><h3 style="margin-bottom:10px">Histórico</h3><div class="tl">${ativ.map(a => `<div><b>${dataBR(a.em)}</b> · ${esc(a.texto)}</div>`).join('') || '<div class="mut">Sem atividades ainda.</div>'}</div></div>`;
    const ta = p.body.querySelector('#ldMsg');
    ta.value = textoAtual != null ? textoAtual : (aba === 'msg' ? mensagemDoLead(l) : followupDoLead(l)) || '';
    p.body.querySelector('#ldNotas').value = notasAtual != null ? notasAtual : (l.notas || '');
    p.body.querySelector('#ldTarefa').value = tarefaAtual || '';
    if (manterTexto) p.el.querySelector('.pane').scrollTop = scroll;
    const atualizaWa = () => {
      const a = p.body.querySelector('#ldWa'), w = waLink(l.whatsapp, ta.value);
      if (w) { a.href = w; a.textContent = 'Abrir no WhatsApp'; a.removeAttribute('aria-disabled'); }
      else if (l.telefone) { a.removeAttribute('href'); a.textContent = 'Telefone fixo: ligue'; a.setAttribute('aria-disabled', 'true'); }
      else if (safeUrl(l.maps)) { a.href = l.maps; a.textContent = 'Ver WhatsApp no Maps'; a.removeAttribute('aria-disabled'); }
      else { a.removeAttribute('href'); a.textContent = 'Sem telefone'; a.setAttribute('aria-disabled', 'true'); }
    };
    atualizaWa(); ta.addEventListener('input', atualizaWa);
    p.body.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { aba = b.dataset.aba; desenhar(); });
    p.body.querySelectorAll('[data-svc]').forEach(b => b.onclick = () => { const s = servicoPorId(b.dataset.svc); ta.value = aba === 'msg' ? gerarMensagem(l, s) : gerarFollowup(l, s); atualizaWa(); toast('Mensagem de ' + s.curto); });
    const tf = p.body.querySelector('#ldTelSave'); if (tf) tf.onclick = async () => { const { tel, wa } = telInfo(p.body.querySelector('#ldTel').value); if (!tel) { toast('Telefone inválido'); return; } await atualizar('leads', l.id, { telefone: tel, whatsapp: wa }); toast(wa ? 'WhatsApp salvo' : 'Telefone salvo'); };
    p.body.querySelector('#ldModelo').onchange = e => { const m = store.modelos.find(x => x.id === e.target.value); if (m) { ta.value = preencher(m.texto, l); atualizaWa(); } };
    p.body.querySelector('#ldSt').onclick = async e => { const b = e.target.closest('[data-s]'); if (!b) return; await mudarStatus(l, b.dataset.s); toast('Status: ' + statusLabel(b.dataset.s)); };
    p.body.querySelector('#ldWa').addEventListener('click', () => {
      if (!l.whatsapp) { if (!l.telefone && safeUrl(l.maps)) toast('Copie o WhatsApp no Maps e cole no campo Telefone'); return; }
      registrar('mensagem', l.id, `${aba === 'msg' ? '1ª mensagem' : 'Follow-up'} enviada para ${l.nome}`);
      if (l.status === 'novo') mudarStatus(l, 'contatado');
      else if (aba === 'fu') atualizar('leads', l.id, { followupEm: hoje() });
    });
    p.body.querySelector('#ldCopy').onclick = () => copiar(ta.value);
    p.body.querySelector('#ldSave').onclick = async () => { await atualizar('leads', l.id, aba === 'msg' ? { mensagem: ta.value } : { followup: ta.value }); toast('Texto salvo'); };
    p.body.querySelector('#ldNotasSave').onclick = async () => { await atualizar('leads', l.id, { notas: p.body.querySelector('#ldNotas').value }); toast('Anotações salvas'); };
    p.body.querySelector('#ldTarefaAdd').onclick = async () => {
      const inp = p.body.querySelector('#ldTarefa'), t = inp.value.trim(); if (!t) return; inp.value = '';
      await salvar('tarefas', null, { titulo: t, data: p.body.querySelector('#ldTarefaData').value || hoje(), leadId: l.id, leadNome: l.nome, feita: false });
      toast('Tarefa agendada');
    };
    p.body.querySelectorAll('[data-t]').forEach(c => c.onchange = () => atualizar('tarefas', c.dataset.t, { feita: true }));
    const f = p.body.querySelector('#ldFechar'); if (f) f.onclick = () => { p.close(); fecharNegocio(l.id); };
    p.body.querySelector('#ldProp').onclick = () => { sessionStorage.setItem('radar-prop-lead', l.id); p.close(); };
    p.body.querySelector('#ldDel').onclick = async () => { if (await confirmar(`Excluir "${l.nome}" do sistema? Isso não tem como desfazer.`, { ok: 'Excluir', perigo: true })) { await apagar('leads', l.id); p.close(); toast('Lead excluído'); } };
  };
  desenhar();
  const off = onChange(() => desenhar(true));
  const oldClose = p.close; p.close = () => { off(); oldClose(); };
  p.el.querySelector('.x').onclick = p.close;
  p.el.addEventListener('click', e => { if (e.target === p.el) p.close(); });
}

/* ---------- Fechar negócio → projeto ---------- */
export function fecharNegocio(leadId) {
  const l = leadPorId(leadId);
  const p = openPane({ title: 'Novo projeto', sub: l ? l.nome : 'Cliente', center: true, body: `
    <form class="fgrid" id="fp">
      <div class="full"><label class="lbl" for="fpServ">Serviço</label><select class="in" id="fpServ">${precos().map(x => `<option ${l && (x.servico === ofertaPrincipal(l).id || x.nome === l.servico) ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></div>
      <div><label class="lbl" for="fpValor">Valor (R$)</label><input class="in" id="fpValor" type="number" min="0" step="10" inputmode="decimal"></div>
      <div><label class="lbl" for="fpMensal">Manutenção por mês (R$)</label><input class="in" id="fpMensal" type="number" min="0" step="10" value="0"></div>
      <div><label class="lbl" for="fpEntrada">Entrada recebida (R$)</label><input class="in" id="fpEntrada" type="number" min="0" step="10" value="0"></div>
      <div><label class="lbl" for="fpPrazo">Entrega até</label><input class="in" id="fpPrazo" type="date" value="${addDias(hoje(), 15)}"></div>
      <div class="full row"><span class="sp"></span><button class="btn y" type="submit">Criar projeto</button></div>
    </form>` });
  const sel = p.body.querySelector('#fpServ'), val = p.body.querySelector('#fpValor');
  const setVal = () => { val.value = (precos().find(x => x.nome === sel.value) || {}).valor || 0; };
  setVal(); sel.onchange = setVal;
  p.body.querySelector('#fp').onsubmit = async e => {
    e.preventDefault();
    await salvar('projetos', null, {
      cliente: l ? l.nome : 'Cliente', leadId: leadId || null, telefone: l ? l.telefone : null, whatsapp: l ? l.whatsapp : null,
      servico: sel.value, valor: Number(val.value) || 0, mensal: Number(p.body.querySelector('#fpMensal').value) || 0,
      recebido: Number(p.body.querySelector('#fpEntrada').value) || 0, prazo: p.body.querySelector('#fpPrazo').value, etapa: ETAPAS[0], criadoEm: hoje(), notas: '',
    });
    if (l) await mudarStatus(l, 'fechado');
    registrar('venda', leadId, `Projeto fechado: ${l ? l.nome : 'cliente'} (${sel.value}, ${brl(val.value)})`);
    p.close(); toast('Projeto criado 🎉'); location.hash = '#projetos';
  };
}

/* ---------- Novo lead ---------- */
export function novoLead() {
  const p = openPane({ title: 'Novo lead', sub: 'A mensagem é escrita sozinha pelo ramo', center: true, body: `
    <form class="fgrid" id="nl">
      <div class="full"><label class="lbl" for="nlNome">Nome do negócio</label><input class="in" id="nlNome" required></div>
      <div><label class="lbl" for="nlCat">Ramo</label><select class="in" id="nlCat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}">${esc(v.l)}</option>`).join('')}</select></div>
      <div><label class="lbl" for="nlTel">WhatsApp ou telefone</label><input class="in" id="nlTel" inputmode="tel" placeholder="(38) 99999-0000"></div>
      <div><label class="lbl" for="nlCid">Cidade</label><input class="in" id="nlCid" value="Janaúba"></div>
      <div><label class="lbl" for="nlOrig">Onde achou</label><input class="in" id="nlOrig" placeholder="Instagram, indicação…"></div>
      <div><label class="lbl" for="nlTemp">Temperatura</label><select class="in" id="nlTemp"><option value="quente">Quente</option><option value="morno" selected>Morno</option><option value="frio">Frio</option></select></div>
      <div><label class="lbl" for="nlEnd">Endereço ou Instagram</label><input class="in" id="nlEnd"></div>
      <div class="full row"><span class="sp"></span><button class="btn y" type="submit">Salvar lead</button></div>
    </form>` });
  p.body.querySelector('#nlNome').focus();
  p.body.querySelector('#nl').onsubmit = async e => {
    e.preventDefault();
    const nome = p.body.querySelector('#nlNome').value.trim(); if (!nome) return;
    const c = p.body.querySelector('#nlCat').value, k = CATS[c], { tel, wa } = telInfo(p.body.querySelector('#nlTel').value);
    const temp = p.body.querySelector('#nlTemp').value;
    const id = await salvar('leads', uid('manual-'), {
      nome, nomeCompleto: nome, categoria: c, categoriaLabel: k.l, servico: '', cidade: p.body.querySelector('#nlCid').value.trim() || 'Janaúba',
      endereco: p.body.querySelector('#nlEnd').value.trim(), nota: null, avaliacoes: 0, telefone: tel, whatsapp: wa, maps: null, elogios: [],
      score: temp === 'quente' ? 70 : temp === 'morno' ? 55 : 35, temperatura: temp, status: 'novo', notas: '', contatadoEm: null,
      origem: p.body.querySelector('#nlOrig').value.trim() || 'Manual', mensagem: '', followup: '', criadoEm: hoje(),
    });
    registrar('lead', id, `Lead cadastrado: ${nome}`);
    p.close(); toast('Lead salvo'); abrirLead(id);
  };
}
