
create type public.app_role as enum ('admin','diretoria','rh','recrutamento','dp','coordenador','gerente');

create sequence public.posicoes_codigo_seq;
create sequence public.vagas_numero_seq;
create sequence public.movimentacoes_numero_seq;

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  created_at timestamptz not null default now()
);
create table public.regionais (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid references public.empresas(id) on delete set null,
  nome text not null unique,
  estado text not null default '',
  coordenador text,
  ativa boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.lojas (
  id uuid primary key default gen_random_uuid(),
  regional_id uuid not null references public.regionais(id) on delete restrict,
  nome text not null,
  codigo text,
  ativa boolean not null default true,
  demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (regional_id, nome)
);
create table public.departamentos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  created_at timestamptz not null default now()
);
create table public.cargos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  volante boolean not null default false,
  ordem integer not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  email text not null default '',
  regional_id uuid references public.regionais(id) on delete set null,
  loja_id uuid references public.lojas(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
create table public.orcamento_versoes (
  id uuid primary key default gen_random_uuid(),
  ano integer not null,
  nome text not null,
  status text not null default 'rascunho' check (status in ('rascunho','aguardando_aprovacao','aprovado','arquivado')),
  vigencia_inicio date not null,
  vigencia_fim date,
  observacao text,
  demo boolean not null default false,
  criado_por uuid,
  validado_por uuid,
  validado_em timestamptz,
  aprovado_por uuid,
  aprovado_em timestamptz,
  created_at timestamptz not null default now()
);
create table public.posicoes (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default ('POS-' || lpad(nextval('public.posicoes_codigo_seq')::text, 5, '0')),
  versao_id uuid not null references public.orcamento_versoes(id) on delete cascade,
  regional_id uuid not null references public.regionais(id) on delete restrict,
  loja_id uuid references public.lojas(id) on delete restrict,
  cargo_id uuid not null references public.cargos(id) on delete restrict,
  departamento_id uuid references public.departamentos(id) on delete set null,
  status text not null default 'ativa' check (status in ('ativa','congelada','extinta')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.colaboradores (
  id uuid primary key default gen_random_uuid(),
  solides_id text unique,
  matricula text unique,
  nome text not null,
  empresa_id uuid references public.empresas(id) on delete set null,
  regional_id uuid references public.regionais(id) on delete set null,
  loja_id uuid references public.lojas(id) on delete set null,
  departamento_id uuid references public.departamentos(id) on delete set null,
  cargo_id uuid references public.cargos(id) on delete set null,
  gestor text,
  data_admissao date,
  tipo_contrato text default 'CLT',
  situacao text not null default 'ativo' check (situacao in ('ativo','ferias','afastado','admissao_programada','desligamento_programado','desligado','transferencia_programada')),
  data_desligamento date,
  posicao_id uuid references public.posicoes(id) on delete set null,
  volante boolean not null default false,
  origem text not null default 'manual' check (origem in ('manual','excel','solides','demo','movimentacao')),
  demo boolean not null default false,
  solides_raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.vinculos (
  id uuid primary key default gen_random_uuid(),
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  tipo_contrato text,
  inicio date not null,
  fim date,
  created_at timestamptz not null default now()
);
create table public.lotacoes (
  id uuid primary key default gen_random_uuid(),
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  loja_id uuid not null references public.lojas(id) on delete cascade,
  tipo text not null default 'apoio' check (tipo in ('apoio')),
  created_at timestamptz not null default now(),
  unique (colaborador_id, loja_id)
);
create table public.vagas (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('VG-' || lpad(nextval('public.vagas_numero_seq')::text, 5, '0')),
  posicao_id uuid references public.posicoes(id) on delete set null,
  ampliacao boolean not null default false,
  regional_id uuid not null references public.regionais(id) on delete restrict,
  loja_id uuid references public.lojas(id) on delete restrict,
  cargo_id uuid not null references public.cargos(id) on delete restrict,
  quantidade integer not null default 1 check (quantidade = 1),
  tipo text not null check (tipo in ('reposicao','aumento_quadro','substituicao','movimentacao_interna','temporaria')),
  motivo text not null,
  gestor_solicitante text not null,
  responsavel_recrutamento text,
  data_abertura date not null default current_date,
  prazo_fechamento date,
  status text not null default 'aguardando_aprovacao' check (status in ('aguardando_aprovacao','aprovada','em_recrutamento','em_selecao','aguardando_documentacao','admissao_programada','preenchida','congelada','cancelada')),
  previsao_admissao date,
  criado_por uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Uma posição só pode estar reservada por uma vaga em aberto.
create unique index vagas_posicao_reservada_uidx on public.vagas (posicao_id)
  where posicao_id is not null and status not in ('preenchida','cancelada');

create table public.cenarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text,
  itens jsonb not null default '[]'::jsonb,
  status text not null default 'rascunho' check (status in ('rascunho','enviado')),
  criado_por uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.movimentacoes (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('MV-' || lpad(nextval('public.movimentacoes_numero_seq')::text, 5, '0')),
  tipo text not null check (tipo in ('admissao','substituicao','desligamento','promocao','transferencia')),
  colaborador_id uuid references public.colaboradores(id) on delete cascade,
  nome_candidato text,
  regional_origem_id uuid references public.regionais(id) on delete restrict,
  loja_origem_id uuid references public.lojas(id) on delete restrict,
  cargo_origem_id uuid references public.cargos(id) on delete restrict,
  regional_destino_id uuid references public.regionais(id) on delete restrict,
  loja_destino_id uuid references public.lojas(id) on delete restrict,
  cargo_destino_id uuid references public.cargos(id) on delete restrict,
  data_prevista date not null,
  status text not null default 'aguardando_rh' check (status in ('aguardando_rh','aguardando_diretoria','aguardando_dp','ajustes_solicitados','efetivada','reprovada','cancelada')),
  destino_posicao text check (destino_posicao in ('repor','congelar','extinguir')),
  colaborador_substituido_id uuid references public.colaboradores(id) on delete set null,
  sobreposicao_ate date,
  excede_orcamento boolean not null default false,
  requer_diretoria boolean not null default false,
  justificativa text,
  vaga_id uuid references public.vagas(id) on delete set null,
  cenario_id uuid references public.cenarios(id) on delete set null,
  solicitante_id uuid not null,
  efetivada_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.aprovacoes (
  id uuid primary key default gen_random_uuid(),
  movimentacao_id uuid not null references public.movimentacoes(id) on delete cascade,
  etapa text not null,
  acao text not null,
  justificativa text,
  usuario_id uuid not null,
  usuario_nome text,
  created_at timestamptz not null default now()
);
create table public.hc_historico_diario (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  regional_id uuid not null references public.regionais(id) on delete cascade,
  loja_id uuid references public.lojas(id) on delete cascade,
  cargo_id uuid not null references public.cargos(id) on delete cascade,
  hc_orcado integer not null default 0,
  hc_ativo integer not null default 0,
  demo boolean not null default false
);
create table public.alertas (
  id uuid primary key default gen_random_uuid(),
  chave text not null unique,
  tipo text not null,
  titulo text not null,
  descricao text,
  prioridade text not null default 'media' check (prioridade in ('alta','media','baixa')),
  responsavel text not null default 'Gerência de RH',
  regional_id uuid references public.regionais(id) on delete cascade,
  loja_id uuid references public.lojas(id) on delete cascade,
  status text not null default 'aberto' check (status in ('aberto','resolvido')),
  automatico boolean not null default true,
  created_at timestamptz not null default now(),
  resolvido_em timestamptz,
  resolvido_por uuid
);
create table public.logs_integracao (
  id uuid primary key default gen_random_uuid(),
  origem text not null default 'manual' check (origem in ('manual','automatica','excel','teste')),
  status text not null default 'em_andamento' check (status in ('em_andamento','sucesso','parcial','erro')),
  iniciado_em timestamptz not null default now(),
  finalizado_em timestamptz,
  lidos integer not null default 0,
  inseridos integer not null default 0,
  atualizados integer not null default 0,
  divergencias integer not null default 0,
  mensagem text,
  usuario_id uuid
);
create table public.integracao_config (
  id integer primary key default 1 check (id = 1),
  ativa boolean not null default false,
  ultima_sincronizacao timestamptz,
  ultimo_status text,
  updated_at timestamptz not null default now()
);
create table public.mapeamentos_solides (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('cargo','loja','departamento')),
  valor_solides text not null,
  cargo_id uuid references public.cargos(id) on delete cascade,
  loja_id uuid references public.lojas(id) on delete cascade,
  departamento_id uuid references public.departamentos(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (tipo, valor_solides)
);
create table public.logs_auditoria (
  id bigint generated always as identity primary key,
  tabela text not null,
  registro_id text,
  acao text not null,
  usuario_id uuid,
  antes jsonb,
  depois jsonb,
  created_at timestamptz not null default now()
);

-- Índices
create index lojas_regional_idx on public.lojas (regional_id);
create index profiles_regional_idx on public.profiles (regional_id);
create index profiles_loja_idx on public.profiles (loja_id);
create index posicoes_versao_idx on public.posicoes (versao_id, regional_id, loja_id, cargo_id);
create index posicoes_loja_idx on public.posicoes (loja_id);
create index posicoes_cargo_idx on public.posicoes (cargo_id);
create index colaboradores_unidade_idx on public.colaboradores (regional_id, loja_id, cargo_id);
create index colaboradores_loja_idx on public.colaboradores (loja_id);
create index colaboradores_cargo_idx on public.colaboradores (cargo_id);
create index colaboradores_posicao_idx on public.colaboradores (posicao_id);
create index vinculos_colab_idx on public.vinculos (colaborador_id);
create index lotacoes_loja_idx on public.lotacoes (loja_id);
create index vagas_loja_idx on public.vagas (loja_id);
create index vagas_regional_idx on public.vagas (regional_id);
create index vagas_cargo_idx on public.vagas (cargo_id);
create index mov_colab_idx on public.movimentacoes (colaborador_id);
create index mov_origem_idx on public.movimentacoes (loja_origem_id);
create index mov_destino_idx on public.movimentacoes (loja_destino_id);
create index mov_status_idx on public.movimentacoes (status);
create index mov_solicitante_idx on public.movimentacoes (solicitante_id);
create index aprovacoes_mov_idx on public.aprovacoes (movimentacao_id, created_at);
create index hist_data_idx on public.hc_historico_diario (data, regional_id, loja_id);
create index alertas_status_idx on public.alertas (status, created_at desc);
create index alertas_loja_idx on public.alertas (loja_id);
create index cenarios_autor_idx on public.cenarios (criado_por);
create index logs_integracao_data_idx on public.logs_integracao (iniciado_em desc);
create index logs_auditoria_data_idx on public.logs_auditoria (created_at desc);

-- Permissões de acesso à API
grant select, insert, update, delete on
  public.empresas, public.regionais, public.lojas, public.departamentos, public.cargos, public.profiles,
  public.user_roles, public.orcamento_versoes, public.posicoes, public.colaboradores, public.vinculos,
  public.lotacoes, public.vagas, public.cenarios, public.movimentacoes, public.aprovacoes,
  public.hc_historico_diario, public.alertas, public.logs_integracao, public.integracao_config,
  public.mapeamentos_solides, public.logs_auditoria
to authenticated;
grant all on
  public.empresas, public.regionais, public.lojas, public.departamentos, public.cargos, public.profiles,
  public.user_roles, public.orcamento_versoes, public.posicoes, public.colaboradores, public.vinculos,
  public.lotacoes, public.vagas, public.cenarios, public.movimentacoes, public.aprovacoes,
  public.hc_historico_diario, public.alertas, public.logs_integracao, public.integracao_config,
  public.mapeamentos_solides, public.logs_auditoria
to service_role;
grant usage, select on sequence public.posicoes_codigo_seq, public.vagas_numero_seq, public.movimentacoes_numero_seq to authenticated, service_role;

-- Funções de acesso
create function public.has_role(_user_id uuid, _role public.app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create function public.tem_papel(_roles public.app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = any(_roles))
$$;
create function public.tem_acesso() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid())
$$;
create function public.is_gestao() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid()
    and role in ('admin','diretoria','rh','recrutamento','dp'))
$$;
create function public.minha_regional() returns uuid
language sql stable security definer set search_path = public as $$
  select p.regional_id from public.profiles p
  where p.id = auth.uid() and public.has_role(auth.uid(), 'coordenador')
$$;
create function public.minhas_lojas() returns setof uuid
language sql stable security definer set search_path = public as $$
  select l.id from public.lojas l where public.is_gestao()
  union
  select l.id from public.lojas l join public.profiles p on p.id = auth.uid()
    where public.has_role(auth.uid(), 'coordenador') and l.regional_id = p.regional_id
  union
  select p.loja_id from public.profiles p
    where p.id = auth.uid() and public.has_role(auth.uid(), 'gerente') and p.loja_id is not null
$$;
create function public.versao_vigente() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.orcamento_versoes
  where status = 'aprovado' and vigencia_inicio <= current_date
    and (vigencia_fim is null or vigencia_fim >= current_date)
  order by aprovado_em desc nulls last limit 1
$$;
create function public.versao_referencia() returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce(public.versao_vigente(),
    (select id from public.orcamento_versoes where status <> 'arquivado' order by created_at desc limit 1))
$$;
create function public.hc_orcado(_reg uuid, _loja uuid, _cargo uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.posicoes
  where versao_id = public.versao_vigente() and status in ('ativa','congelada')
    and regional_id = _reg and loja_id is not distinct from _loja and cargo_id = _cargo
$$;
create function public.hc_ativo(_reg uuid, _loja uuid, _cargo uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.colaboradores
  where situacao in ('ativo','ferias','afastado','desligamento_programado','transferencia_programada')
    and regional_id = _reg and loja_id is not distinct from _loja and cargo_id = _cargo
$$;
create function public.posicao_livre(_reg uuid, _loja uuid, _cargo uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select p.id from public.posicoes p
  where p.versao_id = public.versao_vigente() and p.status = 'ativa'
    and p.regional_id = _reg and p.loja_id is not distinct from _loja and p.cargo_id = _cargo
    and not exists (select 1 from public.colaboradores c where c.posicao_id = p.id and c.situacao <> 'desligado')
  order by p.codigo limit 1
$$;

-- Cadastro automático do perfil; o primeiro usuário vira Administrador
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nome, email)
  values (new.id,
    coalesce(new.raw_user_meta_data->>'nome', new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email,''), '@', 1)),
    coalesce(new.email, ''))
  on conflict (id) do nothing;
  if not exists (select 1 from public.user_roles) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auditoria
create function public.audit_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.logs_auditoria (tabela, registro_id, acao, usuario_id, depois)
    values (tg_table_name, to_jsonb(new)->>'id', tg_op, auth.uid(), to_jsonb(new) - 'solides_raw');
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.logs_auditoria (tabela, registro_id, acao, usuario_id, antes, depois)
    values (tg_table_name, to_jsonb(new)->>'id', tg_op, auth.uid(), to_jsonb(old) - 'solides_raw', to_jsonb(new) - 'solides_raw');
    return new;
  else
    insert into public.logs_auditoria (tabela, registro_id, acao, usuario_id, antes)
    values (tg_table_name, to_jsonb(old)->>'id', tg_op, auth.uid(), to_jsonb(old) - 'solides_raw');
    return old;
  end if;
end $$;
create trigger audit_colaboradores after insert or update or delete on public.colaboradores for each row execute function public.audit_trg();
create trigger audit_posicoes after insert or update or delete on public.posicoes for each row execute function public.audit_trg();
create trigger audit_versoes after insert or update or delete on public.orcamento_versoes for each row execute function public.audit_trg();
create trigger audit_vagas after insert or update or delete on public.vagas for each row execute function public.audit_trg();
create trigger audit_mov after insert or update or delete on public.movimentacoes for each row execute function public.audit_trg();
create trigger audit_roles after insert or update or delete on public.user_roles for each row execute function public.audit_trg();
create trigger audit_profiles after update on public.profiles for each row execute function public.audit_trg();

-- Proteção do orçamento: status só muda pelas funções de validação e aprovação
create function public.versao_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('app.bypass', true), '') = '1' then
    return coalesce(new, old);
  end if;
  if tg_op = 'INSERT' then
    new.status := 'rascunho';
    new.criado_por := auth.uid();
    new.validado_por := null; new.validado_em := null; new.aprovado_por := null; new.aprovado_em := null;
    return new;
  elsif tg_op = 'UPDATE' then
    if new.status is distinct from old.status or new.aprovado_por is distinct from old.aprovado_por
       or new.aprovado_em is distinct from old.aprovado_em or new.validado_por is distinct from old.validado_por
       or new.validado_em is distinct from old.validado_em then
      raise exception 'A situação do orçamento só pode ser alterada pelo fluxo de validação e aprovação.';
    end if;
    if old.status in ('aprovado','arquivado') and (new.ano is distinct from old.ano or new.vigencia_inicio is distinct from old.vigencia_inicio) then
      raise exception 'Orçamento aprovado não pode ser alterado. Crie uma nova versão.';
    end if;
    return new;
  else
    if old.status in ('aprovado','arquivado') then
      raise exception 'Orçamento aprovado não pode ser excluído.';
    end if;
    return old;
  end if;
end $$;
create trigger versao_guard_trg before insert or update or delete on public.orcamento_versoes
  for each row execute function public.versao_guard();

create function public.posicao_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
  if coalesce(current_setting('app.bypass', true), '') = '1' then
    return coalesce(new, old);
  end if;
  select status into v_status from public.orcamento_versoes
    where id = (case when tg_op = 'DELETE' then old.versao_id else new.versao_id end);
  if v_status is null then
    return coalesce(new, old);
  end if;
  if v_status = 'arquivado' then
    raise exception 'Versão arquivada não pode ser alterada.';
  end if;
  if v_status in ('aprovado','aguardando_aprovacao') then
    if tg_op in ('INSERT','DELETE') then
      raise exception 'Este orçamento já foi validado. Para incluir ou excluir posições, crie uma nova versão.';
    end if;
    if new.versao_id is distinct from old.versao_id or new.regional_id is distinct from old.regional_id
       or new.loja_id is distinct from old.loja_id or new.cargo_id is distinct from old.cargo_id
       or new.codigo is distinct from old.codigo or new.status = 'extinta' then
      raise exception 'Este orçamento já foi validado. Nele só é possível congelar ou descongelar posições.';
    end if;
  end if;
  if tg_op = 'UPDATE' then new.updated_at := now(); end if;
  return coalesce(new, old);
end $$;
create trigger posicao_guard_trg before insert or update or delete on public.posicoes
  for each row execute function public.posicao_guard();

create function public.validar_orcamento(_versao uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel(array['admin','rh']::public.app_role[]) then
    raise exception 'Somente a Gerência de RH pode validar o orçamento.';
  end if;
  perform set_config('app.bypass', '1', true);
  update public.orcamento_versoes set status = 'aguardando_aprovacao', validado_por = auth.uid(), validado_em = now()
    where id = _versao and status = 'rascunho';
  if not found then raise exception 'Somente propostas em rascunho podem ser validadas.'; end if;
  perform set_config('app.bypass', '', true);
end $$;

create function public.devolver_orcamento(_versao uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel(array['admin','rh','diretoria']::public.app_role[]) then
    raise exception 'Sem permissão.';
  end if;
  perform set_config('app.bypass', '1', true);
  update public.orcamento_versoes set status = 'rascunho', validado_por = null, validado_em = null
    where id = _versao and status = 'aguardando_aprovacao';
  if not found then raise exception 'Somente propostas aguardando aprovação podem voltar para rascunho.'; end if;
  perform set_config('app.bypass', '', true);
end $$;

create function public.aprovar_orcamento(_versao uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel(array['admin','diretoria']::public.app_role[]) then
    raise exception 'Somente a Diretoria pode aprovar o orçamento.';
  end if;
  perform set_config('app.bypass', '1', true);
  if not exists (select 1 from public.orcamento_versoes where id = _versao and status = 'aguardando_aprovacao') then
    perform set_config('app.bypass', '', true);
    raise exception 'A proposta precisa ser validada pelo RH antes da aprovação.';
  end if;
  update public.orcamento_versoes set status = 'arquivado' where status = 'aprovado' and id <> _versao;
  update public.orcamento_versoes set status = 'aprovado', aprovado_por = auth.uid(), aprovado_em = now() where id = _versao;
  update public.colaboradores set posicao_id = null
    where posicao_id is not null and posicao_id not in (select id from public.posicoes where versao_id = _versao);
  perform set_config('app.bypass', '', true);
end $$;

create function public.duplicar_orcamento(_versao uuid, _nome text, _ano integer, _inicio date, _fim date) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.tem_papel(array['admin','rh']::public.app_role[]) then
    raise exception 'Somente a Gerência de RH pode criar versões de orçamento.';
  end if;
  insert into public.orcamento_versoes (ano, nome, vigencia_inicio, vigencia_fim)
    values (_ano, _nome, _inicio, _fim) returning id into v_id;
  insert into public.posicoes (versao_id, regional_id, loja_id, cargo_id, departamento_id, status)
    select v_id, regional_id, loja_id, cargo_id, departamento_id, status
    from public.posicoes where versao_id = _versao and status <> 'extinta';
  return v_id;
end $$;

-- Movimentações
create function public.mov_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_orc int; v_atv int; v_pend int;
begin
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
  new.requer_diretoria := new.excede_orcamento or coalesce(new.destino_posicao, '') = 'extinguir' or new.sobreposicao_ate is not null;
  return new;
end $$;
create trigger mov_before_insert_trg before insert on public.movimentacoes
  for each row execute function public.mov_before_insert();

create function public.efetivar_movimentacao_interna(_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m public.movimentacoes; c public.colaboradores; v_pos uuid; v_new uuid; v_vol boolean;
begin
  select * into m from public.movimentacoes where id = _id;
  if m.tipo in ('admissao','substituicao') then
    if coalesce(trim(m.nome_candidato), '') = '' then
      raise exception 'Informe o nome da pessoa admitida antes da confirmação cadastral.';
    end if;
    if m.tipo = 'substituicao' and m.sobreposicao_ate is null and exists (
      select 1 from public.colaboradores where id = m.colaborador_substituido_id and situacao <> 'desligado') then
      raise exception 'O colaborador substituído ainda possui vínculo ativo. Efetive o desligamento ou defina um prazo de sobreposição.';
    end if;
    select posicao_id into v_pos from public.vagas where id = m.vaga_id;
    if v_pos is null then
      v_pos := public.posicao_livre(m.regional_destino_id, m.loja_destino_id, m.cargo_destino_id);
    end if;
    select volante into v_vol from public.cargos where id = m.cargo_destino_id;
    insert into public.colaboradores (nome, empresa_id, regional_id, loja_id, cargo_id, data_admissao, situacao, posicao_id, origem, volante)
      values (trim(m.nome_candidato), (select id from public.empresas order by created_at limit 1), m.regional_destino_id,
              m.loja_destino_id, m.cargo_destino_id, m.data_prevista, 'ativo', v_pos, 'movimentacao', coalesce(v_vol, false))
      returning id into v_new;
    insert into public.vinculos (colaborador_id, tipo_contrato, inicio) values (v_new, 'CLT', m.data_prevista);
    update public.movimentacoes set colaborador_id = v_new where id = m.id;
    if m.vaga_id is not null then
      update public.vagas set status = 'preenchida', updated_at = now() where id = m.vaga_id;
    end if;
  elsif m.tipo = 'desligamento' then
    select * into c from public.colaboradores where id = m.colaborador_id for update;
    if c.situacao = 'desligado' then raise exception 'Este colaborador já está desligado.'; end if;
    update public.colaboradores set situacao = 'desligado', data_desligamento = m.data_prevista, posicao_id = null, updated_at = now() where id = c.id;
    update public.vinculos set fim = m.data_prevista where colaborador_id = c.id and fim is null;
    if m.destino_posicao in ('congelar','extinguir') then
      v_pos := c.posicao_id;
      if v_pos is null or not exists (select 1 from public.posicoes where id = v_pos and versao_id = public.versao_vigente()) then
        v_pos := public.posicao_livre(c.regional_id, c.loja_id, c.cargo_id);
      end if;
      if v_pos is not null then
        perform set_config('app.bypass', '1', true);
        update public.posicoes set status = case when m.destino_posicao = 'congelar' then 'congelada' else 'extinta' end, updated_at = now() where id = v_pos;
        perform set_config('app.bypass', '', true);
      end if;
    end if;
  elsif m.tipo in ('promocao','transferencia') then
    select * into c from public.colaboradores where id = m.colaborador_id for update;
    if c.situacao = 'desligado' then raise exception 'Este colaborador está desligado.'; end if;
    select volante into v_vol from public.cargos where id = coalesce(m.cargo_destino_id, c.cargo_id);
    update public.colaboradores set posicao_id = null where id = c.id;
    update public.colaboradores set
      cargo_id = coalesce(m.cargo_destino_id, c.cargo_id),
      regional_id = m.regional_destino_id,
      loja_id = m.loja_destino_id,
      volante = coalesce(v_vol, false),
      posicao_id = public.posicao_livre(m.regional_destino_id, m.loja_destino_id, coalesce(m.cargo_destino_id, c.cargo_id)),
      updated_at = now()
    where id = c.id;
  end if;
end $$;

create function public.decidir_movimentacao(_id uuid, _acao text, _justificativa text default null) returns text
language plpgsql security definer set search_path = public as $$
declare m public.movimentacoes; v_uid uuid := auth.uid(); v_novo text; v_nome text;
begin
  if v_uid is null then raise exception 'Faça login para continuar.'; end if;
  select * into m from public.movimentacoes where id = _id for update;
  if not found then raise exception 'Movimentação não encontrada.'; end if;
  if m.status in ('efetivada','reprovada','cancelada') then raise exception 'Esta movimentação já foi encerrada.'; end if;

  if _acao = 'cancelar' then
    if m.solicitante_id <> v_uid and not public.tem_papel(array['admin','rh']::public.app_role[]) then
      raise exception 'Sem permissão para cancelar esta solicitação.';
    end if;
    v_novo := 'cancelada';
  elsif _acao = 'reenviar' then
    if m.status <> 'ajustes_solicitados' or m.solicitante_id <> v_uid then
      raise exception 'Somente o solicitante pode reenviar após o pedido de ajustes.';
    end if;
    v_novo := 'aguardando_rh';
  elsif _acao in ('aprovar','reprovar','solicitar_ajustes') then
    if m.solicitante_id = v_uid then
      raise exception 'Você não pode decidir sobre a própria solicitação.';
    end if;
    if m.status = 'aguardando_rh' then
      if not public.tem_papel(array['admin','rh']::public.app_role[]) then raise exception 'Esta etapa cabe à Gerência de RH.'; end if;
    elsif m.status = 'aguardando_diretoria' then
      if not public.tem_papel(array['admin','diretoria']::public.app_role[]) then raise exception 'Esta etapa cabe à Diretoria.'; end if;
    elsif m.status = 'aguardando_dp' then
      if not public.tem_papel(array['admin','dp']::public.app_role[]) then raise exception 'Esta etapa cabe ao Departamento Pessoal.'; end if;
    else
      raise exception 'Aguardando ajustes do solicitante.';
    end if;
    if _acao in ('reprovar','solicitar_ajustes') and coalesce(trim(_justificativa), '') = '' then
      raise exception 'Informe a justificativa.';
    end if;
    if _acao = 'reprovar' then
      v_novo := 'reprovada';
    elsif _acao = 'solicitar_ajustes' then
      v_novo := 'ajustes_solicitados';
    elsif m.status = 'aguardando_rh' then
      v_novo := case when m.requer_diretoria then 'aguardando_diretoria' else 'aguardando_dp' end;
    elsif m.status = 'aguardando_diretoria' then
      v_novo := 'aguardando_dp';
    else
      perform public.efetivar_movimentacao_interna(m.id);
      v_novo := 'efetivada';
    end if;
  else
    raise exception 'Ação inválida.';
  end if;

  update public.movimentacoes set status = v_novo,
    efetivada_em = case when v_novo = 'efetivada' then now() else null end, updated_at = now()
  where id = _id;
  select nome into v_nome from public.profiles where id = v_uid;
  insert into public.aprovacoes (movimentacao_id, etapa, acao, justificativa, usuario_id, usuario_nome)
    values (_id, m.status, _acao, nullif(trim(coalesce(_justificativa, '')), ''), v_uid, v_nome);
  return v_novo;
end $$;

create function public.definir_admitido(_id uuid, _nome text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel(array['admin','rh','recrutamento','dp']::public.app_role[]) then
    raise exception 'Sem permissão.';
  end if;
  update public.movimentacoes set nome_candidato = trim(_nome), updated_at = now()
    where id = _id and tipo in ('admissao','substituicao') and status not in ('efetivada','reprovada','cancelada');
  if not found then raise exception 'Movimentação não encontrada ou já encerrada.'; end if;
end $$;

-- Histórico diário
create function public.registrar_hc_diario() returns void
language plpgsql security definer set search_path = public as $$
declare z uuid := '00000000-0000-0000-0000-000000000000';
begin
  if auth.uid() is not null and not public.is_gestao() then
    raise exception 'Sem permissão.';
  end if;
  delete from public.hc_historico_diario where data = current_date;
  insert into public.hc_historico_diario (data, regional_id, loja_id, cargo_id, hc_orcado, hc_ativo)
  select current_date, coalesce(o.regional_id, a.regional_id), nullif(coalesce(o.lk, a.lk), z),
         coalesce(o.cargo_id, a.cargo_id), coalesce(o.n, 0), coalesce(a.n, 0)
  from (select regional_id, coalesce(loja_id, z) lk, cargo_id, count(*)::int n from public.posicoes
        where versao_id = public.versao_referencia() and status in ('ativa','congelada') group by 1,2,3) o
  full join (select regional_id, coalesce(loja_id, z) lk, cargo_id, count(*)::int n from public.colaboradores
        where situacao in ('ativo','ferias','afastado','desligamento_programado','transferencia_programada')
          and regional_id is not null and cargo_id is not null group by 1,2,3) a
    on o.regional_id = a.regional_id and o.lk = a.lk and o.cargo_id = a.cargo_id;
end $$;

-- Central de alertas
create function public.gerar_alertas() returns integer
language plpgsql security definer set search_path = public as $$
declare z uuid := '00000000-0000-0000-0000-000000000000'; v_ver uuid := public.versao_vigente(); v_n integer;
begin
  if auth.uid() is not null and not public.is_gestao() then
    raise exception 'Sem permissão.';
  end if;
  create temp table tmp_alertas (chave text, tipo text, titulo text, descricao text, prioridade text, responsavel text, regional_id uuid, loja_id uuid) on commit drop;

  if v_ver is not null then
    create temp table tmp_hc on commit drop as
    select coalesce(o.regional_id, a.regional_id) regional_id, nullif(coalesce(o.lk, a.lk), z) loja_id,
           coalesce(o.cargo_id, a.cargo_id) cargo_id, coalesce(o.n, 0) orcado, coalesce(o.cong, 0) congeladas, coalesce(a.n, 0) ativo
    from (select regional_id, coalesce(loja_id, z) lk, cargo_id, count(*)::int n, count(*) filter (where status = 'congelada')::int cong
          from public.posicoes where versao_id = v_ver and status in ('ativa','congelada') group by 1,2,3) o
    full join (select regional_id, coalesce(loja_id, z) lk, cargo_id, count(*)::int n from public.colaboradores
          where situacao in ('ativo','ferias','afastado','desligamento_programado','transferencia_programada')
            and regional_id is not null and cargo_id is not null group by 1,2,3) a
      on o.regional_id = a.regional_id and o.lk = a.lk and o.cargo_id = a.cargo_id;

    insert into tmp_alertas
    select 'deficit:' || h.regional_id || ':' || coalesce(h.loja_id::text, 'vol'), 'deficit_loja',
           'Déficit de colaboradores – ' || coalesce(l.nome, 'Volantes ' || r.nome),
           sum(greatest(h.orcado - h.ativo, 0)) || ' posição(ões) orçada(s) sem ocupante.',
           case when sum(greatest(h.orcado - h.ativo, 0)) >= 3 then 'alta' else 'media' end,
           'Gerência de RH', h.regional_id, h.loja_id
    from tmp_hc h join public.regionais r on r.id = h.regional_id left join public.lojas l on l.id = h.loja_id
    group by h.regional_id, h.loja_id, l.nome, r.nome having sum(greatest(h.orcado - h.ativo, 0)) > 0;

    insert into tmp_alertas
    select 'excedente:' || h.regional_id || ':' || coalesce(h.loja_id::text, 'vol'), 'excedente_loja',
           'Excedente de colaboradores – ' || coalesce(l.nome, 'Volantes ' || r.nome),
           sum(greatest(h.ativo - h.orcado, 0)) || ' colaborador(es) acima do orçamento aprovado.',
           'alta', 'Gerência de RH', h.regional_id, h.loja_id
    from tmp_hc h join public.regionais r on r.id = h.regional_id left join public.lojas l on l.id = h.loja_id
    group by h.regional_id, h.loja_id, l.nome, r.nome having sum(greatest(h.ativo - h.orcado, 0)) > 0;

    insert into tmp_alertas
    select 'semcob:' || h.regional_id || ':' || coalesce(h.loja_id::text, 'vol') || ':' || h.cargo_id, 'cargo_sem_cobertura',
           'Cargo sem cobertura – ' || c.nome || ' em ' || coalesce(l.nome, 'Volantes ' || r.nome),
           h.orcado || ' posição(ões) orçada(s) e nenhum colaborador ativo.', 'alta', 'Gerência de RH', h.regional_id, h.loja_id
    from tmp_hc h join public.cargos c on c.id = h.cargo_id join public.regionais r on r.id = h.regional_id
      left join public.lojas l on l.id = h.loja_id
    where h.orcado > 0 and h.ativo = 0;

    insert into tmp_alertas
    select 'semprocesso:' || h.regional_id || ':' || coalesce(h.loja_id::text, 'vol') || ':' || h.cargo_id, 'posicao_sem_processo',
           'Posição sem processo seletivo – ' || c.nome || ' em ' || coalesce(l.nome, 'Volantes ' || r.nome),
           (h.orcado - h.ativo - h.congeladas - coalesce(v.n, 0)) || ' vaga(s) livre(s) sem recrutamento aberto.',
           'media', 'Recrutamento e Seleção', h.regional_id, h.loja_id
    from tmp_hc h join public.cargos c on c.id = h.cargo_id join public.regionais r on r.id = h.regional_id
      left join public.lojas l on l.id = h.loja_id
      left join (select regional_id, coalesce(loja_id, z) lk, cargo_id, count(*)::int n from public.vagas
                 where status not in ('preenchida','cancelada') group by 1,2,3) v
        on v.regional_id = h.regional_id and v.lk = coalesce(h.loja_id, z) and v.cargo_id = h.cargo_id
    where h.orcado - h.ativo - h.congeladas - coalesce(v.n, 0) > 0;
  end if;

  insert into tmp_alertas
  select 'vagaprazo:' || v.id, 'vaga_atrasada', 'Vaga acima do prazo – ' || v.numero,
         c.nome || ' em ' || coalesce(l.nome, 'Volantes ' || r.nome) || ', prazo encerrado em ' || to_char(v.prazo_fechamento, 'DD/MM/YYYY') || '.',
         'alta', 'Recrutamento e Seleção', v.regional_id, v.loja_id
  from public.vagas v join public.cargos c on c.id = v.cargo_id join public.regionais r on r.id = v.regional_id
    left join public.lojas l on l.id = v.loja_id
  where v.status not in ('preenchida','cancelada','congelada') and v.prazo_fechamento < current_date;

  insert into tmp_alertas
  select case when m.tipo = 'admissao' then 'admexc:' else 'promosem:' end || m.id,
         case when m.tipo = 'admissao' then 'admissao_acima_orcamento' else 'promocao_sem_posicao' end,
         case when m.tipo = 'admissao' then 'Admissão acima do orçamento – ' else 'Promoção sem posição disponível – ' end || m.numero,
         c.nome || ' em ' || coalesce(l.nome, 'Volantes ' || r.nome) || '. Requer aprovação de aumento de quadro.',
         'alta', 'Diretoria', m.regional_destino_id, m.loja_destino_id
  from public.movimentacoes m join public.cargos c on c.id = m.cargo_destino_id
    join public.regionais r on r.id = m.regional_destino_id left join public.lojas l on l.id = m.loja_destino_id
  where m.tipo in ('admissao','promocao') and m.excede_orcamento
    and m.status in ('aguardando_rh','aguardando_diretoria','aguardando_dp','ajustes_solicitados');

  insert into tmp_alertas
  select 'deslsem:' || m.id, 'desligamento_sem_reposicao', 'Desligamento próximo sem reposição definida – ' || m.numero,
         co.nome || ', previsto para ' || to_char(m.data_prevista, 'DD/MM/YYYY') || '.',
         'media', 'Gerência de RH', m.regional_origem_id, m.loja_origem_id
  from public.movimentacoes m join public.colaboradores co on co.id = m.colaborador_id
  where m.tipo = 'desligamento' and m.destino_posicao is null and m.data_prevista <= current_date + 30
    and m.status in ('aguardando_rh','aguardando_diretoria','aguardando_dp','ajustes_solicitados');

  insert into tmp_alertas
  select 'semlot:' || co.id, 'colaborador_sem_vinculo', 'Colaborador sem loja ou cargo – ' || co.nome,
         'Complete o cadastro para que ele seja contado na unidade correta.', 'media', 'Departamento Pessoal', co.regional_id, co.loja_id
  from public.colaboradores co
  where co.situacao <> 'desligado' and (co.cargo_id is null or co.regional_id is null or (co.loja_id is null and not co.volante));

  insert into public.alertas (chave, tipo, titulo, descricao, prioridade, responsavel, regional_id, loja_id)
  select chave, tipo, titulo, descricao, prioridade, responsavel, regional_id, loja_id from tmp_alertas
  on conflict (chave) do update set titulo = excluded.titulo, descricao = excluded.descricao,
    prioridade = excluded.prioridade, status = 'aberto', resolvido_em = null, resolvido_por = null,
    created_at = case when public.alertas.status = 'resolvido' then now() else public.alertas.created_at end;

  update public.alertas set status = 'resolvido', resolvido_em = now()
  where automatico and status = 'aberto'
    and tipo in ('deficit_loja','excedente_loja','cargo_sem_cobertura','posicao_sem_processo','vaga_atrasada',
                 'admissao_acima_orcamento','promocao_sem_posicao','desligamento_sem_reposicao','colaborador_sem_vinculo')
    and chave not in (select chave from tmp_alertas);

  select count(*) into v_n from tmp_alertas;
  drop table if exists tmp_hc;
  drop table tmp_alertas;
  return v_n;
end $$;

-- Dados de demonstração (fictícios e identificados)
create function public.carregar_demo() returns void
language plpgsql security definer set search_path = public as $$
declare
  r record; v_ver uuid; v_emp uuid; v_loja uuid; v_pos uuid; v_cargo uuid; v_col uuid; v_qtd int; v_rest int; i int; j int; k int := 0; mm int;
  v_sit text; v_l1 uuid; v_l2 uuid;
  c_ger uuid; c_lider uuid; c_caixa uuid; c_sup uuid; c_cons uuid; c_volg uuid; c_volc uuid;
  nomes text[] := array['Ana','Bruno','Carla','Diego','Elaine','Fábio','Gabriela','Hugo','Isabela','João','Karina','Lucas','Marina','Nelson','Olívia','Paulo','Queila','Rafael','Sabrina','Tiago'];
  sobrenomes text[] := array['Almeida','Barbosa','Cardoso','Dantas','Esteves','Farias','Gomes','Holanda','Inácio','Jardim','Lacerda','Macedo','Nogueira','Oliveira','Pinheiro','Queiroz','Rocha','Sampaio','Teixeira','Vasconcelos'];
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Apenas administradores podem carregar a demonstração.'; end if;
  if exists (select 1 from public.lojas where demo) then raise exception 'Os dados de demonstração já estão carregados.'; end if;
  select id into v_emp from public.empresas order by created_at limit 1;
  select id into c_ger from public.cargos where nome = 'Gerente de Loja';
  select id into c_lider from public.cargos where nome = 'Consultor Líder';
  select id into c_caixa from public.cargos where nome = 'Caixa';
  select id into c_sup from public.cargos where nome = 'Suporte de Loja';
  select id into c_cons from public.cargos where nome = 'Consultor de Vendas';
  select id into c_volg from public.cargos where nome = 'Gerente de Loja Volante';
  select id into c_volc from public.cargos where nome = 'Consultor de Vendas Volante';
  if c_ger is null or c_lider is null or c_caixa is null or c_sup is null or c_cons is null or c_volg is null or c_volc is null then
    raise exception 'Os cargos iniciais foram alterados; não é possível gerar a demonstração.';
  end if;

  perform set_config('app.bypass', '1', true);
  insert into public.orcamento_versoes (ano, nome, status, vigencia_inicio, vigencia_fim, demo, criado_por, observacao)
    values (2026, 'Proposta 2026 (demonstração)', 'rascunho', date '2026-01-01', date '2026-12-31', true, auth.uid(),
            'Dados fictícios para demonstração do sistema.')
    returning id into v_ver;

  for r in
    select g.id, g.nome, t.total, t.nl
    from (values ('RN', 60, 6), ('CE Sul', 48, 5), ('CE Norte', 47, 5), ('BA Sul', 48, 5), ('BA Norte', 40, 5)) as t(nome, total, nl)
    join public.regionais g on g.nome = t.nome
  loop
    v_rest := r.total - 2;
    v_l1 := null; v_l2 := null;
    for i in 1..r.nl loop
      insert into public.lojas (regional_id, nome, codigo, demo)
        values (r.id, 'Loja Demo ' || r.nome || ' ' || lpad(i::text, 2, '0'), 'DEMO-' || replace(r.nome, ' ', '') || '-' || i, true)
        returning id into v_loja;
      if i = 1 then v_l1 := v_loja; elsif i = 2 then v_l2 := v_loja; end if;
      v_qtd := v_rest / r.nl + case when i <= v_rest % r.nl then 1 else 0 end;
      for j in 1..v_qtd loop
        v_cargo := case j when 1 then c_ger when 2 then c_lider when 3 then c_caixa when 4 then c_sup else c_cons end;
        insert into public.posicoes (versao_id, regional_id, loja_id, cargo_id) values (v_ver, r.id, v_loja, v_cargo) returning id into v_pos;
        k := k + 1;
        if k % 9 <> 0 then
          v_sit := case when k % 14 = 0 then 'ferias' when k % 23 = 0 then 'afastado' else 'ativo' end;
          insert into public.colaboradores (matricula, nome, empresa_id, regional_id, loja_id, cargo_id, gestor, data_admissao, situacao, posicao_id, origem, demo)
            values ('DEMO-' || lpad(k::text, 4, '0'), nomes[1 + k % 20] || ' ' || sobrenomes[1 + (k * 7) % 20] || ' (fictício)',
                    v_emp, r.id, v_loja, v_cargo, 'Gestor Demo', date '2026-01-01' - (k * 37 % 1500), v_sit, v_pos, 'demo', true);
        end if;
      end loop;
      if i = 2 then
        for j in 1..2 loop
          k := k + 1;
          insert into public.colaboradores (matricula, nome, empresa_id, regional_id, loja_id, cargo_id, gestor, data_admissao, situacao, origem, demo)
            values ('DEMO-' || lpad(k::text, 4, '0'), nomes[1 + k % 20] || ' ' || sobrenomes[1 + (k * 7) % 20] || ' (fictício)',
                    v_emp, r.id, v_loja, c_lider, 'Gestor Demo', date '2026-01-01' - (k * 37 % 1500), 'ativo', 'demo', true);
        end loop;
      end if;
    end loop;
    -- Volantes da regional: contados uma única vez, com lojas de apoio
    for j in 1..2 loop
      v_cargo := case j when 1 then c_volg else c_volc end;
      insert into public.posicoes (versao_id, regional_id, loja_id, cargo_id) values (v_ver, r.id, null, v_cargo) returning id into v_pos;
      k := k + 1;
      insert into public.colaboradores (matricula, nome, empresa_id, regional_id, loja_id, cargo_id, gestor, data_admissao, situacao, posicao_id, origem, demo, volante)
        values ('DEMO-' || lpad(k::text, 4, '0'), nomes[1 + k % 20] || ' ' || sobrenomes[1 + (k * 7) % 20] || ' (fictício)',
                v_emp, r.id, null, v_cargo, 'Gestor Demo', date '2026-01-01' - (k * 37 % 1500), 'ativo', v_pos, 'demo', true, true)
        returning id into v_col;
      insert into public.lotacoes (colaborador_id, loja_id) values (v_col, v_l1), (v_col, v_l2);
    end loop;
  end loop;
  perform set_config('app.bypass', '', true);

  -- Histórico fictício dos últimos 5 meses
  for mm in 1..5 loop
    insert into public.hc_historico_diario (data, regional_id, loja_id, cargo_id, hc_orcado, hc_ativo, demo)
    select (date_trunc('month', current_date) - (mm || ' month')::interval)::date, o.regional_id, o.loja_id, o.cargo_id, o.n,
           greatest(coalesce((select count(*) from public.colaboradores c where c.demo and c.regional_id = o.regional_id
              and c.loja_id is not distinct from o.loja_id and c.cargo_id = o.cargo_id and c.situacao <> 'desligado'), 0)
              - case when o.n > 3 then mm % 3 else 0 end, 0), true
    from (select regional_id, loja_id, cargo_id, count(*)::int n from public.posicoes where versao_id = v_ver group by 1,2,3) o;
  end loop;
  perform public.registrar_hc_diario();
end $$;

create function public.remover_demo() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Apenas administradores podem remover a demonstração.'; end if;
  perform set_config('app.bypass', '1', true);
  delete from public.movimentacoes where colaborador_id in (select id from public.colaboradores where demo)
     or colaborador_substituido_id in (select id from public.colaboradores where demo)
     or loja_origem_id in (select id from public.lojas where demo)
     or loja_destino_id in (select id from public.lojas where demo);
  delete from public.vagas where loja_id in (select id from public.lojas where demo)
     or posicao_id in (select p.id from public.posicoes p join public.orcamento_versoes v on v.id = p.versao_id where v.demo);
  delete from public.alertas where loja_id in (select id from public.lojas where demo);
  delete from public.hc_historico_diario where demo or loja_id in (select id from public.lojas where demo);
  delete from public.colaboradores where demo;
  update public.colaboradores set loja_id = null where loja_id in (select id from public.lojas where demo);
  delete from public.orcamento_versoes where demo;
  delete from public.posicoes where loja_id in (select id from public.lojas where demo);
  update public.profiles set loja_id = null where loja_id in (select id from public.lojas where demo);
  delete from public.lojas where demo;
  perform set_config('app.bypass', '', true);
  perform public.registrar_hc_diario();
  perform public.gerar_alertas();
end $$;

-- Quem pode executar cada função
revoke execute on function
  public.has_role(uuid, public.app_role), public.tem_papel(public.app_role[]), public.tem_acesso(), public.is_gestao(),
  public.minha_regional(), public.minhas_lojas(), public.versao_vigente(), public.versao_referencia(),
  public.hc_orcado(uuid, uuid, uuid), public.hc_ativo(uuid, uuid, uuid), public.posicao_livre(uuid, uuid, uuid),
  public.handle_new_user(), public.audit_trg(), public.versao_guard(), public.posicao_guard(), public.mov_before_insert(),
  public.efetivar_movimentacao_interna(uuid), public.decidir_movimentacao(uuid, text, text), public.definir_admitido(uuid, text),
  public.validar_orcamento(uuid), public.devolver_orcamento(uuid), public.aprovar_orcamento(uuid),
  public.duplicar_orcamento(uuid, text, integer, date, date), public.registrar_hc_diario(), public.gerar_alertas(),
  public.carregar_demo(), public.remover_demo()
from public, anon;
grant execute on function
  public.has_role(uuid, public.app_role), public.tem_papel(public.app_role[]), public.tem_acesso(), public.is_gestao(),
  public.minha_regional(), public.minhas_lojas(), public.versao_vigente(), public.versao_referencia(),
  public.decidir_movimentacao(uuid, text, text), public.definir_admitido(uuid, text),
  public.validar_orcamento(uuid), public.devolver_orcamento(uuid), public.aprovar_orcamento(uuid),
  public.duplicar_orcamento(uuid, text, integer, date, date), public.registrar_hc_diario(), public.gerar_alertas(),
  public.carregar_demo(), public.remover_demo()
to authenticated, service_role;
revoke execute on function public.hc_orcado(uuid, uuid, uuid), public.hc_ativo(uuid, uuid, uuid),
  public.posicao_livre(uuid, uuid, uuid), public.efetivar_movimentacao_interna(uuid) from authenticated;

-- Segurança por linha
alter table public.empresas enable row level security;
alter table public.regionais enable row level security;
alter table public.lojas enable row level security;
alter table public.departamentos enable row level security;
alter table public.cargos enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.orcamento_versoes enable row level security;
alter table public.posicoes enable row level security;
alter table public.colaboradores enable row level security;
alter table public.vinculos enable row level security;
alter table public.lotacoes enable row level security;
alter table public.vagas enable row level security;
alter table public.cenarios enable row level security;
alter table public.movimentacoes enable row level security;
alter table public.aprovacoes enable row level security;
alter table public.hc_historico_diario enable row level security;
alter table public.alertas enable row level security;
alter table public.logs_integracao enable row level security;
alter table public.integracao_config enable row level security;
alter table public.mapeamentos_solides enable row level security;
alter table public.logs_auditoria enable row level security;

do $$
declare t text;
begin
  foreach t in array array['empresas','regionais','lojas','departamentos','cargos','orcamento_versoes'] loop
    execute format('create policy "leitura por usuarios liberados" on public.%I for select to authenticated using ((select public.tem_acesso()))', t);
    execute format('create policy "inclusao por admin e rh" on public.%I for insert to authenticated with check ((select public.tem_papel(array[''admin'',''rh'']::public.app_role[])))', t);
    execute format('create policy "alteracao por admin e rh" on public.%I for update to authenticated using ((select public.tem_papel(array[''admin'',''rh'']::public.app_role[]))) with check ((select public.tem_papel(array[''admin'',''rh'']::public.app_role[])))', t);
    execute format('create policy "exclusao por admin e rh" on public.%I for delete to authenticated using ((select public.tem_papel(array[''admin'',''rh'']::public.app_role[])))', t);
  end loop;
end $$;

create policy "ver proprio perfil ou gestao de acessos" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.tem_papel(array['admin','rh']::public.app_role[])));
create policy "admin altera perfis" on public.profiles for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "ver proprios papeis ou admin" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "admin inclui papeis" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "admin exclui papeis" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "posicoes visiveis por escopo" on public.posicoes for select to authenticated
  using ((select public.is_gestao()) or loja_id in (select public.minhas_lojas()) or (loja_id is null and regional_id = (select public.minha_regional())));
create policy "posicoes inclusao admin e rh" on public.posicoes for insert to authenticated
  with check ((select public.tem_papel(array['admin','rh']::public.app_role[])));
create policy "posicoes alteracao admin e rh" on public.posicoes for update to authenticated
  using ((select public.tem_papel(array['admin','rh']::public.app_role[]))) with check ((select public.tem_papel(array['admin','rh']::public.app_role[])));
create policy "posicoes exclusao admin e rh" on public.posicoes for delete to authenticated
  using ((select public.tem_papel(array['admin','rh']::public.app_role[])));

create policy "colaboradores visiveis por escopo" on public.colaboradores for select to authenticated
  using ((select public.is_gestao()) or loja_id in (select public.minhas_lojas()) or (loja_id is null and regional_id = (select public.minha_regional())));
create policy "colaboradores inclusao admin rh dp" on public.colaboradores for insert to authenticated
  with check ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));
create policy "colaboradores alteracao admin rh dp" on public.colaboradores for update to authenticated
  using ((select public.tem_papel(array['admin','rh','dp']::public.app_role[]))) with check ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));
create policy "colaboradores exclusao admin rh" on public.colaboradores for delete to authenticated
  using ((select public.tem_papel(array['admin','rh']::public.app_role[])));

create policy "vinculos seguem o colaborador" on public.vinculos for select to authenticated
  using (exists (select 1 from public.colaboradores c where c.id = colaborador_id));
create policy "vinculos inclusao admin rh dp" on public.vinculos for insert to authenticated
  with check ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));
create policy "vinculos alteracao admin rh dp" on public.vinculos for update to authenticated
  using ((select public.tem_papel(array['admin','rh','dp']::public.app_role[]))) with check ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));
