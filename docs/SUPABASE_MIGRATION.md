# Migração do Atlas: localStorage → Supabase

Este documento é o plano de preparação para tirar a persistência de dados do
`localStorage` do navegador e migrar para um banco de dados de verdade
(Supabase/Postgres), com autenticação e sincronização entre aparelhos.

**Escopo deste documento:** planejamento e artefatos de preparação (schema
SQL, políticas de segurança, roteiro de execução). Nenhuma mudança foi feita
ainda no código do app (`src/App.jsx`) — isso é a próxima etapa, deliberadamente
separada desta, e depende de decisões de produto listadas na seção 6.

---

## 1. Por que isso resolve boa parte do backlog

Três dos problemas "críticos" levantados na validação de produto têm a mesma
raiz: **o app não tem um banco de dados real por trás.**

| Problema listado | Como o Supabase resolve |
|---|---|
| Sem backup/exportação — perda de dados ao limpar cache | Dados passam a morar no Postgres, não no navegador |
| Sem sincronização entre aparelhos | Mesmo usuário autenticado, mesmos dados em qualquer aparelho |
| Sem login real | Supabase Auth cuida de cadastro/login/sessão |
| Falha de salvamento silenciosa (localStorage cheio/bloqueado) | Deixa de existir — não há mais limite de alguns MB do navegador |

Ou seja: migrar para o Supabase **antes** de atacar os outros itens do
roadmap é a ordem certa — vários deles ficam mais simples (ou deixam de ser
necessários) depois desta migração.

## 2. O que muda e o que NÃO muda

Graças à arquitetura em camadas já usada no app (documentada no `README.md`),
esta migração é cirúrgica:

| Camada | Muda? |
|---|---|
| 1 — Domínio (constantes, categorias, tema) | Não muda |
| 2 — Persistência (`loadCollection`/`saveCollection`) | **Reescrita por completo** — é o único ponto que fala com o "armazenamento" |
| 3 — Lógica de negócio (insights, parcelamento, recorrência, filtros) | Não muda — são funções puras que recebem arrays e devolvem arrays, não sabem se os dados vêm do localStorage ou do Postgres |
| 5 — Hook de estado (`useFinanceStore`) | Muda a forma de gravar (operações pontuais em vez de reescrever a coleção inteira), mas a API que a UI consome continua a mesma |
| 6–9 — Componentes de UI, telas, modais | Não mudam (a menos que entrem telas novas de login/cadastro) |

Essa separação é exatamente o motivo de termos investido na arquitetura em
camadas desde o início — o "custo" da migração fica concentrado na Camada 2,
não espalhado pelo app inteiro.

## 3. Modelo de dados: de coleções JSON para tabelas relacionais

Hoje cada "coleção" é um blob JSON único salvo com uma chave (`transactions`,
`budgets`, `goals`, `recurring-rules`, `settings`). No Postgres, cada uma vira
uma tabela de verdade, com `user_id` identificando o dono de cada linha.

| Hoje (localStorage) | Depois (Supabase) |
|---|---|
| `settings` → `{ dark, onboardingSeen, profile, notifications }` | tabela `profiles` (1 linha por usuário, criada automaticamente no cadastro) |
| `transactions` → array de objetos | tabela `transactions` (1 linha por lançamento) |
| `budgets` → array | tabela `budgets` |
| `goals` → array | tabela `goals` |
| `recurring-rules` → array | tabela `recurring_rules` |

O schema completo, pronto para rodar, está em [`supabase/schema.sql`](../supabase/schema.sql).

### Resumo das tabelas

```
profiles           (id = auth.users.id, name, email, dark_mode, onboarding_seen,
                     notify_budget_alerts, notify_insight_alerts)

transactions        (id, user_id, type, category, description, amount, date,
                      installment_group_id, installment_index, installment_total,
                      recurring_id)

budgets             (id, user_id, category, limit_amount)   — único por (user_id, category)

goals               (id, user_id, name, target, saved, deadline)

recurring_rules     (id, user_id, type, category, description, amount,
                      day_of_month, last_generated, active)
```

