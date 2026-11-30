import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const horasOito = 8 * 60 * 60;
const limiteRenovacao = 20 * 60;
const cookieAcesso = 'ohana_acesso';
const cookieAtualizacao = 'ohana_atualizacao';

function configuracao() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const segredo = process.env.SEGREDO_TOKENS;
  if (!url || !chave || !segredo) throw new Error('Configure as variáveis do Supabase e SEGREDO_TOKENS no servidor.');
  return { url: url.replace(/\/$/, ''), chave, segredo };
}

export async function supabase(caminho, opcoes = {}) {
  const { url, chave } = configuracao();
  const resposta = await fetch(`${url}/rest/v1/${caminho}`, {
    ...opcoes,
    cache: 'no-store',
    headers: { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...opcoes.headers },
  });
  const texto = await resposta.text();
  let dados;
  try { dados = texto ? JSON.parse(texto) : null; } catch { dados = texto; }
  if (!resposta.ok) throw new Error(dados?.message || dados?.error || 'Falha ao acessar o banco de dados.');
  return dados;
}

const base64url = (valor) => Buffer.from(valor).toString('base64url');
const resumo = (valor) => createHmac('sha256', configuracao().segredo).update(valor).digest('hex');
function criarToken(usuario, sessaoId, validade = horasOito) {
  const agora = Math.floor(Date.now() / 1000);
  const conteudo = base64url(JSON.stringify({ sub: usuario.id, sid: sessaoId, iat: agora, exp: agora + validade }));
  const assinatura = createHmac('sha256', configuracao().segredo).update(conteudo).digest('base64url');
  return `${conteudo}.${assinatura}`;
}
function lerToken(token) {
  if (!token || token.length > 4096) return null;
  const [conteudo, assinatura] = token.split('.');
  if (!conteudo || !assinatura) return null;
  const esperada = createHmac('sha256', configuracao().segredo).update(conteudo).digest();
  let recebida;
  try { recebida = Buffer.from(assinatura, 'base64url'); } catch { return null; }
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) return null;
  try {
    const payload = JSON.parse(Buffer.from(conteudo, 'base64url').toString());
    return payload.exp > Math.floor(Date.now() / 1000) ? payload : null;
  } catch { return null; }
}

