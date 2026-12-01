
import { useEffect, useState } from 'react';
import { listarOfertas, urlAnexo } from '../services/api';

// Mesmas regras do UploadEvidenciaService.php (o backend valida de novo)
const TAMANHO_MAXIMO_ANEXO = 2 * 1024 * 1024;
const EXTENSOES_PERMITIDAS = ['pdf', 'png', 'jpg', 'jpeg'];

export default function AcaoForm({
  acao = null,
  aoSalvar,
  aoCancelar,
  carregando = false,
  erro = ''
}) {
  const [formulario, setFormulario] = useState({
    id_oferta: '',
    titulo: '',
    descricao: '',
    responsavel: '',
    prazo: '',
    situacao: 'Planejada'
  });

  const [anexo, setAnexo] = useState(null);
  const [removerAnexo, setRemoverAnexo] = useState(false);
  const [erroLocal, setErroLocal] = useState('');

  const [ofertas, setOfertas] = useState([]);
  const [erroOfertas, setErroOfertas] = useState('');

  useEffect(() => {
    let ativo = true;

    listarOfertas()
      .then((lista) => {
        if (ativo) setOfertas(lista);
      })
      .catch((erroApi) => {
        if (ativo) setErroOfertas(erroApi.message);
      });

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (acao) {
      setFormulario({
        id_oferta: acao.id_oferta ? String(acao.id_oferta) : '',
        titulo: acao.titulo ?? '',
        descricao: acao.descricao ?? '',
        responsavel: acao.responsavel ?? '',
        prazo: acao.prazo ? String(acao.prazo).slice(0, 10) : '',
        situacao: acao.situacao ?? 'Planejada'
      });
      setRemoverAnexo(false);
    }
  }, [acao]);

  function atualizarCampo(evento) {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));
  }

  function selecionarAnexo(evento) {
    const arquivo = evento.target.files[0] ?? null;
    setErroLocal('');

    if (!arquivo) {
      setAnexo(null);
      return;
    }

    const extensao = arquivo.name.split('.').pop().toLowerCase();

    if (!EXTENSOES_PERMITIDAS.includes(extensao)) {
      setErroLocal('Formato de arquivo não permitido. Envie apenas PDF, PNG ou JPG/JPEG.');
      evento.target.value = '';
      setAnexo(null);
      return;
    }

    if (arquivo.size > TAMANHO_MAXIMO_ANEXO) {
      setErroLocal('O arquivo ultrapassa o limite máximo permitido de 2 MB.');
      evento.target.value = '';
      setAnexo(null);
      return;
    }

    setAnexo(arquivo);
  }

  function enviarFormulario(evento) {
    evento.preventDefault();

    const dados = new FormData();

    Object.entries(formulario).forEach(([campo, valor]) => {
      dados.append(campo, valor);
    });

    if (anexo) {
      dados.append('anexo', anexo);
    } else if (removerAnexo) {
      dados.append('remover_anexo', '1');
    }

    aoSalvar(dados);
  }

  const mensagemErro = erroLocal || erro;

  return (
    <form className="form-padrao acao-form" onSubmit={enviarFormulario}>
      {mensagemErro && <div className="alerta-erro">{mensagemErro}</div>}

      <div className="campo">
        <label htmlFor="titulo">Título da ação</label>
        <input
          id="titulo"
          name="titulo"
          value={formulario.titulo}
          onChange={atualizarCampo}
          required
          maxLength={150}
          placeholder="Ex.: Reforço em conteúdos de formação geral"
        />
      </div>

      <div className="campo">
        <label htmlFor="id_oferta">Oferta</label>
        <select
          id="id_oferta"
          name="id_oferta"
          value={formulario.id_oferta}
          onChange={atualizarCampo}
          required
        >
          <option value="">Selecione a oferta</option>
          {ofertas.map((oferta) => (
            <option key={oferta.id_oferta} value={String(oferta.id_oferta)}>
              {oferta.rotulo}
            </option>
          ))}
        </select>
        {erroOfertas && <small className="campo-dica">{erroOfertas}</small>}
      </div>

      <div className="campo">
        <label htmlFor="descricao">Descrição</label>
        <textarea
          id="descricao"
          name="descricao"
          value={formulario.descricao}
          onChange={atualizarCampo}
          required
          rows="4"
          placeholder="Descreva os objetivos e atividades da ação"
        />
      </div>

      <div className="campo">
        <label htmlFor="responsavel">Responsável</label>
        <input
          id="responsavel"
          name="responsavel"
          value={formulario.responsavel}
          onChange={atualizarCampo}
          required
          maxLength={100}
          placeholder="Nome do responsável"
        />
      </div>

      <div className="campo">
        <label htmlFor="prazo">Prazo</label>
        <input
          id="prazo"
          name="prazo"
          type="date"
          value={formulario.prazo}
          onChange={atualizarCampo}
          required
        />
      </div>

      <div className="campo">
        <label htmlFor="situacao">Situação</label>
        <select
          id="situacao"
          name="situacao"
          value={formulario.situacao}
          onChange={atualizarCampo}
        >
          <option value="Planejada">Planejada</option>
          <option value="Em andamento">Em andamento</option>
          <option value="Concluída">Concluída</option>
        </select>
      </div>

      <div className="campo">
        <label htmlFor="anexo">
          {acao?.tem_anexo ? 'Substituir anexo (opcional)' : 'Anexo (opcional)'}
        </label>

        {acao?.tem_anexo && (
          <div className="anexo-atual">
            Anexo atual:{' '}
            <a href={urlAnexo(acao.anexo_url)} target="_blank" rel="noreferrer">
              {acao.anexo_nome_original || 'Abrir anexo'}
            </a>
          </div>
        )}

        <input
          id="anexo"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          onChange={selecionarAnexo}
        />
        <small className="campo-dica">PDF, PNG ou JPG com até 2 MB.</small>

        {acao?.tem_anexo && (
          <label className="campo-checkbox">
            <input
              type="checkbox"
              checked={removerAnexo && !anexo}
              disabled={Boolean(anexo)}
              onChange={(evento) => setRemoverAnexo(evento.target.checked)}
            />
            Remover anexo atual
          </label>
        )}
      </div>

      <div className="acoes-form-botoes">
        <button
          type="submit"
          className="btn-primario"
          disabled={carregando}
        >
          {carregando ? 'Salvando...' : 'Salvar ação'}
        </button>

        <button
          type="button"
          className="btn-secundario"
          onClick={aoCancelar}
          disabled={carregando}
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
