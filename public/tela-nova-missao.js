// Tela Nova Missão / Editar Rascunho / Alterar Cabeçalho (Gestor)

import { esc, mostrarAviso } from './dom.js';
import { hojeSP } from './feriados.js';
import { situacao, diasUteis, somaDiasUteis } from './analise.js';
import { montarObjetosAnalise } from './adaptador.js';
import { db, doc, setDoc, updateDoc, collection } from './firebase-config.js';

function linhasParaArray(texto) {
  return (texto || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function arrayParaLinhas(arr) {
  return (arr || []).join('\n');
}

export function renderizarTelaNovaMissao(root, estadoApp, opcoes = {}) {
  const { equipeId, equipe, usuario, membros, missoesMap, subcolecoesMap } = estadoApp;
  const { missaoExistente = null, pendenciaAlvo = null, aoConcluir } = opcoes;

  const ehAlteracao = Boolean(missaoExistente && missaoExistente.emitidaEm);
  const ehEdicaoRascunho = Boolean(missaoExistente && !missaoExistente.emitidaEm);

  const membrosAtivos = Object.values(membros || {}).filter((m) => m.ativo);

  // Encerramentos de missões anteriores para o gestor reler antes de emitir
  const encerramentos = Object.values(missoesMap || {})
    .map((m) => {
      const subs = subcolecoesMap[m.id] || {};
      const { g, r } = montarObjetosAnalise(m, subs, membros);
      return { g, r, sit: situacao(g, r) };
    })
    .filter((x) => x.sit === 'concluida' || x.g.fraseGestor || x.r.fraseResponsavel);

  const m = missaoExistente || {
    titulo: '',
    responsavelEmail: opcoes.responsavelPadrao || membrosAtivos[0]?.email || '',
    docsUrl: '',
    pastaUrl: '',
    dataEstimada: '',
    prazoDias: null,
    descricao: {
      necessidade: '',
      resultadoEsperado: '',
      tarefa: '',
      entrega: '',
      criterios: [{ condicao: '', verificacao: 'teste' }],
      insumos: '',
    },
    requisitos: {
      precisa: [],
      naoPode: [],
      consultarAntes: [],
    },
  };

  // Prazo inicial do formulário: o prazo em dias da missão; para missões antigas, só com data,
  // converte a data em dias úteis a contar da emissão.
  const prazoInicial = Number.isFinite(m.prazoDias)
    ? m.prazoDias
    : m.dataEstimada && (m.emitidaEm || hojeSP()) < m.dataEstimada
    ? diasUteis(m.emitidaEm || hojeSP(), m.dataEstimada, equipe?.feriados || [])
    : '';

  const criteriosIniciais =
    m.descricao?.criterios?.length > 0
      ? m.descricao.criterios.slice(0, 3)
      : [{ condicao: '', verificacao: 'teste' }];

  root.innerHTML = `
    <div class="container" style="max-width:680px;">
      ${
        encerramentos.length > 0 && !ehAlteracao
          ? `
        <div class="card" style="background:#F8FAFC;">
          <div class="secao-header">
            <h3 class="secao-titulo">Aprendizados de missões encerradas</h3>
            <span class="secao-sub">Releia antes de emitir uma missão parecida</span>
          </div>
          ${encerramentos
            .slice(-4)
            .reverse()
            .map(
              ({ g, r }) => `
              <div style="padding:6px 0;border-top:1px solid var(--border);font-size:12px;">
                <strong>${esc(g.codigo)} — ${esc(g.titulo)}</strong>
                ${
                  r.fraseResponsavel
                    ? `<div><span style="color:var(--muted);">O que faltou na folha (responsável):</span> ${esc(r.fraseResponsavel)}</div>`
                    : ''
                }
                ${
                  g.fraseGestor
                    ? `<div><span style="color:var(--blue);font-weight:600;">O que muda na próxima (gestor):</span> ${esc(g.fraseGestor)}</div>`
                    : ''
                }
              </div>
            `
            )
            .join('')}
        </div>
      `
          : ''
      }

      <div class="card">
        <div class="secao-header">
          <div>
            <h2 class="secao-titulo">
              ${
                ehAlteracao
                  ? `Alterar cabeçalho — ${esc(m.codigo)} (avança para v${(m.versao || 1) + 1})`
                  : ehEdicaoRascunho
                  ? `Editar rascunho — ${esc(m.codigo)}`
                  : 'Nova missão'
              }
            </h2>
            <div class="secao-sub">
              O gestor define o quê (descrição, critérios, requisitos e data estimada); o responsável define o como.
            </div>
          </div>
          ${
            !ehAlteracao && !ehEdicaoRascunho
              ? `
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" id="btn-preencher-bolo" class="btn btn-sm btn-outline-azul" title="Carregar exemplo completo baseado em Lean e TPS">Exemplo: Fazer Bolo (Lean/TPS)</button>
                <button type="button" id="btn-preencher-ms027" class="btn btn-sm btn-outline-azul" title="Carregar exemplo técnico de calibração">Exemplo: Sensor Solo</button>
              </div>
            `
              : ''
          }
        </div>

        ${
          membrosAtivos.length === 0
            ? `
          <div class="aviso-topo">
            <span>Cadastre pelo menos um responsável na tela <strong>Equipe</strong> antes de atribuir uma missão.</span>
          </div>
        `
            : ''
        }

        <form id="form-missao">
          ${
            ehAlteracao
              ? `
            <div class="campo-form">
              <label for="resumo-alteracao">Resumo da alteração (aparece para o responsável junto da nova versão)</label>
              <input id="resumo-alteracao" class="input" type="text" placeholder="Ex.: De acordo: o critério passa a 4 níveis × 3 rep." required />
            </div>
          `
              : ''
          }

          <div class="campo-form">
            <label for="mis-titulo">Título (verbo + objeto)</label>
            <input id="mis-titulo" class="input" type="text" value="${esc(m.titulo)}" placeholder="Ex.: Calibrar sensor de umidade em solo argiloso" required />
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="campo-form">
              <label for="mis-responsavel">Responsável único</label>
              <select id="mis-responsavel" class="select">
                <option value="">Sem responsável ainda (só como rascunho)</option>
                ${membrosAtivos
                  .map(
                    (p) => `
                  <option value="${esc(p.email)}" ${p.email === m.responsavelEmail ? 'selected' : ''}>
                    ${esc(p.nome)} (${esc(p.email)})
                  </option>
                `
                  )
                  .join('')}
              </select>
            </div>
            <div class="campo-form">
              <label for="mis-prazo">Prazo estimado, em dias úteis (a contar da emissão)</label>
              <input id="mis-prazo" class="input" type="number" min="1" max="365" step="1" value="${esc(prazoInicial)}" required />
              <div class="secao-sub" style="font-size:11px;margin-top:2px;">É uma estimativa. O responsável pode ajustá-la; ela nunca muda sozinha.</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="campo-form">
              <label for="mis-docs">Link do PDF da descrição da missão (opcional; é cópia de consulta, a folha prevalece)</label>
              <input id="mis-docs" class="input" type="url" value="${esc(m.docsUrl || '')}" placeholder="https://drive.google.com/... (PDF na pasta do responsável)" />
            </div>
            <div class="campo-form">
              <label for="mis-pasta">Link da Pasta no Drive (opcional)</label>
              <input id="mis-pasta" class="input" type="url" value="${esc(m.pastaUrl || '')}" placeholder="https://drive.google.com/..." />
            </div>
          </div>

          <hr class="divisor" />
          <h3 class="secao-titulo" style="margin-bottom:8px;">Descrição</h3>

          <div class="campo-form">
            <label for="mis-necessidade">Necessidade</label>
            <div class="ajuda">O que precisa ser resolvido, por que importa e que decisão depende disso.</div>
            <textarea id="mis-necessidade" class="textarea" required>${esc(m.descricao?.necessidade || '')}</textarea>
          </div>

          <div class="campo-form">
            <label for="mis-tarefa">Tarefa</label>
            <div class="ajuda">O que fazer, em uma ou duas frases.</div>
            <textarea id="mis-tarefa" class="textarea" required>${esc(m.descricao?.tarefa || '')}</textarea>
          </div>

          <hr class="divisor" />
          <h3 class="secao-titulo" style="margin-bottom:8px;">Requisitos da tarefa (como o trabalho deve ser conduzido)</h3>

          <div class="campo-form">
            <label for="mis-precisa" style="color:var(--green);">REQUISITOS: DEVE (um por linha, começando com "Deve")</label>
            <textarea id="mis-precisa" class="textarea" placeholder="Ex.: Deve registrar todas as leituras, inclusive as descartadas, com o motivo.">${esc(arrayParaLinhas(m.requisitos?.precisa))}</textarea>
          </div>

          <div class="campo-form">
            <label for="mis-naopode" style="color:var(--red);">REQUISITOS: NÃO DEVE (um por linha, começando com "Não deve")</label>
            <textarea id="mis-naopode" class="textarea" placeholder="Ex.: Não deve usar solo de outra classe textural.">${esc(arrayParaLinhas(m.requisitos?.naoPode))}</textarea>
          </div>

          <hr class="divisor" />
          <div class="campo-form">
            <label for="mis-entrega">Formato da entrega</label>
            <div class="ajuda">Documento Google criado pelo responsável, na pasta dele, nome "MS-xxx – título – ENTREGA". Descreva o tipo (Docs ou Sheets) e o conteúdo.</div>
            <input id="mis-entrega" class="input" type="text" value="${esc(m.descricao?.entrega || '')}" required />
          </div>

          <div class="campo-form">
            <label>Critérios de conclusão (até 3, verificáveis olhando o resultado entregue)</label>
            <div class="ajuda">O que se confere na entrega vai aqui. O que limita a conduta durante o trabalho vai em Requisitos. Não repita o mesmo item nos dois.</div>
            <div id="lista-criterios" style="display:flex;flex-direction:column;gap:8px;margin-top:6px;">
              ${[0, 1, 2]
                .map((idx) => {
                  const c = criteriosIniciais[idx] || { condicao: '' };
                  return `
                    <input
                      class="input criterio-condicao"
                      type="text"
                      value="${esc(c.condicao)}"
                      placeholder="${idx === 0 ? 'Ex.: Erro médio ≤ 3 p.p. em 5 níveis × 3 repetições' : 'Critério adicional (opcional)'}"
                      ${idx === 0 ? 'required' : ''}
                    />
                  `;
                })
                .join('')}
            </div>
          </div>

          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap;">
            <button type="button" id="btn-cancelar-form" class="btn">Voltar</button>
            ${
              ehAlteracao
                ? `<button type="submit" data-acao="alterar" class="btn btn-primario">Salvar alteração (v${(m.versao || 1) + 1})</button>`
                : `
                  <button type="submit" data-acao="rascunho" class="btn btn-outline-azul" title="Fica invisível para o responsável até você emitir">Salvar como rascunho</button>
                  <button type="submit" data-acao="emitir" class="btn btn-primario" title="Emite imediatamente na folha do responsável">Emitir missão agora</button>
                `
            }
          </div>
        </form>
      </div>
    </div>
  `;

  root.querySelector('#btn-cancelar-form')?.addEventListener('click', () => {
    if (aoConcluir) aoConcluir();
  });

  root.querySelector('#btn-preencher-bolo')?.addEventListener('click', () => {
    root.querySelector('#mis-titulo').value = 'Produzir lote piloto de 10 bolos de cenoura com cobertura';
    root.querySelector('#mis-data').value = '2026-10-23';
    root.querySelector('#mis-docs').value = 'https://docs.google.com/document/d/pop-bolo-cenoura-tps';
    root.querySelector('#mis-pasta').value = 'https://drive.google.com/drive/folders/lote-piloto-bolo-cenoura';
    root.querySelector('#mis-necessidade').value =
      'Validar a padronização do processo produtivo (Standard Work) e os parâmetros de forneamento do bolo de cenoura para a nova linha da cafeteria, garantindo repetibilidade de sabor, textura e rentabilidade sem desperdício de insumos.';
    root.querySelector('#mis-tarefa').value =
      'Executar mise en place 5S, emulsão líquida, incorporação de secos com poka-yoke de peneiramento, forneamento com monitoramento jidoka de temperatura, cobertura temperada e inspeção sensorial cega.';
    root.querySelector('#mis-entrega').value =
      '10 unidades embaladas e identificadas com etiqueta de lote e validade na bancada de expedição + planilha de controle do lote e relatório fotográfico de corte do miolo na pasta do Drive.';
    const condInputs = root.querySelectorAll('.criterio-condicao');
    if (condInputs[0]) {
      condInputs[0].value = 'Todas as 10 unidades apresentam peso líquido de 450 g ± 15 g após cocção, cobertura e resfriamento.';
    }
    if (condInputs[1]) {
      condInputs[1].value = 'Temperatura interna do miolo atinge entre 93 °C e 96 °C ao término do assamento, sem ponto cru ou queimado na crosta.';
    }
    if (condInputs[2]) {
      condInputs[2].value = 'Cobertura de chocolate com brilho homogêneo, espessura entre 2 mm e 4 mm, sem rachaduras ou cristalização.';
    }
    root.querySelector('#mis-precisa').value = [
      'Trabalho Padronizado (Standard Work): Pesar todos os ingredientes secos e líquidos em balança digital calibrada antes de ligar o forno (mise en place 100% conferido).',
      'Poka-Yoke (À prova de falhas): Peneirar a farinha de trigo e o fermento químico em malha fina para impedir a formação de grumos na massa.',
      'Jidoka (Autonomação / Parada de linha): Se a temperatura do forno oscilar além de ± 5 °C do padrão (180 °C), interromper o lote imediatamente e acionar manutenção antes do forneamento.',
      '5S e Gestão Visual: Manter a bancada limpa e setorizada durante todo o ciclo produtivo (limpeza imediata de qualquer derramamento).',
      'Rastreabilidade: Registrar o número do lote e data de validade de cada matéria-prima utilizada na planilha de produção.',
    ].join('\n');
    root.querySelector('#mis-naopode').value = [
      'Não abrir a porta do forno antes de completar 30 minutos de assamento (evita colapso térmico da aeração do miolo).',
      'Não bater a massa após adicionar o fermento (misturar delicadamente à mão por no máximo 45 segundos para não desenvolver glúten em excesso).',
      'Não desenformar os bolos com temperatura da forma superior a 35 °C (previne fissuras estruturais e perda de unidades).',
      'Não estocar sobras de ingredientes abertos sem vedação hermética e etiqueta com data.',
      'Não reaproveitar calda ou aparas que tenham tido contato com superfícies não sanitizadas.',
    ].join('\n');
  });

  root.querySelector('#btn-preencher-ms027')?.addEventListener('click', () => {
    root.querySelector('#mis-titulo').value = 'Calibrar sensor de umidade em solo argiloso';
    root.querySelector('#mis-data').value = '2026-10-28';
    root.querySelector('#mis-docs').value = 'https://docs.google.com/document/d/exemplo-ms027';
    root.querySelector('#mis-pasta').value = 'https://drive.google.com/drive/folders/exemplo-ms027';
    root.querySelector('#mis-necessidade').value =
      'Saber se o sensor v2 mede bem em solo argiloso para ir ao piloto com agricultores.';
    if (root.querySelector('#mis-resultado')) {
      root.querySelector('#mis-resultado').value =
        'A curva de calibração para solo argiloso, com erro conhecido.';
    }
    root.querySelector('#mis-tarefa').value =
      'Comparar as leituras do sensor com o método gravimétrico em amostras de solo argiloso.';
    root.querySelector('#mis-entrega').value = 'Planilha e curva de calibração na pasta.';
    const condInputs = root.querySelectorAll('.criterio-condicao');
    if (condInputs[0]) {
      condInputs[0].value = 'Erro médio ≤ 3 p.p. frente ao gravimétrico, em 5 níveis × 3 repetições';
    }
    if (root.querySelector('#mis-insumos')) {
      root.querySelector('#mis-insumos').value =
        'Sensor v2, amostras de solo argiloso, balança analítica e estufa no laboratório.';
    }
    root.querySelector('#mis-precisa').value =
      'Registrar todas as leituras, inclusive as descartadas, com o motivo.';
    root.querySelector('#mis-naopode').value = 'Usar solo de outra classe textural.';
    if (root.querySelector('#mis-consultar')) {
      root.querySelector('#mis-consultar').value = 'Mudar o número de níveis ou de repetições.';
    }
  });

  let acaoClicada = ehAlteracao ? 'alterar' : 'emitir';
  root.querySelectorAll('button[type="submit"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      acaoClicada = btn.getAttribute('data-acao') || 'emitir';
    });
  });

  root.querySelector('#form-missao')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const titulo = root.querySelector('#mis-titulo').value.trim();
    const responsavelEmail = root.querySelector('#mis-responsavel').value.trim().toLowerCase();
    if (!responsavelEmail && acaoClicada !== 'rascunho') {
      mostrarAviso('Escolha o responsável para emitir. Sem responsável, salve como rascunho.', 'erro');
      return;
    }
    const prazoDias = parseInt(root.querySelector('#mis-prazo').value, 10);
    if (!Number.isInteger(prazoDias) || prazoDias < 1) {
      mostrarAviso('Informe o prazo estimado em dias úteis (mínimo 1).', 'erro');
      return;
    }
    const docsUrl = root.querySelector('#mis-docs').value.trim();
    const pastaUrl = root.querySelector('#mis-pasta').value.trim();
    const necessidade = root.querySelector('#mis-necessidade').value.trim();
    const resultadoEsperado = (root.querySelector('#mis-resultado')?.value || m.descricao?.resultadoEsperado || '').trim();
    const tarefa = root.querySelector('#mis-tarefa').value.trim();
    const entrega = root.querySelector('#mis-entrega').value.trim();
    const insumos = (root.querySelector('#mis-insumos')?.value || m.descricao?.insumos || '').trim();

    const condInputs = [...root.querySelectorAll('.criterio-condicao')];
    const criteriosExistentes = m.descricao?.criterios || [];
    const criterios = condInputs
      .map((inp, i) => {
        const condicao = inp.value.trim();
        const verificacao = criteriosExistentes[i]?.verificacao || 'teste';
        const idExistente = criteriosExistentes[i]?.id;
        const id = idExistente || `cr-${i + 1}-${Date.now()}`;
        return { id, condicao, verificacao };
      })
      .filter((c) => c.condicao.length > 0);

    if (criterios.length === 0) {
      mostrarAviso('Informe pelo menos um critério de conclusão.', 'erro');
      return;
    }

    const precisa = linhasParaArray(root.querySelector('#mis-precisa').value);
    const naoPode = linhasParaArray(root.querySelector('#mis-naopode').value);
    const consultarAntes = root.querySelector('#mis-consultar') ? linhasParaArray(root.querySelector('#mis-consultar').value) : (m.requisitos?.consultarAntes || []);

    const hoje = hojeSP();
    const agoraIso = new Date().toISOString();

    try {
      if (ehAlteracao) {
        const resumo = root.querySelector('#resumo-alteracao').value.trim();
        const novaVersao = (m.versao || 1) + 1;

        // Identifica quais blocos mudaram para marcar "mudou na vN" na folha
        const mudaram = [];
        if (m.titulo !== titulo) mudaram.push('titulo');
        if (prazoInicial !== prazoDias) mudaram.push('prazoDias');
        if (m.responsavelEmail !== responsavelEmail) mudaram.push('responsavelEmail');
        if ((m.descricao?.necessidade || '') !== necessidade) mudaram.push('necessidade');
        if ((m.descricao?.resultadoEsperado || '') !== resultadoEsperado) mudaram.push('resultadoEsperado');
        if ((m.descricao?.tarefa || '') !== tarefa) mudaram.push('tarefa');
        if ((m.descricao?.entrega || '') !== entrega) mudaram.push('entrega');
        if (JSON.stringify(m.descricao?.criterios || []) !== JSON.stringify(criterios)) mudaram.push('criterios');
        if ((m.descricao?.insumos || '') !== insumos) mudaram.push('insumos');
        if (JSON.stringify(m.requisitos?.precisa || []) !== JSON.stringify(precisa)) mudaram.push('precisa');
        if (JSON.stringify(m.requisitos?.naoPode || []) !== JSON.stringify(naoPode)) mudaram.push('naoPode');
        if (JSON.stringify(m.requisitos?.consultarAntes || []) !== JSON.stringify(consultarAntes)) mudaram.push('consultarAntes');

        const missaoRef = doc(db, 'equipes', equipeId, 'missoes', m.id);
        await updateDoc(missaoRef, {
          titulo,
          responsavelEmail,
          prazoDias,
          dataEstimada: m.emitidaEm ? somaDiasUteis(m.emitidaEm, prazoDias, equipe?.feriados || []) : '',
          docsUrl,
          pastaUrl,
          linksEm: agoraIso,
          versao: novaVersao,
          camposMudaramUltimaVersao: mudaram,
          descricao: { necessidade, resultadoEsperado, tarefa, entrega, criterios, insumos },
          requisitos: { precisa, naoPode, consultarAntes },
        });

        const altRef = doc(collection(db, 'equipes', equipeId, 'missoes', m.id, 'alteracoes'));
        await setDoc(altRef, {
          versao: novaVersao,
          em: hoje,
          resumo,
          pendenciaId: pendenciaAlvo?.id || null,
        });

        if (pendenciaAlvo?.id) {
          await setDoc(
            doc(db, 'equipes', equipeId, 'missoes', m.id, 'respostas', pendenciaAlvo.id),
            {
              em: hoje,
              tipo: 'alteracao',
              texto: resumo,
            }
          );
        }

        mostrarAviso(`Missão atualizada para a versão ${novaVersao}.`, 'sucesso');
        if (aoConcluir) aoConcluir(m.id);
        return;
      }

      // Criação ou edição de rascunho / emissão
      let missaoId = m.id;
      let codigo = m.codigo;
      if (!missaoId) {
        const num = equipe?.proximoNumero || 1;
        codigo = `MS-${String(num).padStart(3, '0')}`;
        missaoId = codigo;
        await updateDoc(doc(db, 'equipes', equipeId), {
          proximoNumero: num + 1,
        });
      }

      const emitidaEm = acaoClicada === 'emitir' ? m.emitidaEm || hoje : null;
      const versaoInicial = emitidaEm ? 1 : 0;
      await setDoc(doc(db, 'equipes', equipeId, 'missoes', missaoId), {
        codigo,
        titulo,
        gestorUid: usuario.uid,
        responsavelEmail,
        docsUrl,
        pastaUrl,
        linksEm: agoraIso,
        emitidaEm,
        prazoDias,
        dataEstimada: emitidaEm ? somaDiasUteis(emitidaEm, prazoDias, equipe?.feriados || []) : '',
        versao: versaoInicial,
        camposMudaramUltimaVersao: [],
        descricao: { necessidade, resultadoEsperado, tarefa, entrega, criterios, insumos },
        requisitos: { precisa, naoPode, consultarAntes },
        fraseGestor: '',
        cancelada: null,
        concluidaEm: null,
      });

      mostrarAviso(
        emitidaEm ? `Missão ${codigo} emitida!` : `Rascunho ${codigo} salvo.`,
        'sucesso'
      );
      if (aoConcluir) aoConcluir(missaoId);
    } catch (err) {
      mostrarAviso('Erro ao salvar missão: ' + err.message, 'erro');
    }
  });
}