function gravarCookies(armazenamento, acesso, atualizacao) {
  const seguro = process.env.NODE_ENV === 'production';
  armazenamento.set(cookieAcesso, acesso, { httpOnly: true, secure: seguro, sameSite: 'lax', path: '/', maxAge: horasOito });
  if (atualizacao) armazenamento.set(cookieAtualizacao, atualizacao, { httpOnly: true, secure: seguro, sameSite: 'lax', path: '/', maxAge: 30 * 86400 });
}
export async function iniciarSessao(usuario) {
  await encerrarSessao();
  const armazenamento = await cookies();
  const sessaoId = randomBytes(24).toString('hex');
  const atualizacao = randomBytes(48).toString('base64url');
  const expira = new Date(Date.now() + 30 * 86400_000).toISOString();
  await supabase('sessoes', { method: 'POST', body: JSON.stringify({ id: sessaoId, usuario_id: usuario.id, hash_atualizacao: resumo(atualizacao), expira_em: expira }) });
  gravarCookies(armazenamento, criarToken(usuario, sessaoId), atualizacao);
}
export async function encerrarSessao() {
  const armazenamento = await cookies();
  const token = lerToken(armazenamento.get(cookieAcesso)?.value);
  const atualizacao = armazenamento.get(cookieAtualizacao)?.value;
  if (token) await supabase(`sessoes?id=eq.${encodeURIComponent(token.sid)}`, { method: 'DELETE' });
  else if (atualizacao) await supabase(`sessoes?hash_atualizacao=eq.${encodeURIComponent(resumo(atualizacao))}`, { method: 'DELETE' });
  armazenamento.set(cookieAcesso, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
  armazenamento.set(cookieAtualizacao, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
}

export async function autenticar({ renovar = true } = {}) {
  const armazenamento = await cookies();
  let payload = lerToken(armazenamento.get(cookieAcesso)?.value);
  if (!payload) {
    const atualizacao = armazenamento.get(cookieAtualizacao)?.value;
    if (!atualizacao) return null;
    const linhas = await supabase(`sessoes?hash_atualizacao=eq.${encodeURIComponent(resumo(atualizacao))}&expira_em=gt.${encodeURIComponent(new Date().toISOString())}&select=id,usuario_id`);
    if (!linhas?.length) return null;
    const usuarios = await supabase(`usuarios?id=eq.${encodeURIComponent(linhas[0].usuario_id)}&ativo=eq.true&eliminado=eq.false&select=id,nome,email,permissoes,vendedora_id`);
    if (!usuarios?.length) return null;
    payload = { sub: usuarios[0].id, sid: linhas[0].id, exp: 0 };
  }
  const sessoes = await supabase(`sessoes?id=eq.${encodeURIComponent(payload.sid)}&usuario_id=eq.${encodeURIComponent(payload.sub)}&expira_em=gt.${encodeURIComponent(new Date().toISOString())}&select=id`);
  if (!sessoes?.length) return null;
  const usuarios = await supabase(`usuarios?id=eq.${encodeURIComponent(payload.sub)}&ativo=eq.true&eliminado=eq.false&select=id,nome,email,permissoes,vendedora_id`);
  if (!usuarios?.length) return null;
  const restante = payload.exp - Math.floor(Date.now() / 1000);
  if (renovar && restante > 0 && restante <= limiteRenovacao) gravarCookies(armazenamento, criarToken(usuarios[0], payload.sid), null);
  if (renovar && restante <= 0) gravarCookies(armazenamento, criarToken(usuarios[0], payload.sid), armazenamento.get(cookieAtualizacao)?.value);
  return usuarios[0];
}

export function permitido(usuario, modulo, acao) {
  return usuario?.permissoes?.[modulo]?.[acao] === true;
}
export function respostaErro(erro, status = 400) {
  return Response.json({ erro }, { status, headers: { 'Cache-Control': 'no-store' } });
}
export function resposta(dados, status = 200) {
  return Response.json(dados, { status, headers: { 'Cache-Control': 'no-store' } });
}
export async function exigirPermissao(modulo, acao) {
  const usuario = await autenticar();
  if (!usuario) return { resposta: respostaErro('Autenticação necessária.', 401) };
  if (!permitido(usuario, modulo, acao)) return { resposta: respostaErro('Você não tem permissão para esta ação.', 403) };
  return { usuario };
}

export const recursos = {
  pedidos: { tabela: 'pedidos', modulo: 'orders', colunas: ['id','codigo','cliente_id','vendedora_id','tipo','dimensoes','data_solicitacao','data_entrega','status','observacoes'], obrigatorios: ['codigo','cliente_id','vendedora_id','tipo','dimensoes','data_solicitacao','data_entrega','status'], filtro: 'codigo' },
  clientes: { tabela: 'clientes', modulo: 'clients', colunas: ['id','nome','cpf','telefone','nascimento','endereco'], obrigatorios: ['nome','cpf','telefone'], filtro: 'nome' },
  vendedoras: { tabela: 'vendedoras', modulo: 'sellers', colunas: ['id','nome','telefone'], obrigatorios: ['nome','telefone'], filtro: 'nome' },
  usuarios: { tabela: 'usuarios', modulo: 'users', colunas: ['id','nome','email','ativo','perfil','vendedora_id','permissoes'], obrigatorios: ['nome','email','ativo','permissoes'], filtro: 'nome' },
};
export function filtrarCampos(corpo, recurso) {
  return Object.fromEntries(recurso.colunas.filter((campo) => campo !== 'id' && corpo[campo] !== undefined).map((campo) => [campo, corpo[campo]]));
}
