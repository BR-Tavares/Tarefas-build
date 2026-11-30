// Tela inicial do responsável: todas as missões atribuídas a ele.
// Aba principal: missões ativas. Aba secundária: histórico (concluídas e canceladas).
// Sem sinais nem contagens de cobrança: só o que ajuda a escolher onde trabalhar.

import { esc } from './dom.js';
import { hojeSP, descreverPrazo } from './feriados.js';
import { situacao, dataExibida } from './analise.js';
import { montarObjetosAnalise, ROTULO_SITUACAO } from './adaptador.js';

let aba = 'ativas'; // 'ativas' | 'historico'

// Lista as missões do responsável já com situação e prazo calculados.
export function listarMissoesDoResponsavel(estadoApp) {
  const { missoesMap, subcolecoesMap, membros, equipe } = estadoApp;
  const feriados = equipe?.feriados || [];
  const hoje = hojeSP();
  return Object.values(missoesMap || {}).map((m) => {
    const { g, r } = montarObjetosAnalise(m, subcolecoesMap?.[m.id] || {}, membros);
    const sit = situacao(g, r);
    const prazo = dataExibida(g, r, hoje, feriados);
    return {
      id: m.id,
      codigo: g.codigo,
      titulo: g.titulo,
      sit,
      encerrada: sit === 'concluida' || sit === 'cancelada',
      prazo,
      versaoNaoVista: g.versao > (r.vistoVersao ?? 0),
      semPlano: r.etapas.length === 0,
    };
  });
}

export function renderizarTelaMinhasMissoes(root, estadoApp, { aoAbrirMissao }) {
  const todas = listarMissoesDoResponsavel(estadoApp);
  const ativas = todas
    .filter((x) => !x.encerrada)
    .sort(
      (a, b) =>
        (a.prazo.data || '9999').localeCompare(b.prazo.data || '9999') ||
        a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true })
    );
  const historico = todas
    .filter((x) => x.encerrada)
    .sort((a, b) => b.codigo.localeCompare(a.codigo, 'pt-BR', { numeric: true }));
  const lista = aba === 'ativas' ? ativas : historico;

  root.innerHTML = `
    <div class="container-folha" style="margin-top:16px;">
      <div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;">
        <button type="button" class="btn btn-sm ${aba === 'ativas' ? 'btn-primario' : 'btn-outline-azul'}" data-aba="ativas">
          Minhas missões (${ativas.length})
        </button>
        <button type="button" class="btn btn-sm ${aba === 'historico' ? 'btn-primario' : 'btn-outline-azul'}" data-aba="historico">
          Histórico (${historico.length})
        </button>
      </div>

      ${
        lista.length === 0
          ? `<div class="card" style="text-align:center;padding:24px 16px;">
               <p class="secao-sub">${
                 aba === 'ativas'
                   ? 'Nenhuma missão ativa no momento.'
                   : 'Nenhuma missão concluída ou cancelada ainda.'
               }</p>
             </div>`
          : `<div style="display:flex;flex-direction:column;gap:8px;">
              ${lista.map(renderizarItem).join('')}
             </div>`
      }
    </div>
  `;

  root.querySelectorAll('[data-aba]').forEach((btn) => {
    btn.addEventListener('click', () => {
      aba = btn.getAttribute('data-aba');
      renderizarTelaMinhasMissoes(root, estadoApp, { aoAbrirMissao });
    });
  });
  root.querySelectorAll('[data-abrir-missao]').forEach((el) => {
    el.addEventListener('click', () => aoAbrirMissao?.(el.getAttribute('data-abrir-missao')));
  });
}

function renderizarItem(x) {
  const rot = ROTULO_SITUACAO[x.sit] || { texto: x.sit, classe: 'badge-neutro' };
  const avisos = [];
  if (!x.encerrada && x.versaoNaoVista) avisos.push('Nova versão: leia antes de seguir');
  if (!x.encerrada && x.semPlano && x.sit !== 'entregue') avisos.push('Escreva o plano de etapas');
  return `
    <div class="card" data-abrir-missao="${esc(x.id)}" style="cursor:pointer;padding:12px 14px;">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap;">
        <span class="secao-sub"><strong>${esc(x.codigo)}</strong></span>
        <span class="badge ${rot.classe}" style="font-size:11px;">${esc(rot.texto)}</span>
      </div>
      <div style="font-weight:700;font-size:14.5px;margin:4px 0;">${esc(x.titulo)}</div>
      ${
        x.encerrada
          ? ''
          : `<div class="secao-sub" style="font-size:12px;">${esc(
              descreverPrazo({
                prazoDias: x.prazo.prazoDias,
                ajusteDias: x.prazo.ajusteDias,
                dataEstimada: x.prazo.data,
              })
            )}</div>`
      }
      ${
        avisos.length
          ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">${avisos
              .map((t) => `<span class="badge badge-azul" style="font-size:11px;">${esc(t)}</span>`)
              .join('')}</div>`
          : ''
      }
    </div>
  `;
}
