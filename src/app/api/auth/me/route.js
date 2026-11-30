import { autenticar, resposta, respostaErro } from '@/lib/backend';

export async function GET() {
  try { const usuario = await autenticar(); return usuario ? resposta({ usuario }) : respostaErro('Autenticação necessária.', 401); }
  catch (erro) { return respostaErro(erro.message || 'Falha de autenticação.', 500); }
}
