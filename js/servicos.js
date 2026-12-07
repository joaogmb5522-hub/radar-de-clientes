// Catálogo dos serviços que o João vende, com faixa de preço, como entregar e a abordagem de venda.
// Também decide quais serviços oferecer para cada lead e escreve a mensagem certa para cada serviço.
import { store } from './db.js';

export const GRUPOS = [
  { id: 'rapido', nome: 'Mais certeiros', sub: 'Dinheiro mais rápido, demanda que já existe' },
  { id: 'ticket', nome: 'Ticket maior', sub: 'Mais trabalho, mais retorno' },
  { id: 'lento', nome: 'Mais lentos e incertos', sub: 'Só depois de ter renda' },
];

export const SERVICOS = [
  { id: 'site', n: 1, grupo: 'rapido', nome: 'Site ou landing page', curto: 'Site', min: 500, max: 3000, valor: 1200, mensalMin: 80, mensalMax: 200,
    desc: 'Para negócio local (clínica, barbearia, advogado, restaurante). O dinheiro está na mensalidade de manutenção.', como: 'Site rápido com botão de WhatsApp, Google e manutenção mensal.' },
  { id: 'identidade', n: 2, grupo: 'rapido', nome: 'Identidade visual', curto: 'Identidade visual', min: 300, max: 1500, valor: 800,
    desc: 'Logo, paleta, tipografia, cartão de visita e capas de destaque do Instagram.', como: 'Claude para conceito e cores, Ideogram ou Midjourney para opções, Canva ou Figma para finalizar.' },
  { id: 'google', n: 3, grupo: 'rapido', nome: 'Perfil no Google (Google Meu Negócio)', curto: 'Google Meu Negócio', min: 150, max: 400, valor: 250, mensal: true,
    desc: 'Configurar, otimizar, postar e responder avaliações. Muitos negócios nem sabem que isso existe.', como: 'Fotos, horários, categorias, posts semanais e respostas às avaliações.' },
  { id: 'instagram', n: 4, grupo: 'rapido', nome: 'Conteúdo para Instagram', curto: 'Instagram', min: 400, max: 1200, valor: 700, mensal: true,
    desc: 'Posts e legendas feitos com IA para negócios locais, por cliente por mês.', como: 'Calendário mensal, posts e legendas com IA, aprovação do cliente.' },
  { id: 'cardapio', n: 5, grupo: 'rapido', nome: 'Cardápio digital ou catálogo com pedido no WhatsApp', curto: 'Cardápio / catálogo', min: 300, max: 1000, valor: 600,
    desc: 'Para restaurantes e lojas: o cliente monta o pedido e ele chega pronto no WhatsApp.', como: 'Página com fotos, preços e carrinho que gera a mensagem do pedido.' },
  { id: 'whatsapp', n: 6, grupo: 'rapido', nome: 'Atendimento automático no WhatsApp', curto: 'Robô de WhatsApp', min: 800, max: 3000, valor: 1500, mensalMin: 100, mensalMax: 300,
    desc: 'Responde dúvidas, agenda e manda o cardápio. Instalação mais mensalidade.', como: 'Fluxo de respostas, agenda e cardápio, com passagem para humano.' },
  { id: 'sistema', n: 7, grupo: 'ticket', nome: 'Sistema sob medida', curto: 'Sistema sob medida', min: 2000, max: 15000, valor: 5000,
    desc: 'Agendamento para estética ou barbearia, controle de estoque, gerador de orçamentos, área do aluno.', como: 'Levantamento, protótipo, sistema web com banco de dados e suporte.' },
  { id: 'saas', n: 8, grupo: 'ticket', nome: 'Micro-SaaS de nicho', curto: 'Micro-SaaS', min: 49, max: 149, valor: 89, mensal: true,
    desc: 'O mesmo sistema vendido para vários clientes (ex.: agendamento só para barbearias). Renda recorrente que cresce.', como: 'Um sistema, vários assinantes, mensalidade sem fidelidade.' },
  { id: 'automacao', n: 9, grupo: 'ticket', nome: 'Automação para empresas', curto: 'Automação', min: 800, max: 5000, valor: 1500, exemplo: true,
    desc: 'Integrar planilhas, gerar relatórios automáticos e conectar ferramentas com n8n ou Make.', como: 'n8n ou Make ligando planilhas, sistemas, e-mail e WhatsApp.' },
  { id: 'trafego', n: 10, grupo: 'ticket', nome: 'Tráfego pago com criativos de IA', curto: 'Tráfego pago', min: 500, max: 1500, valor: 900, mensal: true,
    desc: 'Gestão de anúncios por cliente por mês, mais a verba de anúncio, que é do cliente.', como: 'Meta Ads e Google Ads, criativos feitos com IA, relatório mensal.' },
  { id: 'reels', n: 11, grupo: 'ticket', nome: 'Edição de vídeos curtos e Reels', curto: 'Reels', min: 300, max: 1200, valor: 600, mensal: true, exemplo: true,
    desc: 'Reels com legendas e cortes automáticos.', como: 'O cliente grava no celular, você corta, legenda e entrega pronto para postar.' },
  { id: 'produtos', n: 12, grupo: 'lento', nome: 'Produtos digitais', curto: 'Produtos digitais', min: 27, max: 297, valor: 97, exemplo: true, semLead: true,
    desc: 'Templates de site, pacotes de posts e prompts.', como: 'Hotmart, Kiwify ou Gumroad; divulgação no Instagram e TikTok.' },
  { id: 'freela', n: 13, grupo: 'lento', nome: 'Freelas internacionais em dólar', curto: 'Freela em dólar', min: 0, max: 0, valor: 0, semLead: true,
    desc: 'Upwork e Fiverr. Pagam bem, mas têm muita concorrência.', como: 'Perfil com portfólio forte e propostas personalizadas.' },
];
export const servicoPorId = id => SERVICOS.find(s => s.id === id);

