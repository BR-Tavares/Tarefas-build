// Tarefas-build v2 — Produção com Firebase Firestore e Auth
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  onAuthStateChanged,
  db,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  onSnapshot,
  getDocs,
} from './firebase-config.js';
import { registrarTokenNotificacao } from './notificacoes.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');

const EQUIPE_ID = 'principal';
const PHILOSOPHY_VERSION = '1';

// PWA: permite instalar no celular e mantém o app disponível offline
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// Avisos push: só para quem entrou com conta Google (não para perfis de demonstração)
function podeAtivarAvisos() {
  return !!state.user?.uid && 'Notification' in window && Notification.permission === 'default';
}
async function ativarAvisos() {
  if (!state.user?.uid) return;
  const ok = await registrarTokenNotificacao(EQUIPE_ID, { uid: state.user.uid, email: state.user.email }, state.user.role);
  if (ok) render();
}

const INITIAL_USERS = [
  { id: 'gestor', name: 'Gestor (André Tavares)', email: 'andre.leonardo1978@gmail.com', role: 'gestor', active: true },
  { id: 'rulfe', name: 'Rulfe', email: 'rulfe@exemplo.com', role: 'responsavel', active: true },
  { id: 'rilen', name: 'Rilen Lima', email: 'rilen@exemplo.com', role: 'responsavel', active: true },
  { id: 'ana', name: 'Ana', email: 'ana@exemplo.com', role: 'responsavel', active: true },
  { id: 'bruno', name: 'Bruno', email: 'bruno@exemplo.com', role: 'responsavel', active: true }
];

const INITIAL_SUPPLIES = [
  { id: 'sup-1', name: 'Bancada de ensaio e medição' },
  { id: 'sup-2', name: 'Sensor padrão de referência calibrado' },
  { id: 'sup-3', name: 'Acesso ao Google Drive da equipe' },
  { id: 'sup-4', name: 'Acesso ao repositório GitHub' },
  { id: 'sup-5', name: 'Amostras físicas de teste' }
];

const INITIAL_TASKS = [
  {
    "id": "f40d0186-2122-498c-8a6a-6c3b690de650",
    "code": "MS-005",
    "title": "Levantar custos e viabilidade da rastreabilidade bovina",
    "need": "Subsidiar a decisão de investimento da nossa PoC ou de recomendação a produtores parceiros com dados reais sobre o custo de implantação/operação e o retorno financeiro da rastreabilidade bovina com assistência técnica.",
    "work": "Levantar os custos de aquisição, implantação e manutenção dos 5 métodos mais usuais de rastreabilidade bovina e correlacioná-los com o ganho financeiro documentado em estudos reais de assistência técnica (como o caso PECSA).",
    "deliveryFormat": "Estudo de viabilidade técnica e econômica em Google Sheets/Docs na pasta do responsável, nome \"MS-005 – Levantar custos e viabilidade da rastreabilidade bovina – ENTREGA\", com tabela comparativa de custos versus retornos.",
    "assigneeId": "rulfe",
    "assigneeEmail": "rulfe@exemplo.com",
    "estimatedDate": "2026-11-19",
    "criteria": [
      {
        "id": "15fa89d8-94cf-4757-beec-f53166fd65d7",
        "text": "Tabela comparativa contendo os 5 métodos levantados com custos discriminados (aquisição, instalação e manutenção anual) e fontes de cotação documentadas."
      },
      {
        "id": "d531f883-7e72-4643-aca2-4385966e2364",
        "text": "Relação custo-benefício calculada para cada método baseada no ganho de peso e agregação de valor com assistência técnica de casos reais documentados."
      },
      {
        "id": "a84edf67-927b-403c-b71b-0fe449b77b51",
        "text": "Quadro síntese apontando limitações operacionais e o porte de rebanho mínimo recomendado para viabilidade de cada método."
      }
    ],
    "requirements": [
      "Deve utilizar dados e cotações com fontes reais e identificadas (ano corrente ou literatura técnica consolidada).",
      "Deve considerar casos reais documentados de pecuária de corte (ex.: PECSA ou estudos com ganho de peso comprovado).",
      "Não deve utilizar estimativas genéricas ou desprovidas de fonte declarada.",
      "Não deve omitir custos recorrentes de manutenção, reposição de brincos/tags ou infraestrutura de leitura."
    ],
    "folderUrl": "https://drive.google.com/drive/folders/1Bda1iz7a-kwmUyoA2eN5VmwYNla_8Oj1?usp=drive_link",
    "descriptionUrl": "",
    "version": 1,
    "revision": 2,
    "issuedAt": "2026-11-05T15:27:25.460Z",
    "canceledAt": null,
    "createdAt": "2026-11-05T15:27:25.457Z",
    "steps": [],
    "supplies": [],
    "planOwnerId": null,
    "viewed": null,
    "acceptances": [],
    "issues": [],
    "deliveries": [],
    "learning": "",
    "logs": [],
    "events": [
      {
        "id": "7e031d8e-c15b-4666-8d54-50a3f1b93f68",
        "at": "2026-11-05T15:27:25.457Z",
        "userId": "gestor",
        "type": "create",
        "summary": "Rascunho criado."
      },
      {
        "id": "be57c81a-f5b3-47af-961e-adcab9902943",
        "at": "2026-11-05T15:27:25.460Z",
        "userId": "gestor",
        "type": "issue",
        "summary": "Tarefa emitida para alinhamento e aceite."
      }
    ]
  },
  {
    "id": "eec2f356-e6f5-46a6-89e0-69b5cbfe0a3a",
    "code": "MS-004",
    "title": "Avaliar a nova folha de tarefas v2",
    "need": "Saber se o novo fluxo de alinhamento prévio, aceite do compromisso e foco diário da v2 resolve as dúvidas da v1 e proporciona clareza sem gerar atrito burocrático na equipe.",
    "work": "Percorrer o ciclo completo de uma tarefa na nova versão (leitura da filosofia, elaboração do plano de etapas, alinhamento, aceite, registro diário e entrega), documentando os pontos de atrito e as melhorias observadas frente à versão anterior.",
    "deliveryFormat": "Documento Google Docs na pasta do responsável, intitulado \"MS-004 – Avaliar a nova folha de tarefas v2 – ENTREGA\", contendo análise comparativa das etapas e lista de pontos de fricção ou validação.",
    "assigneeId": "rilen",
    "assigneeEmail": "rilen@exemplo.com",
    "estimatedDate": "2026-11-12",
    "criteria": [
      {
        "id": "7f94dd25-0524-49f6-a820-019600f72089",
        "text": "Relatório com análise dos 4 momentos do ciclo (preparação, aceite, foco diário e entrega) documentado no Google Docs."
      },
      {
        "id": "ca96dfa3-4887-4e7d-9ca6-14c6da762ff7",
        "text": "Mínimo de 3 comparações observáveis de usabilidade entre a v1 e a v2 registradas com sugestões práticas."
      }
    ],
    "requirements": [
      "Deve testar tanto no computador quanto no celular (interface responsiva).",
      "Deve registrar dificuldades reais encontradas durante o fluxo sem atenuar críticas.",
      "Não deve sugerir inclusão de pontuações de desempenho, rankings ou aprovação prévia do plano pelo gestor."
    ],
    "folderUrl": "https://github.com/BR-Tavares/Tarefas-build",
    "descriptionUrl": "",
    "version": 0,
    "revision": 1,
    "issuedAt": null,
    "canceledAt": null,
    "createdAt": "2026-11-05T15:27:25.449Z",
    "steps": [],
    "supplies": [],
    "planOwnerId": null,
    "viewed": null,
    "acceptances": [],
    "issues": [],
    "deliveries": [],
    "learning": "",
    "logs": [],
    "events": [
      {
        "id": "5bbccd75-f175-4237-b359-d529dad2abba",
        "at": "2026-11-05T15:27:25.449Z",
        "userId": "gestor",
        "type": "create",
        "summary": "Rascunho criado."
      },
      {
        "id": "c5c5feb7-7098-4168-843c-8f83d5d3e7a7",
        "at": "2026-11-05T15:27:25.455Z",
        "userId": "gestor",
        "type": "issue",
        "summary": "Tarefa emitida para alinhamento e aceite."
      },
      {
        "id": "4cb95ced-ef13-4546-99d1-88280dfded7b",
        "at": "2026-11-05T16:01:27.575Z",
        "userId": "rilen",
        "type": "view",
        "summary": "Folha aberta; abertura não equivale a aceite."
      }
    ]
  },
  {
    "id": "b7770d2f-a762-4a5c-9a0c-a2337f031212",
    "code": "MS-001",
    "title": "Avaliar o sensor de umidade",
    "need": "Decidir o próximo passo com base em uma entrega verificável.",
    "work": "Comparar as leituras do sensor com a medição de referência e descrever os limites observados.",
    "deliveryFormat": "Documento de autoria do responsável, com dados e conclusão.",
    "assigneeId": "ana",
    "assigneeEmail": "ana@exemplo.com",
    "estimatedDate": "2026-11-12",
    "criteria": [
      { "id": "b3a899e3-6b78-49be-a7d5-d45d5b1732d0", "text": "Dados das comparações registrados com as condições de medição." },
      { "id": "750f718b-6085-4a64-8d33-811e66d705ce", "text": "Erro calculado e conclusão sustentada pelos dados." }
    ],
    "requirements": [],
    "folderUrl": "",
    "descriptionUrl": "",
    "version": 1,
    "revision": 2,
    "issuedAt": "2026-11-05T13:54:21.109Z",
    "canceledAt": null,
    "createdAt": "2026-11-05T13:54:21.109Z",
    "steps": [],
    "supplies": ["Bancada de ensaio e medição", "Sensor padrão de referência calibrado"],
    "planOwnerId": null,
    "viewed": null,
    "acceptances": [],
    "issues": [],
    "deliveries": [],
    "learning": "",
    "logs": [],
    "events": []
  },
  {
    "id": "49c2a67d-086e-4db7-b761-5c4df1172aa4",
    "code": "MS-002",
    "title": "Organizar o procedimento de atendimento",
    "need": "Decidir o próximo passo com base em uma entrega verificável.",
    "work": "Documentar o atendimento atual e propor uma melhoria a partir das dificuldades encontradas.",
    "deliveryFormat": "Documento de autoria do responsável, com dados e conclusão.",
    "assigneeId": "bruno",
    "assigneeEmail": "bruno@exemplo.com",
    "estimatedDate": "2026-11-12",
    "criteria": [
      { "id": "a95a7c96-9388-4629-b664-78ecd0675b12", "text": "Fluxo atual descrito com responsáveis e passagens." },
      { "id": "ab43b024-0b6d-48aa-825e-4961e5dee023", "text": "Melhoria proposta acompanhada da dificuldade que resolve." }
    ],
    "requirements": [],
    "folderUrl": "",
    "descriptionUrl": "",
    "version": 1,
    "revision": 2,
    "issuedAt": "2026-11-05T13:54:21.109Z",
    "canceledAt": null,
    "createdAt": "2026-11-05T13:54:21.109Z",
    "steps": [],
    "supplies": ["Acesso ao Google Drive da equipe"],
    "planOwnerId": null,
    "viewed": null,
    "acceptances": [],
    "issues": [],
    "deliveries": [],
    "learning": "",
    "logs": [],
    "events": []
  },
  {
    "id": "67c635b4-49b0-4013-9b5c-4795a3c54ce2",
    "code": "MS-003",
    "title": "Revisar o roteiro de demonstração",
    "need": "Decidir o próximo passo com base em uma entrega verificável.",
    "work": "Preparar a demonstração curta de uma tarefa completa.",
    "deliveryFormat": "Documento de autoria do responsável, com dados e conclusão.",
    "assigneeId": "ana",
    "assigneeEmail": "ana@exemplo.com",
    "estimatedDate": "2026-11-12",
    "criteria": [
      { "id": "4072e650-7f8a-44ef-8f47-715fb0f0c645", "text": "Roteiro inclui preparação, aceite, dúvida e entrega." }
    ],
    "requirements": [],
    "folderUrl": "",
    "descriptionUrl": "",
    "version": 0,
    "revision": 1,
    "issuedAt": null,
    "canceledAt": null,
    "createdAt": "2026-11-05T13:54:21.109Z",
    "steps": [],
    "supplies": [],
    "planOwnerId": null,
    "viewed": null,
    "acceptances": [],
    "issues": [],
    "deliveries": [],
    "learning": "",
    "logs": [],
    "events": []
  }
];

