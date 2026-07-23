-- ============================================================================
-- ATLAS — Schema Supabase (Postgres)
-- Preparado para a migração de localStorage -> banco de dados real.
-- Rode este arquivo inteiro no SQL Editor do seu projeto Supabase.
-- Documentação completa: ../docs/SUPABASE_MIGRATION.md
-- ============================================================================

-- Extensão necessária para gen_random_uuid() (já vem habilitada por padrão
-- na maioria dos projetos Supabase; a linha abaixo é só uma garantia)
create extension if not exists "pgcrypto";

-- ============================================================================
-- TABELAS
-- ============================================================================

-- Perfil do usuário — 1 linha por usuário autenticado, criada automaticamente
-- pelo trigger no final deste arquivo assim que a pessoa se cadastra.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  dark_mode boolean not null default false,
  onboarding_seen boolean not null default false,
  notify_budget_alerts boolean not null default true,
  notify_insight_alerts boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Lançamentos (receitas e despesas)
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('receita', 'despesa')),
  category text not null,
  description text not null,
  amount numeric(12, 2) not null check (amount > 0),
  date date not null,
  installment_group_id uuid,
  installment_index smallint,
  installment_total smallint,
  recurring_id uuid,
  created_at timestamptz not null default now()
);

create index transactions_user_date_idx on public.transactions (user_id, date desc);
create index transactions_recurring_idx on public.transactions (recurring_id);
create index transactions_installment_group_idx on public.transactions (installment_group_id);

-- Orçamentos por categoria (um limite por categoria por usuário)
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null,
  limit_amount numeric(12, 2) not null check (limit_amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, category)
);

-- Metas financeiras
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  target numeric(12, 2) not null check (target > 0),
  saved numeric(12, 2) not null default 0 check (saved >= 0),
  deadline date,
  created_at timestamptz not null default now()
);

-- Regras de recorrência — lançamentos que se repetem todo mês
create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('receita', 'despesa')),
  category text not null,
  description text not null,
  amount numeric(12, 2) not null check (amount > 0),
  day_of_month smallint not null check (day_of_month between 1 and 31),
  last_generated text not null, -- formato 'YYYY-MM'
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Cartões de crédito — usados para agrupar despesas e calcular a fatura em
-- "Próximos vencimentos". closing_day é opcional: sem ele, o valor mostrado
-- é uma estimativa (soma do mês corrente); com ele, o cálculo respeita o
-- ciclo de fechamento de verdade.
create table public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color text not null default 'primary',
  due_day smallint not null check (due_day between 1 and 31),
  closing_day smallint check (closing_day between 1 and 31),
  created_at timestamptz not null default now()
);

-- Liga transactions.recurring_id -> recurring_rules.id agora que a tabela existe
alter table public.transactions
  add constraint transactions_recurring_fk
  foreign key (recurring_id) references public.recurring_rules (id) on delete set null;

-- Liga cada lançamento a um cartão (opcional). on delete set null: excluir
-- um cartão nunca apaga lançamentos, só os desvincula dele.
alter table public.transactions
  add column card_id uuid references public.cards (id) on delete set null;
create index transactions_card_idx on public.transactions (card_id);

-- ============================================================================
-- ROW LEVEL SECURITY — cada usuário só acessa as próprias linhas.
-- Sem isso, a anon key pública exposta no app daria acesso aos dados de
-- todo mundo. Não pule esta seção.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.goals enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.cards enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

create policy "transactions_all_own" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "budgets_all_own" on public.budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "goals_all_own" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "recurring_rules_all_own" on public.recurring_rules
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "cards_all_own" on public.cards
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- TRIGGER — cria a linha em profiles automaticamente quando alguém se cadastra
-- ============================================================================

create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, coalesce(new.email, ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- Fim do schema. Próximos passos em ../docs/SUPABASE_MIGRATION.md
-- ============================================================================
