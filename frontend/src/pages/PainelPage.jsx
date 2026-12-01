
import { useEffect, useState } from 'react';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  ReferenceLine,
} from 'recharts';

import { carregarPainel } from '../services/api';

function formatarNumero(valor, casas = 2) {
  if (valor === null || valor === undefined || Number.isNaN(Number(valor))) {
    return '—';
  }

  return Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

/**
 * PainelPage.jsx - Dashboard de indicadores do ENADE.
 * Consome app/painel.php (?id_oferta=&ano=), que devolve cobertura, cards,
 * comparativo FG × CE, síntese, série histórica e resumo de ações da oferta.
 */
export default function PainelPage() {
  // null = deixa o backend escolher (1ª oferta e edição mais recente)
  const [filtro, setFiltro] = useState({ idOferta: null, ano: null });
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true; // ignora respostas antigas se o filtro mudar antes de terminar

    setCarregando(true);
    setErro('');

    carregarPainel(filtro.idOferta, filtro.ano)
      .then((resposta) => {
        if (ativo) setDados(resposta.dados);
      })
      .catch((erroApi) => {
        if (ativo) setErro(erroApi.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [filtro]);

  if (!dados) {
    if (carregando) {
      return <p className="carregando-centro">Carregando indicadores...</p>;
    }

    return (
      <div className="alerta-erro">
        {erro || 'Não foi possível carregar o painel.'}
      </div>
    );
  }

  const {
    filtros,
    selecionado,
    cobertura,
    cards,
    comparativo_fg_ce: comparativo,
    sintese,
    historico,
    resumo_historico: resumoHistorico,
    resumo_acoes: resumoAcoes,
  } = dados;

  const idOfertaAtual = filtro.idOferta ?? selecionado.id_oferta ?? '';
  const anoAtual = filtro.ano ?? selecionado.ano ?? '';

  function alterarOferta(evento) {
    setFiltro({
      idOferta: Number(evento.target.value),
      ano: anoAtual || null,
    });
  }

  function alterarAno(evento) {
    setFiltro({
      idOferta: idOfertaAtual || null,
      ano: Number(evento.target.value),
    });
  }

  const dadosGrafico = historico.map((item) => ({
    ano: String(item.ano),
    conceito: item.conceito_continuo,
    formacaoGeral: item.nota_formacao_geral,
    componenteEspecifico: item.nota_componente_especifico,
  }));

  const legendaSerie = resumoHistorico
    ? `${resumoHistorico.total_edicoes} edições · ${resumoHistorico.edicoes_oficiais} oficial(is) e ${resumoHistorico.edicoes_simulados} simulada(s)`
    : 'Sem série histórica';

  return (
    <div className={`painel ${carregando ? 'painel-carregando' : ''}`}>
      <section className="painel-cabecalho">
        <div>
          <h1>Visão geral</h1>
          <p>
            Acompanhe os indicadores e resultados do ENADE.
          </p>
        </div>

        <span className="painel-recorte">
          Recorte {cobertura?.recorte ?? 'R05'}
          {cobertura?.nome ? ` · ${cobertura.nome}` : ''}
        </span>
      </section>

      <section className="indicadores">
        <div className="card-indicador">
          <h3>Ofertas</h3>
          <p>{cobertura?.ofertas ?? '—'}</p>
          <span>Cursos cadastrados</span>
        </div>

        <div className="card-indicador">
          <h3>Resultados</h3>
          <p>{cobertura?.resultados ?? '—'}</p>
          <span>
            {cobertura?.primeiro_ano
              ? `Edições de ${cobertura.primeiro_ano} a ${cobertura.ultimo_ano}`
              : 'Registros disponíveis'}
          </span>
        </div>

        <div className="card-indicador">
          <h3>Oficiais</h3>
          <p>{cobertura?.resultados_oficiais ?? '—'}</p>
          <span>Dados do INEP</span>
        </div>

        <div className="card-indicador">
          <h3>Simulados</h3>
          <p>{cobertura?.resultados_simulados ?? '—'}</p>
          <span>Dados didáticos</span>
        </div>
      </section>

      <section className="filtros-painel">
        <div className="filtros-grupo">
          <div>
            <label htmlFor="filtro-oferta">Oferta</label>
            <select
              id="filtro-oferta"
              value={idOfertaAtual}
              onChange={alterarOferta}
            >
              {filtros.ofertas.map((oferta) => (
                <option key={oferta.id_oferta} value={oferta.id_oferta}>
                  {oferta.rotulo}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filtro-ano">Edição</label>
            <select
              id="filtro-ano"
              value={anoAtual}
              onChange={alterarAno}
            >
              {filtros.anos.map((ano) => (
                <option key={ano} value={ano}>
                  {ano}
                </option>
              ))}
            </select>
          </div>
        </div>

        {cards && (
          <span
            className={`badge-origem ${cards.eh_oficial ? 'badge-oficial' : 'badge-simulado'}`}
          >
            {cards.origem_rotulo}
          </span>
        )}
      </section>

      {erro && <div className="alerta-erro">{erro}</div>}

      {dados.sem_dados ? (
        <div className="painel-conteudo">
          <h2>Sem dados</h2>
          <p>{dados.mensagem_sem_dados}</p>
        </div>
      ) : (
        <>
          <section className="indicadores">
            <div className="card-indicador">
              <h3>Conceito ENADE</h3>
              <p>{cards.conceito_faixa}</p>
              <span>
                Contínuo {formatarNumero(cards.conceito_continuo, 4)}
                {cards.rotulo_variacao_faixa &&
                  ` · ${cards.rotulo_variacao_faixa} vs ${cards.ano_anterior}`}
              </span>
            </div>

            <div className="card-indicador">
              <h3>Participação</h3>
              <p>{formatarNumero(cards.participacao_pct, 1)}%</p>
              <span>
                {cards.participantes} de {cards.inscritos} inscritos
              </span>
            </div>

            <div className="card-indicador">
              <h3>Formação Geral</h3>
              <p>{formatarNumero(cards.nota_formacao_geral, 1)}</p>
              <span>Nota média (0 a 100)</span>
            </div>

            <div className="card-indicador">
              <h3>Componente Específico</h3>
              <p>{formatarNumero(cards.nota_componente_especifico, 1)}</p>
              <span>Nota média (0 a 100)</span>
            </div>
          </section>

          <section className="painel-detalhes">
            <div className="painel-conteudo">
              <h2>Formação Geral × Componente Específico ({selecionado.ano})</h2>

              <div className="barra-item">
                <div className="barra-rotulo">
                  <span>Formação Geral</span>
                  <strong>{formatarNumero(comparativo.formacao_geral, 2)}</strong>
                </div>
                <div className="barra-trilho">
                  <div
                    className="barra-preenchida barra-fg"
                    style={{ width: `${comparativo.barra_fg_pct}%` }}
                  />
                </div>
              </div>

              <div className="barra-item">
                <div className="barra-rotulo">
                  <span>Componente Específico</span>
                  <strong>{formatarNumero(comparativo.componente_especifico, 2)}</strong>
                </div>
                <div className="barra-trilho">
                  <div
                    className="barra-preenchida barra-ce"
                    style={{ width: `${comparativo.barra_ce_pct}%` }}
                  />
                </div>
              </div>

              <p>{comparativo.resumo}</p>
            </div>

            <div className="painel-conteudo sintese-lista">
              <h2>Síntese</h2>

              <div>
                <h3>Leitura do grupo</h3>
                <p>{sintese.leitura_grupo}</p>
              </div>

              <div>
                <h3>Ponto forte</h3>
                <p>{sintese.ponto_forte}</p>
              </div>

              <div>
                <h3>Ponto de atenção</h3>
                <p>{sintese.ponto_atencao}</p>
              </div>

              <small className="aviso-origem">
                {sintese.aviso_origem}
                {sintese.fonte_oficial && (
                  <>
                    {' '}
                    <a href={sintese.fonte_oficial} target="_blank" rel="noreferrer">
                      Ver fonte
                    </a>
                  </>
                )}
              </small>
            </div>
          </section>
        </>
      )}

      <section className="graficos">
        <div className="card-grafico">
          <div className="grafico-cabecalho">
            <h2>Evolução do conceito contínuo</h2>
            <span>{legendaSerie}</span>
          </div>

          {dadosGrafico.length === 0 ? (
            <p>Sem série histórica para esta oferta.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dadosGrafico}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="ano" />
                <YAxis domain={[0, 5]} />
                <Tooltip formatter={(valor) => formatarNumero(valor, 4)} />
                <ReferenceLine
                  x={String(selecionado.ano)}
                  stroke="#d97706"
                  strokeDasharray="4 4"
                />
                <Line
                  type="monotone"
                  dataKey="conceito"
                  name="Conceito contínuo"
                  stroke="#2563eb"
                  strokeWidth={3}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card-grafico">
          <div className="grafico-cabecalho">
            <h2>Desempenho por área</h2>
            <span>{legendaSerie}</span>
          </div>

          {dadosGrafico.length === 0 ? (
            <p>Sem série histórica para esta oferta.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dadosGrafico}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="ano" />
                <YAxis domain={[0, 100]} />
                <Tooltip formatter={(valor) => formatarNumero(valor, 2)} />
                <Legend />

                <Bar
                  dataKey="formacaoGeral"
                  name="Formação Geral"
                  fill="#2563eb"
                />

                <Bar
                  dataKey="componenteEspecifico"
                  name="Componente Específico"
                  fill="#0f766e"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="painel-detalhes">
        <div className="painel-conteudo">
          <h2>Série histórica da oferta</h2>

          {resumoHistorico ? (
            <ul className="resumo-lista">
              <li>
                <span>Média do conceito contínuo</span>
                <strong>{formatarNumero(resumoHistorico.media_conceito_continuo, 4)}</strong>
              </li>
              <li>
                <span>Média de participação</span>
                <strong>{formatarNumero(resumoHistorico.media_participacao_pct, 1)}%</strong>
              </li>
              <li>
                <span>Melhor edição</span>
                <strong>
                  {resumoHistorico.melhor_edicao.ano} ({formatarNumero(resumoHistorico.melhor_edicao.conceito_continuo, 4)})
                </strong>
              </li>
              <li>
                <span>Pior edição</span>
                <strong>
                  {resumoHistorico.pior_edicao.ano} ({formatarNumero(resumoHistorico.pior_edicao.conceito_continuo, 4)})
                </strong>
              </li>
            </ul>
          ) : (
            <p>Sem série histórica para esta oferta.</p>
          )}
        </div>

        <div className="painel-conteudo">
          <h2>Ações de acompanhamento da oferta</h2>

          <ul className="resumo-lista">
            <li>
              <span>Total</span>
              <strong>{resumoAcoes?.total ?? 0}</strong>
            </li>
            <li>
              <span className="status-acao status-planejada">Planejada</span>
              <strong>{resumoAcoes?.planejada ?? 0}</strong>
            </li>
            <li>
              <span className="status-acao status-em-andamento">Em andamento</span>
              <strong>{resumoAcoes?.em_andamento ?? 0}</strong>
            </li>
            <li>
              <span className="status-acao status-concluída">Concluída</span>
              <strong>{resumoAcoes?.concluida ?? 0}</strong>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
