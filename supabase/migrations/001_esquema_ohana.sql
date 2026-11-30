-- Executar no SQL Editor do projeto Supabase. Todos os horários são UTC.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.vendedoras (
  id uuid primary key default gen_random_uuid(), nome text not null check (length(trim(nome)) between 2 and 120),
  telefone text not null default '', eliminado boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(), nome text not null check (length(trim(nome)) between 2 and 160),
  cpf text not null, telefone text not null, nascimento date, endereco text not null default '', eliminado boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.usuarios (
  id uuid primary key default gen_random_uuid(), nome text not null check (length(trim(nome)) between 2 and 120),
  usuario text not null, email text not null, senha_hash text not null,
  perfil text not null default 'Atendente' check (perfil in ('Administrador','Gerente','Vendedora','Atendente')),
  vendedora_id uuid references public.vendedoras(id) on delete set null,
  ativo boolean not null default true, eliminado boolean not null default false, permissoes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(), codigo text not null,
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  vendedora_id uuid not null references public.vendedoras(id) on delete restrict,
  tipo text not null check (tipo in ('Prata','Ouro')), dimensoes text not null,
  data_solicitacao date not null default current_date, data_entrega date not null,
  status text not null default 'Solicitado' check (status in ('Solicitado','Em Produção','Pronto para Retirada','Entregue')),
  observacoes text not null default '', eliminado boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index if not exists clientes_cpf_ativos_uidx on public.clientes(cpf) where eliminado = false;
create unique index if not exists pedidos_codigo_ativos_uidx on public.pedidos(codigo) where eliminado = false;
create unique index if not exists usuarios_usuario_ativos_uidx on public.usuarios(usuario) where eliminado = false;
create unique index if not exists usuarios_email_ativos_uidx on public.usuarios(email) where eliminado = false;
create table if not exists public.sessoes (
  id text primary key, usuario_id uuid not null references public.usuarios(id) on delete cascade,
  hash_atualizacao text not null unique, expira_em timestamptz not null, created_at timestamptz not null default now()
);
create index if not exists sessoes_usuario_expira_idx on public.sessoes(usuario_id, expira_em);
create index if not exists pedidos_entrega_status_idx on public.pedidos(data_entrega, status);
create index if not exists clientes_nome_idx on public.clientes using btree(nome);
create index if not exists vendedoras_nome_idx on public.vendedoras using btree(nome);

create sequence if not exists public.pedidos_codigo_seq start with 1001;
create or replace function public.proximo_codigo_pedido()
returns text language sql security definer set search_path = '' as $$
  select 'AL-' || nextval('public.pedidos_codigo_seq')::text;
$$;
revoke all on function public.proximo_codigo_pedido() from public, anon, authenticated;
grant execute on function public.proximo_codigo_pedido() to service_role;

-- Impede acesso direto pelas chaves públicas. A API do Next usa a chave de serviço
-- guardada apenas no servidor e aplica as permissões do usuário em cada requisição.
alter table public.vendedoras enable row level security;
alter table public.clientes enable row level security;
alter table public.usuarios enable row level security;
alter table public.pedidos enable row level security;
alter table public.sessoes enable row level security;
revoke all on public.vendedoras, public.clientes, public.usuarios, public.pedidos, public.sessoes from anon, authenticated;
grant all on public.vendedoras, public.clientes, public.usuarios, public.pedidos, public.sessoes to service_role;

create or replace function public.verificar_login(email_entrada text, senha_entrada text)
returns table(id uuid, nome text, email text, permissoes jsonb, vendedora_id uuid)
language sql security definer set search_path = '' as $$
  select u.id, u.nome, u.email, u.permissoes, u.vendedora_id
  from public.usuarios u
  where u.ativo and not u.eliminado and (lower(u.email) = lower(email_entrada) or lower(u.usuario) = lower(email_entrada))
    and u.senha_hash = extensions.crypt(senha_entrada, u.senha_hash)
  limit 1;
$$;
revoke all on function public.verificar_login(text,text) from public, anon, authenticated;
grant execute on function public.verificar_login(text,text) to service_role;

create or replace function public.criar_usuario(
  nome_entrada text, usuario_entrada text, email_entrada text, senha_entrada text,
  perfil_entrada text, vendedora_entrada uuid, permissoes_entrada jsonb, ativo_entrada boolean
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare novo public.usuarios;
begin
  if length(senha_entrada) < 8 then raise exception 'A senha deve ter pelo menos 8 caracteres.'; end if;
  insert into public.usuarios(nome,usuario,email,senha_hash,perfil,vendedora_id,permissoes,ativo)
  values(trim(nome_entrada),lower(trim(usuario_entrada)),lower(trim(email_entrada)),extensions.crypt(senha_entrada,extensions.gen_salt('bf',12)),perfil_entrada,vendedora_entrada,coalesce(permissoes_entrada,'{}'::jsonb),coalesce(ativo_entrada,true))
  returning * into novo;
  return jsonb_build_object('id',novo.id,'nome',novo.nome,'email',novo.email,'ativo',novo.ativo,'perfil',novo.perfil,'vendedora_id',novo.vendedora_id,'permissoes',novo.permissoes);
end; $$;
create or replace function public.atualizar_senha_usuario(usuario_id_entrada uuid, senha_entrada text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if length(senha_entrada) < 8 then raise exception 'A senha deve ter pelo menos 8 caracteres.'; end if;
  update public.usuarios set senha_hash=extensions.crypt(senha_entrada,extensions.gen_salt('bf',12)),updated_at=now() where id=usuario_id_entrada;
  if not found then raise exception 'Usuário não encontrado.'; end if;
end; $$;
revoke all on function public.criar_usuario(text,text,text,text,text,uuid,jsonb,boolean) from public, anon, authenticated;
revoke all on function public.atualizar_senha_usuario(uuid,text) from public, anon, authenticated;
grant execute on function public.criar_usuario(text,text,text,text,text,uuid,jsonb,boolean) to service_role;
grant execute on function public.atualizar_senha_usuario(uuid,text) to service_role;

-- Permissões iniciais alinhadas aos módulos e ações presentes na interface.
insert into public.usuarios (nome, usuario, email, senha_hash, perfil, permissoes)
values (
  'Administrador', 'administrador', 'administrador@ohanapratas.com.br',
  extensions.crypt('ohana123', extensions.gen_salt('bf', 12)), 'Administrador',
  '{"dashboard":{"view":true},"orders":{"view":true,"create":true,"edit":true,"delete":true,"changeStatus":true,"print":true,"copyWhatsApp":true},"clients":{"view":true,"create":true,"edit":true,"delete":true},"sellers":{"view":true,"create":true,"edit":true,"delete":true},"users":{"view":true,"create":true,"edit":true,"delete":true,"managePermissions":true}}'::jsonb
)
on conflict (usuario) where eliminado = false do nothing;