Cada tabela tem **Row Level Security (RLS)** habilitada com uma política que
só deixa o usuário ler/escrever as próprias linhas (`auth.uid() = user_id`).
Sem isso, qualquer pessoa com a `anon key` pública conseguiria ler os dados
de todo mundo — é o ponto de segurança mais importante de toda a migração.

## 4. Estratégia de autenticação

O Supabase Auth cuida de cadastro, login, sessão e recuperação de senha. Três
formas de entrada possíveis — **decisão de produto pendente**, ver seção 6:

1. **Link mágico por e-mail** (sem senha) — menor fricção, alinhado com a
   filosofia do app de "poucos toques". Desvantagem: depende do usuário
   checar o e-mail toda vez que troca de aparelho/navegador.
2. **E-mail + senha** — padrão, mais familiar, permite login instantâneo sem
   depender do e-mail depois do primeiro cadastro.
3. **Login social (Google)** — cadastro mais rápido ainda, mas exige
   configurar um provedor OAuth no Supabase antes.

**Recomendação:** começar com e-mail + senha (mais simples de implementar e
testar) e adicionar Google como atalho numa fase seguinte.

## 5. Migração dos dados que já existem

Quem já usa o app hoje tem dados só no `localStorage` do navegador. Ao migrar,
precisamos de um caminho para essas pessoas não perderem nada:

1. No primeiro login após a migração, o app verifica se existem dados do
   Atlas no `localStorage` deste navegador.
2. Se existirem, mostra um aviso: **"Encontramos dados salvos neste
   aparelho. Importar para sua conta?"**
3. Se confirmado, envia tudo em lote para o Supabase (`insert` em massa nas
   tabelas correspondentes) e só então limpa o `localStorage`.
4. Se recusado ou se não houver dados, segue direto para o app vazio (mesmo
   comportamento de usuário novo que já existe hoje).

Isso é um recurso único (roda uma vez por navegador), não uma sincronização
permanente entre os dois sistemas.

## 6. Decisões de produto — confirmadas

1. **Login obrigatório.** Não existe mais modo convidado — o app exige conta
   para qualquer uso, desde a primeira tela.
2. **Autenticação por e-mail e senha.** Sem link mágico e sem login social
   nesta primeira versão (podem entrar como evolução futura, sem quebrar
   nada do que for implementado agora).
3. **Sem modo convidado, também no futuro.** Quem já usava o app sem conta
   (dados no `localStorage`) é levado à tela de cadastro/login na próxima
   visita; ao entrar pela primeira vez, o app oferece importar os dados que
   encontrar neste navegador para a conta recém-criada (seção 5).

## 7. Mudanças necessárias no código (próxima etapa, não feita ainda)

### Novas dependências
- `@supabase/supabase-js`

### Novas variáveis de ambiente
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```
A `anon key` é segura para expor no cliente — ela só funciona dentro do que
as políticas de RLS permitirem. A `service_role key` (acesso total, sem RLS)
**nunca** deve aparecer no código do front-end.

### Camada 2 — nova implementação
Troca de "ler/escrever um blob JSON inteiro por chave" para operações
pontuais por tabela:
- `select` filtrado por `user_id` (o Supabase já injeta isso via RLS + sessão)
- `insert` de uma linha ao criar lançamento/orçamento/meta/regra
- `update` de uma linha ao editar (abre caminho, inclusive, para finalmente
  ter "editar lançamento" — hoje impossível também por causa do modelo de
  blob único)
- `delete` de uma linha ao excluir

Isso é mais eficiente que o modelo atual, que reescreve a coleção inteira a
cada mutação — com centenas de lançamentos, cada exclusão hoje reenvia tudo
de novo para o armazenamento.

### `useFinanceStore` (Camada 5)
Mesma API pública (o que a UI chama continua igual: `addTransactions`,
`deleteTransaction`, `saveBudget` etc.), mas por dentro cada função passa a
disparar uma chamada Supabase específica em vez de recalcular e regravar o
array inteiro.

### Telas novas
- Login / Cadastro (e-mail + senha)
- Estado de "carregando sessão" ao abrir o app
- Ação de logout de verdade em Ajustes (hoje é só "Em breve")

### Organização de arquivos
Com autenticação e chamadas assíncronas por entidade, `src/App.jsx` (hoje
~2.000 linhas em um arquivo só) fica grande demais para continuar em um
arquivo único. Nesta migração é o momento natural de finalmente separar em
módulos:

```
src/
  lib/
    supabaseClient.js     — cliente Supabase configurado
    finance.js             — Camada 3 (lógica pura) — sem nenhuma mudança de conteúdo
  hooks/
    useAuth.js              — sessão, login, cadastro, logout
    useFinanceStore.js       — reescrito para falar com Supabase
  components/               — Card, IconBadge, TxRow, gráficos, etc.
  screens/                  — Dashboard, Receitas, Despesas, Relatórios, Ajustes, Auth
  App.jsx                   — composição
