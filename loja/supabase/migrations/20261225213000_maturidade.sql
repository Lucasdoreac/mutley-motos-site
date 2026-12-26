-- Correções da revisão de 25/12/2026: plural na busca, carrinho cheio, painel com catálogo grande,
-- quem tem acesso à loja e saída do cliente (excluir a conta).

-- ───────────── busca ─────────────

-- A mesma redução vale para o texto guardado e para o que a pessoa digita; por isso basta ser igual dos dois lados.
-- anéis → anel, retentores → retentor, embreagens → embreagem, pistões → pistão.
create or replace function private.normal(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
    lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, ''))),
    '[oa]es\M', 'ao', 'g'), 'ens\M', 'em', 'g'), '(\w[aeou])is\M', '\1l', 'g'),
    '(\w{3,})s\M', '\1', 'g'), '(\w{2,}[rzl])e\M', '\1', 'g')
$$;
-- A coluna de busca é calculada na gravação: regravar o nome refaz a conta.
update public.produtos set nome = nome;

-- ───────────── carrinho ─────────────

create or replace function public.guardar_carrinho(p_itens jsonb, p_juntar boolean default false) returns void
language plpgsql set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_cabem int;
begin
  if v_uid is null then raise exception 'ENTRE_NA_CONTA' using errcode = 'PT401'; end if;
  perform pg_advisory_xact_lock(hashtextextended('carrinho' || v_uid::text, 0));
  if not p_juntar then
    delete from public.carrinho_itens where user_id = v_uid;
  end if;
  -- O pedido aceita 50 linhas. Ao juntar dois carrinhos, o da conta fica inteiro e o novo entra até o limite.
  select 50 - count(*) into v_cabem from public.carrinho_itens where user_id = v_uid;
  -- Ao juntar vale a maior quantidade: repetir a chamada não soma duas vezes.
  insert into public.carrinho_itens as c (user_id, variacao_id, quantidade)
    select v_uid, x.variacao_id, x.quantidade from (
      select i.variacao_id, i.quantidade, k.variacao_id is not null as ja_tem,
        row_number() over (partition by k.variacao_id is not null order by i.variacao_id) as n
      from private.ler_itens(p_itens) i join public.variacoes v on v.id = i.variacao_id
      left join public.carrinho_itens k on k.user_id = v_uid and k.variacao_id = i.variacao_id
    ) x where x.ja_tem or x.n <= v_cabem
  on conflict (user_id, variacao_id) do update set quantidade = greatest(c.quantidade, excluded.quantidade);
end $$;

-- ───────────── painel ─────────────

