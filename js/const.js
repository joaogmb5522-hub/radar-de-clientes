export { CATS } from './cats.js';

export const STATUS = [
  { id: 'novo', label: 'Novo', cor: '#3a3a37', txt: '#fff' },
  { id: 'contatado', label: 'Contatado', cor: '#ffd400', txt: '#0d0d0d' },
  { id: 'respondeu', label: 'Respondeu', cor: '#fff3a6', txt: '#0d0d0d' },
  { id: 'negociando', label: 'Negociando', cor: '#ffffff', txt: '#0d0d0d' },
  { id: 'fechado', label: 'Fechado', cor: '#0d0d0d', txt: '#ffd400' },
  { id: 'semint', label: 'Sem interesse', cor: '#9a9a94', txt: '#fff' },
];
export const statusLabel = id => (STATUS.find(s => s.id === id) || STATUS[0]).label;

export const ETAPAS = ['Briefing', 'Design', 'Desenvolvimento', 'Revisão', 'Publicado', 'Manutenção'];

// Valores de exemplo: ajuste em Configurações > Tabela de preços.
export const PRECOS_PADRAO = [
  { nome: 'Landing page', valor: 700 },
  { nome: 'Site institucional', valor: 1200 },
  { nome: 'Site institucional + captação', valor: 1500 },
  { nome: 'Site com agendamento online', valor: 1500 },
  { nome: 'Site + agenda online', valor: 1300 },
  { nome: 'Agenda online + página', valor: 900 },
  { nome: 'Site + matrícula online', valor: 1300 },
  { nome: 'Site + agendamento de banho e tosa', valor: 1300 },
  { nome: 'Cardápio digital com pedidos', valor: 700 },
  { nome: 'Catálogo online', valor: 1100 },
  { nome: 'Pedidos online com entrega', valor: 1400 },
  { nome: 'Site com catálogo de imóveis', valor: 2500 },
  { nome: 'Site com reserva direta', valor: 1800 },
  { nome: 'Landing page de matrícula', valor: 800 },
  { nome: 'Página + agendamento de serviço', valor: 900 },
  { nome: 'Página + orçamento online', valor: 900 },
  { nome: 'Site + orçamento online', valor: 1200 },
  { nome: 'Portfólio online', valor: 900 },
  { nome: 'Landing com simulador de economia', valor: 1600 },
  { nome: 'Sistema sob medida', valor: 3500 },
  { nome: 'Automação de WhatsApp', valor: 800 },
  { nome: 'Domínio + hospedagem (1 ano)', valor: 250 },
  { nome: 'Manutenção mensal', valor: 120, mensal: true },
];

export const MODELOS_PADRAO = [
  { id: 'm-curta', nome: 'Abordagem curta', uso: 'abordagem', texto: 'Oi, tudo bem? Aqui é o {seunome}, crio sites para negócios da região.\n\nVi a {nome} no Google e pensei em {servico_lower} para vocês. Posso te mandar um exemplo rápido, sem compromisso?' },
  { id: 'm-fu2', nome: 'Follow-up com valor', uso: 'followup', texto: 'Oi! Lembrei da {nome} porque terminei um projeto parecido para outro negócio de {ramo_lower}. Ficou bem prático para os clientes marcarem e pedirem pelo celular.\n\nSe quiser, te mostro em 5 minutos como ficaria para vocês. 🙂' },
  { id: 'm-resp', nome: 'Respondeu: entender a necessidade', uso: 'resposta', texto: 'Que bom que respondeu! Pra eu montar algo certinho pra {nome}, me conta rapidinho:\n\n1. Hoje os clientes chegam mais pelo Instagram, WhatsApp ou indicação?\n2. O que mais toma seu tempo no atendimento?\n3. Tem alguma página ou site que você acha bonito?\n\nCom isso eu já preparo a prévia.' },
  { id: 'm-previa', nome: 'Envio da prévia', uso: 'resposta', texto: 'Prontinho! Montei uma prévia de como ficaria o site da {nome}: [cole o link aqui]\n\nDá uma olhada com calma. Tudo pode ser ajustado: cores, textos, fotos. O que achou?' },
  { id: 'm-prop', nome: 'Lembrete da proposta', uso: 'followup', texto: 'Oi! Conseguiu ver a proposta que mandei para a {nome}? Se tiver qualquer dúvida sobre valores ou prazo, me chama que a gente ajusta. Abraço, {seunome}.' },
  { id: 'm-pos', nome: 'Pós-venda: pedir indicação', uso: 'pos', texto: 'Oi! Que bom que o site da {nome} está no ar. Se conhecer alguém que também precisa de site ou sistema, vou ficar muito grato pela indicação. 🙏' },
];
