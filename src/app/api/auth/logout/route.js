import { encerrarSessao, resposta, respostaErro } from '@/lib/backend';

export async function POST() {
  try { await encerrarSessao(); return resposta({ mensagem: 'Sessão encerrada.' }); }
  catch (erro) { return respostaErro(erro.message || 'Falha ao encerrar sessão.', 500); }
}