let state = {
  user: null,
  users: [...INITIAL_USERS],
  tasks: [],
  supplies: [...INITIAL_SUPPLIES],
  learnings: [],
  philosophyVersion: PHILOSOPHY_VERSION
};

let selected = null;
let screen = 'tasks'; // 'tasks' | 'history'
let viewMode = 'kanban'; // 'kanban' | 'grid'
let filters = { search: '', assignee: '', status: '' };
let noticeTimer;

const labels = {
  rascunho: 'Rascunho',
  em_preparacao: 'Preparando o aceite',
  em_execucao: 'Em execução',
  impedida: 'Com impedimento',
  em_revisao: 'Aguardando revisão',
  em_ajuste: 'Entrega em ajuste',
  concluida: 'Concluída',
  cancelada: 'Cancelada'
};

const productLabels = {
  atende: 'Produto atende',
  nao_atende: 'Produto não atende',
  inconclusivo: 'Resultado inconclusivo'
};

const esc = (v = '') => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const date = v => v ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', ...(v.includes('T') ? { timeStyle: 'short' } : {}) }).format(new Date(v.includes('T') ? v : `${v}T12:00:00`)) : '—';
const name = id => state.users.find(u => u.id === id || u.email === id)?.name || id || 'Sem responsável';
const task = () => state.tasks.find(t => t.id === selected);
const manager = () => state.user?.role === 'gestor';
const closed = t => ['concluida', 'cancelada'].includes(t.status);
const badge = t => `<span class="badge ${esc(t.status)}">${esc(labels[t.status] || t.status)}</span>`;

function toast(message, error = false) {
  const n = document.querySelector('#notice');
  if (!n) return;
  n.textContent = message;
  n.className = error ? 'error' : '';
  n.style.display = 'block';
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => n.style.display = 'none', 6500);
}

function taskState(t) {
  const currentAcceptance = [...(t.acceptances || [])].reverse().find(a => a.version === t.version && (a.userId === t.assigneeId || a.userId === t.assigneeEmail)) || null;
  const delivery = (t.deliveries || []).filter(d => d.version === t.version).at(-1);
  let status;
  if (t.canceledAt) status = 'cancelada';
  else if (!t.issuedAt) status = 'rascunho';
  else if (!currentAcceptance) status = 'em_preparacao';
  else if (delivery?.review?.criteria?.every(c => c.accepted)) status = 'concluida';
  else if (delivery && !delivery.review) status = 'em_revisao';
  else if ((t.issues || []).some(i => !i.closedAt && i.kind === 'impedimento')) status = 'impedida';
  else if (delivery?.review) status = 'em_ajuste';
  else status = 'em_execucao';
  return {
    ...t,
    steps: t.steps || [],
    supplies: t.supplies || [],
    issues: t.issues || [],
    deliveries: t.deliveries || [],
    events: t.events || [],
    logs: t.logs || [],
    acceptances: t.acceptances || [],
    status,
    currentAcceptance
  };
}

// Inicialização e Conexão em Tempo Real com Firestore
let unsubs = [];
function clearListeners() {
  unsubs.forEach(u => typeof u === 'function' && u());
  unsubs = [];
}

const isLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);

async function boot() {
  onAuthStateChanged(auth, async (authUser) => {
    clearListeners();
    if (!authUser) {
      // Perfil demo somente em ambiente de desenvolvimento local (localhost)
      const demoUser = isLocalhost ? localStorage.getItem('tarefas_demo_user') : null;
      if (demoUser) {
        state.user = JSON.parse(demoUser);
        initFirestoreSync();
      } else {
        localStorage.removeItem('tarefas_demo_user');
        state.user = null;
        renderLogin();
      }
      return;
    }

    const email = (authUser.email || '').toLowerCase().trim();
    const isGestor = email === 'andre.leonardo1978@gmail.com';
    const matchMember = state.users.find(u => u.email?.toLowerCase().trim() === email);

    state.user = {
      uid: authUser.uid,
      id: matchMember?.id || email.split('@')[0],
      name: authUser.displayName || matchMember?.name || email,
      email: email,
      role: isGestor ? 'gestor' : (matchMember?.role === 'gestor' ? 'gestor' : 'responsavel'),
      philosophyVersion: localStorage.getItem('tarefas_phil_' + email) || null
    };

    localStorage.removeItem('tarefas_demo_user');
    initFirestoreSync();
    if ('Notification' in window && Notification.permission === 'granted') {
      registrarTokenNotificacao(EQUIPE_ID, { uid: authUser.uid, email }, state.user.role).catch(() => {});
    }
  });
}

function initFirestoreSync() {
  const userEmail = (state.user?.email || '').toLowerCase().trim();

  // 1. Escuta tarefas_v2 (Gestor escuta todas; Responsável escuta apenas as atribuídas a ele)
  const tarefasCol = collection(db, 'equipes', EQUIPE_ID, 'tarefas_v2');
  const tarefasQuery = manager()
    ? tarefasCol
    : query(tarefasCol, where('assigneeEmail', '==', userEmail));

  const unsubTarefas = onSnapshot(tarefasQuery, async (snapshot) => {
    if (snapshot.empty && manager()) {
      // Primeiro acesso: Popula as tarefas iniciais no Firestore
      for (const t of INITIAL_TASKS) {
        await setDoc(doc(db, 'equipes', EQUIPE_ID, 'tarefas_v2', t.id), t);
      }
      for (const s of INITIAL_SUPPLIES) {
        await setDoc(doc(db, 'equipes', EQUIPE_ID, 'supplies_v2', s.id), s);
      }
      return;
    }

    const tasksRaw = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    // Ordena por código decrescente
    tasksRaw.sort((a, b) => (b.code || '').localeCompare(a.code || ''));

    // Filtra tarefas acessíveis ao usuário
    state.tasks = tasksRaw
      .filter(t => manager() || (Boolean(t.issuedAt) && (t.assigneeEmail === userEmail || t.assigneeId === state.user.id || t.assigneeId === userEmail)))
      .map(taskState);

    // Aprendizados consolidados
    state.learnings = tasksRaw
      .filter(t => t.learning && t.learning.trim())
      .map(t => ({
        taskId: t.id,
        code: t.code,
        title: t.title,
        assigneeId: t.assigneeId,
        assigneeName: name(t.assigneeId),
        learning: t.learning,
        completedAt: t.deliveries?.find(d => d.review?.criteria?.every(c => c.accepted))?.review?.at || t.createdAt
      }));

    render();
  }, (err) => {
    console.error('Erro ao sincronizar tarefas:', err);
    // Modo fallback local: responsável NUNCA vê tarefas de outros membros
    if (!state.tasks.length) {
      const fallbackList = manager()
        ? INITIAL_TASKS
        : INITIAL_TASKS.filter(t => Boolean(t.issuedAt) && (t.assigneeEmail === userEmail || t.assigneeId === state.user.id));
      state.tasks = fallbackList.map(taskState);
      render();
    }
  });
  unsubs.push(unsubTarefas);

  // 2. Escuta supplies_v2
  const suppliesCol = collection(db, 'equipes', EQUIPE_ID, 'supplies_v2');
  const unsubSupplies = onSnapshot(suppliesCol, (snapshot) => {
    if (!snapshot.empty) {
      state.supplies = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      state.supplies.sort((a, b) => a.name.localeCompare(b.name));
      render();
    }
  }, (err) => console.warn('Supplies sync:', err));
  unsubs.push(unsubSupplies);

  // 3. Escuta membros_v2 (Gestão da Equipe)
  const membrosCol = collection(db, 'equipes', EQUIPE_ID, 'membros_v2');
  const unsubMembros = onSnapshot(membrosCol, async (snapshot) => {
    if (snapshot.empty && manager()) {
      for (const u of INITIAL_USERS) {
        await setDoc(doc(db, 'equipes', EQUIPE_ID, 'membros_v2', u.id), u);
      }
      return;
    }
    if (!snapshot.empty) {
      state.users = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      state.users.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      if (state.user && !state.user.isDemo) {
        const match = state.users.find(u => u.email?.toLowerCase() === state.user.email?.toLowerCase());
        if (match) {
          state.user.id = match.id;
          state.user.name = state.user.name || match.name;
          if (state.user.email !== 'andre.leonardo1978@gmail.com') {
            state.user.role = match.role || 'responsavel';
          }
        }
      }
      render();
    }
  }, (err) => console.warn('Membros sync:', err));
  unsubs.push(unsubMembros);
}

// Execução de Ações
async function perform(fn) {
  const buttons = [...document.querySelectorAll('button[type=submit]')];
  buttons.forEach(b => b.disabled = true);
  try {
    await fn();
  } catch (e) {
    toast(e.message, true);
  } finally {
    buttons.forEach(b => b.disabled = false);
  }
}

async function mutateTask(t, updater) {
  const tRef = doc(db, 'equipes', EQUIPE_ID, 'tarefas_v2', t.id);
  const updated = structuredClone(t);
  updater(updated);
  updated.revision = (updated.revision || 1) + 1;
  await setDoc(tRef, updated);
}

