// Camada de dados. Com o Supabase configurado, usa Auth + Postgres (com RLS e tempo real).
// Sem configuração, roda em modo demonstração com os dados no localStorage deste navegador.
import { supabaseConfig } from './supabase-config.js';
import { MODELOS_PADRAO, PRECOS_PADRAO } from './const.js';
import { uid as novoId, agoraISO } from './util.js';

const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
export const COLS = ['leads', 'tarefas', 'projetos', 'propostas', 'modelos', 'atividades'];
export const configurado = !!(supabaseConfig && supabaseConfig.url && supabaseConfig.anonKey);

export const store = { leads: [], tarefas: [], projetos: [], propostas: [], modelos: [], atividades: [], config: {}, carregado: false };
const ouvintes = new Set();
let sb = null, user = null, canal = null;
let avisarSync = () => {};

export const modo = () => configurado ? 'supabase' : 'demo';
export const usuario = () => user;
export const onChange = fn => { ouvintes.add(fn); return () => ouvintes.delete(fn); };
export const onSync = fn => { avisarSync = fn; };
let agendado = false;
function notificar() {
  if (agendado) return; agendado = true;
  requestAnimationFrame(() => { agendado = false; ouvintes.forEach(f => { try { f(store); } catch (e) { console.error(e); } }); });
}

/* ================= AUTENTICAÇÃO ================= */
export async function iniciar(onUser) {
  if (!configurado) {
    user = { uid: 'demo', email: 'Modo demonstração', displayName: 'João Gabriel' };
    demoCarregar(); onUser(user); return;
  }
  const { createClient } = await import(CDN);
  sb = createClient(supabaseConfig.url, supabaseConfig.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  let ultimo, tentouAnonimo = false;
  const trocar = session => {
    const u = session && session.user, id = u ? u.id : null;
    if (id === ultimo) { if (u && user) { user.email = u.email; user.anonimo = !!u.is_anonymous; onUser(user); } return; }
    // Sem sessão: entra sozinho com uma conta anônima (sem tela de login). A RLS continua protegendo os dados.
    if (!u && !tentouAnonimo) {
      tentouAnonimo = true;
      sb.auth.signInAnonymously().then(({ error }) => { if (error) { console.error(error); ultimo = undefined; trocar(null); } });
      return;
    }
    ultimo = id;
    if (canal) { sb.removeChannel(canal); canal = null; }
    COLS.forEach(c => store[c] = []); store.config = {}; store.carregado = false;
    user = u ? { uid: u.id, email: u.email || null, anonimo: !!u.is_anonymous, displayName: (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || null } : null;
    onUser(user);
    if (u) carregarTudo();
  };
  // Nunca chamar o Supabase direto dentro do onAuthStateChange (trava o lock de sessão):
  // por isso o setTimeout. O evento INITIAL_SESSION já traz a sessão salva.
  let recebeu = false;
  sb.auth.onAuthStateChange((_e, session) => { recebeu = true; setTimeout(() => trocar(session), 0); });
  setTimeout(async () => { if (!recebeu) { const { data } = await sb.auth.getSession(); trocar(data.session); } }, 4000);
}
const traduz = e => {
  const m = String(e && e.message || e || '');
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/Email not confirmed/i.test(m)) return 'Confirme o seu e-mail pelo link que o Supabase enviou e tente de novo.';
  if (/already registered/i.test(m)) return 'Esse e-mail já tem conta. Use "Entrar".';
  if (/Password should be/i.test(m)) return 'A senha precisa de pelo menos 6 caracteres.';
  if (/provider is not enabled|Unsupported provider/i.test(m)) return 'O login com Google ainda não está ativado no Supabase. Use e-mail e senha.';
  if (/rate limit/i.test(m)) return 'Muitas tentativas. Espere um pouco.';
  if (/Signups not allowed for otp|User not found/i.test(m)) return 'Não achei conta com esse e-mail. No aparelho onde estão seus dados, cadastre o e-mail primeiro em Configurações.';
  if (/already been registered|email_exists/i.test(m)) return 'Esse e-mail já está ligado a outra conta. Use "Entrar em outro aparelho".';
  return 'Não deu certo: ' + m;
};
async function tenta(fn) { try { const r = await fn(); if (r && r.error) return traduz(r.error); return null; } catch (e) { return traduz(e); } }
const voltar = () => location.origin + location.pathname;
export const entrar = (email, senha) => tenta(() => sb.auth.signInWithPassword({ email, password: senha }));
export async function criarConta(email, senha) {
  try {
    const { data, error } = await sb.auth.signUp({ email, password: senha, options: { emailRedirectTo: voltar() } });
    if (error) return traduz(error);
    if (!data.session) return 'Conta criada! Abra o e-mail de confirmação do Supabase e depois entre aqui.';
    return null;
  } catch (e) { return traduz(e); }
}
export const entrarGoogle = () => tenta(() => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: voltar() } }));
export const recuperarSenha = email => tenta(() => sb.auth.resetPasswordForEmail(email, { redirectTo: voltar() }));
export async function sair() { if (sb) await sb.auth.signOut(); }
// Conta anônima → guarda os dados num e-mail (o Supabase manda um link de confirmação).
export async function vincularEmail(email) {
  try { const { error } = await sb.auth.updateUser({ email }, { emailRedirectTo: voltar() }); if (error) return traduz(error); return null; }
  catch (e) { return traduz(e); }
}
// Outro aparelho: entra na conta que já tem e-mail por um link enviado ao e-mail (sem senha).
export async function entrarPorLink(email) {
  try { const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: voltar() } }); if (error) return traduz(error); return null; }
  catch (e) { return traduz(e); }
}

