-- Radar de Clientes · banco de dados no Supabase
-- Rode este arquivo inteiro no SQL Editor do Supabase (uma vez).
-- Cada tabela guarda os dados de um usuário logado; a RLS garante que ninguém vê os dados de outra pessoa.

create or replace function public.radar_tabela(nome text) returns void language plpgsql as $$
begin
  execute format('create table if not exists public.%I (
      id text not null,
      user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
      dados jsonb not null default ''{}''::jsonb,
      criado_em timestamptz not null default now(),
      atualizado_em timestamptz not null default now(),
      primary key (user_id, id)
    )', nome);
  execute format('alter table public.%I enable row level security', nome);
  execute format('drop policy if exists "dono_le" on public.%I', nome);
  execute format('drop policy if exists "dono_insere" on public.%I', nome);
  execute format('drop policy if exists "dono_altera" on public.%I', nome);
  execute format('drop policy if exists "dono_apaga" on public.%I', nome);
  execute format('create policy "dono_le" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', nome);
  execute format('create policy "dono_insere" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', nome);
  execute format('create policy "dono_altera" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', nome);
  execute format('create policy "dono_apaga" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', nome);
  execute format('create index if not exists %I on public.%I (user_id, atualizado_em desc)', nome || '_user_idx', nome);
  execute format('alter table public.%I replica identity full', nome);
end $$;

select public.radar_tabela(t) from unnest(array['leads','tarefas','projetos','propostas','modelos','atividades']) as t;
drop function public.radar_tabela(text);

-- Configurações: uma linha por usuário.
create table if not exists public.configuracoes (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  dados jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);
alter table public.configuracoes enable row level security;
drop policy if exists "dono_tudo" on public.configuracoes;
create policy "dono_tudo" on public.configuracoes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter table public.configuracoes replica identity full;

-- Permissões da API: usuários logados podem usar as tabelas (a RLS limita às próprias linhas).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.leads, public.tarefas, public.projetos, public.propostas,
  public.modelos, public.atividades, public.configuracoes to authenticated;
revoke all on public.leads, public.tarefas, public.projetos, public.propostas,
  public.modelos, public.atividades, public.configuracoes from anon;

-- Tempo real: o sistema atualiza sozinho em todos os aparelhos.
do $$
declare t text;
begin
  foreach t in array array['leads','tarefas','projetos','propostas','modelos','atividades','configuracoes'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
