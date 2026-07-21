# Atlas — Finanças pessoais

Seu dinheiro. Suas decisões. Seu futuro.

App de controle financeiro pessoal em React + Vite: dashboard com insights locais, orçamentos por categoria, metas, parcelamento, recorrência, busca com filtros rápidos e linha do tempo. Offline-first, instalável como PWA.

## Rodando localmente

Pré-requisito: Node.js 18.18+ (recomendado 20 — veja `.nvmrc`) e um projeto Supabase configurado (veja "Autenticação e persistência de dados" abaixo — **obrigatório**, o app exige login).

```bash
cp .env.example .env   # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

Abre em `http://localhost:5173`. Sem as variáveis do Supabase preenchidas, o app mostra uma tela de configuração pendente em vez do login.

## Scripts disponíveis

| Comando | O que faz |
|---|---|
| `npm run dev` | Ambiente de desenvolvimento com hot reload |
| `npm run build` | Build de produção em `dist/` (inclui geração do manifest e service worker do PWA) |
| `npm run preview` | Serve o build de produção localmente, para conferir antes de publicar |
| `npm run lint` | Roda o ESLint no projeto |

## Publicando na Vercel

1. Suba este repositório no GitHub/GitLab/Bitbucket.
2. Na Vercel, "New Project" → importe o repositório.
3. A Vercel detecta o framework (Vite) automaticamente a partir de `vercel.json` e do `package.json` — build command, install command e output directory (`dist`) já vêm configurados. Não é preciso alterar nada manualmente.
4. Deploy.

Não há variáveis de ambiente obrigatórias (veja `.env.example`).

## Estrutura do projeto

```
atlas-app/
├─ public/                  # Assets estáticos servidos como estão
│  ├─ favicon.svg           # Marca Atlas (mesmo desenho do AtlasMark no app)
│  ├─ favicon.ico
│  ├─ icon-192.png
│  ├─ icon-512.png
│  ├─ icon-512-maskable.png
│  ├─ apple-touch-icon.png
│  └─ robots.txt
├─ scripts/
│  └─ generate-icons.py     # Script usado para gerar os PNGs acima a partir da marca
├─ src/
│  ├─ App.jsx                # Todo o app (UI + lógica) — não alterado nesta rodada, apenas movido para cá
│  ├─ main.jsx                # Entry point do React
│  └─ index.css               # Diretivas do Tailwind + reset mínimo
├─ index.html                 # Entrada do Vite (fontes, meta tags, ícone)
├─ vite.config.js             # Vite + plugin React + plugin PWA (manifest/SW automáticos)
├─ tailwind.config.js
├─ postcss.config.js
├─ eslint.config.js
├─ jsconfig.json              # Alias de import (@/) e IntelliSense no VS Code
├─ vercel.json                # Configuração de deploy
├─ .env.example
├─ .gitignore
└─ .nvmrc
```

`App.jsx` continua organizado internamente em 10 camadas comentadas (domínio → persistência → lógica de negócio pura → seed → hook de estado → UI → composição). Ver detalhes na seção seguinte.

## Arquitetura em camadas (dentro de `src/App.jsx`)

| Camada | Papel | Pasta equivalente em um projeto multi-arquivo |
|---|---|---|
| 1. Domínio | Constantes, categorias, tema de cores | `src/domain/` |
| 2. Persistência e autenticação | Cliente Supabase, conversores de dados, CRUD por tabela, sessão | `src/lib/supabase.js`, `src/hooks/useAuth.js` |
| 3. Lógica de negócio | Funções puras: insights, parcelamento, recorrência, filtros, busca | `src/lib/finance.js` |
| 4. Dados iniciais | Seed usado como valor padrão antes dos dados carregarem | `src/lib/seed.js` |
| 5. Hook de estado | `useFinanceStore(userId)` — repositório que a UI consome | `src/hooks/useFinanceStore.js` |
| 6–9. UI | Componentes reutilizáveis, telas, modais, navegação, telas de login | `src/components/`, `src/screens/` |
| 10. Composição | `App` (gate de autenticação) + `AuthenticatedApp` (monta o app) | `src/App.jsx` |

A UI nunca fala diretamente com o banco — só conhece `useFinanceStore()` e `useSupabaseAuth()`. Trocar de provedor de backend no futuro exige mudar só a Camada 2; nenhuma tela precisa mudar.

## Autenticação e persistência de dados

O Atlas exige login (e-mail e senha, via Supabase Auth) — não há mais modo convidado. Todos os dados (lançamentos, orçamentos, metas, regras recorrentes e perfil) ficam no Postgres do Supabase, associados à conta do usuário e protegidos por Row Level Security (cada pessoa só acessa os próprios dados).

