-- Quem pode lançar pelo WhatsApp, em qual fazenda e o quê. Cada conta vê e muda só os próprios cadastros.
create table if not exists public.rp_whatsapp_operadores (
 numero text not null check (numero ~ '^55[1-9][0-9]9[6-9][0-9]{7}$'),
 titular uuid not null references auth.users(id) on delete cascade,
 nome text not null check (length(trim(nome)) between 1 and 60),
 fazendas text[] not null check (cardinality(fazendas) between 1 and 50),
 pode text[] not null check (cardinality(pode) >= 1 and pode <@ array['Parto','Morte','Venda','Aborto','Pesagem']),
 dono boolean not null default false,
 ativo boolean not null default true,
 atual text, atual_em timestamptz,
 criado timestamptz not null default now(), alterado timestamptz not null default now()
);
-- O número é único dentro da conta: uma conta não ocupa o número da outra.
alter table public.rp_whatsapp_operadores drop constraint if exists rp_whatsapp_operadores_pkey;
alter table public.rp_whatsapp_operadores add primary key (titular, numero);
drop index if exists public.rp_whatsapp_operadores_titular;
alter table public.rp_whatsapp_operadores alter column titular set default auth.uid();
alter table public.rp_whatsapp_operadores enable row level security;
revoke all on public.rp_whatsapp_operadores from public, anon, authenticated;
grant select, insert(numero,nome,fazendas,pode,ativo), update(nome,fazendas,pode,ativo) on public.rp_whatsapp_operadores to authenticated;
grant select, insert, update on public.rp_whatsapp_operadores to service_role;
create policy ler_meus_operadores on public.rp_whatsapp_operadores for select to authenticated using (titular=(select auth.uid()));
create policy incluir_meus_operadores on public.rp_whatsapp_operadores for insert to authenticated with check (titular=(select auth.uid()) and not dono);
create policy mudar_meus_operadores on public.rp_whatsapp_operadores for update to authenticated using (titular=(select auth.uid()) and not dono) with check (titular=(select auth.uid()) and not dono);
create or replace function public.rp_whatsapp_carimbo() returns trigger language plpgsql set search_path='' as $$ begin new.alterado:=now(); return new; end $$;
revoke all on function public.rp_whatsapp_carimbo() from public, anon, authenticated;
create trigger carimbo before update on public.rp_whatsapp_operadores for each row execute function public.rp_whatsapp_carimbo();
-- Fazendas em que o WhatsApp já grava. O aplicativo só lê; a liberação é feita no servidor.
create table public.rp_whatsapp_fazendas (
 titular uuid not null references auth.users(id) on delete cascade,
 fazenda text not null check (length(trim(fazenda)) between 1 and 180),
 desde timestamptz not null default now(),
 primary key (titular, fazenda)
);
alter table public.rp_whatsapp_fazendas enable row level security;
revoke all on public.rp_whatsapp_fazendas from public, anon, authenticated;
grant select on public.rp_whatsapp_fazendas to authenticated;
grant select on public.rp_whatsapp_fazendas to service_role;
create policy ler_minhas_fazendas_whatsapp on public.rp_whatsapp_fazendas for select to authenticated using (titular=(select auth.uid()));
-- Entradas do WhatsApp: tudo o que chega fica aqui. Só entra no rebanho depois de confirmado por quem mandou ou na Central.
create table public.rp_whatsapp_entradas (
 titular uuid not null references auth.users(id) on delete cascade,
 envio uuid not null,
 numero text not null, nome text not null,
 fazenda text not null check (length(trim(fazenda)) between 1 and 180),
 origem text not null default 'texto' check (origem in ('texto','audio')),
 texto text not null, resumo text not null default '',
 evento text, animais text[] not null default '{}',
 dados jsonb,
 situacao text not null check (situacao in ('aguarda','confirmada','descartada','duvida')),
 confirmou text, vista boolean not null default false,
 criado timestamptz not null default now(), resolvido timestamptz,
 primary key (titular, envio),
 check (situacao <> 'aguarda' or dados is not null)
);
create index rp_whatsapp_entradas_ordem on public.rp_whatsapp_entradas (titular, criado desc);
alter table public.rp_whatsapp_entradas enable row level security;
revoke all on public.rp_whatsapp_entradas from public, anon, authenticated;
grant select, update(vista) on public.rp_whatsapp_entradas to authenticated;
grant select, insert, update on public.rp_whatsapp_entradas to service_role;
create policy ler_minhas_entradas on public.rp_whatsapp_entradas for select to authenticated using (titular=(select auth.uid()));
create policy receber_minhas_entradas on public.rp_whatsapp_entradas for update to authenticated using (titular=(select auth.uid())) with check (titular=(select auth.uid()));
-- Confirmar, descartar e desfazer mexem na entrada e no rebanho de uma vez só.
create function public.rp_whatsapp_resolver_de(p_titular uuid, p_envio uuid, p_acao text, p_por text) returns text
language plpgsql security definer set search_path='' as $$
declare e public.rp_whatsapp_entradas;
begin
 select * into e from public.rp_whatsapp_entradas where titular=p_titular and envio=p_envio for update;
 if not found then return 'ausente'; end if;
 if p_acao='confirmar' and e.situacao='aguarda' then
  insert into public.rp_curral_pacotes(titular,envio,tipo,fazenda,dados) values (e.titular,e.envio,'sessao',e.fazenda,e.dados) on conflict do nothing;
  update public.rp_whatsapp_entradas set situacao='confirmada',confirmou=p_por,resolvido=now(),vista=(p_por='Central') where titular=p_titular and envio=p_envio;
  return 'confirmada';
 elsif p_acao='descartar' and e.situacao in ('aguarda','duvida') then
  update public.rp_whatsapp_entradas set situacao='descartada',confirmou=p_por,resolvido=now() where titular=p_titular and envio=p_envio;
  return 'descartada';
 elsif p_acao='desfazer' and e.situacao='confirmada' then
  delete from public.rp_curral_pacotes where titular=p_titular and envio=p_envio and tipo='sessao' and dados->>'origem'='WhatsApp';
  update public.rp_whatsapp_entradas set situacao='descartada',confirmou=p_por,resolvido=now() where titular=p_titular and envio=p_envio;
  return 'desfeita';
 end if;
 return e.situacao;
end $$;
create function public.rp_whatsapp_resolver(p_envio uuid, p_acao text) returns text
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'sem conta'; end if;
 return public.rp_whatsapp_resolver_de(auth.uid(), p_envio, p_acao, 'Central');
end $$;
revoke all on function public.rp_whatsapp_resolver_de(uuid,uuid,text,text), public.rp_whatsapp_resolver(uuid,text) from public, anon, authenticated;
grant execute on function public.rp_whatsapp_resolver_de(uuid,uuid,text,text) to service_role;
grant execute on function public.rp_whatsapp_resolver(uuid,text) to authenticated;