```

### Sincronização em tempo real (opcional, fase futura)
O Supabase Realtime permite assinar mudanças nas tabelas e refletir na tela
sem precisar recarregar — útil se a pessoa usa o app em dois aparelhos ao
mesmo tempo. Não é necessário para a primeira versão da migração.

## 8. Roteiro de execução (fases)

| Fase | O que entra | Depende de |
|---|---|---|
| **0 — Preparação** | Criar projeto no Supabase, rodar `schema.sql`, conferir RLS | — |
| **1 — Autenticação** | `@supabase/supabase-js`, telas de login/cadastro, decisão da seção 6 | Fase 0 + decisões de produto |
| **2 — Troca da persistência** | Reescrever Camada 2 e `useFinanceStore` para Supabase | Fase 1 |
| **3 — Migração de dados existentes** | Import automático do localStorage no primeiro login | Fase 2 |
| **4 — Tempo real (opcional)** | Supabase Realtime entre abas/aparelhos | Fase 2 |
| **5 — Descontinuar localStorage** | Remover fallback ou mantê-lo só como modo convidado permanente (decisão seção 6) | Fase 3 |

Cada fase é testável isoladamente antes de avançar para a próxima — não
precisa (nem deve) ser feito tudo de uma vez.

## 9. Segurança — pontos que não podem ser pulados

- **RLS habilitado em todas as tabelas**, sem exceção — sem isso, a `anon
  key` pública dá acesso de leitura/escrita a qualquer linha de qualquer
  usuário.
- **Nunca expor a `service_role key`** no código do front-end (ela ignora
  RLS completamente).
- **Validação também no banco**, não só na UI: os `check` constraints do
  schema (`amount > 0`, `type in (...)`, etc.) garantem que dados inválidos
  não entram mesmo se alguém contornar a interface.
- Ativar **confirmação de e-mail** no Supabase Auth antes de liberar login
  (evita cadastro com e-mails falsos).

## 10. Limites do plano gratuito do Supabase (referência)

Na época deste documento, o plano gratuito do Supabase inclui, entre outros
limites: banco de até 500MB, 50 mil usuários ativos/mês em autenticação e
alguns GB de tráfego mensal. Para um app pessoal como o Atlas isso é
confortável no início, mas **os números mudam com frequência** — vale
conferir a página oficial de preços do Supabase antes de decidir o plano
definitivo, principalmente se o app crescer.

## 11. Checklist para começar a Fase 0

- [ ] Criar conta e projeto no [supabase.com](https://supabase.com)
- [ ] Rodar `supabase/schema.sql` no SQL Editor do projeto
- [ ] Conferir no painel que RLS está **habilitado** nas 5 tabelas
- [ ] Copiar a `Project URL` e a `anon public key` (Settings → API)
- [ ] Decidir as 3 questões da seção 6 antes de eu começar a Fase 1

## 12. Atualização pós-migração: tabela `cards`

Depois da migração inicial, foi adicionada a feature de **cartões de crédito**: uma nova tabela `cards` (nome, cor, dia de vencimento, dia de fechamento opcional) e a coluna `transactions.card_id`, ambas já incluídas em `supabase/schema.sql` com RLS. Se você rodou o schema antes desta atualização, rode novamente o arquivo inteiro — os comandos usam `create table`/`add column`, então em um projeto que já tinha as tabelas antigas pode ser necessário aplicar só o trecho novo manualmente (a parte de `cards` no final do arquivo).

