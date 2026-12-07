// Usado pela tarefa agendada (09:00, 12:00 e 15:00).
// Escolhe os melhores leads novos com WhatsApp, marca cada um como "Enviada" no Radar
// e devolve telefone e mensagem para a tarefa deixar como rascunho no WhatsApp Web.
// Quem aperta enviar no WhatsApp é sempre o João.
import { store, atualizar, registrar } from './db.js';
import { hoje } from './util.js';
import { mensagemDoLead } from './servicos.js';

export const disponiveis = () => store.leads.filter(l => l.status === 'novo' && l.whatsapp);

export async function prepararEnvio(n = 5) {
  if (!store.carregado) throw new Error('Banco ainda carregando');
  const d = new Date();
  const quando = `${hoje(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const escolhidos = disponiveis().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, n);
  const saida = [];
  for (const l of escolhidos) {
    const texto = mensagemDoLead(l);
    await atualizar('leads', l.id, { status: 'contatado', contatadoEm: hoje(), enviadoEm: quando, mensagem: texto });
    registrar('mensagem', l.id, `1ª mensagem enviada para ${l.nome} (rascunho no WhatsApp às ${quando.slice(11)})`);
    saida.push({ nome: l.nome, fone: String(l.whatsapp).replace(/\D/g, ''), texto: encodeURIComponent(texto) });
  }
  return { quando, leads: saida, restamComWhatsapp: disponiveis().length };
}
