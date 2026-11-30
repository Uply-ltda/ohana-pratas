-- Exclusão lógica para os cadastros principais. Execute no SQL Editor do Supabase.
alter table public.pedidos add column if not exists eliminado boolean not null default false;
alter table public.clientes add column if not exists eliminado boolean not null default false;
alter table public.vendedoras add column if not exists eliminado boolean not null default false;
alter table public.usuarios add column if not exists eliminado boolean not null default false;

-- Libera códigos, CPFs e logins de registros eliminados para correções e novos cadastros.
alter table public.clientes drop constraint if exists clientes_cpf_key;
alter table public.pedidos drop constraint if exists pedidos_codigo_key;
alter table public.usuarios drop constraint if exists usuarios_usuario_key;
alter table public.usuarios drop constraint if exists usuarios_email_key;
create unique index if not exists clientes_cpf_ativos_uidx on public.clientes(cpf) where eliminado = false;
create unique index if not exists pedidos_codigo_ativos_uidx on public.pedidos(codigo) where eliminado = false;
create unique index if not exists usuarios_usuario_ativos_uidx on public.usuarios(usuario) where eliminado = false;
create unique index if not exists usuarios_email_ativos_uidx on public.usuarios(email) where eliminado = false;

create or replace function public.verificar_login(email_entrada text, senha_entrada text)
returns table(id uuid, nome text, email text, permissoes jsonb, vendedora_id uuid)
language sql security definer set search_path = '' as $$
  select u.id, u.nome, u.email, u.permissoes, u.vendedora_id
  from public.usuarios u
  where u.ativo and not u.eliminado
    and (lower(u.email) = lower(email_entrada) or lower(u.usuario) = lower(email_entrada))
    and u.senha_hash = extensions.crypt(senha_entrada, u.senha_hash)
  limit 1;
$$;
revoke all on function public.verificar_login(text,text) from public, anon, authenticated;
grant execute on function public.verificar_login(text,text) to service_role;
 