// Quais serviços combinam com cada ramo, do mais certeiro para o menos.
const POR_RAMO = {
  odonto: ['site', 'google', 'instagram', 'whatsapp', 'trafego', 'sistema', 'identidade'],
  saude: ['site', 'google', 'instagram', 'whatsapp', 'sistema', 'identidade'],
  estetica: ['saas', 'instagram', 'google', 'reels', 'identidade', 'site', 'trafego'],
  barbearia: ['saas', 'google', 'instagram', 'reels', 'identidade', 'site'],
  fitness: ['site', 'instagram', 'reels', 'trafego', 'sistema', 'google'],
  comida: ['cardapio', 'whatsapp', 'google', 'instagram', 'reels', 'trafego'],
  juridico: ['site', 'google', 'identidade', 'instagram'],
  contabil: ['site', 'automacao', 'google', 'identidade', 'whatsapp'],
  imoveis: ['sistema', 'trafego', 'reels', 'instagram', 'google', 'site'],
  hotel: ['site', 'google', 'instagram', 'whatsapp', 'reels'],
  educacao: ['site', 'trafego', 'sistema', 'instagram', 'whatsapp'],
  auto: ['google', 'site', 'whatsapp', 'sistema', 'instagram'],
  tecnico: ['google', 'site', 'whatsapp', 'sistema'],
  varejo: ['cardapio', 'instagram', 'trafego', 'google', 'reels', 'identidade'],
  pet: ['saas', 'google', 'instagram', 'whatsapp', 'site'],
  eventos: ['site', 'identidade', 'reels', 'instagram'],
  grafica: ['site', 'google', 'automacao', 'whatsapp'],
  solar: ['site', 'trafego', 'whatsapp', 'automacao'],
  agro: ['cardapio', 'whatsapp', 'google', 'sistema'],
  mercado: ['cardapio', 'whatsapp', 'google', 'automacao', 'sistema'],
  farmacia: ['cardapio', 'whatsapp', 'google', 'instagram'],
  moveis: ['cardapio', 'instagram', 'trafego', 'google', 'sistema'],
  empresa: ['automacao', 'sistema', 'site', 'whatsapp'],
};

// Até 3 serviços para o lead. Poucas avaliações no Google = o perfil no Google vira prioridade.
export function servicosDoLead(l) {
  if (Array.isArray(l.servicos) && l.servicos.length) return l.servicos.map(servicoPorId).filter(Boolean);
  let ids = [...(POR_RAMO[l.categoria] || ['site', 'google', 'instagram'])];
  if ((l.avaliacoes || 0) < 30 && ids.includes('google')) ids = ['google', ...ids.filter(x => x !== 'google')];
  return ids.slice(0, 3).map(servicoPorId);
}
export const ofertaPrincipal = l => servicosDoLead(l)[0];

export const brlCurto = v => 'R$ ' + Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
export function faixa(s) {
  if (!s || !s.max) return 'sob consulta';
  const base = s.min === s.max ? brlCurto(s.min) : `${brlCurto(s.min)} a ${brlCurto(s.max)}`;
  const mes = s.mensal ? '/mês' : '';
  const extra = s.mensalMin ? ` + ${brlCurto(s.mensalMin)} a ${brlCurto(s.mensalMax)}/mês` : '';
  return base + mes + extra;
}

/* ---------------- mensagens ---------------- */
function h(str) { let x = 0; for (const c of str) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; }
const pick = (key, arr) => arr[h(key) % arr.length];
const nota = n => Number(n).toFixed(1).replace('.', ',');

