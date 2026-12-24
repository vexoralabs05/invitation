-- Isolated smoke check. All fixtures are discarded at the end.
begin;
do $check$
declare e uuid; g uuid; old_link uuid; new_link uuid; result jsonb;
begin
 insert into public.vxi_events(title,event_type,template,event_date,payment_status)
  values('Rollback smoke check','Wedding','ivory',current_date+30,'paid') returning id into e;
 insert into public.vxi_guests(event_id,name,party_limit) values(e,'Test guest',2) returning id,token into g,old_link;
 if public.vxi_guest_get(old_link) is not null then raise exception 'Draft must be hidden'; end if;
 update public.vxi_events set is_published=true where id=e;
 result:=public.vxi_guest_get(old_link);
 if result->>'guest_name' is distinct from 'Test guest' or result ?| array['customer_email','customer_phone','payment_note','token'] then raise exception 'Guest projection'; end if;
 result:=public.vxi_guest_respond(old_link,'attending',2,'');
 if result->>'attending_count' is distinct from '2' then raise exception 'Valid RSVP'; end if;
 update public.vxi_guests set token=gen_random_uuid() where id=g returning token into new_link;
 if public.vxi_guest_get(old_link) is not null or public.vxi_guest_get(new_link) is null then raise exception 'Link rotation'; end if;
 if not exists(select from public.vxi_activity where event_id=e and action='Invitation link replaced') then raise exception 'Link history'; end if;
 update public.vxi_events set allow_rsvp_changes=false where id=e;
 if public.vxi_guest_get(new_link)->>'rsvp_open' is distinct from 'false' then raise exception 'Locked response'; end if;
 update public.vxi_events set allow_rsvp_changes=true,event_date=current_date-2 where id=e;
 if public.vxi_guest_get(new_link)->>'rsvp_open' is distinct from 'false' then raise exception 'Late RSVP'; end if;
 begin
   perform public.vxi_guest_respond(new_link,'declined',0,'');
   raise exception 'Late change accepted';
 exception when raise_exception then
   if sqlerrm <> 'RSVP is closed' then raise; end if;
 end;
end $check$;
set local role anon;
select count(*) as listed, bool_and(is_listed) as listed_only, has_table_privilege(current_user,'public.vxi_guests','select') as guest_table_read from public.vxi_templates;
rollback;