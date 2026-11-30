# Changelog

Todas as alterações relevantes deste projeto seguem o padrão [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/) e o versionamento semântico.

## [1.3.0] - 2026-10-26

### Adicionado (Added)
- **Responsável com acesso a todas as suas missões:** tela "Minhas missões" (ativas, ordenadas pelo prazo) e aba "Histórico" (concluídas e canceladas). Com uma só missão ativa, abre direto nela; a folha ganhou o botão "← Minhas missões". Fecha o item FN-03 do backlog.
- **Prazo estimado em dias úteis** (definido pelo gestor, a contar da emissão) e **ajuste em dias** pelo responsável (botão "+ ajustar prazo", com motivo opcional e histórico). A folha mostra o prazo em dias, o ajuste e o prazo com ajuste, com a data. Campos: `prazoDias` na missão e `ajustesPrazo` em `responsavel/estado`.
- **Critérios de conclusão visíveis no cabeçalho** da folha, depois do formato da entrega, com a nota de que a folha prevalece sobre o PDF.
- **Notificações por evento:** alteração da missão sem pendência avisa o responsável; revisão (concluída ou ajustes) avisa o responsável; o aviso de sinal sai por ocorrência (sinal + causa), não mais uma vez por missão; tokens por aparelho.

### Adicionado (Added) — complemento
- **"Voltar a rascunho"** (folha e cartão do Quadro): devolve a rascunho uma missão emitida que ainda não teve nenhum trabalho (sem registros, etapas, pendências, entregas, revisões, alterações nem ajustes de prazo), mantendo o responsável. Regra em `podeVoltarARascunho` (`analise.js`).

### Alterado (Changed)
- **Quadro com 4 colunas:** a coluna "Impedidas / em ajuste" foi removida; essas missões ficam em "Em execução", com o selo da situação no cartão e no topo da coluna. O resumo "Em execução" passa a contá-las.
- **Vocabulário unificado:** um termo por conceito. "Rascunho" substitui "Preparada", "Fila de espera", "na fila" e "Rascunho / Fila". "+ Planejar próxima missão" virou "+ Novo rascunho" e "Salvar na fila (rascunho)" virou "Salvar como rascunho". Glossário em `governanca/GLOSSARIO.md`.
- **A data estimada nunca se ajusta sozinha.** Removido o avanço automático por impedimento total (`diasSuspensos`); era um erro que fazia a data fugir do gestor e mascarava o sinal "Data estimada passou". Missões antigas, só com data, mantêm a data original.
- **Requisitos:** "Precisa acontecer" e "Não pode acontecer" passam a "Requisitos: deve" e "Requisitos: não deve", com itens iniciados por "Deve" e "Não deve". Regra de lugar: o que se verifica na entrega é critério; o que limita a conduta é requisito.
- **A folha prevalece sobre o PDF.** O PDF da descrição da missão não tem versão (`MS-xxx – título – DESCRIÇÃO`) e é cópia de consulta.
- Cache do service worker na versão `missoes-pwa-v4`.

### Testes
- `analise.test.js`: 11 testes (prazo em dias, ajuste, rascunho, dias negativos, data que não muda sozinha).

## [1.2.1] - 2026-10-26

### Adicionado (Added)
- **Aba "🗂️ Quadro" no Painel do Gestor (padrão):** colunas Rascunhos, Em execução, Impedidas/em ajuste, Entregues e Concluídas, com resumo no topo (em execução, prazo vencido, sem reação, aguardando revisão, rascunhos, sem responsável).
- Cartões com prazo vencido (dias úteis), reação da equipe (último registro, visualização, último acesso) e sinais.
- Rascunhos podem ficar **sem responsável**; o gestor atribui pelo seletor no cartão e depois emite.

### Alterado (Changed)
- **"Etapas" → "Plano de etapas (escrito pelo responsável)"** na folha, no banner e no aviso de salvamento.
- **Documentos da missão:** descrição da missão em PDF (somente leitura) e entrega em Google Docs/Sheets do responsável, ambos na pasta do responsável e nomeados `MS-xxx – título`. O link do PDF usa o campo `docsUrl`, agora rotulado "Descrição da missão (PDF)"; a skill `redigir-missao` e a especificação foram atualizadas.
- Removida a regra "uma missão ativa por pessoa": várias missões em execução por responsável são normais (missão composta).
- Ordenação de missões por código agora é numérica.

### Corrigido (Fixed)
- Folha do responsável gravava `ultimoAcessoEm` a cada renderização, gerando ciclo de escritas no Firestore e risco de sobrescrever etapas; agora grava uma vez por abertura/versão e só os campos de acesso.
- Banner de boas-vindas duplicado na folha do responsável.
- Missões sem responsável ativo sumiam da visão "Por Responsável"; agora aparecem em um bloco próprio.
- Botão de emissão rápida voltava com o rótulo errado após falha.

