// Fila de envio: separa os próximos leads com WhatsApp e deixa cada conversa a um clique.
// Todas as conversas abrem na MESMA aba do WhatsApp Web (o WhatsApp não funciona em várias abas).
// O envio é sempre do João: o sistema só abre a conversa com a mensagem digitada.
import { store, atualizar, registrar } from '../db.js';
import { esc, hoje, toast, dataBR } from '../util.js';
import { abrirLead, mudarStatus, tagTemp } from '../lead.js';
import { mensagemDoLead, ofertaPrincipal } from '../servicos.js';

const slotAgora = () => { const d = new Date(); return `${hoje(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const pendentes = () => store.leads.filter(l => l.fila && l.status === 'novo' && !l.filaPulado);
export const disponiveis = () => store.leads.filter(l => l.status === 'novo' && l.whatsapp && !l.fila);
const linkWa = l => `https://web.whatsapp.com/send?phone=${encodeURIComponent(l.whatsapp)}&text=${encodeURIComponent(mensagemDoLead(l))}`;

// Separa os N melhores leads ainda não contatados que têm WhatsApp. Usado pelo botão e pela tarefa agendada.
export async function montarFila(n = 5) {
  if (!store.carregado) throw new Error('Banco ainda carregando');
  const slot = slotAgora();
  const escolhidos = disponiveis().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, n);
  for (const l of escolhidos) await atualizar('leads', l.id, { fila: slot });
  if (escolhidos.length) registrar('fila', null, `Fila de envio montada: ${escolhidos.map(l => l.nome).join(', ')}`);
  return { slot, separados: escolhidos.map(l => l.nome), pendentesTotal: pendentes().length, restamComWhatsapp: disponiveis().length };
}

export default {
  render(el) {
    el.innerHTML = `
      <div class="vhead"><div><h1>Fila de envio</h1><p>Clique em "Abrir conversa", confira a mensagem no WhatsApp e aperte Enter. Depois volte aqui para o próximo. O lead passa para "Contatado" sozinho.</p></div>
        <span class="sp"></span><button class="btn y" id="fMontar">Separar mais 5 leads</button></div>
      <div id="fBox"></div>`;
    const box = el.querySelector('#fBox');
    el.querySelector('#fMontar').onclick = async () => {
      const r = await montarFila(5);
      toast(r.separados.length ? `${r.separados.length} leads separados` : 'Não há mais leads novos com WhatsApp. Cole números nos leads do Maps.');
    };
    box.addEventListener('click', async e => {
      const ab = e.target.closest('[data-abrir]');
      if (ab) {
        const l = store.leads.find(x => x.id === ab.dataset.abrir);
        registrar('mensagem', l.id, `1ª mensagem aberta no WhatsApp para ${l.nome} (fila)`);
        await mudarStatus(l, 'contatado');
        return; // o link segue abrindo a aba do WhatsApp
      }
      const pu = e.target.closest('[data-pular]');
      if (pu) { await atualizar('leads', pu.dataset.pular, { filaPulado: true }); toast('Lead pulado'); return; }
      const ve = e.target.closest('[data-ver]'); if (ve) abrirLead(ve.dataset.ver);
    });
    const up = () => {
      const P = pendentes().sort((a, b) => String(a.fila).localeCompare(String(b.fila)) || (b.score || 0) - (a.score || 0));
      const feitos = store.leads.filter(l => l.fila && l.status !== 'novo' && String(l.fila).startsWith(hoje())).length;
      box.innerHTML = `
        <div class="hero" style="margin-bottom:16px"><div class="tape"></div>
          <h1>${P.length ? `<b>${P.length}</b> mensage${P.length > 1 ? 'ns prontas' : 'm pronta'} para enviar` : 'Fila vazia'}</h1>
          <p>${feitos} enviada${feitos === 1 ? '' : 's'} hoje pela fila · ${disponiveis().length} leads novos com WhatsApp ainda disponíveis.</p></div>
        ${P.length ? `<div class="list card">${P.map((l, i) => `
          <div class="li" style="align-items:flex-start;flex-wrap:wrap">
            <span class="tag t-quente" style="margin-top:2px">${i + 1}</span>
            <div style="flex:1 1 280px">
              <div class="t">${esc(l.nome)} ${tagTemp(l.temperatura)}</div>
              <div class="sm mut">${esc(l.categoriaLabel)} · ${esc(l.cidade)} · ${esc(l.telefone || '')} · oferta: <b>${esc(ofertaPrincipal(l).curto)}</b> · separado em ${dataBR(l.fila)} ${esc(String(l.fila).slice(11))}</div>
              <details style="margin-top:6px"><summary class="sm" style="cursor:pointer">Ver mensagem</summary><p class="sm" style="white-space:pre-line;background:var(--soft);padding:10px;border-radius:8px;margin:6px 0 0">${esc(mensagemDoLead(l))}</p></details>
            </div>
            <div class="row"><a class="btn y" target="radar-whatsapp" rel="noopener" href="${esc(linkWa(l))}" data-abrir="${esc(l.id)}">Abrir conversa</a><button class="btn sm ghost" data-ver="${esc(l.id)}">Editar</button><button class="btn sm ghost" data-pular="${esc(l.id)}">Pular</button></div>
          </div>`).join('')}</div>` : `<div class="card empty">Nenhuma mensagem esperando. A próxima fila é montada às 09:00, 12:00 e 15:00, ou clique em "Separar mais 5 leads".</div>`}`;
    };
    up(); return up;
  },
};
