-- Editable template library; all designs are structured data, never executable HTML.
create table public.vxi_templates (
 id text primary key check(id ~ '^[a-z][a-z0-9-]{1,49}$'),
 name text not null check(length(btrim(name)) between 1 and 100),
 event_type text not null check(event_type in ('Wedding','Birthday','Event','Meeting')),
 sample_title text not null default 'You are invited' check(length(sample_title)<=120),
 paper text not null check(paper ~ '^#[0-9A-Fa-f]{6}$'),
 ink text not null check(ink ~ '^#[0-9A-Fa-f]{6}$'),
 accent text not null check(accent ~ '^#[0-9A-Fa-f]{6}$'),
 font text not null default 'serif' check(font in ('serif','sans','mono')),
 layout text not null default 'framed' check(layout in ('framed','minimal','botanical','confetti','midnight','agenda')),
 ornament text not null default '✦' check(length(ornament)<=12),
 image_url text not null default '' check(image_url='' or (image_url ~ '^https://' and length(image_url)<=1500)),
 is_listed boolean not null default true,
 builtin boolean not null default false,
 created_at timestamptz not null default now()
);
insert into public.vxi_templates(id,name,event_type,sample_title,paper,ink,accent,font,layout,ornament,builtin) values
('ivory','Golden Vows','Wedding','Amara & Nimal','#f7eedf','#4d3923','#ab895a','serif','framed','❦',true),
('botanical','Garden Romance','Wedding','Maya & Noah','#e5eddf','#263c2f','#74946e','serif','botanical','❧',true),
('confetti','Pink Confetti','Birthday','A birthday to remember','#ffdfec','#713853','#ce648d','sans','confetti','✦',true),
('midnight','Midnight Gala','Event','An evening together','#202339','#f1e9d2','#bca36d','serif','midnight','✧',true),
('agenda','The Briefing','Meeting','You are invited','#e9eef4','#273d55','#778ea5','sans','agenda','◇',true);
alter table public.vxi_templates enable row level security;
revoke all on public.vxi_templates from public,anon,authenticated;
grant select on public.vxi_templates to anon,authenticated;
grant insert,update,delete on public.vxi_templates to authenticated;
create policy vxi_listed_templates on public.vxi_templates for select to anon,authenticated using (is_listed);
create policy vxi_admin_templates on public.vxi_templates for all to authenticated using ((select invite_private.is_admin())) with check ((select invite_private.is_admin()));
alter table public.vxi_events drop constraint vxi_events_template_check;
alter table public.vxi_events add constraint vxi_event_template_fk foreign key(template) references public.vxi_templates(id) on delete restrict;
alter table public.vxi_events add column design_paper text check(design_paper ~ '^#[0-9A-Fa-f]{6}$');
alter table public.vxi_events add column design_ink text check(design_ink ~ '^#[0-9A-Fa-f]{6}$');
alter table public.vxi_events add column design_accent text check(design_accent ~ '^#[0-9A-Fa-f]{6}$');
alter table public.vxi_events add column design_font text check(design_font in ('serif','sans','mono'));
alter table public.vxi_events add column design_layout text check(design_layout in ('framed','minimal','botanical','confetti','midnight','agenda'));
alter table public.vxi_events add column design_ornament text check(length(design_ornament)<=12);
alter table public.vxi_events add column design_image_url text check(design_image_url='' or (design_image_url ~ '^https://' and length(design_image_url)<=1500));
create function invite_private.guest_template(p_token uuid) returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('id',t.id,'name',t.name,'event_type',t.event_type,
'paper',coalesce(e.design_paper,t.paper),'ink',coalesce(e.design_ink,t.ink),'accent',coalesce(e.design_accent,t.accent),
'font',coalesce(e.design_font,t.font),'layout',coalesce(e.design_layout,t.layout),'ornament',coalesce(e.design_ornament,t.ornament),
'image_url',coalesce(e.design_image_url,t.image_url))
from public.vxi_guests g join public.vxi_events e on e.id=g.event_id join public.vxi_templates t on t.id=e.template
where g.token=p_token and e.is_published;
$$;
revoke all on function invite_private.guest_template(uuid) from public,anon,authenticated;
grant execute on function invite_private.guest_template(uuid) to anon,authenticated;
create or replace function public.vxi_guest_get(p_token uuid) returns jsonb language sql stable security invoker set search_path='' as $$
select invite_private.guest_read(p_token)||jsonb_build_object('template_design',invite_private.guest_template(p_token)); $$;
create or replace function public.vxi_guest_respond(p_token uuid,p_status text,p_count integer,p_note text default '') returns jsonb language sql security invoker set search_path='' as $$
select invite_private.guest_reply(p_token,p_status,p_count,p_note)||jsonb_build_object('template_design',invite_private.guest_template(p_token)); $$;

-- Admin-uploaded creative backgrounds are intentionally public once uploaded.
-- Never store private guest photos in this bucket.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('vxi-template-art','vxi-template-art',true,5242880,array['image/png','image/jpeg','image/webp','image/avif']);
create policy vxi_upload_template_art on storage.objects for insert to authenticated with check(bucket_id='vxi-template-art' and (select invite_private.is_admin()));
create policy vxi_admin_read_template_art on storage.objects for select to authenticated using(bucket_id='vxi-template-art' and (select invite_private.is_admin()));
create policy vxi_admin_delete_template_art on storage.objects for delete to authenticated using(bucket_id='vxi-template-art' and (select invite_private.is_admin()));

