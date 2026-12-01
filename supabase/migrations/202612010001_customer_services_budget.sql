-- VEXORA Invitations: customer services, event budgets and expense tracking
-- Run after 202611300001_core_platform.sql in Supabase SQL Editor.

create table if not exists public.customer_services (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_key text not null check (service_key in ('invitation_builder','rsvp','event_budget','expense_tracker')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','revoked')),
  customer_note text not null default '',
  admin_note text not null default '',
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  unique (user_id, service_key)
);

create table if not exists public.event_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  invitation_id uuid references public.invitations(id) on delete set null,
  event_name text not null,
  currency text not null default 'LKR' check (currency in ('LKR','USD','GBP','EUR','INR')),
  planned_amount numeric(14,2) not null default 0 check (planned_amount >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.budget_expenses (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.event_budgets(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null,
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  expense_date date not null default current_date,
  paid boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists customer_services_user_idx on public.customer_services(user_id, status);
create index if not exists event_budgets_user_idx on public.event_budgets(user_id);
create index if not exists budget_expenses_budget_idx on public.budget_expenses(budget_id, expense_date desc);

create or replace function public.has_customer_service(p_service_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.customer_services s
    where s.user_id = (select auth.uid())
      and s.service_key = p_service_key
      and s.status = 'approved'
  );
$$;
revoke all on function public.has_customer_service(text) from public;
grant execute on function public.has_customer_service(text) to authenticated;

alter table public.customer_services enable row level security;
alter table public.event_budgets enable row level security;
alter table public.budget_expenses enable row level security;

drop policy if exists "Customers view own service requests" on public.customer_services;
create policy "Customers view own service requests" on public.customer_services
for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Customers request own services" on public.customer_services;
create policy "Customers request own services" on public.customer_services
for insert to authenticated with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and admin_note = ''
  and reviewed_at is null
  and reviewed_by is null
);

drop policy if exists "Admins review customer services" on public.customer_services;
create policy "Admins review customer services" on public.customer_services
for all to authenticated using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Customers manage own approved event budgets" on public.event_budgets;
create policy "Customers manage own approved event budgets" on public.event_budgets
for all to authenticated using (
  user_id = (select auth.uid())
  and (select public.has_customer_service('event_budget'))
) with check (
  user_id = (select auth.uid())
  and (select public.has_customer_service('event_budget'))
);

drop policy if exists "Customers manage own approved expenses" on public.budget_expenses;
create policy "Customers manage own approved expenses" on public.budget_expenses
for all to authenticated using (
  user_id = (select auth.uid())
  and (select public.has_customer_service('expense_tracker'))
  and exists (select 1 from public.event_budgets b where b.id = budget_id and b.user_id = (select auth.uid()))
) with check (
  user_id = (select auth.uid())
  and (select public.has_customer_service('expense_tracker'))
  and exists (select 1 from public.event_budgets b where b.id = budget_id and b.user_id = (select auth.uid()))
);

grant select, insert, update, delete on public.customer_services to authenticated;
grant select, insert, update, delete on public.event_budgets, public.budget_expenses to authenticated;

drop trigger if exists event_budgets_set_updated_at on public.event_budgets;
create trigger event_budgets_set_updated_at before update on public.event_budgets
for each row execute function public.set_updated_at();

-- Let a customer resubmit a previously rejected request, but never edit an
-- approved/pending request or any administrator review fields.
drop policy if exists "Customers resubmit rejected service requests" on public.customer_services;
create policy "Customers resubmit rejected service requests" on public.customer_services
for update to authenticated using (
  user_id = (select auth.uid()) and status = 'rejected'
) with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and admin_note = ''
  and reviewed_at is null
  and reviewed_by is null
);

-- Approved service requests also grant the corresponding invitation capabilities.
-- Product-specific customer_access grants remain supported for finer admin control.
drop policy if exists "Users can create own invitations" on public.invitations;
create policy "Users can create own invitations" on public.invitations
for insert to authenticated with check (
  user_id = (select auth.uid())
  and (
    exists (
      select 1 from public.customer_access a
      where a.user_id = (select auth.uid())
        and a.product_key = invitations.product_key
        and a.can_create = true
        and (a.expires_at is null or a.expires_at > now())
    )
    or exists (
      select 1 from public.customer_services s
      where s.user_id = (select auth.uid())
        and s.service_key = 'invitation_builder'
        and s.status = 'approved'
    )
  )
  and (
    invitations.rsvp_enabled = false
    or exists (
      select 1 from public.customer_access a
      where a.user_id = (select auth.uid())
        and a.product_key = invitations.product_key
        and a.rsvp_enabled = true
        and (a.expires_at is null or a.expires_at > now())
    )
    or exists (
      select 1 from public.customer_services s
      where s.user_id = (select auth.uid())
        and s.service_key = 'rsvp'
        and s.status = 'approved'
    )
  )
);

drop policy if exists "Users can update own invitations" on public.invitations;
create policy "Users can update own invitations" on public.invitations
for update to authenticated using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and (
    exists (
      select 1 from public.customer_access a
      where a.user_id = (select auth.uid())
        and a.product_key = invitations.product_key
        and a.can_create = true
        and (a.expires_at is null or a.expires_at > now())
    )
    or exists (
      select 1 from public.customer_services s
      where s.user_id = (select auth.uid())
        and s.service_key = 'invitation_builder'
        and s.status = 'approved'
    )
  )
  and (
    invitations.rsvp_enabled = false
    or exists (
      select 1 from public.customer_access a
      where a.user_id = (select auth.uid())
        and a.product_key = invitations.product_key
        and a.rsvp_enabled = true
        and (a.expires_at is null or a.expires_at > now())
    )
    or exists (
      select 1 from public.customer_services s
      where s.user_id = (select auth.uid())
        and s.service_key = 'rsvp'
        and s.status = 'approved'
    )
  )
);
