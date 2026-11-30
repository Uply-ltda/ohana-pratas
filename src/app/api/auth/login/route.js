import { iniciarSessao, resposta, respostaErro, supabase } from '@/lib/backend';

export async function POST(requisicao) {
  try {
    const { email, senha } = await requisicao.json();
    if (typeof email !== 'string' || typeof senha !== 'string' || !email.trim() || !senha || senha.length > 200) return respostaErro('Informe login e senha válidos.');
    const resultado = await supabase('rpc/verificar_login', { method: 'POST', body: JSON.stringify({ email_entrada: email.trim().toLowerCase(), senha_entrada: senha }) });
    const usuario = Array.isArray(resultado) ? resultado[0] : resultado;
    if (!usuario) return respostaErro('Login ou senha incorretos, ou usuário inativo.', 401);
    await iniciarSessao(usuario);
    return resposta({ usuario });
  } catch (erro) { return respostaErro(erro.message || 'Não foi possível entrar.', erro.message?.includes('Configure') ? 500 : 400); }
}
