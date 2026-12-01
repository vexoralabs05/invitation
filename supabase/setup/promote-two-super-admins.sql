-- Run only after both people have registered and confirmed their email addresses.
-- This block refuses to continue unless both exact accounts exist in public.profiles.

do $$
declare
  matched_accounts integer;
begin
  select count(*) into matched_accounts
  from public.profiles
  where lower(trim(email)) in (
    'shenolperera5@gmail.com',
    'thenulvidusitha10@gmail.com'
  );

  if matched_accounts <> 2 then
    raise exception
      'Expected both Super Admin accounts, but found %. Register and confirm both accounts first, then run again.',
      matched_accounts;
  end if;

  update public.profiles
  set role = 'super_admin'
  where lower(trim(email)) in (
    'shenolperera5@gmail.com',
    'thenulvidusitha10@gmail.com'
  );
end;
$$;

-- Verify that exactly these two accounts have the Super Admin role.
select id, full_name, email, role
from public.profiles
where lower(trim(email)) in (
  'shenolperera5@gmail.com',
  'thenulvidusitha10@gmail.com'
)
order by email;
