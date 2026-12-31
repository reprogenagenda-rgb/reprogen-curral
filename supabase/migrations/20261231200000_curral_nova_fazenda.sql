-- 1.55 · Nova fazenda criada pelo sistema, e lote do primeiro animal valendo no manejo.
-- Depende da mudança curral_inicio_rebanho_v154, já aplicada na nuvem. Aplicar ANTES de publicar a 1.55.
-- Não altera nem apaga nenhum registro. Para desfazer: drop function public.rp_inicio_criar(text,text,text,text).
create or replace function public.rp_inicio_criar(p_nome text,p_municipio text,p_estado text,p_proprietario text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); f uuid:=gen_random_uuid();
 n text:=upper(btrim(regexp_replace(coalesce(p_nome,''),'\s+',' ','g')));
 m text:=btrim(regexp_replace(coalesce(p_municipio,''),'\s+',' ','g'));
 d text:=btrim(regexp_replace(coalesce(p_proprietario,''),'\s+',' ','g'));
 k text:=rp_inicio_privado.nome(coalesce(p_nome,''));
begin
 if u is null or not exists(select 1 from rp_inicio_privado.gestores where titular=u) then
  return jsonb_build_object('erro','Esta conta não cria fazendas.');
 end if;
 if length(k)<2 or length(n)>80 or n ~ '[[:cntrl:]]' then return jsonb_build_object('erro','Confira o nome da fazenda.'); end if;
 if length(m)<2 or length(m)>80 or length(d)>120 then return jsonb_build_object('erro','Confira o município e o proprietário.'); end if;
 if coalesce(p_estado,'') not in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO') then
  return jsonb_build_object('erro','Escolha o estado.');
 end if;
 -- Dois toques seguidos não criam duas fazendas.
 perform pg_advisory_xact_lock(hashtextextended(u::text||'nova-fazenda',0));
 -- "Fazenda X" e "X" são o mesmo lugar: a palavra Fazenda não diferencia.
 if exists(
  select 1 from (
   select x.nome from rp_inicio_privado.vinculos v join public.reprogen_fazendas x on x.id=v.fazenda where v.titular=u
   union all select p.fazenda from public.rp_curral_pacotes p where p.titular=u
   union all select r.fazenda from public.rp_curral_revisoes r where r.titular=u
  ) z(nome) where regexp_replace(rp_inicio_privado.nome(z.nome),'^fazenda','')=regexp_replace(k,'^fazenda','')
 ) then return jsonb_build_object('erro','Já existe uma fazenda com esse nome nesta conta.'); end if;
 insert into public.reprogen_fazendas(id,codigo,nome,proprietario,municipio,estado,status)
 values(f,p_estado||'-'||upper(replace(f::text,'-','')),n,nullif(d,''),m,p_estado,'ATIVA');
 insert into rp_inicio_privado.vinculos(fazenda,titular) values(f,u);
 return jsonb_build_object('id',f,'nome',n);
end $$;
revoke execute on function public.rp_inicio_criar(text,text,text,text) from public,anon;
grant execute on function public.rp_inicio_criar(text,text,text,text) to authenticated;

