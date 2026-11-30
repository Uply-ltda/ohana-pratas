# Mapa do front end e contrato do backend

## Mapa do front end

O ponto de entrada é `src/app/page.js`, uma aplicação client-side única. Agora ela valida a sessão ao abrir, direciona visitantes sem sessão para o login, carrega os dados permitidos da API e grava alterações no Supabase. O navegador não guarda credenciais nem usa `localStorage` como fonte dos dados de negócio.

| Área da interface | Dados / capacidades | Permissões usadas |
|---|---|---|
| Visão geral | Métricas de pedidos, atrasos, próximos prazos e atalhos | `dashboard.view` |
| Solicitações de alianças | Buscar/filtrar pedidos, cliente, vendedora, tipo, datas, status, observações, recibo, impressão e WhatsApp | `orders.view/create/edit/delete/changeStatus/print/copyWhatsApp` |
| Clientes | Nome, CPF, telefone, nascimento, endereço, busca e vínculo com pedido | `clients.view/create/edit/delete` |
| Vendedoras | Nome, telefone, vínculo com usuários e pedidos | `sellers.view/create/edit/delete` |
| Usuários e acessos | Nome, e-mail, senha, perfil, vínculo, ativo e matriz de permissões por módulo/ação | `users.view/create/edit/delete/managePermissions` |
| Login | Tela obrigatória sem sessão, login por usuário/e-mail e senha, troca de conta e logout | Cookies HttpOnly e validação em `/api/auth/*` |

Papéis disponíveis: Administrador, Gerente, Vendedora e Atendente. Os registros demonstrativos foram removidos; dados iniciais de negócio devem ser cadastrados no sistema. A migração cria o administrador inicial.

## Estrutura adicionada

- `supabase/migrations/001_esquema_ohana.sql`: tabelas em português, relacionamentos, índices, RLS, função de login e seed do administrador.
- `src/lib/backend.js`: cliente REST server-side, token assinado, sessões/refresh, checagem de permissões e mapeamento dos recursos.
- `src/app/api/auth/*`: login, sessão atual, renovação e logout.
- `src/app/api/[recurso]/route.js`: listagem, criação, edição e exclusão autenticadas para `pedidos`, `clientes` e `vendedoras`.
- `src/app/api/usuarios/route.js`: gerenciamento de usuários e senhas com hash no Postgres.

## API

- `POST /api/auth/login` `{ "email": "administrador", "senha": "ohana123" }`
- `GET /api/auth/me`, `POST /api/auth/refresh`, `POST /api/auth/logout`
- `/api/pedidos`, `/api/clientes`, `/api/vendedoras`, `/api/usuarios`; lista via GET, cria via POST, atualiza via PATCH (`id` no JSON), remove via DELETE (`?id=...`). Busca opcional com `?busca=...`.
- Cadastro de usuário exige `nome`, `email` e `senha` (mínimo 8 caracteres); o login também aceita o nome de usuário. Nunca se retorna o hash da senha.

O token de acesso é um JWT compacto assinado por HMAC e fica em cookie HttpOnly por 8 horas. Quando resta até 20 minutos, uma requisição autenticada estende o acesso por mais 8 horas. O refresh token aleatório dura até 30 dias, também em cookie HttpOnly; somente seu hash fica na tabela `sessoes`. Logout revoga a sessão. Cada rota de dados verifica módulo e ação no servidor, sem confiar nas permissões mostradas pelo navegador.

## Ativação e publicação

1. Copie `.env.example` para `.env.local`; mantenha a publishable key no `NEXT_PUBLIC_` e adicione a chave `service_role`/secret apenas no servidor. Gere `SEGREDO_TOKENS` forte e independente.
2. Execute `supabase/migrations/001_esquema_ohana.sql` no SQL Editor do projeto Supabase.
3. Configure as quatro variáveis do `.env.example` no ambiente de hospedagem e publique com `npm run build` / `npm start` ou pela integração Next.js da Vercel.
4. Primeiro login: usuário `administrador` (ou `administrador@ohanapratas.com.br`), senha `ohana123`; troque a senha inicial antes de disponibilizar o sistema.

## Indicadores de carregamento

Operações de login, gravação, exclusão, alteração de status e logout desabilitam os botões correspondentes enquanto a requisição está em andamento e mostram um indicador animado.
