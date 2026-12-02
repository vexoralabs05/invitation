-- Captured from the already-applied remote migration 20261202051551.
-- Allows media uploads for customers entitled through either a product grant
-- or an approved invitation_builder service request.
drop policy if exists "Customers upload own invitation media" on storage.objects;
create policy "Customers upload own invitation media" on storage.objects for insert to authenticated
with check (
 bucket_id='invitation-media'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists (
  select 1 from public.invitations i
  where i.id::text=(storage.foldername(name))[2]
    and i.user_id=(select auth.uid())
    and (
      exists (
        select 1 from public.customer_access a
        where a.user_id=i.user_id and a.product_key=i.product_key
          and a.can_create=true and (a.expires_at is null or a.expires_at>now())
      )
      or exists (
        select 1 from public.customer_services s
        where s.user_id=i.user_id and s.service_key='invitation_builder' and s.status='approved'
      )
    )
 )
);