/* ================= POSTGRES ================= */
const tabela = c => c; // as tabelas têm o mesmo nome das coleções
const linha = r => ({ ...(r.dados || {}), id: r.id });
async function lerTodas(c) {
  const out = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await sb.from(tabela(c)).select('id,dados').range(de, de + 999);
    if (error) throw error;
    out.push(...data.map(linha));
    if (data.length < 1000) break;
  }
  return out;
}
async function carregarTudo() {
  const uidAtual = user.uid;
  avisarSync('salvando');
  const timer = setTimeout(() => avisarSync('lento'), 10000);
  try {
    const res = await Promise.all(COLS.map(lerTodas));
    if (!user || user.uid !== uidAtual) return;
    COLS.forEach((c, i) => store[c] = res[i]);
    const { data, error } = await sb.from('configuracoes').select('dados').maybeSingle();
    if (error) throw error;
    store.config = (data && data.dados) || {};
    store.carregado = true; clearTimeout(timer); avisarSync('ok'); notificar();
  } catch (e) { clearTimeout(timer); avisarSync('erro', e); console.error(e); return; }
  canal = sb.channel('radar-' + uidAtual);
  for (const c of COLS) {
    canal.on('postgres_changes', { event: '*', schema: 'public', table: tabela(c), filter: 'user_id=eq.' + uidAtual }, p => {
      if (p.eventType === 'DELETE') store[c] = store[c].filter(x => x.id !== (p.old && p.old.id));
      else { const n = linha(p.new), i = store[c].findIndex(x => x.id === n.id); i >= 0 ? store[c][i] = n : store[c].push(n); }
      notificar();
    });
  }
  canal.on('postgres_changes', { event: '*', schema: 'public', table: 'configuracoes', filter: 'user_id=eq.' + uidAtual }, p => { if (p.new && p.new.dados) { store.config = p.new.dados; notificar(); } });
  canal.subscribe(s => { if (s === 'SUBSCRIBED') avisarSync('ok'); else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') avisarSync('cache'); });
}
let pend = 0;
async function gravar(fn) {
  pend++; avisarSync('salvando');
  try { const { error } = await fn(); if (error) throw error; }
  catch (e) { avisarSync('erro', e); throw e; }
  finally { if (--pend === 0) avisarSync('ok'); }
}
const upsertLinhas = (c, itens) => gravar(() => sb.from(tabela(c)).upsert(itens.map(x => ({ id: x.id, user_id: user.uid, dados: x, atualizado_em: agoraISO() })), { onConflict: 'user_id,id' }));

/* ================= MODO DEMONSTRAÇÃO ================= */
const LS = 'radar-demo-db-v1';
function demoCarregar() {
  try { const o = JSON.parse(localStorage.getItem(LS) || '{}'); COLS.forEach(c => store[c] = o[c] || []); store.config = o.config || {}; } catch { }
  store.carregado = true; avisarSync('demo'); notificar();
}
function demoSalvar() {
  try { const o = { config: store.config }; COLS.forEach(c => o[c] = store[c]); localStorage.setItem(LS, JSON.stringify(o)); }
  catch { avisarSync('erro', { message: 'Sem espaço no navegador' }); }
  notificar();
}

/* ================= API ÚNICA ================= */
// As alterações entram na hora na tela e depois são gravadas no banco.
function local(c, body) { const i = store[c].findIndex(x => x.id === body.id); i >= 0 ? store[c][i] = body : store[c].push(body); }
export async function salvar(c, id, data) {
  id = id || novoId(c.slice(0, 3) + '-');
  const body = { ...data, id, atualizadoEm: agoraISO() };
  local(c, body);
  if (!configurado) { demoSalvar(); return id; }
  notificar(); await upsertLinhas(c, [body]); return id;
}
export async function atualizar(c, id, patch) {
  const atual = store[c].find(x => x.id === id); if (!atual) return;
  const body = { ...atual, ...patch, atualizadoEm: agoraISO() };
  local(c, body);
  if (!configurado) { demoSalvar(); return; }
  notificar(); await upsertLinhas(c, [body]);
}
export async function apagar(c, id) {
  store[c] = store[c].filter(x => x.id !== id);
  if (!configurado) { demoSalvar(); return; }
  notificar(); await gravar(() => sb.from(tabela(c)).delete().eq('id', id));
}
export async function salvarConfig(patch) {
  store.config = { ...store.config, ...patch };
  if (!configurado) { demoSalvar(); return; }
  notificar(); await gravar(() => sb.from('configuracoes').upsert({ user_id: user.uid, dados: store.config, atualizado_em: agoraISO() }, { onConflict: 'user_id' }));
}
export async function registrar(tipo, leadId, texto) {
  return salvar('atividades', null, { tipo, leadId: leadId || null, texto, em: agoraISO() });
}

// Grava muitos registros de uma vez (lotes de 200).
export async function gravarLote(c, itens, progresso = () => {}) {
  itens = itens.map(x => ({ ...(store[c].find(y => y.id === x.id) || {}), ...x, atualizadoEm: agoraISO() }));
  itens.forEach(x => local(c, x));
  if (!configurado) { demoSalvar(); progresso(itens.length, itens.length); return; }
  notificar();
  for (let i = 0; i < itens.length; i += 200) { await upsertLinhas(c, itens.slice(i, i + 200)); progresso(Math.min(i + 200, itens.length), itens.length); }
}

// Primeiro acesso: modelos de mensagem e tabela de preços padrão.
let garantindo = false;
export async function garantirPadroes() {
  if (!store.carregado || garantindo || !user) return;
  if (store.modelos.length && store.config.precos) return;
  garantindo = true;
  try {
  if (!store.modelos.length && !store.config.modelosCriados) {
    await gravarLote('modelos', MODELOS_PADRAO.map(m => ({ ...m })));
    await salvarConfig({ modelosCriados: true });
  }
  if (!store.config.precos) await salvarConfig({ precos: PRECOS_PADRAO, metaDiaria: 25, diasFollowup: 3, assinatura: 'João Gabriel', seuNome: 'João Gabriel' });
  } finally { garantindo = false; }
}

export async function apagarTudo() {
  if (!configurado) { COLS.forEach(c => store[c] = []); demoSalvar(); return; }
  for (const c of COLS) { store[c] = []; await gravar(() => sb.from(tabela(c)).delete().eq('user_id', user.uid)); }
  notificar();
}
