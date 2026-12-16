-- schema.sql-ийг QPay нэмэхээс ӨМНӨ ажиллуулсан бол үүнийг SQL Editor дээр нэг удаа ажиллуулна.
alter table public.payments add column if not exists qr jsonb;
create index if not exists payments_order_idx on public.payments(order_id);

-- Edge Function (service_role) эдгээр хүснэгтэд хандах эрх
grant select, update on public.orders to service_role;
grant select, insert, update on public.payments to service_role;
