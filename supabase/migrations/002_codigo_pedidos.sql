-- Executar separadamente se a migration 001 já foi aplicada antes da
-- integração da tela de pedidos com a API.
create sequence if not exists public.pedidos_codigo_seq start with 1001;

-- Se já houver pedidos, começa acima do maior código numérico existente.
do $$
declare
  sequencia_ja_usada boolean;
  maior_codigo bigint;
begin
  select is_called into sequencia_ja_usada from public.pedidos_codigo_seq;
  if not sequencia_ja_usada then
    select coalesce(max(nullif(regexp_replace(codigo, '\D', '', 'g'), '')::bigint), 1000)
      into maior_codigo
      from public.pedidos;
    perform setval('public.pedidos_codigo_seq', greatest(maior_codigo, 1000), true);
  end if;
end;
$$;

create or replace function public.proximo_codigo_pedido()
returns text
language sql
security definer
set search_path = ''
as $$
  select 'AL-' || nextval('public.pedidos_codigo_seq')::text;
$$;

revoke all on function public.proximo_codigo_pedido() from public, anon, authenticated;
grant execute on function public.proximo_codigo_pedido() to service_role;