async function action(type, data = {}, t = task()) {
  if (!t) throw new Error('Abra uma tarefa primeiro.');
  const now = new Date().toISOString();
  const u = state.user;

  await mutateTask(t, (cur) => {
    const addEvent = (summary) => {
      if (!cur.events) cur.events = [];
      cur.events.push({ id: crypto.randomUUID(), at: now, userId: u.id, type, summary });
    };

    switch (type) {
      case 'issue':
        cur.issuedAt = now;
        cur.version = 1;
        addEvent('Tarefa emitida para alinhamento e aceite.');
        break;
      case 'view':
        cur.viewed = { userId: u.id, version: cur.version, at: now };
        addEvent('Folha aberta; abertura não equivale a aceite.');
        break;
      case 'plan':
        cur.steps = (data.steps || []).map(s => ({
          id: s.id || crypto.randomUUID(),
          text: (s.text || '').trim(),
          done: s.done === true
        }));
        if (Array.isArray(data.supplies)) {
          cur.supplies = [...new Set(data.supplies.map(s => String(s).trim()).filter(Boolean))];
        }
        cur.planOwnerId = u.id;
        addEvent('Plano de etapas e insumos atualizado pelo responsável.');
        break;
      case 'accept':
        if (!cur.acceptances) cur.acceptances = [];
        cur.acceptances.push({
          id: crypto.randomUUID(),
          userId: u.id,
          version: cur.version,
          steps: structuredClone(cur.steps),
          at: now,
          philosophyVersion: PHILOSOPHY_VERSION,
          aligned: true
        });
        addEvent('Compromisso assumido após leitura, plano e alinhamento.');
        break;
      case 'open_issue':
        if (!cur.issues) cur.issues = [];
        cur.issues.push({
          id: crypto.randomUUID(),
          text: (data.text || '').trim(),
          kind: data.kind || 'duvida',
          openedAt: now,
          openedBy: u.id,
          response: null,
          respondedAt: null,
          closedAt: null
        });
        addEvent('Pendência aberta pelo responsável.');
        break;
      case 'respond_issue':
        const issueToResp = cur.issues.find(i => i.id === data.issueId);
        if (issueToResp) {
          issueToResp.response = (data.response || '').trim();
          issueToResp.respondedAt = now;
          addEvent('Gestor respondeu; confirmação da resolução permanece com o responsável.');
        }
        break;
      case 'close_issue':
        const issueToClose = cur.issues.find(i => i.id === data.issueId);
        if (issueToClose) {
          issueToClose.resolution = (data.resolution || 'Resposta confirmada pelo responsável.').trim();
          issueToClose.closedAt = now;
          addEvent('Responsável confirmou a resolução da pendência.');
        }
        break;
      case 'log':
        if (!cur.logs) cur.logs = [];
        const existingIdx = cur.logs.findIndex(l => l.date === data.date);
        const entry = { date: data.date, activity: data.activity, ...(data.hours !== undefined ? { hours: Number(data.hours) } : {}) };
        if (existingIdx >= 0) cur.logs[existingIdx] = entry;
        else cur.logs.push(entry);
        cur.logs.sort((a, b) => a.date.localeCompare(b.date));
        addEvent(`Foco diário registrado para ${data.date}.`);
        break;
      case 'deliver':
        if (!cur.deliveries) cur.deliveries = [];
        cur.deliveries.push({
          id: crypto.randomUUID(),
          at: now,
          userId: u.id,
          version: cur.version,
          url: data.url,
          criteria: data.criteria,
          review: null
        });
        addEvent('Responsável registrou a entrega e a declaração por critério.');
        break;
      case 'review':
        const d = cur.deliveries.find(d => d.id === data.deliveryId);
        if (d) {
          d.review = {
            at: now,
            userId: u.id,
            criteria: data.criteria,
            product: data.product,
            note: data.note || ''
          };
          addEvent('Entrega revisada por critério; conclusão do produto registrada separadamente.');
        }
        break;
      case 'learning':
        cur.learning = (data.text || '').trim();
        addEvent('Aprendizado pessoal atualizado.');
        break;
      case 'cancel':
        cur.canceledAt = now;
        cur.cancelReason = (data.reason || '').trim();
        addEvent(`Tarefa cancelada: ${cur.cancelReason}`);
        break;
      case 'unissue':
        cur.issuedAt = null;
        cur.version = 0;
        addEvent('Tarefa recolhida para rascunho pelo gestor.');
        break;
      case 'edit':
        Object.assign(cur, data);
        if (data.toDraft) {
          cur.issuedAt = null;
          cur.version = 0;
          addEvent('Tarefa recolhida para rascunho pelo gestor.');
        } else if (cur.issuedAt) {
          cur.version = (cur.version || 1) + 1;
          addEvent(`Combinado alterado: ${data.reason || 'Atualização de escopo'}`);
        } else {
          addEvent(`Rascunho atualizado: ${data.reason || 'Edição de rascunho'}`);
        }
        break;
    }
  });
}

// Telas e Renderização
function renderLogin() {
  app.innerHTML = `
    <main class="login">
      <section class="login-story">
        <div class="brand">tarefas<span>.</span></div>
        <h1>Clareza para assumir.<br>Autonomia para fazer.</h1>
        <p>Um lugar para entender o combinado, construir seu plano e tornar o resultado visível.</p>
        <p class="footer-note" style="color:#c3d6c7">Compromisso, execução e aprendizado.<br>Versão 2 em produção no Firebase.</p>
        <div style="margin-top:24px;">
          <a href="/v1/index.html" style="color:#c6d79d;font-size:13px;text-decoration:underline;">📂 Acessar versão anterior (v1) e histórico ↗</a>
        </div>
      </section>
      <section class="login-form">
        <div class="eyebrow">Produção Oficial · tarefas-build v2</div>
        <h2>Entre no seu espaço</h2>
        <p class="muted">Acesse com sua conta Google cadastrada na equipe.</p>
        <button class="button" id="btn-login-google" style="width:100%;height:46px;font-size:15px;margin-bottom:20px;">
          🔑 Entrar com conta Google
        </button>
        ${isLocalhost ? `
          <div style="margin:20px 0;text-align:center;color:var(--muted);font-size:12px;border-top:1px solid var(--border);padding-top:15px;">
            Ambiente Local: Teste como perfil de demonstração:
          </div>
          ${state.users.map(u => `
            <button class="profile-option" data-demo-login="${esc(u.id)}">
              <div><strong>${esc(u.name)}</strong><span>${u.role === 'gestor' ? 'Gestão da equipe' : 'Responsável por tarefas'}</span></div>
              <span>Entrar →</span>
            </button>
          `).join('')}
        ` : ''}
      </section>
    </main>
  `;

  document.querySelector('#btn-login-google')?.addEventListener('click', async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
      } else {
        toast('Não foi possível entrar: ' + err.message, true);
      }
    }
  });

  document.querySelectorAll('[data-demo-login]').forEach(b => {
    b.onclick = () => {
      const u = state.users.find(x => x.id === b.dataset.demoLogin);
      if (u) {
        state.user = { ...u, philosophyVersion: PHILOSOPHY_VERSION };
        localStorage.setItem('tarefas_demo_user', JSON.stringify(state.user));
        selected = null;
        screen = 'tasks';
        initFirestoreSync();
      }
    };
  });
}

function shell(content) {
  return `
    <div class="shell">
      <aside class="sidebar">
        <div>
          <div class="brand">tarefas<span>.</span></div>
          <div class="brand-sub">Compromisso e autonomia</div>
        </div>
        <nav>
          <button class="nav ${screen === 'tasks' ? 'active' : ''}" data-nav="tasks">${manager() ? 'Visão da equipe' : 'Minhas tarefas'}</button>
          <button class="nav ${screen === 'history' ? 'active' : ''}" data-nav="history">Resultados e aprendizado</button>
          ${manager() ? `<button class="nav ${screen === 'team' ? 'active' : ''}" data-nav="team">👥 Equipe</button>` : ''}
          <button class="nav" data-philosophy>Por que trabalhamos assim</button>
          <a href="/v1/index.html" target="_blank" class="nav" style="text-decoration:none;color:#b4cbb8;font-size:12px;margin-top:8px;">📂 Histórico v1 ↗</a>
        </nav>
        <div class="side-note">O combinado fica claro.<br>O caminho é de quem faz.<br>O resultado tem evidência.</div>
        <div class="profile">
          <strong>${esc(state.user.name)}</strong>
          <small>${manager() ? 'Gestor' : 'Responsável'}</small>
          ${podeAtivarAvisos() ? `<button class="link-button" id="enable-push">Ativar avisos 🔔</button>` : ''}
          <button class="link-button" id="logout">Sair / Trocar perfil</button>
        </div>
      </aside>
      <main class="workspace">
        <div class="topline">
          <span>${manager() ? 'Espaço de gestão' : 'Seu espaço de trabalho'}</span>
          <span class="local-dot">Produção · v2 (Firebase)</span>
        </div>
        ${content}
      </main>
    </div>
  `;
}

function render() {
  if (!state.user) return renderLogin();
  let content;
  if (selected) {
    content = detail(task());
  } else if (screen === 'team') {
    content = teamScreen();
  } else {
    content = dashboard();
  }
  app.innerHTML = shell(content);
  bindCommon();
  if (selected) bindDetail();
  else if (screen === 'team') bindTeam();
  else bindDashboard();
}

function bindCommon() {
  const pushBtn = document.querySelector('#enable-push');
  if (pushBtn) pushBtn.onclick = () => ativarAvisos();
  document.querySelector('#logout').onclick = async () => {
    localStorage.removeItem('tarefas_demo_user');
    await signOut(auth);
    state.user = null;
    selected = null;
    renderLogin();
  };
  app.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => {
    screen = b.dataset.nav;
    selected = null;
    render();
  });
  app.querySelectorAll('[data-philosophy]').forEach(b => b.onclick = showPhilosophy);
}

function facts(t) {
  const issues = t.issues.filter(i => !i.closedAt);
  const waiting = issues.filter(i => !i.response).length;
  const deliveries = t.deliveries.filter(d => d.version === t.version);
  const last = deliveries.at(-1);
  const pieces = [];
  if (!t.currentAcceptance && t.issuedAt && !t.canceledAt) pieces.push(t.steps.length ? 'Plano escrito; aceite ainda não registrado.' : 'Aguardando plano de etapas e aceite.');
  if (waiting) pieces.push(`${waiting} pendência${waiting > 1 ? 's' : ''} aguardando resposta do gestor.`);
  if (issues.length - waiting) pieces.push(`${issues.length - waiting} resposta${issues.length - waiting > 1 ? 's' : ''} aguardando confirmação do responsável.`);
  if (last && !last.review) pieces.push('Entrega disponível para revisão.');
  if (last?.review?.criteria.some(c => !c.accepted)) pieces.push('Correção solicitada em critérios da entrega.');
  return pieces;
}

