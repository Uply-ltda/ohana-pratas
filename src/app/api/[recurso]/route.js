import { autenticar, exigirPermissao, filtrarCampos, permitido, recursos, resposta, respostaErro, supabase } from '@/lib/backend';

async function contexto(requisicao, params, acao) {
  const { recurso: nome } = await params;
  const recurso = recursos[nome];
  if (!recurso) return { resposta: respostaErro('Recurso não encontrado.', 404) };
  const { usuario, resposta: negada } = await exigirPermissao(recurso.modulo, acao);
  if (negada) return { resposta: negada };
  return { recurso, usuario, requisicao };
}

export async function GET(requisicao, contextoRota) {
  try {
    const { recurso: nome } = await contextoRota.params;
    const recurso = recursos[nome]; if (!recurso) return respostaErro('Recurso não encontrado.', 404);
    const usuario = await autenticar(); if (!usuario) return respostaErro('Autenticação necessária.', 401);
    const podeConsultar = permitido(usuario, recurso.modulo, 'view') ||
      (nome === 'clientes' && (permitido(usuario, 'orders', 'view') || permitido(usuario, 'orders', 'create'))) ||
      (nome === 'vendedoras' && (permitido(usuario, 'orders', 'view') || permitido(usuario, 'orders', 'create')));
    if (!podeConsultar) return respostaErro('Você não tem permissão para esta ação.', 403);
    const url = new URL(requisicao.url); const busca = url.searchParams.get('busca');
    let caminho = `${recurso.tabela}?select=${recurso.colunas.join(',')}&eliminado=eq.false&order=${recurso.filtro}.asc`;
    if (busca) caminho += `&${recurso.filtro}=ilike.*${encodeURIComponent(busca.slice(0, 100))}*`;
    return resposta(await supabase(caminho));
  } catch (erro) { return respostaErro(erro.message || 'Falha ao listar dados.', 500); }
}
export async function POST(requisicao, contextoRota) {
  try {
    const ctx = await contexto(requisicao, contextoRota.params, 'create'); if (ctx.resposta) return ctx.resposta;
    const corpo = await requisicao.json(); const dados = filtrarCampos(corpo, ctx.recurso);
    if (ctx.recurso.modulo === 'orders' && !dados.codigo) {
      dados.codigo = await supabase('rpc/proximo_codigo_pedido', { method: 'POST', body: '{}' });
    }
    if (ctx.recurso.obrigatorios.some((campo) => dados[campo] === undefined || dados[campo] === '')) return respostaErro('Preencha todos os campos obrigatórios.');
    if (ctx.recurso.modulo === 'users' && !permitido(ctx.usuario, 'users', 'managePermissions')) return respostaErro('Você não pode definir permissões de usuários.', 403);
    if (ctx.recurso.modulo === 'orders' && !permitido(ctx.usuario, 'orders', 'changeStatus')) delete dados.status;
    return resposta(await supabase(ctx.recurso.tabela, { method: 'POST', body: JSON.stringify(dados) }), 201);
  } catch (erro) { return respostaErro(erro.message || 'Falha ao criar registro.', 400); }
}
export async function PATCH(requisicao, contextoRota) {
  try {
    const ctx = await contexto(requisicao, contextoRota.params, 'edit'); if (ctx.resposta) return ctx.resposta;
    const corpo = await requisicao.json(); const id = String(corpo.id || ''); if (!id) return respostaErro('Informe o identificador do registro.');
    const dados = filtrarCampos(corpo, ctx.recurso);
    if (ctx.recurso.modulo === 'users' && !permitido(ctx.usuario, 'users', 'managePermissions') && dados.permissoes !== undefined) return respostaErro('Você não pode alterar permissões de usuários.', 403);
    if (ctx.recurso.modulo === 'orders' && !permitido(ctx.usuario, 'orders', 'changeStatus')) delete dados.status;
    return resposta(await supabase(`${ctx.recurso.tabela}?id=eq.${encodeURIComponent(id)}&eliminado=eq.false`, { method: 'PATCH', body: JSON.stringify(dados) }));
  } catch (erro) { return respostaErro(erro.message || 'Falha ao atualizar registro.', 400); }
}
export async function DELETE(requisicao, contextoRota) {
  try {
    const ctx = await contexto(requisicao, contextoRota.params, 'delete'); if (ctx.resposta) return ctx.resposta;
    const id = new URL(requisicao.url).searchParams.get('id'); if (!id) return respostaErro('Informe o identificador do registro.');
    return resposta(await supabase(`${ctx.recurso.tabela}?id=eq.${encodeURIComponent(id)}&eliminado=eq.false`, { method: 'PATCH', body: JSON.stringify({ eliminado: true }) }));
  } catch (erro) { return respostaErro(erro.message || 'Falha ao excluir registro.', 400); }
}