create policy "vinculos exclusao admin rh dp" on public.vinculos for delete to authenticated
  using ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));

create policy "lotacoes visiveis por escopo" on public.lotacoes for select to authenticated
  using ((select public.is_gestao()) or loja_id in (select public.minhas_lojas()));
create policy "lotacoes inclusao admin rh dp" on public.lotacoes for insert to authenticated
  with check ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));
create policy "lotacoes exclusao admin rh dp" on public.lotacoes for delete to authenticated
  using ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));

create policy "vagas visiveis por escopo" on public.vagas for select to authenticated
  using ((select public.is_gestao()) or loja_id in (select public.minhas_lojas()) or (loja_id is null and regional_id = (select public.minha_regional())));
create policy "vagas inclusao admin rh recrutamento" on public.vagas for insert to authenticated
  with check ((select public.tem_papel(array['admin','rh','recrutamento']::public.app_role[])));
create policy "vagas alteracao admin rh recrutamento" on public.vagas for update to authenticated
  using ((select public.tem_papel(array['admin','rh','recrutamento']::public.app_role[]))) with check ((select public.tem_papel(array['admin','rh','recrutamento']::public.app_role[])));
create policy "vagas exclusao admin rh" on public.vagas for delete to authenticated
  using ((select public.tem_papel(array['admin','rh']::public.app_role[])));