-- Igual à da 1.54, com o lote também na coluna Lote Reprodutivo (43), que separa o grupo no manejo, e com o nascimento (11).
-- Os dois campos novos têm valor padrão: o aplicativo 1.54, ainda aberto em algum aparelho, continua funcionando.
drop function public.rp_inicio_primeiro(uuid,text,text,text,text,text,jsonb);
create function public.rp_inicio_primeiro(p_id uuid, p_brinco text, p_sexo text, p_chip text, p_raca text, p_lote text, p_colunas jsonb, p_nascimento text default '', p_estimado boolean default false)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare hoje date:=(now() at time zone 'America/Belem')::date; u uuid:=auth.uid(); e uuid:=gen_random_uuid(); nome_f text; linha text[]:=array_fill(null::text,array[72]);
begin
 select f.nome into nome_f from rp_inicio_privado.vinculos v join public.reprogen_fazendas f on f.id=v.fazenda
 where v.fazenda=p_id and v.titular=u and v.envio is null and f.status='ATIVA' for update of v,f;
 if nome_f is null then raise exception 'Indisponível'; end if;
 if not coalesce(p_colunas='["Propriedade", "Sexo", "SISBOV", "Data Identificação SISBOV", "Identificação Eletrônica", "Data Certificação SISBOV", "Advertência", "Fornecedor", "ID Usual", "Manejo SISBOV", "Data Nascimento", "Data Aquisição", "Data Cadastro", "Tipo", "Raça", "Grau de Sangue", "Pelagem", "Idade (Anos e Meses)", "Idade (Meses)", "Data Desmame", "Peso Desmame", "Localidade Atual", "Localidade Anterior", "Lote Avaliação", "Lote Finalidade", "Lote Genético", "Proprietário", "Nome Pai", "ID Usual Mãe", "RGD Mãe", "Último Inventário", "Data Venda", "Peso Venda", "Data Peso Venda", "Cliente", "Localidade na Venda", "ID Secundário", "RGD", "Nome", "RGN Pai", "RGN Mãe", "Mãe Receptora", "Lote Reprodutivo", "Lote Alimentar", "Lote de Entrada", "Lote Comentário", "Propriedade de Origem (Compra)", "Propriedade de Origem (Movimentação)", "Data Peso Inicial", "Peso Inicial", "Data Último Peso", "Último Peso", "Data Penúltimo Peso", "Penúltimo Peso", "Circunferência Escrotal", "Data Última Vacinação", "Última Vacina", "Data Último Tratamento", "Último Tratamento", "Lote Estação de Monta IA", "Lote de Estação de Monta MC", "Data Última Cobertura", "Resultado 1º DG", "Responsável 1º DG", "Data 1º DG", "Resultado Último DG", "Responsável Último DG", "Data Último DG", "Dias Situação Atual", "Data Último Parto", "Tipo Último Parto", "Situação Cria Último Parto"]'::jsonb and p_brinco ~ '^[A-Z0-9][A-Z0-9 ._-]{0,19}$' and btrim(p_brinco)=p_brinco and p_sexo in ('FÊMEA','MACHO') and (p_chip='' or p_chip ~ '^[0-9]{15}$') and p_chip<>p_brinco and length(p_raca)<=80 and length(p_lote)<=80,false) then raise exception 'Dados inválidos';end if;
 if coalesce(p_nascimento,'')<>'' and not (p_nascimento ~ '^[0-3][0-9]/[01][0-9]/[0-9]{4}$' and to_char(to_date(p_nascimento,'DD/MM/YYYY'),'DD/MM/YYYY')=p_nascimento
  and to_date(p_nascimento,'DD/MM/YYYY') between hoje-interval '41 years' and hoje) then raise exception 'Nascimento inválido'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text||lower(nome_f),0));
 if exists(select 1 from public.rp_curral_pacotes where titular=u and rp_inicio_privado.nome(fazenda)=rp_inicio_privado.nome(nome_f))
 or exists(select 1 from public.rp_curral_revisoes where titular=u and rp_inicio_privado.nome(fazenda)=rp_inicio_privado.nome(nome_f)) then raise exception 'Já existe base ou revisão'; end if;
 linha[1]:=nome_f;linha[2]:=p_sexo;linha[5]:=nullif(p_chip,'');linha[9]:=p_brinco;
 linha[13]:=to_char(now() at time zone 'America/Belem','DD/MM/YYYY');linha[15]:=nullif(p_raca,'');linha[43]:=nullif(p_lote,'');linha[11]:=nullif(p_nascimento,'');if p_nascimento<>'' and p_estimado then linha[46]:='NASCIMENTO ESTIMADO';end if;linha[45]:=nullif(p_lote,'');
 insert into public.rp_curral_pacotes(titular,envio,fazenda,tipo,dados)
 values(u,e,nome_f,'rebanho',jsonb_build_array(p_colunas,jsonb_build_array(to_jsonb(linha))));
 update rp_inicio_privado.vinculos set envio=e where fazenda=p_id and titular=u;
 return e;
end $function$;
revoke execute on function public.rp_inicio_primeiro(uuid,text,text,text,text,text,jsonb,text,boolean) from public,anon;
grant execute on function public.rp_inicio_primeiro(uuid,text,text,text,text,text,jsonb,text,boolean) to authenticated;
