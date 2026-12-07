-- Radar de Clientes · modo SEM LOGIN (uso pessoal)
-- Junta tudo num único "espaço" de dados (ID fixo) e libera esse espaço para a chave pública do site.
-- Atenção: sem login, quem tiver o endereço do site e a chave pública pode ler e alterar estes dados.

do $$
declare
  t text;
  dono constant uuid := '00000000-0000-0000-0000-00000000a1a1';
begin
  foreach t in array array['leads','tarefas','projetos','propostas','modelos','atividades'] loop
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_user_id_fkey');
    -- copia para o espaço único (se o mesmo item existir em mais de um lugar, fica o mais recente)
    execute format('insert into public.%I (id, user_id, dados, criado_em, atualizado_em)
        select distinct on (id) id, %L::uuid, dados, criado_em, atualizado_em
        from public.%I where user_id <> %L::uuid
        order by id, atualizado_em desc
        on conflict (user_id, id) do nothing', t, dono, t, dono);
    execute format('delete from public.%I where user_id <> %L::uuid', t, dono);
    execute format('alter table public.%I alter column user_id set default %L::uuid', t, dono);
    execute format('drop policy if exists "dono_le" on public.%I', t);
    execute format('drop policy if exists "dono_insere" on public.%I', t);
    execute format('drop policy if exists "dono_altera" on public.%I', t);
    execute format('drop policy if exists "dono_apaga" on public.%I', t);
    execute format('drop policy if exists "radar_unico" on public.%I', t);
    execute format('create policy "radar_unico" on public.%I for all to anon, authenticated
        using (user_id = %L::uuid) with check (user_id = %L::uuid)', t, dono, dono);
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
  end loop;

  -- configurações: fica a mais recente
  alter table public.configuracoes drop constraint if exists configuracoes_user_id_fkey;
  insert into public.configuracoes (user_id, dados, atualizado_em)
    select dono, dados, atualizado_em from public.configuracoes
    where user_id <> dono order by atualizado_em desc limit 1
    on conflict (user_id) do nothing;
  delete from public.configuracoes where user_id <> dono;
  alter table public.configuracoes alter column user_id set default '00000000-0000-0000-0000-00000000a1a1'::uuid;
  drop policy if exists "dono_tudo" on public.configuracoes;
  drop policy if exists "radar_unico" on public.configuracoes;
  create policy "radar_unico" on public.configuracoes for all to anon, authenticated
    using (user_id = '00000000-0000-0000-0000-00000000a1a1'::uuid)
    with check (user_id = '00000000-0000-0000-0000-00000000a1a1'::uuid);
  grant select, insert, update, delete on public.configuracoes to anon, authenticated;
end $$;

select 'leads' as tabela, count(*) from public.leads
union all select 'modelos', count(*) from public.modelos
union all select 'atividades', count(*) from public.atividades
union all select 'configuracoes', count(*) from public.configuracoes;