## [1.2.0] - 2026-10-26

### Adicionado (Added)
- **Painel do Gestor com Visão por Responsável (Gestão de Fila):**
  - Nova aba e visualização padrão **"👥 Por Responsável"** agrupando tarefas por colaborador ativo.
  - Filtro em chips rápidos por pessoa (`Todos` | `👤 Artur` | `👤 Rilen`...).
  - Separação clara entre **🚀 Em Execução Agora** e **📋 Fila de Espera / Próximas Missões (Rascunhos invisíveis)**.
  - Botão de ação rápida **"Emitir para [Nome] ↗"** na fila de espera, permitindo liberar a próxima missão com 1 clique assim que a anterior for concluída.
  - Botão **"+ Planejar próxima missão"** no card do colaborador, abrindo o formulário já com o responsável pré-selecionado.
- **Rastreio Detalhado de Visualização (Read Receipt):**
  - Registro de timestamp `vistoEm` e `ultimoAcessoEm` gravados em `responsavel/estado`.
  - Formatação amigável em `public/feriados.js` (`formatarDataHora`: *"Hoje às 14:30"*, *"Ontem às 17:00"*, *"24/10 às 11:20"*).
  - Status em destaque tanto no Painel do Gestor quanto na Folha Espelhada: badge verde com horário ou badge vermelho `⚠️ Não visualizado pelo responsável`.
- **Onboarding e Guiamento do Responsável:**
  - Banner no topo da folha orientando o responsável no primeiro acesso: *"👋 Olá! Esta tarefa está sob sua responsabilidade. Seu primeiro passo: escreva no bloco Etapas como você planeja executar a entrega."*
  - Dica de auxílio no bloco de Atividade Principal reforçando o preenchimento diário do diário de trabalho.

## [1.1.1] - 2026-10-23

### Modificado (Changed)
- **Exemplo Didático Exclusivo (MS-BOLO / Lean & TPS):**
  - Removido o exemplo legado da cesta de alimentos (MS-000); o exemplo didático do Bolo (MS-BOLO) é agora o único e oficial do aplicativo.
  - O exemplo é restrito à **Visão do Responsável**, com banner explicativo ressaltando que o responsável define o "como" (as etapas) para entender o passo a passo da dinâmica desde o início e sanar dúvidas cedo, evitando surpresas na entrega.
  - Corrigido bug de travamento de navegação ao clicar em "Voltar" a partir do exemplo didático (uiFolha.missaoOrigemId).
- **Interface e Navegação:**
  - Removido seletor de tema duplicado no topo da folha (mantido exclusivamente na barra superior global).
  - Removida duplicidade textual de links no cabeçalho; adicionado tooltip didático na Data Estimada.
- **Bloco de Pendências:**
  - Separado o botão de ação "+ Nova pendência" do botão de alternância de visualização ("Expandir ▾" / "Recolher ▴").
  - Adicionada confirmação antes de fechar uma pendência e ação "Reabrir pendência" para itens fechados.
- **Bloco de Entrega:**
  - Botão de recolher/fechar formulário de entrega renomeado para "Cancelar preenchimento" / "Cancelar edição" (eliminando a ambiguidade de fechar a entrega).
  - Botão de correção de entrega posicionado diretamente junto à barra de status inferior ("Aguardando revisão do gestor").
  - Adicionado texto didático contextualizando a origem do Checklist de critérios a partir do contrato da missão (Bloco 1).
- **Notificações:**
  - Instruções de desbloqueio no navegador adicionadas quando a permissão de notificações push não for concedida.
- **Service Worker:**
  - Cache incrementado para `missoes-pwa-v3`.

## [1.1.0] - 2026-10-18

### Modificado (Changed)
- **Folha da Missão v1.1 (`public/tela-folha.js` e `public/styles.css`):**
  - **F2 / A1:** Removido selo de situação da folha nas duas vistas; o cabeçalho agora reflete exclusivamente código e versão ("MS-NNN · versão N").
  - **F2 / A2:** Rascunhos agora iniciam e exibem "versão 0", e a emissão oficial grava "versão 1".
  - **F4 / A3 / A4 / A5:** Criação da subcoleção `planos` no Firestore. Salvar alterações nos nomes das etapas grava histórico com timestamp e versão; somente o gestor tem acesso de leitura, com visualizador recolhido de "Planos anteriores" destacando o que entrou e o que saiu.
  - **F5 / A6:** Bloco de **Pendências** reformulado em menu suspenso de uma linha por padrão; ao abrir, ordena pendências abertas primeiro (respondidas antes das não respondidas) e fechadas depois. Rótulo de alteração agora aponta a versão criada pela alteração.
  - **F6 / A7:** Bloco do registro renomeado para **"Foco de hoje"** com texto de ajuda "Em que você focou hoje? Só o nome da atividade.".
  - **F7 / F8 / A8 / A9 / A10 / A11:** Novo modelo de entrega e revisão por contrato:
    - Campo obrigatório de **Link da entrega** (o documento de entrega vive fora da folha).
    - Tabela de **Checklist dos critérios de conclusão** com marcas (*Atendido*, *Parcial*, *Não atendido*), exigindo justificativa obrigatória para parcial/não atendido.
    - Ciclo de entrega: "Preencher entrega" $\to$ "Corrigir entrega" (edita o mesmo documento sem duplicar entregas) $\to$ "Atualizar entrega" (gera nova entrega caso haja critérios com ajuste).
    - Revisão do gestor com aprovação critério a critério (*Aceito* / *Não aceito* com "O que falta").
  - **F9 / A12:** Adicionado link "ver um exemplo de folha" e módulo `public/exemplo-didatico.js` (MS-000 da cesta nutritiva) para consulta didática em modo somente leitura.
  - **A13:** Compatibilidade garantida para leitura de entregas legadas da v1.0.

