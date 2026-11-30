// Tela Lista de Missões e Painel do Gestor em Tempo Real
// Suporta visualização agrupada por Responsável (missões em execução + rascunhos invisíveis ao responsável)
// e modo Lista Geral / Concluídas. A aba Quadro mostra as missões em colunas por situação
// (rascunhos, em execução, impedidas/em ajuste, entregues, concluídas) com prazo e reação da equipe.

import { esc, mostrarAviso } from './dom.js';
import { hojeSP, formatarDataCurta, formatarDataHora, descreverPrazo } from './feriados.js';
import { linhaPainel, diasUteis, podeVoltarARascunho } from './analise.js';
import {
  montarObjetosAnalise,
  ROTULO_SITUACAO,
  ROTULO_SINAL,
} from './adaptador.js';
import { db, doc, updateDoc } from './firebase-config.js';

let filtroModo = 'quadro'; // 'quadro' | 'por_responsavel' | 'lista_geral' | 'encerradas'
let filtroMembroEmail = 'todos'; // 'todos' | email específico

export function renderizarTelaPainel(root, estadoApp, opcoes = {}) {
  const { equipeId, equipe, membros, missoesMap, subcolecoesMap } = estadoApp;
  const { aoAbrirMissao, aoNovaMissao } = opcoes;
  const feriados = equipe?.feriados || [];
  const hoje = hojeSP();

  const todasLinhas = Object.values(missoesMap || {})
    .map((m) => {
      const subs = subcolecoesMap[m.id] || {};
      const { g, r } = montarObjetosAnalise(m, subs, membros);
      const lp = linhaPainel(g, r, hoje, feriados);
      return { docId: m.id, codigo: g.codigo, lp, g, r };
    })
    .sort((a, b) => b.codigo.localeCompare(a.codigo, 'pt-BR', { numeric: true }));

  const abertas = todasLinhas.filter(
    (x) => x.lp.situacao !== 'concluida' && x.lp.situacao !== 'cancelada'
  );
  const encerradas = todasLinhas.filter(
    (x) => x.lp.situacao === 'concluida' || x.lp.situacao === 'cancelada'
  );

  // No topo: os sinais que notificam o gestor (notifica === true)
  const sinaisQueNotificam = [];
  for (const item of abertas) {
    for (const s of item.lp.sinais) {
      if (s.notifica) {
        sinaisQueNotificam.push({
          docId: item.docId,
          codigo: item.codigo,
          titulo: item.lp.titulo,
          responsavel: item.lp.responsavel,
          ...s,
        });
      }
    }
  }

  const listaMembros = Object.values(membros || {})
    .filter((m) => m.ativo)
    .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));

  root.innerHTML = `
    <div class="container">
      ${
        sinaisQueNotificam.length > 0
          ? `
        <div class="card card-destaque-alerta">
          <div class="secao-header" style="margin-bottom:6px;">
            <h2 class="secao-titulo" style="color:var(--red);">
              Atenção do Gestor (${sinaisQueNotificam.length})
            </h2>
            <span class="secao-sub">Sinais que dependem de resposta ou revisão do gestor</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${sinaisQueNotificam
              .map(
                (sn) => `
              <div
                data-abrir-missao="${esc(sn.docId)}"
                style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:var(--surface);border:1px solid var(--border);border-radius:8px;cursor:pointer;flex-wrap:wrap;"
              >
                <div>
                  <strong>${esc(sn.codigo)} — ${esc(sn.titulo)}</strong>
                  <span class="secao-sub" style="margin-left:6px;">(${esc(sn.responsavel)})</span>
                </div>
                <span class="badge badge-vermelho">
                  ${esc(ROTULO_SINAL[sn.sinal] || sn.sinal)}: ${esc(sn.detalhe)}
                </span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      <!-- BARRA DE CONTROLE: ABAS E AÇÕES -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button
            type="button"
            class="btn btn-sm ${filtroModo === 'quadro' ? 'btn-primario' : 'btn-outline-azul'}"
            data-modo="quadro"
          >
            🗂️ Quadro
          </button>
          <button
            type="button"
            class="btn btn-sm ${filtroModo === 'por_responsavel' ? 'btn-primario' : 'btn-outline-azul'}"
            data-modo="por_responsavel"
          >
            👥 Por Responsável
          </button>
          <button
            type="button"
            class="btn btn-sm ${filtroModo === 'lista_geral' ? 'btn-primario' : 'btn-outline-azul'}"
            data-modo="lista_geral"
          >
            📋 Lista Geral (${abertas.length})
          </button>
          <button
            type="button"
            class="btn btn-sm ${filtroModo === 'encerradas' ? 'btn-primario' : 'btn-outline-azul'}"
            data-modo="encerradas"
          >
            ✅ Concluídas (${encerradas.length})
          </button>
        </div>
        <button type="button" id="btn-painel-nova-missao" class="btn btn-sm btn-primario">
          + Nova missão
        </button>
      </div>

      <!-- SE FOR VISÃO POR RESPONSÁVEL: FILTRO DE MEMBROS E GRUPOS -->
      ${
        filtroModo === 'quadro'
          ? renderizarQuadro({ listaMembros, todasLinhas, hoje, feriados })
          : filtroModo === 'por_responsavel'
          ? renderizarVisaoPorResponsavel({
              listaMembros,
              todasLinhas,
              filtroMembroEmail,
              hoje,
              feriados,
            })
          : filtroModo === 'lista_geral'
          ? renderizarListaPlana(abertas, 'Nenhuma missão aberta no momento.')
          : renderizarListaPlana(encerradas, 'Nenhuma missão concluída ou cancelada ainda.')
      }
    </div>
  `;

  configurarEventosPainel(root, estadoApp, opcoes);
}

// Filtro por membros em chips rápidos (usado no Quadro e na visão por responsável)
function renderizarChipsMembros(listaMembros, filtroMembroEmail) {
  return `
    <div style="display:flex;gap:6px;margin-bottom:14px;overflow-x:auto;padding-bottom:4px;flex-wrap:wrap;">
      <button
        type="button"
        class="badge ${filtroMembroEmail === 'todos' ? 'badge-azul' : 'badge-neutro'}"
        data-filtro-membro="todos"
        style="cursor:pointer;height:28px;font-size:12px;padding:0 12px;"
      >
        Todos (${listaMembros.length})
      </button>
      ${listaMembros
        .map(
          (m) => `
        <button
          type="button"
          class="badge ${filtroMembroEmail === m.email ? 'badge-azul' : 'badge-neutro'}"
          data-filtro-membro="${esc(m.email)}"
          style="cursor:pointer;height:28px;font-size:12px;padding:0 12px;"
        >
          👤 ${esc(m.nome)}
        </button>
      `
        )
        .join('')}
    </div>
  `;
}

const SITUACOES_ATIVAS = ['em_execucao', 'impedida', 'em_ajuste'];

const emailsAtivosDe = (listaMembros) =>
  new Set(listaMembros.map((m) => (m.email || '').toLowerCase()));

const temResponsavelAtivo = (item, emailsAtivos) =>
  emailsAtivos.has((item.g.responsavelEmail || '').toLowerCase());

// Seletor para atribuir (ou trocar) o responsável de um rascunho
function renderizarSeletorResponsavel(item, listaMembros) {
  const atual = (item.g.responsavelEmail || '').toLowerCase();
  return `
    <select
      class="select sel-atribuir"
      data-atribuir-id="${esc(item.docId)}"
      data-codigo="${esc(item.codigo)}"
      style="font-size:11.5px;height:28px;padding:0 6px;max-width:100%;"
      title="Define quem será o responsável. Só vale para rascunhos."
    >
      <option value="">— Atribuir responsável —</option>
      ${listaMembros
        .map(
          (m) =>
            `<option value="${esc(m.email)}" ${(m.email || '').toLowerCase() === atual ? 'selected' : ''}>${esc(m.nome)}</option>`
        )
        .join('')}
    </select>
  `;
}

function renderizarVisaoPorResponsavel({
  listaMembros,
  todasLinhas,
  filtroMembroEmail,
  hoje,
  feriados,
}) {
  const htmlChips = renderizarChipsMembros(listaMembros, filtroMembroEmail);
  const emailsAtivos = emailsAtivosDe(listaMembros);

  // Missões abertas sem responsável cadastrado/ativo: não aparecem em nenhum grupo abaixo
  const orfas = todasLinhas.filter(
    (x) =>
      x.lp.situacao !== 'concluida' &&
      x.lp.situacao !== 'cancelada' &&
      !temResponsavelAtivo(x, emailsAtivos)
  );
  const htmlOrfas =
    filtroMembroEmail === 'todos' && orfas.length > 0
      ? `
    <div class="card" style="margin-bottom:18px;border:1.5px dashed var(--amber);">
      <h3 style="margin:0 0 4px;font-size:15px;font-weight:700;">🧩 Sem responsável ativo (${orfas.length})</h3>
      <div class="secao-sub" style="margin-bottom:10px;font-size:12px;">
        Rascunhos sem responsável. Escolha o responsável e depois emita.
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${orfas.map((x) => renderizarCardQuadro(x, { hoje, feriados, listaMembros, emailsAtivos })).join('')}
      </div>
    </div>
  `
      : '';

  const membrosExibidos =
    filtroMembroEmail === 'todos'
      ? listaMembros
      : listaMembros.filter((m) => m.email === filtroMembroEmail);

  if (membrosExibidos.length === 0) {
    return `
      ${htmlChips}
      <div class="card" style="text-align:center;padding:28px 16px;">
        <p class="secao-sub">Nenhum responsável encontrado. Cadastre membros na aba Equipe.</p>
      </div>
    `;
  }

  const htmlGrupos = membrosExibidos
    .map((membro) => {
      const email = (membro.email || '').toLowerCase();
      const missoesDoMembro = todasLinhas.filter(
        (x) => (x.g.responsavelEmail || '').toLowerCase() === email
      );

      // Missões ativas (em execução, impedida, entregue, em ajuste)
      const ativas = missoesDoMembro.filter(
        (x) =>
          x.lp.situacao !== 'rascunho' &&
          x.lp.situacao !== 'concluida' &&
          x.lp.situacao !== 'cancelada'
      );

      // Rascunhos (missões planejadas pelo gestor que o responsável ainda não vê)
      const rascunhos = missoesDoMembro.filter((x) => x.lp.situacao === 'rascunho');

      // Concluídas
      const concluidas = missoesDoMembro.filter(
        (x) => x.lp.situacao === 'concluida'
      );

      return `
        <div class="card" style="margin-bottom:18px;border:1.5px solid var(--border);">
          <!-- CABEÇALHO DO RESPONSÁVEL -->
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-bottom:1px solid var(--border);padding-bottom:10px;margin-bottom:12px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;">
                <h3 style="margin:0;font-size:16px;font-weight:700;">👤 ${esc(membro.nome)}</h3>
                <span class="badge ${ativas.length > 0 ? 'badge-verde' : 'badge-neutro'}" style="font-size:11px;height:20px;">
                  ${ativas.length > 0 ? `🚀 ${ativas.length} em execução` : '⚪ Sem missão em execução'}
                </span>
                ${
                  rascunhos.length > 0
                    ? `<span class="badge badge-amarelo" style="font-size:11px;height:20px;">📋 Rascunhos: ${rascunhos.length}</span>`
                    : ''
                }
              </div>
              <div class="secao-sub" style="margin-top:2px;font-size:12px;">
                ${esc(membro.email)}
              </div>
            </div>

            <div>
              <button
                type="button"
                class="btn btn-sm btn-outline-azul btn-planejar-membro"
                data-email-membro="${esc(membro.email)}"
                title="Criar rascunho já com ${esc(membro.nome)} selecionado"
              >
                + Novo rascunho ↗
              </button>
            </div>
          </div>

          <!-- SEÇÃO 1: MISSÕES EM EXECUÇÃO -->
          <div style="margin-bottom:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
              <div class="rotulo-campo" style="margin:0;font-size:11.5px;color:var(--text);letter-spacing:0.04em;">
                🚀 EM EXECUÇÃO AGORA (${ativas.length})
              </div>
            </div>

            ${
              ativas.length === 0
                ? `
              <div style="background:var(--surface-inner);border:1px dashed var(--border);border-radius:8px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="secao-sub" style="font-size:12.5px;">
                  Nenhuma missão em execução no momento. Emita um dos rascunhos abaixo ou crie um novo.
                </span>
                ${
                  rascunhos.length > 0
                    ? `<button type="button" class="btn btn-sm btn-primario btn-emitir-rapido" data-emitir-id="${esc(rascunhos[0].docId)}" data-codigo="${esc(rascunhos[0].codigo)}" data-nome="${esc(membro.nome)}">
                        Emitir ${esc(rascunhos[0].codigo)} ↗
                      </button>`
                    : ''
                }
              </div>
            `
                : ativas
                    .map((item) => renderizarCardMissaoAtiva(item))
                    .join('')
            }
          </div>

          <!-- SEÇÃO 2: FILA DE ESPERA / PRÓXIMAS (Rascunhos invisíveis ao responsável) -->
          <div style="margin-bottom:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
              <div class="rotulo-campo" style="margin:0;font-size:11.5px;color:var(--muted);">
                📋 RASCUNHOS (${rascunhos.length}, invisíveis para ${esc(membro.nome)})
              </div>
            </div>

            ${
              rascunhos.length === 0
                ? `
              <div style="font-size:12px;color:var(--muted);padding:6px 0;">
                Nenhum rascunho. Clique em <em>+ Novo rascunho</em> para deixar missões prontas para emitir a ${esc(membro.nome)}.
              </div>
            `
                : `
              <div style="display:flex;flex-direction:column;gap:6px;">
                ${rascunhos.map((item) => renderizarItemRascunho(item, membro)).join('')}
              </div>
            `
            }
          </div>

          <!-- SEÇÃO 3: HISTÓRICO RECENTE CONCLUÍDO -->
          ${
            concluidas.length > 0
              ? `
            <details style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border);font-size:12px;">
              <summary style="cursor:pointer;color:var(--blue);font-weight:600;">
                ✅ Missões concluídas por ${esc(membro.nome)} (${concluidas.length}) ▾
              </summary>
              <div style="display:flex;flex-direction:column;gap:4px;margin-top:6px;">
                ${concluidas
                  .slice(0, 5)
                  .map(
                    (c) => `
                  <div
                    data-abrir-missao="${esc(c.docId)}"
                    style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;background:var(--surface-inner);border-radius:6px;cursor:pointer;"
                  >
                    <span><strong>${esc(c.codigo)}</strong> — ${esc(c.lp.titulo)}</span>
                    <span class="badge badge-concluida" style="font-size:10.5px;height:18px;">Concluída</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </details>
          `
              : ''
          }
        </div>
      `;
    })
    .join('');

  return `
    ${htmlChips}
    ${htmlOrfas}
    ${htmlGrupos}
  `;
}

function renderizarCardMissaoAtiva({ docId, codigo, lp, g, r }) {
  const rotSit = ROTULO_SITUACAO[lp.situacao] || {
    texto: lp.situacao,
    classe: 'badge-neutro',
  };

  // Status de visualização detalhado
  let htmlVisualizacao = '';
  if (lp.versaoNaoVista) {
    htmlVisualizacao = `
      <span class="badge badge-vermelho" style="font-size:11.5px;font-weight:700;" title="O responsável ainda não abriu esta versão da folha">
        ⚠️ Não visualizado pelo responsável
      </span>
    `;
  } else {
    const dataVisto = r.vistoEm || r.ultimoAcessoEm;
    htmlVisualizacao = `
      <span class="badge badge-verde" style="font-size:11.5px;" title="Responsável visualizou a missão">
        ✓ Visto ${dataVisto ? formatarDataHora(dataVisto) : 'pelo responsável'}
      </span>
    `;
  }

  return `
    <div
      class="painel-linha"
      data-abrir-missao="${esc(docId)}"
      style="border:1.5px solid var(--blue);background:var(--surface);margin-bottom:8px;border-radius:8px;padding:12px;"
    >
      <div>
        <div class="meta-codigo">
          <span>
            <strong>${esc(codigo)}</strong> · v${lp.versao}
          </span>
          <span style="margin-left:8px;">${htmlVisualizacao}</span>
        </div>
        <div style="font-weight:700;font-size:15px;margin-top:4px;color:var(--text);">
          ${esc(lp.titulo)}
        </div>
        <div style="display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap;">
          <span class="badge ${rotSit.classe}">${esc(rotSit.texto)}</span>
          <span class="badge badge-neutro" style="font-size:11px;">
            ${esc(descreverPrazo(lp))}
          </span>
        </div>
      </div>

      <div>
        <div style="font-size:13px;">Etapas: <strong>${esc(lp.etapas)}</strong></div>
        <div class="secao-sub" style="margin-top:2px;">
          Último reg.: <strong>${esc(formatarDataCurta(lp.ultimoRegistro))}</strong>
        </div>
      </div>

      <div>
        <div style="font-size:13px;">
          ${
            lp.atividadeAtual
              ? `<strong>${esc(lp.atividadeAtual)}</strong> · ${lp.diasSeguidosNaAtividade} ${
                  lp.diasSeguidosNaAtividade === 1 ? 'dia' : 'dias'
                }`
              : '<span style="color:var(--red);font-weight:600;">Sem registro diário ainda</span>'
          }
        </div>
        ${
          lp.diasOutraMissao > 0 || lp.diasForaDeMissao > 0
            ? `<div class="secao-sub">${lp.diasOutraMissao}d outra · ${lp.diasForaDeMissao}d fora</div>`
            : ''
        }
      </div>

      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;justify-content:center;">
        ${
          lp.sinais.length > 0
            ? lp.sinais
                .map(
                  (s) => `
              <span class="badge ${s.notifica ? 'badge-vermelho' : 'badge-amarelo'}" style="font-size:10.5px;">
                ${esc(ROTULO_SINAL[s.sinal] || s.sinal)}
              </span>
            `
                )
                .join('')
            : ''
        }
        <button type="button" class="btn btn-sm btn-outline-azul" style="font-weight:600;font-size:11.5px;">
          Abrir folha ↗
        </button>
      </div>
    </div>
  `;
}

function renderizarItemRascunho({ docId, codigo, lp }, membro) {
  return `
    <div
      style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--surface-inner);border:1px solid var(--border);border-radius:8px;gap:8px;flex-wrap:wrap;"
    >
      <div style="cursor:pointer;flex:1;min-width:200px;" data-abrir-missao="${esc(docId)}">
        <div style="font-size:12px;color:var(--muted);">
          <strong>${esc(codigo)}</strong> · Rascunho planejado
          ${lp.prazoDias != null ? `· Prazo: ${lp.prazoDias} d úteis` : lp.dataEstimada ? `· Estimada: ${formatarDataCurta(lp.dataEstimada)}` : ''}
        </div>
        <div style="font-weight:600;font-size:13.5px;color:var(--text);margin-top:2px;">
          ${esc(lp.titulo)}
        </div>
      </div>

      <div style="display:flex;gap:6px;align-items:center;">
        <button
          type="button"
          class="btn btn-sm btn-outline-azul"
          data-abrir-missao="${esc(docId)}"
          style="font-size:11.5px;"
        >
          Editar
        </button>
        <button
          type="button"
          class="btn btn-sm btn-primario btn-emitir-rapido"
          data-emitir-id="${esc(docId)}"
          data-codigo="${esc(codigo)}"
          data-nome="${esc(membro.nome)}"
          style="font-size:11.5px;"
          title="Emitir agora para ${esc(membro.nome)}"
        >
          Emitir para ${esc(membro.nome.split(' ')[0])} ↗
        </button>
      </div>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// QUADRO (kanban simplificado do gestor)
// Colunas: Rascunhos → Em execução (inclui impedidas e em ajuste) → Entregues → Concluídas
// ---------------------------------------------------------------------------

const COLUNAS_QUADRO = [
  {
    id: 'rascunhos',
    titulo: '📋 Rascunhos',
    sub: 'Rascunhos, invisíveis ao responsável',
    cor: 'var(--muted)',
    pertence: (x) => x.lp.situacao === 'rascunho',
  },
  {
    id: 'execucao',
    titulo: '🚀 Em execução',
    sub: 'Inclui impedidas e em ajuste (veja o selo do cartão)',
    cor: 'var(--green)',
    pertence: (x) => SITUACOES_ATIVAS.includes(x.lp.situacao),
  },
  {
    id: 'entregues',
    titulo: '📦 Entregues',
    sub: 'Aguardando a sua revisão',
    cor: 'var(--blue)',
    pertence: (x) => x.lp.situacao === 'entregue',
  },
  {
    id: 'concluidas',
    titulo: '✅ Concluídas',
    sub: 'Últimas 5',
    cor: 'var(--muted)',
    pertence: (x) => x.lp.situacao === 'concluida',
  },
];

const temSinal = (lp, nome) => lp.sinais.some((s) => s.sinal === nome);
const estaVencida = (x) =>
  SITUACOES_ATIVAS.includes(x.lp.situacao) && temSinal(x.lp, 'data_estimada_passou');
const semReacao = (x) =>
  (x.lp.situacao === 'em_execucao' || x.lp.situacao === 'em_ajuste') &&
  (x.lp.versaoNaoVista || temSinal(x.lp, 'dias_sem_registro'));

// Mais urgente primeiro: vencida, depois sinal que cobra o gestor, depois qualquer sinal;
// empate pela data estimada mais próxima.
function pesoUrgencia(x) {
  if (estaVencida(x)) return 3;
  if (x.lp.situacao === 'impedida' || x.lp.situacao === 'em_ajuste') return 2;
  if (x.lp.sinais.some((s) => s.notifica)) return 2;
  if (x.lp.sinais.length > 0 || semReacao(x)) return 1;
  return 0;
}

function renderizarQuadro({ listaMembros, todasLinhas, hoje, feriados }) {
  const emailsAtivos = emailsAtivosDe(listaMembros);
  const ctx = { hoje, feriados, listaMembros, emailsAtivos };

  // O filtro de membro esconde o que é de outras pessoas, mas mantém os rascunhos sem responsável
  const visiveis = todasLinhas.filter((x) => {
    if (x.lp.situacao === 'cancelada') return false;
    if (filtroMembroEmail === 'todos') return true;
    if (x.lp.situacao === 'rascunho' && !temResponsavelAtivo(x, emailsAtivos)) return true;
    return (x.g.responsavelEmail || '').toLowerCase() === filtroMembroEmail.toLowerCase();
  });

  const conta = (fn) => visiveis.filter(fn).length;
  const resumo = [
    { rotulo: 'Em execução', n: conta((x) => SITUACOES_ATIVAS.includes(x.lp.situacao)), cor: 'var(--green)' },
    { rotulo: 'Prazo vencido', n: conta(estaVencida), cor: 'var(--red)' },
    { rotulo: 'Sem reação', n: conta(semReacao), cor: 'var(--amber)' },
    { rotulo: 'Aguardando revisão', n: conta((x) => x.lp.situacao === 'entregue'), cor: 'var(--blue)' },
    { rotulo: 'Rascunhos', n: conta((x) => x.lp.situacao === 'rascunho'), cor: 'var(--muted)' },
    {
      rotulo: 'Sem responsável',
      n: conta((x) => x.lp.situacao !== 'concluida' && !temResponsavelAtivo(x, emailsAtivos)),
      cor: 'var(--amber)',
    },
  ];

  const htmlResumo = `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
      ${resumo
        .map(
          (c) => `
        <div style="flex:1 1 110px;background:var(--surface);border:1px solid var(--border);border-top:3px solid ${c.cor};border-radius:8px;padding:6px 10px;">
          <div style="font-size:20px;font-weight:800;line-height:1.1;${c.n > 0 ? '' : 'opacity:0.45;'}">${c.n}</div>
          <div class="secao-sub" style="font-size:11px;">${esc(c.rotulo)}</div>
        </div>`
        )
        .join('')}
    </div>
  `;

  const htmlColunas = COLUNAS_QUADRO.map((col) => {
    let itens = visiveis.filter(col.pertence);
    const total = itens.length;
    if (col.id === 'concluidas') {
      itens = itens.slice(0, 5); // já ordenadas por código, mais novas primeiro
    } else {
      itens = [...itens].sort(
        (a, b) =>
          pesoUrgencia(b) - pesoUrgencia(a) ||
          (a.lp.dataEstimada || '9999').localeCompare(b.lp.dataEstimada || '9999')
      );
    }
    return `
      <div style="flex:1 0 270px;min-width:270px;background:var(--surface-inner);border:1px solid var(--border);border-top:4px solid ${col.cor};border-radius:10px;padding:10px;">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;">
          <div style="font-weight:700;font-size:13.5px;">${col.titulo}</div>
          <span class="badge badge-neutro" style="font-size:11px;height:18px;">${total}</span>
        </div>
        <div class="secao-sub" style="font-size:11px;margin:2px 0 8px;">${esc(col.sub)}</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${
            itens.length === 0
              ? '<div class="secao-sub" style="font-size:12px;padding:6px 2px;">Nada aqui.</div>'
              : itens.map((x) => renderizarCardQuadro(x, ctx)).join('')
          }
        </div>
      </div>
    `;
  }).join('');

  return `
    ${renderizarChipsMembros(listaMembros, filtroMembroEmail)}
    ${htmlResumo}
    <div style="display:flex;gap:10px;overflow-x:auto;align-items:flex-start;padding-bottom:8px;">
      ${htmlColunas}
    </div>
  `;
}

function renderizarCardQuadro(item, ctx) {
  const { docId, codigo, lp, g, r } = item;
  const { hoje, feriados, listaMembros, emailsAtivos } = ctx;
  const sit = lp.situacao;
  const rotSit = ROTULO_SITUACAO[sit] || { texto: sit, classe: 'badge-neutro' };
  const temResp = temResponsavelAtivo(item, emailsAtivos);
  const vencida = estaVencida(item);
  const urgencia = pesoUrgencia(item);
  const corBorda =
    urgencia >= 2 ? 'var(--red)' : urgencia === 1 ? 'var(--amber)' : 'var(--border)';

  // Prazo (em dias úteis; o ajuste do responsável aparece junto, sempre visível)
  let htmlPrazo = '';
  if (sit !== 'concluida' && (lp.prazoDias != null || lp.dataEstimada)) {
    if (vencida) {
      const dias = diasUteis(lp.dataEstimada, hoje, feriados);
      htmlPrazo = `<span class="badge badge-vermelho" style="font-size:11px;">⏰ Passou de ${esc(formatarDataCurta(lp.dataEstimada))}${dias > 0 ? ` · ${dias}d úteis` : ''}</span> <span class="secao-sub" style="font-size:11px;">${esc(descreverPrazo(lp))}</span>`;
    } else {
      htmlPrazo = `<span class="badge badge-neutro" style="font-size:11px;">${esc(descreverPrazo(lp))}</span>`;
    }
  }

  // Reação da equipe (só para quem está trabalhando)
  let htmlReacao = '';
  if (sit === 'em_execucao' || sit === 'em_ajuste') {
    const ponto = lp.versaoNaoVista || lp.sinais.some((s) => s.notifica) ? '🔴' : semReacao(item) ? '🟡' : '🟢';
    const registro = lp.ultimoRegistro
      ? lp.ultimoRegistro === hoje
        ? 'registrou hoje'
        : `últ. registro ${formatarDataCurta(lp.ultimoRegistro)}`
      : 'sem registro diário';
    const acesso = r.ultimoAcessoEm || r.vistoEm;
    htmlReacao = `
      <div style="font-size:11.5px;line-height:1.5;">
        <div>${ponto} ${esc(registro)}${lp.atividadeAtual ? ` · <strong>${esc(lp.atividadeAtual)}</strong>` : ''}</div>
        <div class="secao-sub" style="font-size:11.5px;">
          ${
            lp.versaoNaoVista
              ? '<span style="color:var(--red);font-weight:700;">⚠️ Ainda não abriu esta versão</span>'
              : `👁 ${acesso ? esc(formatarDataHora(acesso)) : 'visto'}`
          } · etapas ${esc(lp.etapas)}
        </div>
      </div>
    `;
  } else if (sit === 'entregue') {
    const entrega = r.entregas.at(-1);
    htmlReacao = `<div class="secao-sub" style="font-size:11.5px;">📦 Entregue ${entrega ? esc(formatarDataHora(entrega.em)) : ''}</div>`;
  } else if (sit === 'impedida') {
    const imp = r.pendencias.filter((p) => p.tipo === 'impedimento' && !p.fechadaEm).at(-1);
    htmlReacao = `<div class="secao-sub" style="font-size:11.5px;">⛔ Impedimento${imp?.abertaEm ? ` aberto em ${esc(formatarDataCurta(imp.abertaEm.slice(0, 10)))}` : ''}</div>`;
  }

  // Sinais (o de prazo já aparece no selo acima)
  const sinaisCard = lp.sinais.filter((s) => s.sinal !== 'data_estimada_passou');
  const htmlSinais = sinaisCard.length
    ? `<div style="display:flex;gap:4px;flex-wrap:wrap;">${sinaisCard
        .map(
          (s) =>
            `<span class="badge ${s.notifica ? 'badge-vermelho' : 'badge-amarelo'}" style="font-size:10.5px;">${esc(ROTULO_SINAL[s.sinal] || s.sinal)}: ${esc(s.detalhe)}</span>`
        )
        .join('')}</div>`
    : '';

  // Ações de rascunho: atribuir e emitir
  let htmlAcoes = '';
  if (sit === 'rascunho') {
    const membro = listaMembros.find(
      (m) => (m.email || '').toLowerCase() === (g.responsavelEmail || '').toLowerCase()
    );
    htmlAcoes = `
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        ${renderizarSeletorResponsavel(item, listaMembros)}
        ${
          membro
            ? `<button type="button" class="btn btn-sm btn-primario btn-emitir-rapido" style="font-size:11.5px;" data-emitir-id="${esc(docId)}" data-codigo="${esc(codigo)}" data-nome="${esc(membro.nome)}">Emitir ↗</button>`
            : '<span class="secao-sub" style="font-size:11px;">Atribua para poder emitir</span>'
        }
      </div>
    `;
  }

  // Missão emitida sem nenhum trabalho pode voltar a rascunho, mantendo o responsável
  if (podeVoltarARascunho(g, r)) {
    htmlAcoes += `
      <div>
        <button type="button" class="btn btn-sm btn-outline-azul btn-voltar-rascunho" style="font-size:11.5px;" data-voltar-id="${esc(docId)}" data-codigo="${esc(codigo)}" title="Ainda sem trabalho: devolve a rascunho, mantendo o responsável">Voltar a rascunho</button>
      </div>
    `;
  }

  const nomeResp = temResp
    ? esc(lp.responsavel)
    : '<span style="color:var(--amber);font-weight:700;">Sem responsável</span>';

  return `
    <div
      data-abrir-missao="${esc(docId)}"
      style="background:var(--surface);border:1px solid var(--border);border-left:4px solid ${corBorda};border-radius:8px;padding:8px 10px;cursor:pointer;display:flex;flex-direction:column;gap:5px;"
    >
      <div style="display:flex;justify-content:space-between;gap:6px;align-items:baseline;">
        <span class="secao-sub" style="font-size:11.5px;"><strong>${esc(codigo)}</strong> · v${lp.versao}</span>
        <span class="badge ${rotSit.classe}" style="font-size:10.5px;">${esc(rotSit.texto)}</span>
      </div>
      <div style="font-weight:700;font-size:13.5px;line-height:1.3;">${esc(lp.titulo)}</div>
      <div style="font-size:12px;">👤 ${nomeResp}</div>
      ${htmlPrazo ? `<div>${htmlPrazo}</div>` : ''}
      ${htmlReacao}
      ${htmlSinais}
      ${htmlAcoes}
    </div>
  `;
}

function renderizarListaPlana(lista, textoVazio) {
  if (lista.length === 0) {
    return `
      <div class="card" style="text-align:center;padding:32px 16px;">
        <p class="secao-sub" style="font-size:13px;">${esc(textoVazio)}</p>
      </div>
    `;
  }

  return `
    <div class="painel-grid">
      ${lista
        .map(({ docId, codigo, lp, g, r }) => {
          const rotSit = ROTULO_SITUACAO[lp.situacao] || {
            texto: lp.situacao,
            classe: 'badge-neutro',
          };
          return `
            <div class="painel-linha" data-abrir-missao="${esc(docId)}">
              <div>
                <div class="meta-codigo">
                  <span>
                    <strong>${esc(codigo)}</strong> · v${lp.versao}
                    ${
                      lp.versaoNaoVista && lp.situacao !== 'rascunho'
                        ? `<span class="badge-mudou">não vista</span>`
                        : ''
                    }
                  </span>
                </div>
                <div style="font-weight:700;font-size:14.5px;margin-top:2px;">${esc(lp.titulo)}</div>
                <div class="secao-sub" style="margin-top:2px;">Responsável: <strong>${esc(lp.responsavel)}</strong></div>
              </div>

              <div>
                <span class="badge ${rotSit.classe}">${esc(rotSit.texto)}</span>
                <div class="secao-sub" style="margin-top:4px;">
                  ${esc(descreverPrazo(lp))}
                </div>
              </div>

              <div>
                <div style="font-size:12.5px;">Etapas: <strong>${esc(lp.etapas)}</strong></div>
                <div class="secao-sub">
                  Últ. reg.: ${esc(formatarDataCurta(lp.ultimoRegistro))}
                </div>
              </div>

              <div>
                <div style="font-size:12.5px;">
                  ${
                    lp.atividadeAtual
                      ? `<strong>${esc(lp.atividadeAtual)}</strong> · ${lp.diasSeguidosNaAtividade} ${
                          lp.diasSeguidosNaAtividade === 1 ? 'dia seguido' : 'dias seguidos'
                        }`
                      : '<span class="secao-sub">Sem atividade registrada</span>'
                  }
                </div>
                ${
                  lp.diasOutraMissao > 0 || lp.diasForaDeMissao > 0
                    ? `<div class="secao-sub">${lp.diasOutraMissao}d outra missão · ${lp.diasForaDeMissao}d fora</div>`
                    : ''
                }
              </div>

              <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end;">
                ${
                  lp.sinais.length === 0
                    ? `<span class="secao-sub">Sem sinais</span>`
                    : lp.sinais
                        .map(
                          (s) => `
                      <span class="badge ${s.notifica ? 'badge-vermelho' : 'badge-amarelo'}">
                        ${esc(ROTULO_SINAL[s.sinal] || s.sinal)}: ${esc(s.detalhe)}
                      </span>
                    `
                        )
                        .join('')
                }
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function configurarEventosPainel(root, estadoApp, opcoes) {
  const { equipeId } = estadoApp;
  const { aoAbrirMissao, aoNovaMissao } = opcoes;

  // Alternar abas principais
  root.querySelectorAll('[data-modo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filtroModo = btn.getAttribute('data-modo');
      renderizarTelaPainel(root, estadoApp, opcoes);
    });
  });

  // Filtro de membros
  root.querySelectorAll('[data-filtro-membro]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filtroMembroEmail = btn.getAttribute('data-filtro-membro');
      renderizarTelaPainel(root, estadoApp, opcoes);
    });
  });

  root.querySelector('#btn-painel-nova-missao')?.addEventListener('click', () => aoNovaMissao?.());

  // Planejar missão para membro específico
  root.querySelectorAll('.btn-planejar-membro').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const email = btn.getAttribute('data-email-membro');
      aoNovaMissao?.({ responsavelPadrao: email });
    });
  });

  // Abrir missão
  root.querySelectorAll('[data-abrir-missao]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-abrir-missao');
      if (id) aoAbrirMissao?.(id);
    });
  });

  // Atribuir responsável a um rascunho (não emite, só define quem será o responsável)
  root.querySelectorAll('.sel-atribuir').forEach((sel) => {
    sel.addEventListener('click', (e) => e.stopPropagation());
    sel.addEventListener('change', async (e) => {
      e.stopPropagation();
      const missaoId = sel.getAttribute('data-atribuir-id');
      const codigo = sel.getAttribute('data-codigo');
      if (!missaoId) return;
      try {
        sel.disabled = true;
        await updateDoc(doc(db, 'equipes', equipeId, 'missoes', missaoId), {
          responsavelEmail: sel.value.trim().toLowerCase(),
        });
        mostrarAviso(
          sel.value ? `Missão ${codigo} atribuída. Falta emitir.` : `Responsável removido de ${codigo}.`,
          'sucesso'
        );
      } catch (err) {
        mostrarAviso('Erro ao atribuir responsável: ' + err.message, 'erro');
        sel.disabled = false;
      }
    });
  });

  // Voltar a rascunho uma missão emitida que ainda não teve trabalho
  root.querySelectorAll('.btn-voltar-rascunho').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const missaoId = btn.getAttribute('data-voltar-id');
      const codigo = btn.getAttribute('data-codigo');
      if (!missaoId) return;
      const ok = window.confirm(
        `Voltar a missão ${codigo} a rascunho?
Ela some da lista do responsável e fica como rascunho, com o nome dele. Ele já foi avisado da emissão; vale combinar por mensagem.`
      );
      if (!ok) return;
      try {
        btn.disabled = true;
        await updateDoc(doc(db, 'equipes', equipeId, 'missoes', missaoId), {
          emitidaEm: null,
          versao: 0,
          camposMudaramUltimaVersao: [],
        });
        mostrarAviso(`Missão ${codigo} voltou a rascunho.`, 'sucesso');
      } catch (err) {
        mostrarAviso('Erro ao voltar a rascunho: ' + err.message, 'erro');
        btn.disabled = false;
      }
    });
  });

  // Emissão rápida de um rascunho
  root.querySelectorAll('.btn-emitir-rapido').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const missaoId = btn.getAttribute('data-emitir-id');
      const codigo = btn.getAttribute('data-codigo');
      const nome = btn.getAttribute('data-nome');
      if (!missaoId) return;

      const confirma = window.confirm(
        `Deseja emitir a missão ${codigo} para ${nome} agora?\nEla ficará visível imediatamente para o responsável.`
      );
      if (!confirma) return;

      const rotuloOriginal = btn.textContent;
      try {
        btn.disabled = true;
        btn.textContent = 'Emitindo...';
        await updateDoc(doc(db, 'equipes', equipeId, 'missoes', missaoId), {
          emitidaEm: hojeSP(),
          versao: 1,
        });
        mostrarAviso(`Missão ${codigo} emitida com sucesso para ${nome}!`, 'sucesso');
      } catch (err) {
        mostrarAviso('Erro ao emitir missão: ' + err.message, 'erro');
        btn.disabled = false;
        btn.textContent = rotuloOriginal;
      }
    });
  });
}
