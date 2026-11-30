import { exigirPermissao, filtrarCampos, resposta, respostaErro, supabase } from '@/lib/backend';

const permissoesBasicas = {
  Gerente: { dashboard: { view: true }, orders: { view: true, create: true, edit: true, delete: true, changeStatus: true, print: true, copyWhatsApp: true }, clients: { view: true, create: true, edit: true, delete: true }, sellers: { view: true, create: true, edit: true, delete: false }, users: { view: true, create: true, edit: true, delete: false, managePermissions: true } },
  Vendedora: { dashboard: { view: true }, orders: { view: true, create: true, edit: true, delete: false, changeStatus: true, print: true, copyWhatsApp: true }, clients: { view: true, create: true, edit: true, delete: false }, sellers: { view: true, create: false, edit: false, delete: false }, users: { view: false, create: false, edit: false, delete: false, managePermissions: false } },
  Atendente: { dashboard: { view: true }, orders: { view: true, create: true, edit: false, delete: false, changeStatus: false, print: true, copyWhatsApp: true }, clients: { view: true, create: true, edit: false, delete: false }, sellers: { view: false, create: false, edit: false, delete: false }, users: { view: false, create: false, edit: false, delete: false, managePermissions: false } }
};

export async function GET(requisicao) {
  try {
    const { resposta: negada } = await exigirPermissao('users', 'view'); if (negada) return negada;
    const busca = new URL(requisicao.url).searchParams.get('busca');
    let caminho = 'usuarios?select=id,nome,email,ativo,perfil,vendedora_id,permissoes&eliminado=eq.false&order=nome.asc';
    if (busca) caminho += `&nome=ilike.*${encodeURIComponent(busca.slice(0, 100))}*`;
    return resposta(await supabase(caminho));
  } catch (erro) { return respostaErro(erro.message || 'Falha ao listar usuários.', 500); }
}
export async function POST(requisicao) {
  try {
    const { resposta: negada } = await exigirPermissao('users', 'create'); if (negada) return negada;
    const corpo = await requisicao.json();
    if (typeof corpo.senha !== 'string' || corpo.senha.length < 8) return respostaErro('A senha deve ter pelo menos 8 caracteres.');
    const nome = String(corpo.nome || '').trim(); const email = String(corpo.email || '').trim().toLowerCase();
    if (nome.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respostaErro('Informe nome e e-mail válidos.');
    const usuario = String(corpo.usuario || email.split('@')[0]).toLowerCase();
    const perfil = corpo.perfil || 'Atendente';
    const { resposta: semPermissao } = await exigirPermissao('users', 'managePermissions');
    const permissoes = semPermissao ? (permissoesBasicas[perfil] || permissoesBasicas.Atendente) : (corpo.permissoes || {});
    const resultado = await supabase('rpc/criar_usuario', { method: 'POST', body: JSON.stringify({ nome_entrada: nome, usuario_entrada: usuario, email_entrada: email, senha_entrada: corpo.senha, perfil_entrada: perfil, vendedora_entrada: corpo.vendedora_id || null, permissoes_entrada: permissoes, ativo_entrada: corpo.ativo !== false }) });
    return resposta(resultado, 201);
  } catch (erro) { return respostaErro(erro.message || 'Falha ao criar usuário.', 400); }
}
export async function PATCH(requisicao) {
  try {
    const { usuario: ator, resposta: negada } = await exigirPermissao('users', 'edit'); if (negada) return negada;
    const corpo = await requisicao.json(); const id = String(corpo.id || ''); if (!id) return respostaErro('Informe o identificador do usuário.');
    const existente = await supabase(`usuarios?id=eq.${encodeURIComponent(id)}&eliminado=eq.false&select=id`);
    if (!existente?.length) return respostaErro('Usuário não encontrado.', 404);
    const dados = filtrarCampos(corpo, { colunas: ['nome','email','ativo','perfil','vendedora_id','permissoes'] });
    if (ator.permissoes?.users?.managePermissions !== true) delete dados.permissoes;
    if (corpo.senha) {
      if (corpo.senha.length < 8) return respostaErro('A senha deve ter pelo menos 8 caracteres.');
      await supabase('rpc/atualizar_senha_usuario', { method: 'POST', body: JSON.stringify({ usuario_id_entrada: id, senha_entrada: corpo.senha }) });
    }
    return resposta(await supabase(`usuarios?id=eq.${encodeURIComponent(id)}&eliminado=eq.false`, { method: 'PATCH', body: JSON.stringify(dados) }));
  } catch (erro) { return respostaErro(erro.message || 'Falha ao atualizar usuário.', 400); }
}
export async function DELETE(requisicao) {
  try {
    const { usuario, resposta: negada } = await exigirPermissao('users', 'delete'); if (negada) return negada;
    const id = new URL(requisicao.url).searchParams.get('id'); if (!id) return respostaErro('Informe o identificador do usuário.');
    if (id === usuario.id) return respostaErro('Não é possível excluir o usuário da sessão atual.');
    return resposta(await supabase(`usuarios?id=eq.${encodeURIComponent(id)}&eliminado=eq.false`, { method: 'PATCH', body: JSON.stringify({ eliminado: true }) }));
  } catch (erro) { return respostaErro(erro.message || 'Falha ao excluir usuário.', 400); }
}
