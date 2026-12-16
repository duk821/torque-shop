-- =====================================================================
--  Машины сэлбэг, тюнинг дэлгүүр — Supabase өгөгдлийн сан
--  SWE334 бие даалтын төсөл
--  Supabase → SQL Editor дээр бүтнээр нь нэг удаа ажиллуулна.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. ТӨРЛҮҮД (ENUM)
-- ---------------------------------------------------------------------
create type public.user_role      as enum ('user', 'admin');
create type public.order_status   as enum ('pending', 'paid', 'shipped', 'delivered', 'cancelled');
-- pending = Хүлээгдэж буй, paid = Төлөгдсөн, shipped = Илгээсэн,
-- delivered = Хүргэгдсэн, cancelled = Цуцалсан
create type public.payment_status as enum ('pending', 'paid', 'failed');


-- ---------------------------------------------------------------------
-- 2. ХҮСНЭГТҮҮД
-- ---------------------------------------------------------------------

-- Хэрэглэгчийн профайл (auth.users-тэй 1:1)
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  role        public.user_role not null default 'user',
  created_at  timestamptz not null default now()
);

-- Үндсэн ангилал: «Дрифт ба стрийт», «Оффроуд»
create table public.categories (
  id          smallint generated always as identity primary key,
  name        text not null unique,
  slug        text not null unique,
  description text
);

-- Сэлбэгийн төрөл: тоормос, турбо, түдгэлзүүр ...
create table public.part_types (
  id    smallint generated always as identity primary key,
  name  text not null unique,
  slug  text not null unique
);

-- Машины загвар (тохирох машинаар шүүхэд)
create table public.car_models (
  id         int generated always as identity primary key,
  make       text not null,         -- үйлдвэрлэгч: Toyota, Nissan ...
  model      text not null,         -- загвар: Land Cruiser 200 ...
  year_from  smallint,
  year_to    smallint,
  unique (make, model)
);

-- Бүтээгдэхүүн (сэлбэг)
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  brand        text,
  description  text,
  price        numeric(12,2) not null check (price >= 0),
  stock        int not null default 0 check (stock >= 0),
  image_url    text,
  category_id  smallint not null references public.categories(id),  -- 1:N
  part_type_id smallint not null references public.part_types(id),  -- 1:N
  is_active    boolean not null default true,  -- устгахын оронд идэвхгүй болгоно
  created_at   timestamptz not null default now()
);
create index products_category_idx  on public.products(category_id);
create index products_part_type_idx on public.products(part_type_id);
create index products_price_idx     on public.products(price);

-- Бүтээгдэхүүн ↔ Машины загвар  (олноос олон, N:M)
create table public.product_compatibility (
  product_id   uuid not null references public.products(id)   on delete cascade,
  car_model_id int  not null references public.car_models(id) on delete cascade,
  primary key (product_id, car_model_id)
);

-- Захиалга
create table public.orders (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references public.profiles(id),   -- 1:N
  status                  public.order_status not null default 'pending',
  total                   numeric(12,2) not null default 0,
  shipping_address        text not null,
  phone                   text not null,
  estimated_delivery_from date,   -- захиалснаас хойш 7 хоног
  estimated_delivery_to   date,   -- захиалснаас хойш 14 хоног
  created_at              timestamptz not null default now()
);
create index orders_user_idx on public.orders(user_id);

-- Захиалгын бараа (Захиалга ↔ Бүтээгдэхүүн, N:M)
create table public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  product_id  uuid not null references public.products(id),
  quantity    int  not null check (quantity > 0),
  unit_price  numeric(12,2) not null   -- захиалах үеийн үнийг хадгална
);
create index order_items_order_idx on public.order_items(order_id);

-- Төлбөр (QPay нэхэмжлэх) — Хамгаалалт-2 дээр webhook энд бичнэ
create table public.payments (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  provider    text not null default 'qpay',
  invoice_id  text unique,
  amount      numeric(12,2) not null,
  status      public.payment_status not null default 'pending',
  paid_at     timestamptz,
  qr          jsonb,        -- QR, банкны deeplink-үүд (хуудас сэргээхэд дахин харуулна)
  created_at  timestamptz not null default now()
);
create index payments_order_idx on public.payments(order_id);


-- ---------------------------------------------------------------------
-- 3. ТУСЛАХ ФУНКЦҮҮД
-- ---------------------------------------------------------------------