**Configuração obrigatória** para rodar localmente:
1. Crie um projeto em [supabase.com](https://supabase.com)
2. Rode `supabase/schema.sql` no SQL Editor do projeto
3. Copie a `Project URL` e a `anon public key` (Settings → API) para o seu `.env`:
   ```
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-anon-key
   ```
4. Sem essas variáveis, o app mostra uma tela de "configuração pendente" em vez de travar.

Detalhes completos (schema, políticas de segurança, decisões de produto, migração dos dados de quem usava a versão anterior) em [`docs/SUPABASE_MIGRATION.md`](docs/SUPABASE_MIGRATION.md).

**Quem já usava a versão anterior (dados no `localStorage`):** ao criar conta/entrar pela primeira vez, o app detecta automaticamente dados salvos neste navegador e oferece importá-los para a conta nova, uma única vez.

## PWA (instalável)

Configurado via `vite-plugin-pwa` em `vite.config.js`:
- Manifest (`manifest.webmanifest`) e service worker (Workbox) são **gerados automaticamente no build** — nada para escrever ou manter à mão.
- `registerType: "autoUpdate"`: novas versões substituem o cache sozinhas.
- Ícones em `public/` cobrem Android (192/512), maskable (512, com margem de segurança) e iOS (`apple-touch-icon.png`).

## Testes da lógica de negócio

Não há um runner de testes configurado neste pacote de infraestrutura (Jest/Vitest) para não alterar o comportamento existente sem pedido explícito. Como já estava documentado no código, `runSelfTests()` (dentro da Camada 3) valida com `console.assert`, uma vez por sessão, no console do navegador:
- `addMonths` (virada de ano e ajuste de dia 31→28/30)
- `generateInstallments` (soma total e numeração)
- `generateRecurringOccurrences` (preenchimento idempotente de meses faltantes)
- `monthsBetween`, `isInRange`

Para formalizar isso em CI, o caminho recomendado é adicionar `vitest` como devDependency, extrair a Camada 3 para `src/lib/finance.js` e portar os casos de `runSelfTests()` para `finance.test.js` — sem reescrever lógica.

## Navegador com suporte

O app usa `color-mix()` em CSS (Chrome/Edge 111+, Safari 16.4+, Firefox 113+). Em navegadores mais antigos, cores de fundo com transparência calculada podem não aparecer — o layout e a funcionalidade não são afetados.

## Funcionalidades

- **Dashboard inteligente**: insights locais (sem IA externa), comparando o mês atual com o anterior por categoria, mais alerta de economia alta ou despesas ultrapassando receita.
- **Orçamentos por categoria**: limite mensal com barra de progresso (verde/amarelo/vermelho).
- **Metas financeiras**: valor-alvo, aportes manuais, prazo opcional.
- **Lançamento rápido**: botão "Adicionar" no cabeçalho (e nas telas de Receitas/Despesas), formulário enxuto, leva poucos segundos.
- **Parcelamento**: gera N transações futuras automaticamente, uma por mês, com rótulo "i/N".
- **Recorrência**: regras mensais que geram a transação sozinhas ao abrir o app em um novo mês (idempotente).
- **Busca global e filtros rápidos**: Hoje / Esta semana / Este mês / Personalizado, mais busca por texto.
- **Duplicar lançamento**: ação rápida em qualquer transação.
- **Linha do tempo**: histórico agrupado por dia com saldo do dia.
- **Onboarding curto**: 3 telas, revisável em Ajustes.
- **Estados vazios ilustrados** em todas as listas.
- **Modo claro/escuro**, com paleta definida via CSS variables.
- **Menu inferior só com ícones**, com indicador de item ativo e rótulos acessíveis para leitores de tela.

## Limitações conhecidas

- Autenticação por e-mail/senha apenas — sem login social (Google) nem link mágico nesta versão.
- Trocar o e-mail da conta não é possível pela tela de perfil (é o mesmo e-mail usado para entrar); precisaria de um fluxo próprio de confirmação, fora do escopo desta migração.
- "Próximos vencimentos" é calculado a partir das regras recorrentes cadastradas — só aparece algo ali depois que o usuário cria a primeira despesa recorrente.
- Não há `package-lock.json` neste pacote: ele é gerado automaticamente no primeiro `npm install` e deve ser commitado no repositório para builds reprodutíveis na Vercel.
- Sem sincronização em tempo real entre abas/aparelhos abertos simultaneamente (Supabase Realtime não está habilitado ainda — ver `docs/SUPABASE_MIGRATION.md`, Fase 4).

## Primeiro acesso

Login é obrigatório desde a primeira tela — não há mais modo convidado. Uma conta nova começa com tudo zerado (nenhuma transação, orçamento, meta ou regra recorrente); a etapa final do onboarding pede o nome. Quem já tinha dados salvos no navegador de uma versão anterior do app recebe, no primeiro login, a opção de importar esses dados para a conta.