function dashboard() {
  const userEmail = (state.user?.email || '').toLowerCase().trim();
  const myTasks = manager()
    ? state.tasks
    : state.tasks.filter(t => Boolean(t.issuedAt) && (t.assigneeEmail === userEmail || t.assigneeId === state.user.id || t.assigneeId === userEmail));

  const active = myTasks.filter(t => !closed(t));
  const history = screen === 'history';
  const rows = myTasks
    .filter(t => history ? closed(t) : !closed(t))
    .filter(t => (!filters.assignee || t.assigneeId === filters.assignee || t.assigneeEmail === filters.assignee) && (!filters.status || t.status === filters.status) && (!filters.search || `${t.title} ${t.code}`.toLowerCase().includes(filters.search.toLowerCase())));

  const preparation = active.filter(t => t.status === 'em_preparacao').length;
  const accepted = active.filter(t => t.currentAcceptance).length;
  const pending = active.reduce((n, t) => n + t.issues.filter(i => !i.closedAt && !i.response).length, 0);
  const review = active.filter(t => t.status === 'em_revisao').length;

  const showKanban = manager() && !history && viewMode === 'kanban';
  const kanbanCols = [
    { id: 'rascunhos', title: '📋 Rascunhos', sub: 'Invisíveis ao responsável', test: t => t.status === 'rascunho' },
    { id: 'preparacao', title: '⏳ Em preparação', sub: 'Aguardando plano e aceite', test: t => t.status === 'em_preparacao' },
    { id: 'execucao', title: '🚀 Em execução', sub: 'Compromissos ativos', test: t => ['em_execucao', 'impedida', 'em_ajuste'].includes(t.status) },
    { id: 'revisao', title: '📦 Entregas para revisar', sub: 'Aguardando sua revisão', test: t => t.status === 'em_revisao' },
    { id: 'concluidas', title: '✅ Concluídas', sub: 'Resultados finalizados', test: t => t.status === 'concluida' }
  ];

  const kanbanHtml = `
    <div class="kanban-board">
      ${kanbanCols.map(col => {
        const colTasks = rows.filter(col.test);
        return `
          <div class="kanban-col">
            <div class="kanban-col-head">
              <h3>${col.title}</h3>
              <span class="badge ${col.id === 'rascunhos' ? 'rascunho' : ''}">${colTasks.length}</span>
            </div>
            <div class="kanban-col-sub">${col.sub}</div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${colTasks.length ? colTasks.map(t => card(t)).join('') : '<div class="kanban-empty">Nenhuma tarefa</div>'}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  const learningsList = state.learnings || [];
  const learningsHtml = history ? `
    <div class="learnings-section" style="margin-bottom:28px;">
      <div class="card-top" style="margin-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:18px;">🧠 Repositório de Aprendizados da Equipe</h2>
          <p class="inline-note" style="margin:4px 0 0 0;">O que foi aprendido em cada missão para acelerar os próximos trabalhos e evitar retrabalho.</p>
        </div>
        <button type="button" class="button secondary small" id="copy-learnings-txt">Copiar aprendizados em texto</button>
      </div>
      ${learningsList.length ? `
        <div class="learnings-board">
          ${learningsList.map(item => `
            <div class="learning-card">
              <div class="card-top">
                <span class="code">${esc(item.code)}</span>
                <small>${date(item.completedAt)}</small>
              </div>
              <h4>${esc(item.title)}</h4>
              <p>"${esc(item.learning)}"</p>
              <small>👤 ${esc(item.assigneeName)}</small>
            </div>
          `).join('')}
        </div>
      ` : '<p class="muted">Nenhum aprendizado registrado ainda.</p>'}
    </div>
  ` : '';

  return `
    <div class="heading">
      <div>
        <div class="eyebrow">${history ? 'O que cada ciclo deixou' : 'Trabalho visível, responsabilidade clara'}</div>
        <h1>${history ? 'Resultados e aprendizado' : manager() ? 'Um olhar sobre a equipe.' : 'Seu trabalho, seu caminho.'}</h1>
        <p>${history ? 'Entregas, resultados e o que ficou de cada tarefa.' : manager() ? 'Veja os compromissos assumidos e onde sua participação é necessária.' : 'Entenda a tarefa, escreva suas etapas e alinhe as dúvidas antes de assumir.'}</p>
      </div>
      ${manager() ? '<button class="button" id="new-task">+ Nova tarefa</button>' : ''}
    </div>

    ${!history ? `
      <div class="metrics">
        <div class="metric"><span>${manager() ? 'Em preparação' : 'Minhas a preparar'}</span><strong>${preparation}</strong><span>${manager() ? 'Antes do aceite' : 'Aguardando aceite'}</span></div>
        <div class="metric"><span>${manager() ? 'Compromissos ativos' : 'Meus compromissos'}</span><strong>${accepted}</strong><span>Aceite vigente registrado</span></div>
        <div class="metric"><span>${manager() ? 'Esperando o gestor' : 'Minhas pendências'}</span><strong>${pending}</strong><span>${manager() ? 'Pendências sem resposta' : 'Aguardando resposta'}</span></div>
        <div class="metric"><span>${manager() ? 'Entregas para revisar' : 'Minhas entregas'}</span><strong>${review}</strong><span>${manager() ? 'Resultados apresentados' : 'Aguardando revisão'}</span></div>
      </div>
    ` : ''}

    ${manager() && !history ? `
      <div class="summary-box">
        <div class="card-top"><strong>Resumo dos registros</strong><button class="link-button" id="copy-summary">Copiar resumo</button></div>
        <ul>
          <li>${preparation} tarefa(s) ainda em preparação para o aceite.</li>
          <li>${pending} pendência(s) sem resposta e ${review} entrega(s) aguardando revisão.</li>
          <li>Ausência de registro indica informação ausente; não comprova falta de trabalho.</li>
        </ul>
      </div>
    ` : ''}

    ${manager() && !history ? `
      <div class="view-switch">
        <button type="button" class="button small ${viewMode === 'kanban' ? '' : 'secondary'}" style="${viewMode === 'kanban' ? 'background:var(--green);color:white;' : 'border:none;background:transparent;'}" id="view-kanban">🗂️ Quadro Kanban</button>
        <button type="button" class="button small ${viewMode === 'grid' ? '' : 'secondary'}" style="${viewMode === 'grid' ? 'background:var(--green);color:white;' : 'border:none;background:transparent;'}" id="view-grid">📋 Grade de Cartões</button>
      </div>
    ` : ''}

    ${learningsHtml}

    <div class="filters">
      <input id="filter-search" type="search" aria-label="Buscar tarefa" placeholder="Buscar pelo título ou código" value="${esc(filters.search)}">
      ${manager() ? `
        <select id="filter-assignee" aria-label="Filtrar responsável">
          <option value="">Toda a equipe</option>
          ${state.users.filter(u => u.role === 'responsavel').map(u => `<option value="${esc(u.id)}" ${filters.assignee === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}
        </select>
      ` : ''}
      <select id="filter-status" aria-label="Filtrar situação">
        <option value="">Todas as situações</option>
        ${Object.entries(labels).map(([k, v]) => `<option value="${k}" ${filters.status === k ? 'selected' : ''}>${v}</option>`).join('')}
      </select>
    </div>

    ${showKanban ? kanbanHtml : `<div class="grid">${rows.map(t => card(t)).join('')}</div>`}
    ${!rows.length ? '<div class="empty">Nenhuma tarefa neste recorte.<br><small>Experimente mudar os filtros.</small></div>' : ''}
  `;
}

function card(t) {
  const last = (t.deliveries || []).filter(d => d.version === t.version).at(-1);
  return `
    <article class="task-card">
      <div class="card-top">
        <span class="code">${esc(t.code)} · VERSÃO ${t.version}</span>
        ${badge(t)}
      </div>
      <h2>${esc(t.title)}</h2>
      <p>${esc(t.need)}</p>
      ${facts(t).slice(0, 2).map(s => `<div class="signal">${esc(s)}</div>`).join('')}
      ${last?.review ? `<p><strong>${esc(productLabels[last.review.product])}</strong> · ${last.review.criteria.every(c => c.accepted) ? 'Entrega aceita' : 'Entrega precisa de ajuste'}</p>` : ''}
      ${t.learning ? `<p>Aprendizado: ${esc(t.learning)}</p>` : ''}
      <div class="card-foot">
        <span>
          ${esc(name(t.assigneeId))}<br>
          <small>${t.currentAcceptance ? 'Aceite em ' + date(t.currentAcceptance.at) : 'Sem aceite vigente'} · ${(t.steps || []).filter(s => s.done).length}/${(t.steps || []).length} etapas</small>
        </span>
        <button class="button secondary small" id="task-${esc(t.id)}" data-open="${esc(t.id)}">Abrir tarefa →</button>
      </div>
    </article>
  `;
}

function bindDashboard() {
  document.querySelector('#new-task')?.addEventListener('click', () => taskForm());
  document.querySelector('#view-kanban')?.addEventListener('click', () => { viewMode = 'kanban'; render(); });
  document.querySelector('#view-grid')?.addEventListener('click', () => { viewMode = 'grid'; render(); });
  app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => perform(() => openTask(b.dataset.open)));
  document.querySelector('#filter-search').onchange = e => { filters.search = e.target.value; render(); };
  document.querySelector('#filter-assignee')?.addEventListener('change', e => { filters.assignee = e.target.value; render(); });
  document.querySelector('#filter-status').onchange = e => { filters.status = e.target.value; render(); };
  document.querySelector('#copy-summary')?.addEventListener('click', () => perform(async () => {
    const text = state.tasks.map(t => `${t.code} — ${t.title}\nResponsável: ${name(t.assigneeId)} | ${labels[t.status]} | versão ${t.version}\n${facts(t).join(' ')}\n${t.currentAcceptance ? 'Aceite: ' + date(t.currentAcceptance.at) : 'Sem aceite vigente.'}`).join('\n\n');
    await navigator.clipboard.writeText(`Tarefas — resumo dos registros em ${new Date().toLocaleString('pt-BR')}\n\n${text}`);
    toast('Resumo copiado.');
  }));
  document.querySelector('#copy-learnings-txt')?.addEventListener('click', () => perform(async () => {
    const list = state.learnings || [];
    const text = list.length ? list.map(i => `[${i.code}] ${i.title}\nResponsável: ${i.assigneeName} (${(i.completedAt || '').slice(0, 10)})\nAprendizado: ${i.learning}\n----------------------------------------\n`).join('\n') : 'Nenhum aprendizado registrado até o momento.';
    await navigator.clipboard.writeText(text);
    toast('Aprendizados copiados em formato texto.');
  }));
}

async function openTask(id) {
  selected = id;
  const t = task();
  if (!manager() && t?.issuedAt && !closed(t) && (!t.viewed || t.viewed.version !== t.version || t.viewed.userId !== state.user.id)) {
    await action('view', {}, t);
  } else render();
  window.scrollTo({ top: 0 });
}

function teamScreen() {
  const members = [...state.users].sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  return `
    <div class="heading">
      <div>
        <div class="eyebrow">Gestão de Pessoas · Equipe</div>
        <h1>Equipe</h1>
        <p>Cadastre os membros da equipe com seus nomes e e-mails do Google (Gmail ou Google Workspace). As tarefas emitidas ficam visíveis para cada responsável assim que ele fizer login com essa conta.</p>
      </div>
      <div class="actions">
        <button class="button" id="btn-add-member">+ Novo Membro</button>
      </div>
    </div>

    <div class="section">
      <div class="section-head">
        <div>
          <h2>Membros Cadastrados (${members.length})</h2>
          <span class="muted" style="font-size:12px;">Sincronizado em tempo real no Firestore (equipes/principal/membros_v2)</span>
        </div>
      </div>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;margin-top:12px;font-size:13px;">
          <thead>
            <tr style="border-bottom:2px solid var(--border);text-align:left;color:var(--muted);font-size:12px;">
              <th style="padding:10px 8px;">Nome</th>
              <th style="padding:10px 8px;">E-mail Google (Login)</th>
              <th style="padding:10px 8px;">Papel</th>
              <th style="padding:10px 8px;">Status</th>
              <th style="padding:10px 8px;">Tarefas Ativas</th>
              <th style="padding:10px 8px;text-align:right;">Ações</th>
            </tr>
          </thead>
          <tbody>
            ${members.map(m => {
              const activeTasks = state.tasks.filter(t => !closed(t) && (t.assigneeId === m.id || t.assigneeEmail === m.email)).length;
              const isMe = m.email === state.user.email;
              return `
                <tr style="border-bottom:1px solid var(--border);">
                  <td style="padding:12px 8px;font-weight:600;">
                    ${esc(m.name)} ${isMe ? '<small style="color:var(--green);font-weight:normal;">(Você)</small>' : ''}
                  </td>
                  <td style="padding:12px 8px;">
                    <code style="background:#edf2ec;padding:3px 7px;border-radius:4px;font-size:12px;">${esc(m.email)}</code>
                  </td>
                  <td style="padding:12px 8px;">
                    <span class="badge ${m.role === 'gestor' ? '' : 'em_revisao'}">${m.role === 'gestor' ? 'Gestor' : 'Responsável'}</span>
                  </td>
                  <td style="padding:12px 8px;">
                    <span class="badge ${m.active !== false ? 'concluida' : 'cancelada'}">${m.active !== false ? 'Ativo' : 'Inativo'}</span>
                  </td>
                  <td style="padding:12px 8px;">
                    ${activeTasks > 0 ? `<strong>${activeTasks} ativa${activeTasks > 1 ? 's' : ''}</strong>` : '<span class="muted">0</span>'}
                  </td>
                  <td style="padding:12px 8px;text-align:right;white-space:nowrap;">
                    <button class="button secondary small" data-edit-member="${esc(m.id)}" style="margin-right:4px;">✏️ Editar</button>
                    ${!isMe ? `<button class="button danger small" data-delete-member="${esc(m.id)}">Excluir</button>` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function bindTeam() {
  document.querySelector('#btn-add-member')?.addEventListener('click', () => memberModal());
  app.querySelectorAll('[data-edit-member]').forEach(btn => {
    btn.onclick = () => {
      const m = state.users.find(u => u.id === btn.dataset.editMember);
      if (m) memberModal(m);
    };
  });
  app.querySelectorAll('[data-delete-member]').forEach(btn => {
    btn.onclick = () => deleteMember(btn.dataset.deleteMember);
  });
}

function memberModal(m = null) {
  modal(`
    <div class="eyebrow">${m ? 'Atualizar cadastro' : 'Novo integrante'}</div>
    <h1>${m ? 'Editar Membro da Equipe' : 'Cadastrar Membro da Equipe'}</h1>
    <p class="inline-note">O e-mail informado deve ser o mesmo utilizado pela pessoa para fazer login com a conta Google.</p>
    <form id="member-form">
      <div class="form-field">
        <label for="member-name">Nome Completo</label>
        <input id="member-name" name="name" required value="${esc(m?.name || '')}" placeholder="Ex.: Rilen Lima">
      </div>
      <div class="form-field">
        <label for="member-email">E-mail Google (Gmail ou Google Workspace)</label>
        <input id="member-email" name="email" type="email" required value="${esc(m?.email || '')}" placeholder="exemplo@gmail.com">
        <small>Este e-mail é a chave de acesso que libera as tarefas deste responsável no Firestore.</small>
      </div>
      <div class="form-grid">
        <div class="form-field">
          <label for="member-role">Papel na equipe</label>
          <select id="member-role" name="role" required>
            <option value="responsavel" ${m?.role !== 'gestor' ? 'selected' : ''}>Responsável por tarefas</option>
            <option value="gestor" ${m?.role === 'gestor' ? 'selected' : ''}>Gestor da equipe</option>
          </select>
        </div>
        <div class="form-field">
          <label for="member-active">Status de acesso</label>
          <select id="member-active" name="active" required>
            <option value="true" ${m?.active !== false ? 'selected' : ''}>Ativo (pode receber tarefas)</option>
            <option value="false" ${m?.active === false ? 'selected' : ''}>Inativo</option>
          </select>
        </div>
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;flex-wrap:wrap;">
        <button class="button secondary" type="button" onclick="document.querySelector('#dialog').close()">Cancelar</button>
        <button class="button" type="submit">${m ? 'Salvar Alterações' : 'Cadastrar Membro'}</button>
      </div>
    </form>
  `);

  document.querySelector('#member-form').onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    const role = data.role;
    const active = data.active === 'true';

    if (!name || !email) return toast('Preencha nome e e-mail.', true);

    perform(async () => {
      const id = m?.id || email.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '_') + '_' + Math.random().toString(36).slice(2, 6);
      const memberDoc = { id, name, email, role, active };

      await setDoc(doc(db, 'equipes', EQUIPE_ID, 'membros_v2', id), memberDoc);

      // Se foi editado o e-mail de um membro existente, atualiza automaticamente as tarefas atribuídas a ele
      if (m && m.email !== email) {
        const tasksToUpdate = state.tasks.filter(t => t.assigneeId === m.id || t.assigneeEmail === m.email);
        for (const t of tasksToUpdate) {
          const tRef = doc(db, 'equipes', EQUIPE_ID, 'tarefas_v2', t.id);
          await updateDoc(tRef, { assigneeEmail: email });
        }
      }

      dialog.close();
      toast(m ? `Membro "${name}" atualizado com sucesso.` : `Membro "${name}" cadastrado com sucesso.`);
    });
  };
}

async function deleteMember(mId) {
  const m = state.users.find(u => u.id === mId);
  if (!m) return;
  const activeTasks = state.tasks.filter(t => !closed(t) && (t.assigneeId === m.id || t.assigneeEmail === m.email)).length;
  if (activeTasks > 0) {
    return toast(`Não é possível excluir ${m.name} pois possui ${activeTasks} tarefa(s) ativa(s). Reatribua as tarefas antes de excluir.`, true);
  }
  if (!confirm(`Deseja realmente remover ${m.name} (${m.email}) da equipe?`)) return;
  perform(async () => {
    await deleteDoc(doc(db, 'equipes', EQUIPE_ID, 'membros_v2', mId));
    toast(`Membro ${m.name} removido da equipe.`);
  });
}

function detail(t) {
  if (!t) return '<div class="empty">Tarefa não encontrada.</div>';
  const canWork = !manager() && !closed(t);

  return `
    <div class="detail">
      <button class="link-button back" id="back">← Voltar às tarefas</button>
      <div class="heading">
        <div>
          <div class="eyebrow">${esc(t.code)} · versão ${t.version} · ${esc(name(t.assigneeId))}</div>
          <h1>${esc(t.title)}</h1>
          <p>Data estimada: ${date(t.estimatedDate)}</p>
        </div>
        ${manager() ? badge(t) : ''}
      </div>

      ${manager() ? `
        <div class="actions" style="margin-bottom:20px">
          ${!closed(t) ? `
            <button class="button secondary" id="edit-task">Editar combinado</button>
            ${!t.issuedAt ? '<button class="button" id="issue-task">Emitir tarefa</button>' : ''}
            ${t.issuedAt && !t.currentAcceptance ? '<button class="button secondary" id="unissue-task">↩ Voltar para rascunho</button>' : ''}
            <button class="button danger" id="cancel-task">Cancelar tarefa</button>
          ` : ''}
        </div>
      ` : ''}

      ${manager() && !t.issuedAt ? `
        <div class="draft-banner" style="background:#fff9e6;border:2px solid #ecd38c;border-radius:10px;padding:18px 22px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
          <div>
            <strong style="color:#8a6414;font-size:15px;display:block;margin-bottom:4px;">📋 Esta tarefa é um Rascunho Privado</strong>
            <p style="margin:0;font-size:13px;color:#6b521b;">Ela ainda <strong>não está visível</strong> para ${esc(name(t.assigneeId))}. Revise o combinado abaixo e, quando estiver pronto para alinhamento:</p>
          </div>
          <button class="button" id="issue-task-banner" style="white-space:nowrap;">🚀 Emitir tarefa para ${esc(name(t.assigneeId))}</button>
        </div>
      ` : ''}

      ${canWork && !t.currentAcceptance ? preparation(t) : ''}

      <section class="section">
        <div class="section-head">
          <h2><span class="section-number">1</span>O combinado</h2>
        </div>
        <div class="intro-fields">
          <div><span class="field-label">Por que este trabalho importa</span><p>${esc(t.need)}</p></div>
          <div><span class="field-label">Tarefa</span><p>${esc(t.work)}</p></div>
          <div><span class="field-label">O que entregar</span><p>${esc(t.deliveryFormat)}</p></div>
          <div>
            <span class="field-label">Critérios de conclusão</span>
            <ol class="criteria-list">${(t.criteria || []).map(c => `<li>${esc(c.text)}</li>`).join('')}</ol>
          </div>
          ${(t.requirements || []).length ? `
            <div>
              <span class="field-label">Requisitos do trabalho</span>
              <ul class="criteria-list">${t.requirements.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
            </div>
          ` : ''}
          ${t.folderUrl ? `<div><a href="${esc(t.folderUrl)}" target="_blank" rel="noopener">Abrir pasta da tarefa ↗</a></div>` : ''}
        </div>
      </section>

      ${stepsSection(t, canWork)}
      ${issuesSection(t, canWork)}
      ${canWork && !t.currentAcceptance ? acceptSection(t) : ''}

      ${t.currentAcceptance ? `
        <div class="read-only">Compromisso assumido por ${esc(name(t.currentAcceptance.userId))} em ${date(t.currentAcceptance.at)}, na versão ${t.currentAcceptance.version}. ${!manager() ? 'Seu plano pode evoluir durante o trabalho.' : ''}</div>
      ` : ''}

      ${logsSection(t, canWork)}
      ${deliverySection(t, canWork)}
      ${t.status === 'concluida' ? learningSection(t) : ''}

      <section class="section">
        <details>
          <summary>Histórico do combinado e das ações</summary>
          <ul class="event-list">
            ${[...(t.events || [])].reverse().map(e => `<li><time>${date(e.at)} · ${esc(name(e.userId))}</time>${esc(e.summary)}</li>`).join('') || '<li>Nenhum evento registrado.</li>'}
          </ul>
        </details>
      </section>
    </div>
  `;
}

function preparation(t) {
  const intro = Boolean(state.user.philosophyVersion);
  return `
    <section class="prep">
      <h2>Prepare o compromisso antes de começar</h2>
      <p class="inline-note">Leia o combinado, escreva seu caminho e esclareça o que falta. Alinhamentos podem acontecer pelo WhatsApp; registre aqui apenas a resolução necessária.</p>
      <div class="journey">
        <span class="${intro ? 'done' : ''}">1 · Conhecer a filosofia</span>
        <span class="${t.viewed?.version === t.version ? 'done' : ''}">2 · Ler a tarefa</span>
        <span class="${(t.steps || []).length ? 'done' : ''}">3 · Escrever etapas</span>
        <span>4 · Alinhar e aceitar</span>
      </div>
      <button class="link-button" data-philosophy>${intro ? 'Consultar a filosofia' : 'Ler a filosofia antes do aceite'}</button>
    </section>
  `;
}

function stepRow(s = {}, editable = true) {
  return `
    <div class="step-row" data-step-id="${esc(s.id || '')}">
      <input class="step-done" type="checkbox" aria-label="Etapa concluída" ${s.done ? 'checked' : ''} ${editable ? '' : 'disabled'}>
      <input type="text" class="step-text" aria-label="Etapa do plano" placeholder="Uma parte do resultado que você pretende produzir" value="${esc(s.text || '')}" required maxlength="500">
      <button type="button" class="remove" data-remove-step aria-label="Remover etapa">×</button>
    </div>
  `;
}

function stepsSection(t, canWork) {
  const supplies = t.supplies || [];
  const registered = state.supplies || [];
  const suppliesHtml = `
    <div class="supplies-area">
      <label><strong>Insumos e recursos necessários</strong> <small style="font-weight:400;color:var(--muted);">(IDEF0: Mecanismos e Insumos)</small></label>
      <p class="inline-note" style="margin-top:2px;">Bancadas, ferramentas, equipamentos, acessos ou dados necessários para executar o trabalho.</p>
      <div class="supply-pills" id="supply-pill-list">
        ${supplies.map(s => `<span class="supply-pill" data-supply-name="${esc(s)}">📦 ${esc(s)}${canWork ? `<button type="button" data-remove-supply="${esc(s)}" aria-label="Remover insumo">×</button>` : ''}</span>`).join('')}
      </div>
      ${canWork ? `
        <div class="supply-controls">
          <select id="select-supply" aria-label="Selecionar insumo necessário">
            <option value="">+ Selecionar insumo cadastrado...</option>
            ${registered.map(s => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join('')}
          </select>
          <button type="button" class="button secondary small" id="btn-add-new-supply" title="Cadastrar um novo insumo">➕ Cadastrar novo</button>
        </div>
      ` : (!supplies.length ? '<p class="muted">Nenhum insumo específico registrado.</p>' : '')}
    </div>
  `;

  return `
    <section class="section" id="steps-section">
      <div class="section-head"><h2><span class="section-number">2</span>Seu plano de etapas</h2></div>
      <p class="inline-note">Escreva partes do resultado, na ordem que faz sentido para você. Este é seu entendimento da tarefa; ajuste o plano quando aprender algo novo.</p>
      ${canWork ? `
        <form id="plan-form">
          <div id="step-rows">${((t.steps || []).length ? t.steps : [{}]).map(s => stepRow(s, !!t.currentAcceptance)).join('')}</div>
          <div class="actions">
            <button type="button" class="button secondary small" id="add-step">+ Etapa</button>
          </div>
          ${suppliesHtml}
        </form>
      ` : `
        <ul class="steps-read">${(t.steps || []).map(s => `<li>${s.done ? '✓' : '○'} ${esc(s.text)}</li>`).join('') || '<li class="muted">O responsável ainda não registrou as etapas.</li>'}</ul>
        ${suppliesHtml}
      `}
    </section>
  `;
}

function issuesSection(t, canWork) {
  const issues = t.issues || [];
  return `
    <section class="section">
      <div class="section-head">
        <h2><span class="section-number">3</span>Dúvidas e alinhamento</h2>
        <span class="muted">${issues.filter(i => !i.closedAt).length} aberta(s)</span>
      </div>
      ${!issues.length ? '<p class="inline-note">Nenhuma pendência registrada. Se algo não estiver claro, exponha antes de assumir.</p>' : ''}
      ${issues.map(i => `
        <article class="issue">
          <div class="card-top">
            <span class="badge">${esc({ duvida: 'Dúvida', consulta: 'Consulta', impedimento: 'Impedimento' }[i.kind])}</span>
            <small>${i.closedAt ? 'Resolvida em ' + date(i.closedAt) : i.response ? 'Aguardando confirmação do responsável' : 'Aguardando resposta'}</small>
          </div>
          <p>${esc(i.text)}</p>
          ${i.response ? `<div class="response"><strong>Resposta do gestor</strong><br>${esc(i.response)}</div>` : ''}
          ${!i.closedAt && !closed(t) && manager() ? `
            <form data-response="${esc(i.id)}">
              <label>Resposta ou esclarecimento</label>
              <textarea name="response" required>${esc(i.response || '')}</textarea>
              <button class="button small" type="submit">Registrar resposta</button>
            </form>
          ` : ''}
          ${!i.closedAt && canWork ? `
            <form data-close-issue="${esc(i.id)}">
              <label>${i.response ? 'Confirme que a resposta resolveu sua questão.' : 'O que foi resolvido no alinhamento?'}</label>
              ${!i.response ? '<textarea name="resolution" required placeholder="Registre a resolução, sem transcrever toda a conversa."></textarea>' : ''}
              <button class="button secondary small" type="submit">${i.response ? 'Confirmar resolução' : 'Registrar resolução'}</button>
            </form>
          ` : ''}
        </article>
      `).join('')}

      ${canWork ? `
        <details style="margin-top:20px">
          <summary>+ Abrir dúvida ou pendência</summary>
          <form id="issue-form" style="margin-top:18px">
            <div class="form-field">
              <label for="issue-kind">Tipo</label>
              <select id="issue-kind" name="kind">
                <option value="duvida">Dúvida — preciso entender</option>
                <option value="consulta">Consulta — preciso alinhar uma decisão</option>
                <option value="impedimento">Impedimento — algo impede o trabalho</option>
              </select>
            </div>
            <div class="form-field">
              <label for="issue-text">O que precisa ser esclarecido ou resolvido?</label>
              <textarea id="issue-text" name="text" required></textarea>
            </div>
            <button class="button" type="submit">Registrar pendência</button>
          </form>
        </details>
      ` : ''}
    </section>
  `;
}

function acceptSection(t) {
  const blockers = [];
  if (!state.user.philosophyVersion) blockers.push({ text: 'Leia e confirme a filosofia da ferramenta.', action: 'philosophy', btnText: 'Ler filosofia agora ↗' });
  if (!(t.steps || []).length) blockers.push({ text: 'Escreva e salve seu plano de etapas.', action: 'scroll-plan', btnText: 'Ir para o plano de etapas ↓' });
  if ((t.issues || []).some(i => !i.closedAt)) blockers.push({ text: 'Conclua o alinhamento das pendências abertas.', action: 'scroll-issues', btnText: 'Ver pendências abertas ↓' });
  const hasBlockers = blockers.length > 0;

  return `
    <section class="section" id="accept-section" style="border-color:#aec29b">
      <h2>Assumir o compromisso</h2>
      <p class="inline-note">O aceite registra que você leu o combinado, escreveu as etapas e concluiu o alinhamento. Se ainda houver uma dúvida, volte à seção anterior.</p>
      ${hasBlockers ? `
        <div class="blocker-box" style="background:#fbfbf7;border:1px solid #dcd7c5;border-radius:8px;padding:14px 18px;margin-bottom:16px;">
          <strong style="color:#7f6526;display:block;margin-bottom:8px;">O que falta para liberar o aceite:</strong>
          <ul style="margin:0;padding-left:18px;line-height:1.8;font-size:13px;">
            ${blockers.map(b => `<li><span>${esc(b.text)}</span><button type="button" class="link-button" data-blocker-action="${b.action}" style="color:var(--green);font-weight:600;margin-left:6px;">${esc(b.btnText)}</button></li>`).join('')}
          </ul>
        </div>
      ` : ''}
      <form id="accept-form">
        <label class="checkline">
          <input type="checkbox" name="aligned" required ${hasBlockers ? 'disabled' : ''}>
          <span>Li a tarefa e seus critérios, escrevi as etapas e esclareci as dúvidas. O alinhamento está concluído e assumo este compromisso.</span>
        </label>
        <button id="accept-submit" class="button" type="submit" ${hasBlockers ? 'disabled' : ''}>Aceitar tarefa</button>
      </form>
    </section>
  `;
}

function logsSection(t, canWork) {
  if (!t.currentAcceptance && (!t.logs || !t.logs.length)) return '';
  const canLog = canWork && t.currentAcceptance && !closed(t);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const logs = t.logs || [];

  return `
    <section class="section" id="logs-section">
      <div class="section-head">
        <h2><span class="section-number">4</span>Foco diário de execução</h2>
        <span class="muted">${logs.length} registro${logs.length === 1 ? '' : 's'}</span>
      </div>
      <p class="inline-note">O foco diário dá visibilidade à execução sem medir valor pessoal ou progresso numérico.</p>
      ${logs.length ? `
        <div class="logs-list">
          ${logs.map(l => `
            <article class="issue" style="margin-top:10px">
              <div class="card-top"><strong>${date(l.date)}</strong>${l.hours !== undefined ? `<small>${l.hours}h de dedicação</small>` : ''}</div>
              <p style="margin-top:6px">${esc(l.activity)}</p>
            </article>
          `).join('')}
        </div>
      ` : '<p class="muted">Nenhum foco diário registrado ainda.</p>'}

      ${canLog ? `
        <details style="margin-top:18px">
          <summary>+ Registrar foco diário</summary>
          <form id="log-form" style="margin-top:16px">
            <div class="form-grid">
              <div class="form-field">
                <label for="log-date">Data do trabalho</label>
                <input id="log-date" name="date" type="date" required value="${today}" max="${today}">
              </div>
              <div class="form-field">
                <label for="log-hours">Horas dedicadas <small>(opcional)</small></label>
                <input id="log-hours" name="hours" type="number" step="0.5" min="0" max="24" placeholder="Ex: 2.5">
              </div>
            </div>
            <div class="form-field">
              <label for="log-activity">O que foi realizado hoje?</label>
              <textarea id="log-activity" name="activity" required placeholder="Descreva brevemente o trabalho realizado e o que avançou."></textarea>
            </div>
            <button class="button small" id="log-submit" type="submit">Salvar foco diário</button>
          </form>
        </details>
      ` : ''}
    </section>
  `;
}

function deliverySection(t, canWork) {
  const current = (t.deliveries || []).filter(d => d.version === t.version);
  const last = current.at(-1);
  const canDeliver = canWork && t.currentAcceptance && (!last || last.review);

  return `
    <section class="section">
      <div class="section-head"><h2><span class="section-number">5</span>Entrega e resultado</h2></div>
      <p class="inline-note">O trabalho é de autoria do responsável e fica no documento ou arquivo entregue. Aqui entram o link e a conferência dos critérios.</p>
      ${(t.deliveries || []).map(d => `
        <article class="delivery">
          <div class="card-top"><strong>Entrega · versão ${d.version}</strong><small>${date(d.at)}</small></div>
          <p class="wrap" style="margin-top:12px"><a href="${esc(d.url)}" target="_blank" rel="noopener">Abrir trabalho entregue ↗</a></p>
          ${d.criteria.map(c => {
            const cr = (t.criteria || []).find(x => x.id === c.criterionId);
            const rev = d.review?.criteria.find(x => x.criterionId === c.criterionId);
            return `
              <div class="criterion">
                <strong>${esc(cr?.text || c.criterionId)}</strong>
                <p class="inline-note">Responsável: ${{ atendido: 'atendido', parcial: 'parcial', nao_atendido: 'não atendido' }[c.status]}${c.reason ? ' — ' + esc(c.reason) : ''}</p>
                ${rev ? `<p class="inline-note"><strong>Revisão: ${rev.accepted ? 'aceito' : 'não aceito'}</strong>${rev.missing ? ' — ' + esc(rev.missing) : ''}</p>` : ''}
              </div>
            `;
          }).join('')}
          ${d.review ? `
            <div class="response">
              <strong>${esc(productLabels[d.review.product])}</strong><br>
              ${esc(d.review.note || 'Sem observação adicional.')}<br>
              <small>Revisão em ${date(d.review.at)} · ${esc(name(d.review.userId))}</small>
            </div>
          ` : d.version === t.version && manager() && !closed(t) ? reviewForm(t, d) : '<p class="inline-note">Sem revisão registrada.</p>'}
        </article>
      `).join('')}

      ${!(t.deliveries || []).length ? '<p class="muted">Nenhuma entrega registrada.</p>' : ''}

      ${canDeliver ? `
        <details style="margin-top:20px" ${t.status === 'em_ajuste' ? 'open' : ''}>
          <summary>${last ? 'Apresentar entrega corrigida' : 'Apresentar minha entrega'}</summary>
          <form id="delivery-form" style="margin-top:18px">
            <div class="form-field">
              <label for="delivery-url">Link do trabalho entregue</label>
              <input id="delivery-url" name="url" type="url" required placeholder="https://…" value="${esc(last?.url || '')}">
              <small>Use um documento ou arquivo que o gestor consiga abrir.</small>
            </div>
            ${(t.criteria || []).map(c => `
              <div class="criterion" data-deliver-criterion="${esc(c.id)}">
                <label>${esc(c.text)}</label>
                <select class="criterion-status" required>
                  <option value="">Selecione sua avaliação</option>
                  <option value="atendido">Atendido</option>
                  <option value="parcial">Parcial</option>
                  <option value="nao_atendido">Não atendido</option>
                </select>
                <textarea class="reason" aria-label="Motivo do atendimento parcial ou não atendimento" placeholder="Se parcial ou não atendido, explique por quê."></textarea>
              </div>
            `).join('')}
            <button type="submit" class="button" style="margin-top:18px">Registrar minha entrega</button>
          </form>
        </details>
      ` : canWork && !t.currentAcceptance ? `
        <div class="signal" style="background:#f7f8f3;border-left:3px solid #8e9e7c;color:#4f5d47;margin-top:14px;padding:12px 14px;font-size:13px;border-radius:0 6px 6px 0;">🔒 <strong>Apresentação de entrega bloqueada:</strong> O campo para enviar o link do seu trabalho é liberado automaticamente assim que você formalizar o aceite no card <em>"Assumir o compromisso"</em> logo acima.</div>
      ` : ''}
    </section>
  `;
}

function reviewForm(t, d) {
  return `
    <details style="margin-top:16px">
      <summary>Revisar esta entrega</summary>
      <form data-review="${esc(d.id)}" style="margin-top:16px">
        <p class="inline-note">Abra o trabalho antes de avaliar. Um teste que demonstra uma falha pode cumprir integralmente a tarefa.</p>
        ${(t.criteria || []).map(c => `
          <div class="criterion" data-review-criterion="${esc(c.id)}">
            <label>${esc(c.text)}</label>
            <select class="criterion-accepted" required>
              <option value="">Selecione o resultado da conferência</option>
              <option value="true">Aceito</option>
              <option value="false">Não aceito</option>
            </select>
            <textarea class="missing" aria-label="O que falta para aceitar o critério" placeholder="Se não aceito, descreva o que falta."></textarea>
          </div>
        `).join('')}
        <div class="form-field" style="margin-top:18px">
          <label>O que o trabalho demonstra sobre o produto ou solução?</label>
          <select name="product" required>
            <option value="">Selecione o resultado</option>
            <option value="atende">Atende ao esperado</option>
            <option value="nao_atende">Não atende ao esperado</option>
            <option value="inconclusivo">Inconclusivo</option>
          </select>
        </div>
        <div class="form-field">
          <label>Observação da revisão</label>
          <textarea name="note" placeholder="Limites, conclusão ou orientação pertinente."></textarea>
        </div>
        <button class="button" type="submit">Registrar revisão</button>
      </form>
    </details>
  `;
}

function learningSection(t) {
  return `
    <section class="section">
      <h2>O que ficou deste trabalho?</h2>
      ${!manager() ? `
        <form id="learning-form">
          <label for="learning">O que aprendi que posso usar novamente? <small>(opcional)</small></label>
          <textarea id="learning" name="text" placeholder="Uma descoberta, uma habilidade ou um cuidado que vale preservar.">${esc(t.learning || '')}</textarea>
          <button class="button secondary small" type="submit" style="margin-top:12px">Guardar aprendizado</button>
        </form>
      ` : `<p>${esc(t.learning || 'O responsável não registrou aprendizado. Esse registro é opcional.')}</p>`}
    </section>
  `;
}

function bindDetail() {
  const t = task();
  if (!t) return;
  document.querySelector('#back').onclick = () => { selected = null; render(); };
  document.querySelector('#edit-task')?.addEventListener('click', () => taskForm(t));
  document.querySelector('#issue-task')?.addEventListener('click', () => perform(async () => {
    await action('issue');
    toast('Tarefa emitida para preparação e aceite.');
  }));
  document.querySelector('#issue-task-banner')?.addEventListener('click', () => perform(async () => {
    await action('issue');
    toast('Tarefa emitida para preparação e aceite.');
  }));
  document.querySelector('#unissue-task')?.addEventListener('click', () => perform(async () => {
    await action('unissue');
    toast('Tarefa recolhida para rascunho.');
  }));

  document.querySelectorAll('[data-blocker-action]').forEach(btn => {
    btn.onclick = () => {
      const act = btn.dataset.blockerAction;
      if (act === 'philosophy') showPhilosophy();
      else if (act === 'scroll-plan') {
        document.querySelector('#plan-form')?.scrollIntoView({ behavior: 'smooth' });
        document.querySelector('#step-rows .step-text')?.focus();
      } else if (act === 'scroll-issues') {
        document.querySelector('#issue-form')?.scrollIntoView({ behavior: 'smooth' });
        document.querySelector('#issue-form textarea')?.focus();
      }
    };
  });

  document.querySelector('#cancel-task')?.addEventListener('click', () => {
    modal(`
      <h2>Cancelar tarefa</h2>
      <p>O histórico permanece preservado. Registre o motivo do cancelamento.</p>
      <form id="cancel-form">
        <textarea name="reason" required aria-label="Motivo do cancelamento"></textarea>
        <button class="button danger" type="submit" style="margin-top:15px">Confirmar cancelamento</button>
      </form>
    `);
    document.querySelector('#cancel-form').onsubmit = e => {
      e.preventDefault();
      const reason = new FormData(e.target).get('reason');
      perform(async () => {
        await action('cancel', { reason });
        dialog.close();
        toast('Tarefa cancelada.');
      });
    };
  });

  document.querySelector('#add-step')?.addEventListener('click', () => {
    document.querySelector('#step-rows').insertAdjacentHTML('beforeend', stepRow({}, !!t.currentAcceptance));
  });

  document.querySelector('#step-rows')?.addEventListener('click', e => {
    if (e.target.closest('[data-remove-step]')) {
      const rows = document.querySelectorAll('#step-rows .step-row');
      if (t.currentAcceptance && rows.length <= 1) return toast('Mantenha ao menos uma etapa.', true);
      e.target.closest('.step-row').remove();
      savePlan();
    }
  });

  document.querySelector('#select-supply')?.addEventListener('change', e => {
    const val = e.target.value.trim();
    if (!val) return;
    const list = document.querySelector('#supply-pill-list');
    const existing = [...list.querySelectorAll('.supply-pill')].some(p => p.dataset.supplyName.toLowerCase() === val.toLowerCase());
    if (!existing) {
      list.insertAdjacentHTML('beforeend', `<span class="supply-pill" data-supply-name="${esc(val)}">📦 ${esc(val)}<button type="button" data-remove-supply="${esc(val)}" aria-label="Remover insumo">×</button></span>`);
    }
    e.target.value = '';
    savePlan();
  });

  document.querySelector('#supply-pill-list')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-remove-supply]');
    if (btn) { btn.closest('.supply-pill').remove(); savePlan(); }
  });

  document.querySelector('#btn-add-new-supply')?.addEventListener('click', () => {
    modal(`
      <h2>Cadastrar novo insumo ou recurso</h2>
      <p>Cadastre uma bancada, ferramenta, equipamento, acesso ou insumo reutilizável por toda a equipe.</p>
      <form id="add-supply-form">
        <div class="form-field">
          <label for="new-supply-name">Nome do insumo ou recurso</label>
          <input id="new-supply-name" name="name" required placeholder="Ex: Osciloscópio digital 100MHz">
        </div>
        <button class="button" type="submit" style="margin-top:12px">Cadastrar e adicionar</button>
      </form>
    `);
    document.querySelector('#add-supply-form').onsubmit = e => {
      e.preventDefault();
      const name = new FormData(e.target).get('name').trim();
      if (!name) return;
      perform(async () => {
        const item = { id: crypto.randomUUID(), name };
        await setDoc(doc(db, 'equipes', EQUIPE_ID, 'supplies_v2', item.id), item);
        dialog.close();
        const list = document.querySelector('#supply-pill-list');
        if (list && ![...list.querySelectorAll('.supply-pill')].some(p => p.dataset.supplyName.toLowerCase() === item.name.toLowerCase())) {
          list.insertAdjacentHTML('beforeend', `<span class="supply-pill" data-supply-name="${esc(item.name)}">📦 ${esc(item.name)}<button type="button" data-remove-supply="${esc(item.name)}" aria-label="Remover insumo">×</button></span>`);
          savePlan();
        }
        toast(`Insumo "${item.name}" cadastrado com sucesso.`);
      });
    };
  });

  // O plano grava sozinho: ao marcar uma etapa, ao terminar de editar o texto,
  // ao remover uma etapa e ao mudar os insumos. Não há botão de salvar.
  const savePlan = () => {
    const form = document.querySelector('#plan-form');
    if (!form) return;
    const steps = [...form.querySelectorAll('.step-row')]
      .map(row => ({
        ...(row.dataset.stepId ? { id: row.dataset.stepId } : {}),
        text: row.querySelector('.step-text').value.trim(),
        done: row.querySelector('.step-done').checked
      }))
      .filter(s => s.text);
    if (t.currentAcceptance && !steps.length) {
      toast('Mantenha ao menos uma etapa.', true);
      return;
    }
    const supplies = [...document.querySelectorAll('#supply-pill-list .supply-pill')].map(p => p.dataset.supplyName);
    perform(async () => {
      await action('plan', { steps, supplies });
    });
  };
  const planForm = document.querySelector('#plan-form');
  if (planForm) {
    planForm.addEventListener('submit', e => { e.preventDefault(); savePlan(); });
    planForm.addEventListener('change', e => {
      if (e.target.matches('.step-done, .step-text')) savePlan();
    });
  }

  document.querySelector('#issue-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    perform(async () => {
      await action('open_issue', data);
      toast('Pendência registrada.');
    });
  });

  document.querySelectorAll('[data-response]').forEach(f => f.onsubmit = e => {
    e.preventDefault();
    perform(async () => {
      await action('respond_issue', { issueId: f.dataset.response, response: new FormData(f).get('response') });
      toast('Resposta registrada. O responsável confirma a resolução.');
    });
  });

  document.querySelectorAll('[data-close-issue]').forEach(f => f.onsubmit = e => {
    e.preventDefault();
    const resolution = new FormData(f).get('resolution');
    perform(async () => {
      await action('close_issue', { issueId: f.dataset.closeIssue, ...(resolution ? { resolution } : {}) });
      toast('Resolução confirmada.');
    });
  });

  document.querySelector('#accept-form')?.addEventListener('submit', e => {
    e.preventDefault();
    if (!e.target.elements.aligned.checked) return;
    perform(async () => {
      const cur = task();
      const rows = [...document.querySelectorAll('#step-rows .step-row')];
      const typedSteps = rows.map(r => ({
        ...(r.dataset.stepId ? { id: r.dataset.stepId } : {}),
        text: r.querySelector('.step-text')?.value?.trim() || '',
        done: r.querySelector('.step-done')?.checked || false
      })).filter(s => s.text);
      const supplies = [...document.querySelectorAll('#supply-pill-list .supply-pill')].map(p => p.dataset.supplyName);
      if (cur && !cur.steps.length && typedSteps.length) {
        await action('plan', { steps: typedSteps, supplies });
      }
      await action('accept', { aligned: true });
      toast('Compromisso assumido. Seu plano continua sendo seu.');
    });
  });

  document.querySelector('#log-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const form = e.target;
    const dateVal = form.elements.date.value;
    const activityVal = form.elements.activity.value.trim();
    const hoursRaw = form.elements.hours.value.trim();
    const data = { date: dateVal, activity: activityVal, ...(hoursRaw !== '' ? { hours: Number(hoursRaw) } : {}) };
    perform(async () => {
      await action('log', data);
      toast('Foco diário registrado.');
    });
  });

  document.querySelector('#delivery-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const criteria = [...e.target.querySelectorAll('[data-deliver-criterion]')].map(row => ({
      criterionId: row.dataset.deliverCriterion,
      status: row.querySelector('select').value,
      reason: row.querySelector('textarea').value.trim()
    }));
    if (criteria.some(c => c.status !== 'atendido' && !c.reason)) return toast('Explique os critérios parciais ou não atendidos.', true);
    const url = new FormData(e.target).get('url');
    perform(async () => {
      await action('deliver', { url, criteria });
      toast('Entrega registrada para revisão.');
    });
  });

  document.querySelectorAll('[data-review]').forEach(f => f.onsubmit = e => {
    e.preventDefault();
    const criteria = [...f.querySelectorAll('[data-review-criterion]')].map(row => ({
      criterionId: row.dataset.reviewCriterion,
      accepted: row.querySelector('select').value === 'true',
      missing: row.querySelector('textarea').value.trim()
    }));
    if (criteria.some(c => !c.accepted && !c.missing)) return toast('Indique o que falta em cada critério não aceito.', true);
    const data = Object.fromEntries(new FormData(f));
    perform(async () => {
      await action('review', { deliveryId: f.dataset.review, criteria, ...data });
      toast('Revisão registrada.');
    });
  });

  document.querySelector('#learning-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const text = new FormData(e.target).get('text');
    perform(async () => {
      await action('learning', { text });
      toast('Aprendizado guardado.');
    });
  });
}

function modal(html) {
  dialog.innerHTML = `
    <div class="dialog-inner">
      <div class="dialog-head">
        <span></span>
        <button type="button" aria-label="Fechar" id="dialog-close">×</button>
      </div>
      ${html}
    </div>
  `;
  document.querySelector('#dialog-close').onclick = () => dialog.close();
  dialog.showModal();
}

function showPhilosophy() {
  modal(`
    <article class="philosophy">
      <div class="eyebrow">Nossa forma de trabalhar · versão ${esc(state.philosophyVersion)}</div>
      <h1>Clareza para assumir.<br>Autonomia para fazer.</h1>
      <p>Uma equipe perde tempo quando cada pessoa entende um pedido de um jeito, quando uma dúvida fica escondida ou quando só se descobre no fim que a entrega não serve. A folha existe para tornar o combinado claro e permitir que cada pessoa conduza seu trabalho com responsabilidade.</p>
      <blockquote>O gestor define o que precisa ser alcançado. Quem assume a tarefa constrói o caminho.</blockquote>
      <h3>Entender antes de assumir</h3>
      <p>Leia a necessidade, a tarefa, os requisitos e os critérios de conclusão. Escreva as etapas com suas palavras, como partes do resultado. Elas mostram seu entendimento, não são uma lista imposta pelo gestor. Se faltarem condições ou surgir alguma dúvida, alinhe antes do aceite. A conversa pode acontecer pelo WhatsApp; na folha fica o que precisa ser preservado.</p>
      <h3>Aceitar é assumir um combinado claro</h3>
      <p>Abrir a tela ou escrever etapas não significa aceitar. O aceite acontece quando você conclui o alinhamento e confirma que assume o compromisso. Ele não promete que nenhum problema surgirá. Promete uma atuação responsável dentro do que foi combinado.</p>
      <h3>Autonomia inclui mostrar problemas</h3>
      <p>Depois de aceitar, você decide o modo de executar e pode ajustar suas etapas. Encontrar uma dificuldade e torná-la visível permite agir cedo. O gestor esclarece e resolve o que depende dele; você confirma quando a resposta realmente resolveu sua questão. Mudanças no combinado precisam ficar registradas e ser alinhadas novamente.</p>
      <h3>O resultado precisa poder ser conferido</h3>
      <p>Seu trabalho fica no documento ou arquivo que você produz. Na entrega, apresente o link e indique o atendimento de cada critério. Mostrar que uma solução não funciona pode ser o resultado correto de um teste. A qualidade da entrega e a conclusão sobre o produto são avaliações distintas.</p>
      <h3>A equipe aprende sem reduzir pessoas a números</h3>
      <p>Os registros ajudam a entender o trabalho e os obstáculos. Não medem seu valor pessoal. No fim, você pode guardar o que aprendeu para usar novamente. O ganho da equipe é tornar cada compromisso mais claro, diminuir retrabalho e preservar o conhecimento construído por quem faz.</p>
      <form id="philosophy-form">
        <label class="checkline">
          <input name="confirmed" type="checkbox" required ${state.user.philosophyVersion ? 'checked' : ''}>
          <span>Li a filosofia e compreendi como preparar, assumir e conduzir uma tarefa. Posso consultar este material novamente.</span>
        </label>
        <button type="submit" class="button" id="philosophy-confirm">Confirmar leitura</button>
      </form>
    </article>
  `);

  document.querySelector('#philosophy-form').onsubmit = e => {
    e.preventDefault();
    state.user.philosophyVersion = PHILOSOPHY_VERSION;
    if (state.user.email) localStorage.setItem('tarefas_phil_' + state.user.email, PHILOSOPHY_VERSION);
    dialog.close();
    render();
    toast('Leitura registrada. Continue preparando sua tarefa.');
  };
}

function criterionEdit(c = {}) {
  return `
    <div class="step-row" data-edit-criterion="${esc(c.id || '')}">
      <input type="text" value="${esc(c.text || '')}" required placeholder="Condição observável para concluir a tarefa">
      <button class="remove" type="button" data-remove-criterion aria-label="Remover critério">×</button>
    </div>
  `;
}

function taskForm(t) {
  const learningsList = state.learnings || [];
  const learningsHint = (!t && learningsList.length) ? `
    <details style="margin-bottom:18px;background:#f5f7f2;border:1px solid #d9e2d5;border-radius:8px;padding:12px 16px;">
      <summary style="color:var(--green);font-size:13px;font-weight:600;cursor:pointer;">💡 Consultar aprendizados de missões anteriores (${learningsList.length})</summary>
      <div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;max-height:180px;overflow-y:auto;padding-right:4px;">
        ${learningsList.map(l => `
          <div style="background:#fff;border:1px solid var(--border);border-left:3px solid var(--green);border-radius:6px;padding:8px 10px;font-size:12px;">
            <strong>[${esc(l.code)}] ${esc(l.title)}</strong> <span class="muted">(${esc(l.assigneeName)})</span>
            <p style="margin:3px 0 0 0;color:#274336;font-style:italic;">"${esc(l.learning)}"</p>
          </div>
        `).join('')}
      </div>
    </details>
  ` : '';

  modal(`
    <div class="eyebrow">${t ? 'Revisar o combinado' : 'Preparar uma tarefa'}</div>
    <h1>${t ? 'Editar tarefa' : 'Nova tarefa'}</h1>
    <p class="inline-note">Defina o que deve ser alcançado. As etapas e a entrega pertencem ao responsável.</p>
    ${learningsHint}
    <form id="task-form">
      <div class="form-field">
        <label for="task-title">Título</label>
        <input id="task-title" name="title" required value="${esc(t?.title || '')}" placeholder="Verbo + objeto">
      </div>
      <div class="form-grid">
        <div class="form-field">
          <label for="task-assignee">Responsável</label>
          <select id="task-assignee" name="assigneeId" required>
            <option value="">Selecione</option>
            ${state.users.filter(u => u.role === 'responsavel' && u.active !== false).map(u => `<option value="${esc(u.id)}" ${(t?.assigneeId === u.id || t?.assigneeEmail === u.email) ? 'selected' : ''}>${esc(u.name)} (${esc(u.email)})</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label for="task-date">Data estimada</label>
          <input id="task-date" name="estimatedDate" type="date" required value="${esc(t?.estimatedDate || '')}">
        </div>
      </div>
      <div class="form-field">
        <label for="task-need">Necessidade — por que importa?</label>
        <textarea id="task-need" name="need" required>${esc(t?.need || '')}</textarea>
      </div>
      <div class="form-field">
        <label for="task-work">O que fazer</label>
        <textarea id="task-work" name="work" required>${esc(t?.work || '')}</textarea>
      </div>
      <div class="form-field">
        <label for="task-format">O que entregar e em qual formato</label>
        <textarea id="task-format" name="deliveryFormat" required>${esc(t?.deliveryFormat || '')}</textarea>
      </div>
      <div class="form-field">
        <label>Critérios de conclusão</label>
        <div id="criterion-rows">${((t?.criteria || []).length ? t.criteria : [{}]).map(criterionEdit).join('')}</div>
        <button type="button" id="add-criterion" class="button secondary small">+ Critério</button>
        <small>Defina como conferir a entrega. Em um ensaio, não exija que o produto passe para considerar o teste concluído.</small>
      </div>
      <div class="form-field">
        <label for="task-requirements">Requisitos do trabalho <small>(se necessários, um por linha)</small></label>
        <textarea id="task-requirements" name="requirements">${esc(t?.requirements?.join('\n') || '')}</textarea>
      </div>
      <div class="form-field">
        <label for="task-folder">Pasta da tarefa <small>(opcional)</small></label>
        <input id="task-folder" name="folderUrl" type="url" value="${esc(t?.folderUrl || '')}">
      </div>
      ${t ? `
        <div class="form-field">
          <label for="task-reason">Motivo da alteração ${!t.issuedAt ? '<small>(opcional para rascunho)</small>' : ''}</label>
          <textarea id="task-reason" name="reason" ${t.issuedAt ? 'required' : ''}></textarea>
          <small>${t.issuedAt ? 'Se já emitida, a mudança cria uma nova versão e exige novo alinhamento e aceite.' : 'Apenas para registro do histórico de elaboração.'}</small>
        </div>
      ` : ''}
      ${t?.issuedAt && !t?.currentAcceptance ? `
        <div style="margin:16px 0;padding:12px 16px;background:#fff8ea;border:1px solid #ebd39b;border-radius:8px;">
          <label style="display:flex;align-items:center;gap:10px;font-weight:600;color:#7a5814;cursor:pointer;">
            <input type="checkbox" name="toDraft" value="true">
            <span>Reverter para Rascunho (recolher da visibilidade do responsável)</span>
          </label>
          <small style="color:#7a5814;display:block;margin-top:4px;">Se marcado, a tarefa volta a ser um rascunho privado no Kanban e fica invisível para o responsável até ser emitida novamente.</small>
        </div>
      ` : ''}
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;flex-wrap:wrap;">
        <button class="button secondary" type="submit" name="submitType" value="draft">${t ? 'Salvar alteração' : 'Salvar como rascunho'}</button>
        ${!t ? '<button class="button" type="submit" name="submitType" value="issue">Criar e emitir tarefa 🚀</button>' : ''}
      </div>
    </form>
  `);

  document.querySelector('#add-criterion').onclick = () => document.querySelector('#criterion-rows').insertAdjacentHTML('beforeend', criterionEdit());
  document.querySelector('#criterion-rows').onclick = e => {
    if (e.target.closest('[data-remove-criterion]')) e.target.closest('.step-row').remove();
  };

  document.querySelector('#task-form').onsubmit = e => {
    e.preventDefault();
    const submitBtn = e.submitter || document.activeElement;
    const submitType = submitBtn?.value || 'draft';
    const data = Object.fromEntries(new FormData(e.target));
    delete data.submitType;
    data.requirements = data.requirements.split('\n').map(x => x.trim()).filter(Boolean);
    data.criteria = [...e.target.querySelectorAll('[data-edit-criterion]')].map(row => ({
      id: row.dataset.editCriterion || crypto.randomUUID(),
      text: row.querySelector('input').value.trim()
    })).filter(c => c.text);

    if (!data.criteria.length) return toast('Defina ao menos um critério de conclusão.', true);

    perform(async () => {
      const assignedUser = state.users.find(u => u.id === data.assigneeId);
      data.assigneeEmail = assignedUser?.email || '';
      data.toDraft = e.target.querySelector('input[name="toDraft"]')?.checked || false;

      if (t) {
        await action('edit', data, t);
        toast(data.toDraft ? 'Tarefa recolhida para rascunho.' : 'Alteração salva.');
      } else {
        const now = new Date().toISOString();
        const seq = state.tasks.length + 1;
        const assignedUser = state.users.find(u => u.id === data.assigneeId);
        const newTask = {
          id: crypto.randomUUID(),
          code: `MS-${String(seq).padStart(3, '0')}`,
          ...data,
          assigneeEmail: assignedUser?.email || '',
          version: submitType === 'issue' ? 1 : 0,
          revision: 1,
          issuedAt: submitType === 'issue' ? now : null,
          canceledAt: null,
          createdAt: now,
          steps: [],
          supplies: [],
          planOwnerId: null,
          viewed: null,
          acceptances: [],
          issues: [],
          deliveries: [],
          learning: '',
          logs: [],
          events: [
            { id: crypto.randomUUID(), at: now, userId: state.user.id, type: 'create', summary: 'Rascunho criado.' },
            ...(submitType === 'issue' ? [{ id: crypto.randomUUID(), at: now, userId: state.user.id, type: 'issue', summary: 'Tarefa emitida para alinhamento e aceite.' }] : [])
          ]
        };

        await setDoc(doc(db, 'equipes', EQUIPE_ID, 'tarefas_v2', newTask.id), newTask);
        selected = newTask.id;
        toast(submitType === 'issue' ? `Tarefa criada e emitida para ${name(data.assigneeId)}.` : 'Rascunho criado com sucesso.');
      }
      dialog.close();
    });
  };
}

await boot();