-- Шинэ хэрэглэгч бүртгүүлэхэд profiles-д автоматаар мөр үүсгэнэ
create function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Одоо нэвтэрсэн хэрэглэгч админ эсэх.
-- security definer: profiles дээрх RLS-ээр дахин дуудагдаж гацахаас сэргийлнэ.
create function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Захиалга үүсгэх.
-- Үнийг frontend-ээс БИШ, өгөгдлийн сангаас авна → хэрэглэгч үнэ өөрчилж чадахгүй.
-- p_items жишээ: [{"product_id": "...", "quantity": 2}]
create function public.create_order(p_items jsonb, p_address text, p_phone text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_order_id uuid;
  v_total    numeric(12,2) := 0;
  v_item     jsonb;
  v_product  public.products%rowtype;
  v_qty      int;
begin
  if auth.uid() is null then
    raise exception 'Нэвтэрсэн байх шаардлагатай';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Сагс хоосон байна';
  end if;
  if coalesce(trim(p_address), '') = '' or coalesce(trim(p_phone), '') = '' then
    raise exception 'Хүргэлтийн хаяг болон утасны дугаар шаардлагатай';
  end if;

  insert into public.orders (user_id, shipping_address, phone,
                             estimated_delivery_from, estimated_delivery_to)
  values (auth.uid(), p_address, p_phone, current_date + 7, current_date + 14)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'quantity')::int;
    if v_qty is null or v_qty < 1 then
      raise exception 'Тоо ширхэг буруу байна';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid and is_active
    for update;                         -- зэрэг захиалахад нөөц давхар хасагдахаас сэргийлнэ

    if not found then
      raise exception 'Бараа олдсонгүй';
    end if;
    if v_product.stock < v_qty then
      raise exception '"%" бараа нөөцөд хүрэлцэхгүй байна', v_product.name;
    end if;

    insert into public.order_items (order_id, product_id, quantity, unit_price)
    values (v_order_id, v_product.id, v_qty, v_product.price);

    update public.products set stock = stock - v_qty where id = v_product.id;
    v_total := v_total + v_product.price * v_qty;
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

revoke execute on function public.create_order(jsonb, text, text) from public, anon;
grant  execute on function public.create_order(jsonb, text, text) to authenticated;


-- ---------------------------------------------------------------------
-- 4. RLS (ROW LEVEL SECURITY) — БҮХ ХҮСНЭГТЭД
-- ---------------------------------------------------------------------
alter table public.profiles              enable row level security;
alter table public.categories            enable row level security;
alter table public.part_types            enable row level security;
alter table public.car_models            enable row level security;
alter table public.products              enable row level security;
alter table public.product_compatibility enable row level security;
alter table public.orders                enable row level security;
alter table public.order_items           enable row level security;
alter table public.payments              enable row level security;

-- profiles: өөрийнхөө профайлыг харна, админ бүгдийг харна
create policy "profiles: өөрийгөө эсвэл админ харна"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "profiles: өөрийгөө засна"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Хэрэглэгч өөрийгөө админ болгохоос сэргийлнэ:
-- зөвхөн нэр, утсаа засах эрхтэй, role баганыг засаж чадахгүй.
revoke update on public.profiles from authenticated;
grant  update (full_name, phone) on public.profiles to authenticated;
-- QPay Edge Function (service_role) захиалга, төлбөрт бичнэ
grant select, update on public.orders to service_role;
grant select, insert, update on public.payments to service_role;

-- Каталогийн хүснэгтүүд: бүгд (зочин ч) харна, зөвхөн админ өөрчилнө
create policy "categories: бүгд харна"   on public.categories for select to anon, authenticated using (true);
create policy "categories: админ удирдана" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "part_types: бүгд харна"   on public.part_types for select to anon, authenticated using (true);
create policy "part_types: админ удирдана" on public.part_types for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "car_models: бүгд харна"   on public.car_models for select to anon, authenticated using (true);
create policy "car_models: админ удирдана" on public.car_models for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "products: идэвхтэй барааг бүгд харна"
  on public.products for select to anon, authenticated
  using (is_active or public.is_admin());
create policy "products: админ удирдана" on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "compatibility: бүгд харна" on public.product_compatibility for select to anon, authenticated using (true);
create policy "compatibility: админ удирдана" on public.product_compatibility for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- orders: өөрийн захиалгаа харна. Үүсгэх нь зөвхөн create_order() функцээр.
-- Төлөв (Илгээсэн, Хүргэгдсэн)-ийг зөвхөн админ өөрчилнө.
create policy "orders: өөрийнхөө эсвэл админ харна"
  on public.orders for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "orders: админ төлөв өөрчилнө"
  on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "order_items: өөрийн захиалгынхыг харна"
  on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  ));

-- payments: харах л эрхтэй. Бичих нь Edge Function (service_role)-оор, frontend-ээс биш.
create policy "payments: өөрийн захиалгынхыг харна"
  on public.payments for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  ));


