// src/components/Header.jsx - Cabeçalho e navegação compartilhada no React

const PAGINAS_DE_ACAO = [
  'acoes',
  'criar-acao',
  'editar-acao',
  'visualizar-acao',
];

export default function Header({ usuario, pagina, aoNavegar, aoSair }) {
  return (
    <>
      <header className="topo">
        <strong>Painel ENADE · Recorte R05</strong>

        <div>
          <span>Olá, {usuario.nome}</span>
          <button onClick={aoSair} className="btn-secundario">
            Sair
          </button>
        </div>
      </header>

      <nav className="navegacao">
        <button
          className={pagina === 'painel' ? 'nav-ativo' : ''}
          onClick={() => aoNavegar('painel')}
        >
          Painel
        </button>

        <button
          className={PAGINAS_DE_ACAO.includes(pagina) ? 'nav-ativo' : ''}
          onClick={() => aoNavegar('acoes')}
        >
          Gerenciar ações
        </button>
      </nav>
    </>
  );
}
