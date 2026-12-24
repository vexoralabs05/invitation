-- A signed-out/revoked token no longer authorizes Invitation admin operations.
-- Verify the current JWT's Supabase session belongs to the verified allowlisted user.
create or replace function invite_private.is_admin()
returns boolean
language sql stable security definer set search_path=''
as $$
  select exists (
    select 1
    from auth.users u
    join public.vxi_admin_emails a on lower(u.email)=a.email
    join auth.sessions s on s.user_id=u.id
    where u.id=auth.uid()
      and u.email_confirmed_at is not null
      and s.id::text=auth.jwt()->>'session_id'
  );
$$;