-- ---------------------------------------------------------------------
-- 5. STORAGE — бүтээгдэхүүний зураг (2MB хүртэл, jpg/png/webp)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "product-images: админ оруулна"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
create policy "product-images: админ засна"
  on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
create policy "product-images: админ устгана"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());


-- ---------------------------------------------------------------------
-- 6. ТУРШИЛТЫН ӨГӨГДӨЛ (demo-д зориулсан)
-- ---------------------------------------------------------------------
insert into public.categories (name, slug, description) values
  ('Дрифт ба стрийт', 'drift-street', 'Хурд, удирдлага, хүчин чадлыг нэмэгдүүлэх тюнинг'),
  ('Оффроуд',         'offroad',      'Бартаат зам, хээрийн аялалд зориулсан тоноглол');

insert into public.part_types (name, slug) values
  ('Тоормос',             'brakes'),
  ('Хөдөлгүүр',           'engine'),
  ('Турбо',               'turbo'),
  ('Агаар сорох систем',  'intake'),
  ('Яндан',               'exhaust'),
  ('Түдгэлзүүр',          'suspension'),
  ('Дугуй ба обуд',       'wheels'),
  ('Хамгаалалт ба бампер','armor'),
  ('Ороогч (лебёдк)',     'winch');

insert into public.car_models (make, model, year_from, year_to) values
  ('Nissan',     'Silvia S15',             1999, 2002),
  ('Toyota',     'Mark II JZX100',         1996, 2000),
  ('Toyota',     'Chaser JZX100',          1996, 2001),
  ('Nissan',     '350Z',                   2002, 2008),
  ('BMW',        '3 Series E46',           1998, 2006),
  ('Subaru',     'Impreza WRX GD',         2000, 2007),
  ('Toyota',     'Land Cruiser 200',       2007, 2021),
  ('Toyota',     'Land Cruiser Prado 150', 2009, 2024),
  ('Lexus',      'LX570',                  2007, 2021),
  ('Toyota',     'Hilux',                  2015, 2024),
  ('Nissan',     'Patrol Y62',             2010, 2024),
  ('Mitsubishi', 'Pajero',                 2006, 2021);

insert into public.products (name, brand, description, price, stock, category_id, part_type_id)
select v.name, v.brand, v.description, v.price, v.stock, c.id, t.id
from (values
  -- Дрифт ба стрийт
  ('Hipermax S coilover иж бүрдэл', 'HKS',
   'Өндөр болон хатуулгийг тохируулдаг, дрифт болон өдөр тутмын жолоодлогод тохиромжтой.',
   3450000, 6, 'drift-street', 'suspension'),
  ('GT 4 поршень урд тоормосны иж бүрдэл', 'Brembo',
   'Том диск, 4 поршень калипер. Хурдтай үед тоормослох зай богиносно.',
   4800000, 4, 'drift-street', 'brakes'),
  ('GTX3076R турбо', 'Garrett',
   '400–550 морины хүч хүртэл. 1JZ / SR20 хөдөлгүүрт тохиромжтой.',
   5200000, 3, 'drift-street', 'turbo'),
  ('Хүйтэн агаар сорох систем', 'K&N',
   'Угааж дахин ашигладаг шүүлтүүр, хөдөлгүүрт илүү хүйтэн агаар өгнө.',
   650000, 15, 'drift-street', 'intake'),
  ('Super Turbo Muffler яндан', 'HKS',
   'Зэвэрдэггүй ган, катбэк яндан. Чанга биш, гүн дуутай.',
   2300000, 5, 'drift-street', 'exhaust'),
  ('Толгойн боолтны иж бүрдэл (1JZ)', 'ARP',
   'Турбо нэмсэн хөдөлгүүрт толгойн жийрэг үлээхээс сэргийлнэ.',
   780000, 10, 'drift-street', 'engine'),
  -- Оффроуд
  ('2 инч өргөлтийн иж бүрдэл', 'Old Man Emu',
   'Амортизатор, пүрш бүхий иж бүрдэл. Газраас өндөр 50 мм нэмэгдэнэ.',
   3900000, 5, 'offroad', 'suspension'),
  ('Summit урд бампер', 'ARB',
   'Ган бампер, ороогч суурилуулах суурьтай. Хээрийн замд хамгаална.',
   6500000, 2, 'offroad', 'armor'),
  ('ZEON 10-S ороогч', 'Warn',
   '4500 кг татах хүчтэй, синтетик олс, утасгүй удирдлагатай.',
   4200000, 4, 'offroad', 'winch'),
  ('All-Terrain KO2 265/70R17 (4 ширхэг)', 'BFGoodrich',
   'Шавар, хайрга, цасан замд тогтвортой. Монголын хөдөөгийн замд тохиромжтой.',
   3600000, 8, 'offroad', 'wheels'),
  ('5100 цуврал амортизатор (4 ширхэг)', 'Bilstein',
   'Монотуб амортизатор, бартаат замд доргилтыг сайн шингээнэ.',
   2100000, 7, 'offroad', 'suspension'),
  ('Safari шноркел', 'Safari',
   'Агаар сорох хоолойг дээш гаргаж, гол гатлахад ус орохоос сэргийлнэ.',
   950000, 9, 'offroad', 'intake')
) as v(name, brand, description, price, stock, cat_slug, type_slug)
join public.categories c on c.slug = v.cat_slug
join public.part_types t on t.slug = v.type_slug;