create policy "cenarios do autor ou gestao" on public.cenarios for select to authenticated
  using (criado_por = (select auth.uid()) or (select public.tem_papel(array['admin','diretoria','rh']::public.app_role[])));
create policy "cenarios inclusao pelo autor" on public.cenarios for insert to authenticated
  with check (criado_por = (select auth.uid()) and (select public.tem_acesso()));
create policy "cenarios alteracao pelo autor" on public.cenarios for update to authenticated
  using (criado_por = (select auth.uid())) with check (criado_por = (select auth.uid()));
create policy "cenarios exclusao pelo autor" on public.cenarios for delete to authenticated
  using (criado_por = (select auth.uid()));

create policy "movimentacoes visiveis por escopo" on public.movimentacoes for select to authenticated
  using ((select public.is_gestao()) or solicitante_id = (select auth.uid())
    or loja_origem_id in (select public.minhas_lojas()) or loja_destino_id in (select public.minhas_lojas())
    or regional_origem_id = (select public.minha_regional()) or regional_destino_id = (select public.minha_regional()));
create policy "movimentacoes solicitadas por usuarios liberados" on public.movimentacoes for insert to authenticated
  with check ((select public.is_gestao())
    or coalesce(loja_origem_id, loja_destino_id) in (select public.minhas_lojas())
    or coalesce(regional_origem_id, regional_destino_id) = (select public.minha_regional()));