-- Lista em páginas: o Supabase corta a resposta em 1000 linhas, e o que passa disso ficaria sem como editar.
create function private.painel_produtos(p_q text, p_acabando int, p_pagina int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.papel() is null then raise exception 'SEM_PERMISSAO' using errcode = 'PT403'; end if;
  return (
    with palavras as (
      select replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_') as w
      from regexp_split_to_table(btrim(private.normal(left(p_q, 80))), '\s+') w where w <> ''
    ), achados as (
      select p.id, p.nome, p.ativo, c.nome as categoria, coalesce(x.estoque, 0) as estoque,
        coalesce(x.vende, false) as vende, coalesce(x.acabando, 0) as acabando
      from public.produtos p join public.categorias c on c.id = p.categoria_id
      left join lateral (
        select sum(v.estoque) as estoque, bool_or(v.ativa) as vende, string_agg(private.normal(v.sku || ' ' || v.nome), ' ') as texto,
          count(*) filter (where v.ativa and v.estoque <= p_acabando) as acabando
        from public.variacoes v where v.produto_id = p.id
      ) x on true
      where not exists (select 1 from palavras where not (p.busca || ' ' || coalesce(x.texto, '')) like '%' || w || '%')
        and (p_acabando is null or x.acabando > 0)
    )
    select jsonb_build_object('total', (select count(*) from achados), 'por_pagina', 50,
      'produtos', coalesce((select jsonb_agg(to_jsonb(g) order by g.nome, g.id) from (
        select * from achados order by nome, id limit 50 offset 50 * (greatest(coalesce(p_pagina, 1), 1) - 1)) g), '[]')));
end $$;
create function public.painel_produtos(p_q text default '', p_acabando int default null, p_pagina int default 1) returns jsonb
language sql stable set search_path = '' as $$ select private.painel_produtos(p_q, p_acabando, p_pagina) $$;

-- Pedidos: procura por número ou e-mail, e continua mostrando o pedido de quem excluiu a conta.
drop function public.painel_pedidos(text, int);
drop function private.painel_pedidos(text, int);
create function private.painel_pedidos(p_status text, p_pagina int, p_busca text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_b text := lower(btrim(left(coalesce(p_busca, ''), 200)));
begin
  if private.papel() is null then raise exception 'SEM_PERMISSAO' using errcode = 'PT403'; end if;
  return (
    with achados as (
      select p.id, p.numero, u.email from public.pedidos p left join auth.users u on u.id = p.user_id
      where (p_status is null or p.status = p_status)
        and (v_b = '' or p.numero::text = v_b or starts_with(lower(u.email), v_b))
    )
    select jsonb_build_object('total', (select count(*) from achados),
      'pedidos', coalesce((select jsonb_agg(public.ver_pedido(x.id) || jsonb_build_object('email', x.email) order by x.numero desc)
        from (select * from achados order by numero desc limit 20 offset 20 * (greatest(coalesce(p_pagina, 1), 1) - 1)) x), '[]')));
end $$;
create function public.painel_pedidos(p_status text default null, p_pagina int default 1, p_busca text default '') returns jsonb
language sql stable set search_path = '' as $$ select private.painel_pedidos(p_status, p_pagina, p_busca) $$;

-- O admin precisa ver quem tem acesso para poder tirar.
create function private.listar_equipe() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.papel() is distinct from 'admin' then raise exception 'SEM_PERMISSAO' using errcode = 'PT403'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('email', u.email, 'papel', r.papel) order by r.papel, u.email), '[]')
    from private.papeis r join auth.users u on u.id = r.user_id);
end $$;
create function public.listar_equipe() returns jsonb
language sql stable set search_path = '' as $$ select private.listar_equipe() $$;

-- ───────────── excluir a conta ─────────────

-- O pedido fica, sem dono: a loja mantém o registro da venda e do estoque, e o e-mail some.
alter table public.pedidos alter column user_id drop not null;
alter table public.pedidos drop constraint pedidos_user_id_fkey,
  add constraint pedidos_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;

create function private.excluir_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'ENTRE_NA_CONTA' using errcode = 'PT401'; end if;
  -- A mesma trava da compra: nenhum pedido nasce enquanto a conta sai.
  perform pg_advisory_xact_lock(hashtextextended('pedido' || v_uid::text, 0));
  if exists (select 1 from public.pedidos where user_id = v_uid and status in ('recebido', 'em_producao', 'pronto')) then
    raise exception 'CONTA_COM_PEDIDO_ABERTO' using errcode = 'PT409';
  end if;
  lock table private.papeis in share row exclusive mode;
  if private.papel() = 'admin' and not exists (select 1 from private.papeis where papel = 'admin' and user_id <> v_uid) then
    raise exception 'ULTIMO_ADMIN' using errcode = 'PT409';
  end if;
  -- O recado do pedido é texto livre e pode citar a pessoa.
  update public.pedido_eventos set nota = '' where nota <> '' and pedido_id in (select id from public.pedidos where user_id = v_uid);
  delete from auth.users where id = v_uid;
end $$;
create function public.excluir_conta() returns void
language sql set search_path = '' as $$ select private.excluir_conta() $$;

-- ───────────── permissões ─────────────

revoke all on function private.painel_produtos(text, int, int), public.painel_produtos(text, int, int),
  private.painel_pedidos(text, int, text), public.painel_pedidos(text, int, text),
  private.listar_equipe(), public.listar_equipe(), private.excluir_conta(), public.excluir_conta() from public, anon, authenticated;
grant execute on function private.painel_produtos(text, int, int), public.painel_produtos(text, int, int),
  private.painel_pedidos(text, int, text), public.painel_pedidos(text, int, text),
  private.listar_equipe(), public.listar_equipe(), private.excluir_conta(), public.excluir_conta() to authenticated;
