// Carrega os leads da região (data/leads.json) para o banco do usuário, sem apagar o que já existe.
import { store, gravarLote, registrar } from './db.js';
import { toast } from './util.js';

export async function importarLeads(onProg = () => {}) {
  const r = await fetch('data/leads.json', { cache: 'no-store' });
  if (!r.ok) throw new Error('Não achei data/leads.json');
  const todos = await r.json();
  const ja = new Set(store.leads.map(l => l.id));
  const novos = todos.filter(l => !ja.has(l.id)).map(l => ({ ...l, criadoEm: new Date().toISOString().slice(0, 10) }));
  if (!novos.length) { toast('Todos os leads da região já estão no sistema'); return 0; }
  await gravarLote('leads', novos, onProg);
  registrar('lead', null, `${novos.length} leads importados do Google Maps`);
  toast(`${novos.length} leads importados`);
  return novos.length;
}