create policy "aprovacoes seguem a movimentacao" on public.aprovacoes for select to authenticated
  using (exists (select 1 from public.movimentacoes m where m.id = movimentacao_id));

create policy "historico visivel por escopo" on public.hc_historico_diario for select to authenticated
  using ((select public.is_gestao()) or loja_id in (select public.minhas_lojas()) or (loja_id is null and regional_id = (select public.minha_regional())));

create policy "alertas visiveis por escopo" on public.alertas for select to authenticated
  using ((select public.is_gestao()) or loja_id in (select public.minhas_lojas()));
create policy "alertas tratados pela gestao" on public.alertas for update to authenticated
  using ((select public.is_gestao())) with check ((select public.is_gestao()));
create policy "alertas criados por admin e rh" on public.alertas for insert to authenticated
  with check ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));

create policy "logs de integracao para gestao" on public.logs_integracao for select to authenticated
  using ((select public.tem_papel(array['admin','rh','dp','diretoria']::public.app_role[])));
create policy "logs de integracao gravados por admin rh dp" on public.logs_integracao for insert to authenticated
  with check ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));
create policy "logs de integracao atualizados por admin rh dp" on public.logs_integracao for update to authenticated
  using ((select public.tem_papel(array['admin','rh','dp']::public.app_role[]))) with check ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));

