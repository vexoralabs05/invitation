alter table public.vxi_events add column payment_status text not null default 'pending' check(payment_status in ('pending','paid','waived'));
alter table public.vxi_events add column service_fee numeric(14,2) not null default 0 check(service_fee>=0);
alter table public.vxi_events add column payment_note text not null default '' check(length(payment_note)<=500);
alter table public.vxi_events add constraint vxi_payment_before_publish check(not is_published or payment_status in ('paid','waived'));

alter table public.vxi_events drop constraint vxi_payment_before_publish; alter table public.vxi_events add constraint vxi_payment_before_publish check(not is_published or payment_status='paid');