---

## [1.0.0] - 2026-10-18

### Adicionado (Added)
- **Fatia (a) — Fundação, Autenticação, Tela Equipe e Segurança (`firestore.rules`):**
  - Configuração completa do projeto Firebase `tarefas-build` (`southamerica-east1`) com Hosting, Authentication (Google), Firestore nativo e Cloud Functions (Plano Blaze).
  - Regras de segurança em `firestore.rules` garantindo um único escritor por documento, validação estrita de `registros/{AAAA-MM-DD}` (`atividade` até 80 caracteres sem espaços nas pontas **ou** `motivo`, nunca ambos) e isolamento por equipe/papel.
  - Suíte de testes automatizados no Firebase Firestore Emulator (`test/firestore.rules.test.js`) e suíte de testes unitários de análise (`test/analise.test.js`).
  - Tela **Equipe** (`public/tela-equipe.js`) com inclusão/desativação de responsáveis e gestão de feriados (nacionais de 2026/2027 pré-carregados + feriados locais).
- **Fatia (b) — Criação de Rascunho e Emissão de Missão (`public/tela-nova-missao.js`):**
  - Formulário completo do cabeçalho com consulta aos aprendizados de encerramentos anteriores, preenchimento rápido do exemplo MS-027, geração sequencial de código (`MS-NNN`) e emissão.
- **Fatia (c) — Folha do Responsável e Registro Diário Offline (`public/tela-folha.js`):**
  - Interface em 5 blocos fiel a `tela_missao_funcionario.svg`, abrindo direto na missão atribuída, sem lista, sinais, histórico ou contagem.
  - Edição de links `Docs` e `Pasta` tanto pelo gestor quanto pelo responsável mantendo um único escritor por documento (`linksEm`).
  - Registro diário em uma linha com auto-complete (`sugerirAtividades()`) e funcionamento sem conexão via `persistentLocalCache` e Service Worker (`public/sw.js`).
- **Fatia (d) — Pendências, Resposta e Alteração de Versão:**
  - Abertura de pendências nos 4 tipos (`impedimento`, `duvida`, `consulta`, `nova_data`), fechamento exclusivo pelo responsável que abriu, resposta do gestor em texto ou alteração de cabeçalho com avanço de versão (`vN`), etiqueta `"mudou na vN"` e controle de `"não vista"` (`vistoVersao`).
- **Fatia (e) — Lista, Painel, Sinais e Linha do Tempo do Gestor em Tempo Real (`public/tela-painel.js`):**
  - Painel em tempo real (`onSnapshot`) alimentado por `analise.js`, destacando no topo os sinais que exigem ação do gestor, e folha espelhada com Linha do Tempo e perguntas do Coaching Kata.
- **Fatia (f) — Entrega, Revisão e Encerramento:**
  - Registro de entrega com evidências por critério de conclusão, revisão do gestor separando conclusão da missão (`concluida` / `em_ajuste`) da avaliação do produto (`atende` / `nao_atende` / `inconclusivo`), e frases de encerramento de 1 linha do responsável e do gestor.
- **Fatia (g) — Notificações Push (FCM + Cloud Functions em `southamerica-east1`) e Documentação:**
  - 6 Cloud Functions v2 publicadas em `southamerica-east1` (`aoEmitirMissao`, `aoResponderPendencia`, `aoSalvarPrimeiroPlano`, `aoAbrirPendencia`, `aoFazerEntrega`, `verificarSinaisAgendado`).
  - Documentação completa: `especificacao_app_missoes.md` (v1.2), `protocolo_missoes.md` (v2.7), `HANDOFF_E_OPERACAO.md`, `guia_uso_gestor.md` e `guia_uso_responsavel.md`.

### Corrigido (Fixed)
- Removido import não utilizado de `somaDiasUteis` em `public/tela-nova-missao.js` que impedia o carregamento inicial de módulos ES no navegador, e atualizado o cache do Service Worker para `missoes-pwa-v2`.