function gancho(l, k) {
  const nome = l.nome, r = l.nota, n = l.avaliacoes || 0, el = l.elogios || [];
  let t;
  if (r && n >= 40 && r >= 4.5) t = pick(k + 'g', [
    `Vi que a ${nome} tem nota ${nota(r)} com ${n} avaliações no Google. Isso é muita confiança conquistada!`,
    `Estava olhando o Google Maps e a ${nome} chamou atenção: nota ${nota(r)} e ${n} avaliações.`,
    `Passei pelo perfil da ${nome} no Google e fiquei impressionado: ${n} avaliações e nota ${nota(r)}.`]);
  else if (r && n >= 5 && r >= 4.5) t = pick(k + 'g', [`Encontrei a ${nome} no Google Maps e vi que as avaliações são ótimas.`, `Vi a ${nome} no Google e as avaliações de vocês são muito boas.`]);
  else t = pick(k + 'g', [`Encontrei a ${nome} pesquisando no Google Maps aqui da região.`, `Vi a ${nome} no Google Maps e quis falar com vocês.`]);
  if (el.length) t += pick(k + 'e', [` O pessoal elogia muito ${el.join(' e ')}.`, ` Nos comentários, o que mais aparece é elogio para ${el.join(' e ')}.`]);
  return t;
}

function sistemaPara(c) {
  if (['barbearia', 'estetica', 'pet', 'saude', 'odonto'].includes(c)) return 'um sistema de agendamento com lembrete automático para os clientes';
  if (['varejo', 'moveis', 'mercado', 'farmacia', 'agro', 'empresa'].includes(c)) return 'um controle de estoque e de pedidos simples de usar';
  if (['grafica', 'auto', 'tecnico', 'solar', 'contabil'].includes(c)) return 'um gerador de orçamentos que monta tudo em segundos';
  if (['educacao', 'fitness'].includes(c)) return 'uma área do aluno com matrículas, pagamentos e materiais';
  if (c === 'imoveis') return 'um site com catálogo de imóveis que vocês mesmos atualizam';
  return 'um sistema sob medida para organizar a rotina';
}

function pitch(s, l) {
  const nome = l.nome, ramo = (l.categoriaLabel || '').toLowerCase(), comida = l.categoria === 'comida';
  switch (s.id) {
    case 'site': return [`Pensei num site simples e bonito para a ${nome}, que aparece no Google e leva o cliente direto para o WhatsApp. Depois eu cuido de tudo (hospedagem, ajustes e atualizações), então vocês não precisam se preocupar com nada.`, 'Vocês já têm um site hoje?', 'Se fizer sentido, posso montar uma prévia gratuita para você ver como ficaria. Pode ser?'];
    case 'identidade': return [`Dá para deixar a marca da ${nome} ainda mais forte: logo, cores, cartão de visita e capas dos destaques do Instagram, tudo com a mesma cara. Passa muito mais profissionalismo para quem chega.`, 'Vocês já têm uma identidade visual definida?', 'Se quiser, te mostro algumas ideias de cores e logo, sem compromisso.'];
    case 'google': return [(l.avaliacoes || 0) >= 30 ? `Vocês já têm ${l.avaliacoes} avaliações, e dá para aproveitar isso muito mais. Eu cuido do perfil no Google: fotos, horários, postagens toda semana e resposta às avaliações, para a ${nome} aparecer primeiro quando alguém procura ${ramo} na região.` : `Muita gente procura ${ramo} pelo Google Maps e escolhe por quem aparece primeiro e está bem cuidado. Eu cuido do perfil de vocês: fotos, horários, postagens toda semana e resposta às avaliações.`, 'Hoje alguém cuida do perfil de vocês no Google?', 'Se quiser, faço uma análise gratuita do perfil e te mando o que dá para melhorar.'];
    case 'instagram': return [`Posso cuidar do Instagram da ${nome}: posts e legendas toda semana, com a cara de vocês, para vocês só aprovarem. Assim o perfil fica sempre ativo sem tomar o tempo de ninguém.`, 'Quem cuida das redes sociais de vocês hoje?', 'Se quiser, monto 3 posts de exemplo para você ver o estilo.'];
    case 'cardapio': return [comida ? `Pensei num cardápio digital com fotos para a ${nome}: o cliente monta o pedido e ele chega prontinho no WhatsApp, sem comissão de aplicativo e sem confusão de áudio e foto.` : `Pensei num catálogo online para a ${nome}, com fotos e preços: o cliente escolhe e manda o pedido montado no WhatsApp, sem precisar perguntar item por item.`, comida ? 'Hoje os pedidos chegam mais pelo WhatsApp ou por aplicativo?' : 'Hoje vocês vendem bastante pelo WhatsApp?', 'Se fizer sentido, monto um modelo com alguns produtos de vocês para você ver funcionando.'];
    case 'whatsapp': return [`Dá para colocar um atendimento automático no WhatsApp da ${nome}: ele responde as dúvidas mais comuns na hora, ${comida ? 'manda o cardápio' : 'agenda os horários'} e passa para vocês só o que precisa de atenção. Funciona até de madrugada.`, 'O WhatsApp toma muito tempo de vocês no dia a dia?', 'Se quiser, te mostro um exemplo funcionando, leva 5 minutos.'];
    case 'sistema': return [`Eu desenvolvo sistemas sob medida e pensei em ${sistemaPara(l.categoria)} para a ${nome}, feito do jeito que vocês trabalham, sem pagar caro por um sistema genérico.`, 'Hoje vocês controlam isso como? Planilha, caderno ou algum programa?', 'Se fizer sentido, marco uma conversa rápida para entender a rotina de vocês.'];
    case 'saas': return [`Tenho um sistema de agendamento feito para ${ramo}: o cliente marca sozinho pelo link, recebe lembrete no WhatsApp e vocês veem a agenda toda no celular. É uma mensalidade pequena, sem fidelidade.`, 'Hoje os horários são marcados como?', 'Posso liberar uns dias de teste grátis para a ' + nome + '. Quer ver?'];
    case 'automacao': return [`Trabalho com automação para empresas: ligar planilhas, sistemas, e-mail e WhatsApp para relatórios e tarefas repetitivas saírem sozinhos. Em empresas como a ${nome}, isso costuma economizar várias horas por semana.`, 'Tem alguma tarefa que vocês repetem todo dia e que dava para automatizar?', 'Se quiser, faço um diagnóstico rápido e gratuito.'];
    case 'trafego': return [`Posso cuidar dos anúncios da ${nome} no Instagram e no Google, com criativos novos toda semana e foco em gente da região chamando vocês no WhatsApp. Vocês definem quanto querem investir.`, 'Vocês já fizeram anúncio pago alguma vez?', 'Se quiser, monto uma proposta de campanha sem compromisso.'];
    case 'reels': return [`Faço edição de Reels e vídeos curtos: cortes, legendas e um ritmo que prende a atenção. Vocês gravam no celular do jeito que der e eu transformo em conteúdo profissional para a ${nome}.`, 'Vocês já postam vídeos no Instagram?', 'Se quiser, edito um vídeo de vocês de graça para você ver o resultado.'];
    default: return [`Trabalho com ${s.nome.toLowerCase()} e pensei na ${nome}.`, 'Faz sentido para vocês?', 'Posso te mostrar um exemplo?'];
  }
}

