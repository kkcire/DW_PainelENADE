
import { useEffect, useState } from 'react';

import Header from './components/Header';
import Footer from './components/Footer';
import LoginPage from './pages/LoginPage';
import PainelPage from './pages/PainelPage';
import ListaAcoesPage from './pages/acoes/ListaAcoesPage';
import CriarAcaoPage from './pages/acoes/CriarAcaoPage';
import EditarAcaoPage from './pages/acoes/EditarAcaoPage';
import VisualizarAcaoPage from './pages/acoes/VisualizarAcaoPage';

import { fazerLogout, verificarSessao } from './services/api';

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [verificando, setVerificando] = useState(true);
  const [avisoLogin, setAvisoLogin] = useState('');

  const [pagina, setPagina] = useState('painel');
  const [acaoSelecionada, setAcaoSelecionada] = useState(null);
  const [atualizacaoAcoes, setAtualizacaoAcoes] = useState(0);

  useEffect(() => {
    verificarSessao()
      .then((dados) => {
        if (dados.autenticado) {
          setUsuario(dados.usuario);
        }
      })
      .catch(() => {
        setUsuario(null);
      })
      .finally(() => {
        setVerificando(false);
      });
  }, []);

  useEffect(() => {
    function abrirCadastro() {
      setPagina('criar-acao');
    }

    function abrirEdicao(evento) {
      setAcaoSelecionada(evento.detail);
      setPagina('editar-acao');
    }

    function abrirVisualizacao(evento) {
      setAcaoSelecionada(evento.detail);
      setPagina('visualizar-acao');
    }

    // Disparado pelo services/api.js quando o backend responde 401 (sessão expirada)
    function sessaoExpirada() {
      setUsuario(null);
      setPagina('painel');
      setAcaoSelecionada(null);
      setAvisoLogin('Sua sessão expirou. Entre novamente para continuar.');
    }

    window.addEventListener('nova-acao', abrirCadastro);
    window.addEventListener('editar-acao', abrirEdicao);
    window.addEventListener('visualizar-acao', abrirVisualizacao);
    window.addEventListener('sessao-expirada', sessaoExpirada);

    return () => {
      window.removeEventListener('nova-acao', abrirCadastro);
      window.removeEventListener('editar-acao', abrirEdicao);
      window.removeEventListener('visualizar-acao', abrirVisualizacao);
      window.removeEventListener('sessao-expirada', sessaoExpirada);
    };
  }, []);

  async function handleLogout() {
    try {
      await fazerLogout();
    } catch {
      // Mesmo se a requisição falhar, a tela volta para o login
    } finally {
      setUsuario(null);
      setPagina('painel');
      setAcaoSelecionada(null);
      setAvisoLogin('');
    }
  }

  function voltarParaLista() {
    setPagina('acoes');
    setAcaoSelecionada(null);
  }

  function concluirOperacao() {
    setAtualizacaoAcoes((anterior) => anterior + 1);
    voltarParaLista();
  }

  if (verificando) {
    return <p className="carregando-centro">Carregando...</p>;
  }

  if (!usuario) {
    return (
      <LoginPage
        aviso={avisoLogin}
        aoLogar={(usr) => {
          setAvisoLogin('');
          setUsuario(usr);
        }}
      />
    );
  }

  return (
    <div className="container">
      <Header
        usuario={usuario}
        pagina={pagina}
        aoNavegar={setPagina}
        aoSair={handleLogout}
      />

      <main>
        {pagina === 'painel' && (
          <PainelPage />
        )}

        {pagina === 'acoes' && (
          <ListaAcoesPage key={atualizacaoAcoes} />
        )}

        {pagina === 'criar-acao' && (
          <CriarAcaoPage
            aoVoltar={voltarParaLista}
            aoConcluir={concluirOperacao}
          />
        )}

        {pagina === 'editar-acao' && (
          <EditarAcaoPage
            id={acaoSelecionada}
            aoVoltar={voltarParaLista}
            aoConcluir={concluirOperacao}
          />
        )}

        {pagina === 'visualizar-acao' && (
          <VisualizarAcaoPage
            id={acaoSelecionada}
            aoVoltar={voltarParaLista}
            aoEditar={(id) => {
              setAcaoSelecionada(id);
              setPagina('editar-acao');
            }}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
