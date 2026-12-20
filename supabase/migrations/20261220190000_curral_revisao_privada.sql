create table public.rp_curral_revisoes (
 envio uuid primary key default gen_random_uuid(),
 titular uuid not null references auth.users(id) on delete cascade,
 fazenda text not null, pacote jsonb not null,
 criado timestamptz not null default now()
);
alter table public.rp_curral_revisoes enable row level security;
revoke all on public.rp_curral_revisoes from anon, authenticated, public;
grant select on public.rp_curral_revisoes to authenticated;
create policy "Ler apenas revisoes proprias pendentes" on public.rp_curral_revisoes for select to authenticated using (
 titular=(select auth.uid()) and not exists (select 1 from public.rp_curral_pacotes p where p.titular=(select auth.uid()) and p.envio=rp_curral_revisoes.envio)
);
create index rp_curral_revisoes_titular on public.rp_curral_revisoes(titular);
