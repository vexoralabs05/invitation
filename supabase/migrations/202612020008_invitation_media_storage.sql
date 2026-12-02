-- VEXORA Invitations: customer-owned public cover media.
-- Apply after 202612020007_limit_service_review_policy.sql.
-- Public reads allow published invitations to display covers. Upload, update and
-- delete operations remain restricted to the customer who owns the invitation.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invitation-media','invitation-media',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Public can view invitation media" on storage.objects;
create policy "Public can view invitation media" on storage.objects for select to anon,authenticated
using (bucket_id='invitation-media');

drop policy if exists "Customers upload own invitation media" on storage.objects;
create policy "Customers upload own invitation media" on storage.objects for insert to authenticated
with check (
 bucket_id='invitation-media'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists (
  select 1 from public.invitations i
  join public.customer_access a on a.user_id=i.user_id and a.product_key=i.product_key
   and a.can_create=true and (a.expires_at is null or a.expires_at>now())
  where i.id::text=(storage.foldername(name))[2] and i.user_id=(select auth.uid())
 )
);

drop policy if exists "Customers update own invitation media" on storage.objects;
create policy "Customers update own invitation media" on storage.objects for update to authenticated
using (
 bucket_id='invitation-media' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.invitations i where i.id::text=(storage.foldername(name))[2] and i.user_id=(select auth.uid()))
)
with check (
 bucket_id='invitation-media' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.invitations i where i.id::text=(storage.foldername(name))[2] and i.user_id=(select auth.uid()))
);

drop policy if exists "Customers delete own invitation media" on storage.objects;
create policy "Customers delete own invitation media" on storage.objects for delete to authenticated
using (
 bucket_id='invitation-media' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.invitations i where i.id::text=(storage.foldername(name))[2] and i.user_id=(select auth.uid()))
);
