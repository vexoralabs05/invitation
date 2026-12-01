-- VEXORA Invitations: two-super-admin hierarchy.
-- Run after 202612010001_customer_services_budget.sql.

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('customer', 'admin', 'super_admin'));

alter table public.profiles
  add column if not exists admin_created_by uuid references public.profiles(id) on delete set null;

-- "admin" is the operational sub-admin role. Only super_admin can manage staff.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'super_admin'
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_super_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_super_admin() to authenticated;

-- Prevent operational sub-admins from changing customer roles or staff records.
drop policy if exists "Admins update profiles" on public.profiles;
create policy "Super admins update profiles"
on public.profiles for update to authenticated
using ((select public.is_super_admin()))
with check ((select public.is_super_admin()));

-- Existing self-update policy remains restricted to role='customer'.
