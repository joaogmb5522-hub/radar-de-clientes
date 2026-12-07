// Carrega os leads da região (data/leads.json) para o banco, sem apagar nem sobrescrever o que já existe.
import { store, gravarLote, registrar } from './db.js';
import { toast } from './util.js';

let cache = null;
async function lista() {
  if (!cache) { const r = await fetch('data/leads.json?v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('Não achei data/leads.json'); cache = await r.json(); }
  return cache;
}
export async function contarNovos() {
  try { const ja = new Set(store.leads.map(l => l.id)); return (await lista()).filter(l => !ja.has(l.id)).length; } catch { return 0; }
}
export async function importarLeads(onProg = () => {}) {
  const todos = await lista();
  const ja = new Set(store.leads.map(l => l.id));
  const novos = todos.filter(l => !ja.has(l.id)).map(l => ({ ...l, criadoEm: new Date().toISOString().slice(0, 10) }));
  if (!novos.length) { toast('Todos os leads já estão no sistema'); return 0; }
  await gravarLote('leads', novos, onProg);
  registrar('lead', null, `${novos.length} leads importados do Google Maps`);
  toast(`${novos.length} leads novos importados`);
  return novos.length;
}
