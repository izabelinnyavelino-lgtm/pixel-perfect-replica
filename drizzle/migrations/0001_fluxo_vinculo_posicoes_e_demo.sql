
create table public.config_fluxo (
  id integer primary key default 1 check (id = 1),
  diretoria_sempre boolean not null default false,
  diretoria_em_promocao boolean not null default false,
  updated_at timestamptz not null default now()
);
grant select, update on public.config_fluxo to authenticated;
grant all on public.config_fluxo to service_role;
alter table public.config_fluxo enable row level security;
create policy "fluxo visivel a usuarios liberados" on public.config_fluxo for select to authenticated using ((select public.tem_acesso()));
create policy "fluxo alterado por admin e rh" on public.config_fluxo for update to authenticated
  using ((select public.tem_papel(array['admin','rh']::public.app_role[]))) with check ((select public.tem_papel(array['admin','rh']::public.app_role[])));
insert into public.config_fluxo (id) values (1);

create or replace function public.posicao_livre(_reg uuid, _loja uuid, _cargo uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select p.id from public.posicoes p
  where p.versao_id = public.versao_vigente() and p.status = 'ativa'
    and p.regional_id = _reg and p.loja_id is not distinct from _loja and p.cargo_id = _cargo
    and not exists (select 1 from public.colaboradores c where c.posicao_id = p.id and c.situacao <> 'desligado')
    and not exists (select 1 from public.vagas v where v.posicao_id = p.id and v.status not in ('preenchida','cancelada'))
  order by p.codigo limit 1
$$;

create or replace function public.mov_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_orc int; v_atv int; v_pend int; cfg public.config_fluxo;
begin
  select * into cfg from public.config_fluxo where id = 1;
  new.solicitante_id := auth.uid();
  new.status := 'aguardando_rh';
  new.efetivada_em := null;
  if new.tipo in ('admissao','promocao','transferencia') then
    if new.regional_destino_id is null or new.cargo_destino_id is null then
      raise exception 'Informe a unidade e o cargo de destino.';
    end if;
    v_orc := public.hc_orcado(new.regional_destino_id, new.loja_destino_id, new.cargo_destino_id);
    v_atv := public.hc_ativo(new.regional_destino_id, new.loja_destino_id, new.cargo_destino_id);
    select count(*) into v_pend from public.movimentacoes m
      where m.status in ('aguardando_rh','aguardando_diretoria','aguardando_dp','ajustes_solicitados')
        and m.tipo in ('admissao','promocao','transferencia')
        and m.regional_destino_id = new.regional_destino_id
        and m.loja_destino_id is not distinct from new.loja_destino_id
        and m.cargo_destino_id = new.cargo_destino_id;
    new.excede_orcamento := (v_atv + v_pend + 1) > v_orc;
  else
    new.excede_orcamento := false;
  end if;
  if new.tipo in ('desligamento','promocao','transferencia') and new.colaborador_id is null then
    raise exception 'Selecione o colaborador.';
  end if;
  if new.tipo = 'substituicao' and new.colaborador_substituido_id is null then
    raise exception 'Selecione o colaborador substituído.';
  end if;
  new.requer_diretoria := coalesce(cfg.diretoria_sempre, false)
    or (new.tipo = 'promocao' and coalesce(cfg.diretoria_em_promocao, false))
    or new.excede_orcamento or coalesce(new.destino_posicao, '') = 'extinguir' or new.sobreposicao_ate is not null;
  return new;
end $$;

create function public.vincular_posicoes() returns integer
language plpgsql security definer set search_path = public as $$
declare v_ver uuid := public.versao_referencia(); n integer := 0;
begin
  if auth.uid() is not null and not public.is_gestao() then
    raise exception 'Sem permissão.';
  end if;
  if v_ver is null then return 0; end if;
  update public.colaboradores c set posicao_id = null
  where c.posicao_id is not null and (c.situacao = 'desligado' or not exists (
    select 1 from public.posicoes p where p.id = c.posicao_id and p.versao_id = v_ver and p.status <> 'extinta'
      and p.regional_id = c.regional_id and p.loja_id is not distinct from c.loja_id and p.cargo_id = c.cargo_id));
  with livres as (
    select p.id, p.regional_id, p.loja_id, p.cargo_id,
           row_number() over (partition by p.regional_id, p.loja_id, p.cargo_id order by p.codigo) rn
    from public.posicoes p
    where p.versao_id = v_ver and p.status = 'ativa'
      and not exists (select 1 from public.colaboradores c where c.posicao_id = p.id)
      and not exists (select 1 from public.vagas v where v.posicao_id = p.id and v.status not in ('preenchida','cancelada'))
  ), sem as (
    select c.id, c.regional_id, c.loja_id, c.cargo_id,
           row_number() over (partition by c.regional_id, c.loja_id, c.cargo_id order by c.data_admissao nulls last, c.nome) rn
    from public.colaboradores c
    where c.posicao_id is null and c.situacao in ('ativo','ferias','afastado','desligamento_programado','transferencia_programada')
  )
  update public.colaboradores c set posicao_id = l.id
  from sem s join livres l on l.regional_id = s.regional_id and l.loja_id is not distinct from s.loja_id
    and l.cargo_id = s.cargo_id and l.rn = s.rn
  where c.id = s.id;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.aprovar_orcamento(_versao uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel(array['admin','diretoria']::public.app_role[]) then
    raise exception 'Somente a Diretoria pode aprovar o orçamento.';
  end if;
  if not exists (select 1 from public.orcamento_versoes where id = _versao and status = 'aguardando_aprovacao') then
    raise exception 'A proposta precisa ser validada pelo RH antes da aprovação.';
  end if;
  perform set_config('app.bypass', '1', true);
  update public.orcamento_versoes set status = 'arquivado' where status = 'aprovado' and id <> _versao;
  update public.orcamento_versoes set status = 'aprovado', aprovado_por = auth.uid(), aprovado_em = now() where id = _versao;
  perform set_config('app.bypass', '', true);
  perform public.vincular_posicoes();
end $$;

create or replace function public.carregar_demo() returns void
language plpgsql security definer set search_path = public as $$
declare
  p record; v_ver uuid := public.versao_referencia(); v_emp uuid; k int := 0; mm int; v_sit text; v_lider uuid;
  nomes text[] := array['Ana','Bruno','Carla','Diego','Elaine','Fábio','Gabriela','Hugo','Isabela','João','Karina','Lucas','Marina','Nelson','Olívia','Paulo','Queila','Rafael','Sabrina','Tiago'];
  sobrenomes text[] := array['Almeida','Barbosa','Cardoso','Dantas','Esteves','Farias','Gomes','Holanda','Inácio','Jardim','Lacerda','Macedo','Nogueira','Oliveira','Pinheiro','Queiroz','Rocha','Sampaio','Teixeira','Vasconcelos'];
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Apenas administradores podem carregar a demonstração.'; end if;
  if exists (select 1 from public.colaboradores where demo) then raise exception 'Os colaboradores de demonstração já estão carregados.'; end if;
  if v_ver is null then raise exception 'Cadastre ou importe um orçamento antes de carregar a demonstração.'; end if;
  select id into v_emp from public.empresas order by created_at limit 1;
  select id into v_lider from public.cargos where nome = 'Consultor Líder';

  for p in
    select po.id, po.regional_id, po.loja_id, po.cargo_id, ca.volante
    from public.posicoes po join public.cargos ca on ca.id = po.cargo_id
    where po.versao_id = v_ver and po.status = 'ativa'
      and not exists (select 1 from public.colaboradores c where c.posicao_id = po.id)
    order by po.codigo
  loop
    k := k + 1;
    if k % 9 <> 0 then
      v_sit := case when k % 14 = 0 then 'ferias' when k % 23 = 0 then 'afastado' else 'ativo' end;
      insert into public.colaboradores (matricula, nome, empresa_id, regional_id, loja_id, cargo_id, gestor, data_admissao, situacao, posicao_id, origem, demo, volante)
        values ('DEMO-' || lpad(k::text, 4, '0'), nomes[1 + k % 20] || ' ' || sobrenomes[1 + (k * 7) % 20] || ' (fictício)',
                v_emp, p.regional_id, p.loja_id, p.cargo_id, 'Gestor fictício', current_date - (k * 37 % 1500), v_sit, p.id, 'demo', true,
                p.volante or p.loja_id is null);
    end if;
  end loop;

  -- Três excedentes fictícios para demonstrar o indicador
  insert into public.colaboradores (matricula, nome, empresa_id, regional_id, loja_id, cargo_id, gestor, data_admissao, situacao, origem, demo)
  select 'DEMO-X' || row_number() over (), nomes[row_number() over ()] || ' Excedente (fictício)', v_emp, l.regional_id, l.id, v_lider,
         'Gestor fictício', current_date - 200, 'ativo', 'demo', true
  from (select id, regional_id from public.lojas where ativa order by nome offset 3 limit 3) l
  where v_lider is not null;

  -- Lojas de apoio dos volantes e compartilhados: contados uma única vez na regional
  insert into public.lotacoes (colaborador_id, loja_id)
  select c.id, l.id from public.colaboradores c
  join lateral (select id from public.lojas where regional_id = c.regional_id and ativa order by nome limit 2) l on true
  where c.demo and c.loja_id is null
  on conflict do nothing;

  for mm in 1..5 loop
    insert into public.hc_historico_diario (data, regional_id, loja_id, cargo_id, hc_orcado, hc_ativo, demo)
    select (date_trunc('month', current_date) - (mm || ' month')::interval)::date, o.regional_id, o.loja_id, o.cargo_id, o.n,
           greatest(coalesce((select count(*) from public.colaboradores c where c.demo and c.regional_id = o.regional_id
              and c.loja_id is not distinct from o.loja_id and c.cargo_id = o.cargo_id and c.situacao <> 'desligado'), 0)
              - case when o.n > 3 then mm % 3 else 0 end, 0), true
    from (select regional_id, loja_id, cargo_id, count(*)::int n from public.posicoes where versao_id = v_ver and status <> 'extinta' group by 1,2,3) o;
  end loop;
  perform public.registrar_hc_diario();
end $$;

create or replace function public.remover_demo() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Apenas administradores podem remover a demonstração.'; end if;
  delete from public.movimentacoes where colaborador_id in (select id from public.colaboradores where demo)
     or colaborador_substituido_id in (select id from public.colaboradores where demo);
  delete from public.hc_historico_diario where demo;
  delete from public.alertas where chave like 'semlot:%';
  delete from public.colaboradores where demo;
  perform public.registrar_hc_diario();
  perform public.gerar_alertas();
end $$;

revoke execute on function public.vincular_posicoes() from public, anon;
grant execute on function public.vincular_posicoes() to authenticated, service_role;
