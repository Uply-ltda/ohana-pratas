import { autenticar, resposta, respostaErro } from '@/lib/backend';

export async function POST() {
  try { const usuario = await autenticar(); return usuario ? resposta({ usuario }) : respostaErro('Sessão expirada. Entre novamente.', 401); }
  catch (erro) { return respostaErro(erro.message || 'Falha ao renovar sessão.', 500); }
}