create policy "config de integracao visivel" on public.integracao_config for select to authenticated
  using ((select public.tem_acesso()));
create policy "config de integracao alterada por admin rh" on public.integracao_config for update to authenticated
  using ((select public.tem_papel(array['admin','rh']::public.app_role[]))) with check ((select public.tem_papel(array['admin','rh']::public.app_role[])));

create policy "mapeamentos visiveis para gestao" on public.mapeamentos_solides for select to authenticated
  using ((select public.tem_papel(array['admin','rh','dp']::public.app_role[])));
create policy "mapeamentos inclusao admin rh" on public.mapeamentos_solides for insert to authenticated
  with check ((select public.tem_papel(array['admin','rh']::public.app_role[])));
create policy "mapeamentos alteracao admin rh" on public.mapeamentos_solides for update to authenticated
  using ((select public.tem_papel(array['admin','rh']::public.app_role[]))) with check ((select public.tem_papel(array['admin','rh']::public.app_role[])));
create policy "mapeamentos exclusao admin rh" on public.mapeamentos_solides for delete to authenticated
  using ((select public.tem_papel(array['admin','rh']::public.app_role[])));

create policy "auditoria para admin diretoria rh" on public.logs_auditoria for select to authenticated
  using ((select public.tem_papel(array['admin','diretoria','rh']::public.app_role[])));

-- Dados iniciais informados pela empresa
insert into public.empresas (nome) values ('Grupo Facell');
insert into public.regionais (empresa_id, nome, estado)
  select e.id, t.nome, t.uf from public.empresas e,
  (values ('RN','RN'), ('CE Sul','CE'), ('CE Norte','CE'), ('BA Sul','BA'), ('BA Norte','BA')) as t(nome, uf);
insert into public.cargos (nome, volante, ordem) values
  ('Gerente Geral', false, 1), ('Gerente de Loja', false, 2), ('Consultor Líder', false, 3),
  ('Consultor de Vendas', false, 4), ('Caixa', false, 5), ('Suporte de Loja', false, 6),
  ('Auxiliar de Logística', false, 7), ('Gerente de Loja Volante', true, 8), ('Consultor de Vendas Volante', true, 9);
insert into public.departamentos (nome) values ('Lojas');
insert into public.integracao_config (id) values (1);
