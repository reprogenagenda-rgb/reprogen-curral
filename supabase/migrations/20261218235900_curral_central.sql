-- Um pacote por sessão encerrada ou versão de rebanho, sem substituição.
create table public.rp_curral_pacotes (
 titular uuid not null default auth.uid() references auth.users(id) on delete cascade,
 envio uuid not null,
 tipo text not null check (tipo in ('sessao','rebanho')),
 fazenda text not null check(length(trim(fazenda)) between 1 and 180),
 criado timestamptz not null default clock_timestamp(),
 dados jsonb not null,
 primary key(titular,envio),
 constraint pacote_valido check (coalesce(case when tipo='sessao' then
   jsonb_typeof(dados->'records')='array' and dados->>'farm'=fazenda and
   jsonb_typeof(dados->'ops')='array' and length(dados->>'end')>0
 else jsonb_typeof(dados->0)='array' and jsonb_typeof(dados->1)='array'
   and jsonb_array_length(dados->0)=72 and dados#>>'{1,0,0}'=fazenda end,false))
);
create index rp_curral_ordem on public.rp_curral_pacotes (titular,tipo,criado desc);
alter table public.rp_curral_pacotes enable row level security;
revoke all on public.rp_curral_pacotes from public, anon, authenticated;
grant select,insert(envio,tipo,fazenda,dados) on public.rp_curral_pacotes to authenticated;
create policy ler_meus_pacotes on public.rp_curral_pacotes for select to authenticated
using(titular=(select auth.uid()) and (select auth.jwt()->>'email') is not null);
create policy inserir_meus_pacotes on public.rp_curral_pacotes for insert to authenticated
with check(titular=(select auth.uid()) and (select auth.jwt()->>'email') is not null);
