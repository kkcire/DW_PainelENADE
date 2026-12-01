/**
 * services/api.js
 * Centraliza as chamadas HTTP para o backend PHP.
 *
 * No XAMPP (Windows), a URL padrão costuma ser:
 *   http://localhost/DW_Grupo06_PainelENADE/app
 * No servidor embutido do PHP (php -S localhost:8000 -t app):
 *   http://localhost:8000
 *
 * Se a pasta do projeto no htdocs tiver outro nome, crie frontend/.env.local com:
 *   VITE_API_URL=http://localhost/NOME_DA_PASTA/app
 */

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost/DW_Grupo06_PainelENADE/app';

/**
 * Função auxiliar para comunicação com a API.
 * Aceita tanto JSON quanto FormData.
 */
export async function requisicaoApi(endpoint, opcoes = {}) {
  const ehFormData = opcoes.body instanceof FormData;

  const headers = {
    Accept: 'application/json',
    ...(opcoes.body && !ehFormData
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(opcoes.headers || {}),
  };

  let resposta;

  try {
    resposta = await fetch(`${API_BASE_URL}/${endpoint}`, {
      ...opcoes,
      credentials: 'include',
      headers,
    });
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor. Verifique se o Apache está rodando e se a URL da API (VITE_API_URL) está correta.'
    );
  }

  const texto = await resposta.text();

  let dados = {};

  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch {
      throw new Error('O servidor retornou uma resposta inválida.');
    }
  }

  // Sessão PHP expirou (ou foi encerrada): avisa o App para voltar à tela de login.
  // O login.php devolve 401 para senha errada, então ele fica de fora.
  if (resposta.status === 401 && endpoint !== 'login.php') {
    window.dispatchEvent(new Event('sessao-expirada'));
  }

  if (!resposta.ok || dados.sucesso === false) {
    throw new Error(dados.erro || 'Erro ao comunicar com o servidor.');
  }

  return dados;
}

/**
 * O backend devolve o anexo como caminho relativo à pasta app/ (ex.: "uploads/evidencia_x.pdf").
 * Como o React roda em outra origem (localhost:5173), o link precisa apontar para o backend.
 */
export function urlAnexo(caminhoRelativo) {
  if (!caminhoRelativo) return null;
  return `${API_BASE_URL}/${caminhoRelativo}`;
}

// AUTENTICAÇÃO

export function verificarSessao() {
  return requisicaoApi('login.php', {
    method: 'GET',
  });
}

export function fazerLogin(login, senha) {
  return requisicaoApi('login.php', {
    method: 'POST',
    body: JSON.stringify({ login, senha }),
  });
}

export function fazerLogout() {
  return requisicaoApi('logout.php', {
    method: 'POST',
  });
}

// PAINEL

export function carregarPainel(idOferta = null, ano = null) {
  const parametros = new URLSearchParams();

  if (idOferta) parametros.set('id_oferta', idOferta);
  if (ano) parametros.set('ano', ano);

  const consulta = parametros.toString();

  return requisicaoApi(`painel.php${consulta ? `?${consulta}` : ''}`, {
    method: 'GET',
  });
}

// AÇÕES

export function listarAcoes() {
  return requisicaoApi('acoes/listar.php', {
    method: 'GET',
  });
}

/**
 * Lista as ofertas (Curso · Grau · Modalidade) para o <select> do formulário.
 * O endpoint acoes/listar.php já devolve as ofertas junto com as ações.
 */
export async function listarOfertas() {
  const dados = await listarAcoes();
  return dados.ofertas ?? [];
}

export function criarAcao(dados) {
  return requisicaoApi('acoes/criar.php', {
    method: 'POST',
    body: dados,
  });
}

export function editarAcao(id, dados) {
  dados.append('id_acao', id);

  return requisicaoApi('acoes/editar.php', {
    method: 'POST',
    body: dados,
  });
}

export function visualizarAcao(id) {
  const parametros = new URLSearchParams({
    id_acao: id,
  });

  return requisicaoApi(`acoes/visualizar.php?${parametros}`, {
    method: 'GET',
  });
}

export function excluirAcao(id) {
  return requisicaoApi('acoes/excluir.php', {
    method: 'POST',
    body: JSON.stringify({ id_acao: id }),
  });
}
