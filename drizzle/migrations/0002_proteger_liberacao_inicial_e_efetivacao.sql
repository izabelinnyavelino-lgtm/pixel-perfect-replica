create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin
insert into public.profiles (id,nome,email) values (new.id,coalesce(new.raw_user_meta_data->>'nome',new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name',split_part(coalesce(new.email,''),'@',1)),coalesce(new.email,'')) on conflict(id) do nothing;
return new; end $$;

create function public.guard_data_efetivacao() returns trigger language plpgsql set search_path=public as $$ begin
if new.status='efetivada' and old.status<>'efetivada' and new.data_prevista>current_date then raise exception 'A movimentação só pode ser efetivada na data prevista ou depois dela.'; end if;
return new; end $$;
create trigger guard_data_efetivacao before update on public.movimentacoes for each row execute function public.guard_data_efetivacao();
revoke execute on function public.guard_data_efetivacao() from public,anon;

create function public.guard_vaga_unidade() returns trigger language plpgsql security definer set search_path=public as $$ declare p public.posicoes; begin
if new.loja_id is not null and not exists(select 1 from public.lojas l where l.id=new.loja_id and l.regional_id=new.regional_id) then raise exception 'A loja deve pertencer à regional informada.'; end if;
if new.posicao_id is not null then
select * into p from public.posicoes where id=new.posicao_id;
if p.regional_id<>new.regional_id or p.loja_id is distinct from new.loja_id or p.cargo_id<>new.cargo_id then raise exception 'A posição deve pertencer à mesma unidade e cargo da vaga.'; end if;
if new.status not in ('preenchida','cancelada') and (p.status<>'ativa' or p.versao_id is distinct from public.versao_vigente()) then raise exception 'A vaga precisa de uma posição ativa de orçamento aprovado em vigência.'; end if;
elsif not new.ampliacao then raise exception 'Vincule uma posição ou uma solicitação de ampliação de quadro.';
end if; return new; end $$;
create trigger guard_vaga_unidade before insert or update on public.vagas for each row execute function public.guard_vaga_unidade();
revoke execute on function public.guard_vaga_unidade() from public,anon;