export function gerarMensagem(l, s) {
  s = s || ofertaPrincipal(l);
  const eu = (store.config && store.config.seuNome) || 'João Gabriel', k = l.id + s.id;
  const [p, q, cta] = pitch(s, l);
  const saud = pick(k + 's', ['Oi, tudo bem?', 'Olá, tudo bem?', 'Oi! Tudo certo por aí?']);
  const apres = pick(k + 'a', [`Meu nome é ${eu}, eu ajudo negócios aqui da região a vender mais pela internet.`, `Sou o ${eu}, trabalho com sites, sistemas e marketing para negócios da região.`, `Aqui é o ${eu}, eu cuido da parte digital de negócios aqui do Norte de Minas.`]);
  return `${saud} ${apres}\n\n${gancho(l, k)}\n\n${p} ${q}\n\n${cta}`;
}
export function gerarFollowup(l, s) {
  s = s || ofertaPrincipal(l);
  return pick(l.id + s.id + 'f', [
    `Oi! Passando só para saber se você viu minha mensagem sobre ${s.curto.toLowerCase()} para a ${l.nome}. Se agora não for o momento, tudo bem, fico à disposição. 🙂`,
    `Olá! Voltei aqui rapidinho: ainda está de pé aquela ideia de ${s.curto.toLowerCase()} para a ${l.nome}, sem compromisso. Se preferir que eu não mande mais mensagens, é só avisar.`,
    `Oi, tudo bem? Só lembrando da proposta de ${s.curto.toLowerCase()} para a ${l.nome}. Se quiser, te mostro um exemplo em 5 minutos. Abraço!`]);
}
export const mensagemDoLead = l => l.mensagem || gerarMensagem(l);
export const followupDoLead = l => l.followup || gerarFollowup(l);

// Tabela de preços padrão a partir do catálogo.
export const PRECOS_CATALOGO = [
  ...SERVICOS.filter(s => s.valor && !s.semLead).map(s => ({ nome: s.nome, valor: s.valor, min: s.min, max: s.max, mensal: !!s.mensal, servico: s.id })),
  { nome: 'Manutenção mensal do site', valor: 120, min: 80, max: 200, mensal: true, servico: 'site' },
  { nome: 'Mensalidade do atendimento no WhatsApp', valor: 150, min: 100, max: 300, mensal: true, servico: 'whatsapp' },
  { nome: 'Domínio + hospedagem (1 ano)', valor: 250, min: 150, max: 400 },
];