insert into public.product_compatibility (product_id, car_model_id)
select p.id, m.id
from (values
  ('Hipermax S coilover иж бүрдэл',        'Nissan Silvia S15'),
  ('Hipermax S coilover иж бүрдэл',        'Toyota Mark II JZX100'),
  ('Hipermax S coilover иж бүрдэл',        'Toyota Chaser JZX100'),
  ('Hipermax S coilover иж бүрдэл',        'Nissan 350Z'),
  ('GT 4 поршень урд тоормосны иж бүрдэл', 'Nissan 350Z'),
  ('GT 4 поршень урд тоормосны иж бүрдэл', 'BMW 3 Series E46'),
  ('GT 4 поршень урд тоормосны иж бүрдэл', 'Subaru Impreza WRX GD'),
  ('GTX3076R турбо',                       'Nissan Silvia S15'),
  ('GTX3076R турбо',                       'Toyota Mark II JZX100'),
  ('GTX3076R турбо',                       'Toyota Chaser JZX100'),
  ('Хүйтэн агаар сорох систем',            'BMW 3 Series E46'),
  ('Хүйтэн агаар сорох систем',            'Subaru Impreza WRX GD'),
  ('Хүйтэн агаар сорох систем',            'Nissan 350Z'),
  ('Super Turbo Muffler яндан',            'Nissan Silvia S15'),
  ('Super Turbo Muffler яндан',            'Toyota Mark II JZX100'),
  ('Толгойн боолтны иж бүрдэл (1JZ)',      'Toyota Mark II JZX100'),
  ('Толгойн боолтны иж бүрдэл (1JZ)',      'Toyota Chaser JZX100'),
  ('2 инч өргөлтийн иж бүрдэл',            'Toyota Land Cruiser 200'),
  ('2 инч өргөлтийн иж бүрдэл',            'Toyota Land Cruiser Prado 150'),
  ('2 инч өргөлтийн иж бүрдэл',            'Lexus LX570'),
  ('Summit урд бампер',                    'Toyota Land Cruiser 200'),
  ('Summit урд бампер',                    'Toyota Land Cruiser Prado 150'),
  ('ZEON 10-S ороогч',                     'Toyota Land Cruiser 200'),
  ('ZEON 10-S ороогч',                     'Toyota Land Cruiser Prado 150'),
  ('ZEON 10-S ороогч',                     'Toyota Hilux'),
  ('ZEON 10-S ороогч',                     'Nissan Patrol Y62'),
  ('ZEON 10-S ороогч',                     'Mitsubishi Pajero'),
  ('All-Terrain KO2 265/70R17 (4 ширхэг)', 'Toyota Land Cruiser Prado 150'),
  ('All-Terrain KO2 265/70R17 (4 ширхэг)', 'Toyota Hilux'),
  ('All-Terrain KO2 265/70R17 (4 ширхэг)', 'Mitsubishi Pajero'),
  ('5100 цуврал амортизатор (4 ширхэг)',   'Toyota Hilux'),
  ('5100 цуврал амортизатор (4 ширхэг)',   'Toyota Land Cruiser Prado 150'),
  ('Safari шноркел',                       'Toyota Land Cruiser 200'),
  ('Safari шноркел',                       'Toyota Land Cruiser Prado 150'),
  ('Safari шноркел',                       'Toyota Hilux'),
  ('Safari шноркел',                       'Nissan Patrol Y62')
) as v(product_name, model_name)
join public.products   p on p.name = v.product_name
join public.car_models m on (m.make || ' ' || m.model) = v.model_name;


-- ---------------------------------------------------------------------
-- 7. АДМИН ЭРХ ӨГӨХ (вэбээр бүртгүүлсний дараа, имэйлээ солиод ажиллуулна)
-- ---------------------------------------------------------------------
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'tanii@email.com');
