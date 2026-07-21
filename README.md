# Atlas — Finanças pessoais

Seu dinheiro. Suas decisões. Seu futuro.

App de controle financeiro pessoal em React + Vite: dashboard com insights locais, orçamentos por categoria, metas, parcelamento, recorrência, busca com filtros rápidos e linha do tempo. Offline-first, instalável como PWA.

## Rodando localmente

Pré-requisito: Node.js 18.18+ (recomendado 20 — veja `.nvmrc`).

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`.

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
| 2. Persistência | Adapter único de leitura/escrita (`loadCollection`/`saveCollection`) | `src/lib/storage.js` |
| 3. Lógica de negócio | Funções puras: insights, parcelamento, recorrência, filtros, busca | `src/lib/finance.js` |
| 4. Dados iniciais | Seed usado só no primeiro uso | `src/lib/seed.js` |
| 5. Hook de estado | `useFinanceStore()` — repositório que a UI consome | `src/hooks/useFinanceStore.js` |
| 6–9. UI | Componentes reutilizáveis, telas, modais, navegação | `src/components/`, `src/screens/` |
| 10. Composição | `App` — monta tudo | `src/App.jsx` |

A UI nunca fala diretamente com o armazenamento — só conhece `useFinanceStore()`. Para adicionar login, sincronização em nuvem ou Open Finance no futuro, basta trocar a Camada 2 e ajustar o hook; nenhuma tela precisa mudar. O placeholder "Sincronização em nuvem — Em breve" já existe em Ajustes como ponto de extensão visível.

## Persistência de dados

Dois modos, escolhidos automaticamente:

- **Dentro do Claude.ai (artifact)**: usa `window.storage`, oferecido pelo ambiente.
- **Fora dele — inclusive em produção na Vercel**: cai automaticamente para `localStorage` do navegador. Essa foi a única adição feita ao código nesta rodada de infraestrutura (isolada na Camada 2, sem tocar em UI ou regras de negócio) — sem ela, o app publicado não guardaria nada entre uma visita e outra.

Coleções salvas: `settings`, `transactions`, `budgets`, `goals`, `recurring-rules`. Cada mutação persiste imediatamente.

**Migração planejada para Supabase:** o plano completo (schema, autenticação, RLS, roteiro em fases) está em [`docs/SUPABASE_MIGRATION.md`](docs/SUPABASE_MIGRATION.md), com o SQL pronto em [`supabase/schema.sql`](supabase/schema.sql). Ainda não implementado no código — é a próxima etapa planejada.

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

- Sem sync entre aparelhos até login/nuvem serem implementados (dados ficam no navegador de cada dispositivo).
- Sem autenticação real — "Editar perfil" salva nome/e-mail localmente, mas não há senha nem conta de verdade.
- "Próximos vencimentos" é calculado a partir das regras recorrentes cadastradas (não é mais uma lista de exemplo fixa) — só aparece algo ali depois que o usuário cria a primeira despesa recorrente.
- Não há `package-lock.json` neste pacote: ele é gerado automaticamente no primeiro `npm install` e deve ser commitado no repositório para builds reprodutíveis na Vercel.

## Primeiro acesso

O app não vem mais com dados fictícios pré-carregados. Um usuário novo (sem nome definido no onboarding) começa com tudo zerado — nenhuma transação, orçamento, meta ou regra recorrente. Ao concluir o onboarding (etapa final pede o nome), o app fica pronto para uso real, sem nenhum dado de demonstração para limpar manualmente.
