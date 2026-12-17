-- MasalaKit database schema (Supabase / Postgres)
-- Run in Supabase SQL editor, then run seed.sql.
-- Money is always stored in paise (integer).

-- ─── Enums ───────────────────────────────────────────────────────────────
create type user_role       as enum ('customer', 'admin');
create type kit_category    as enum ('curry', 'biryani', 'dal');
create type cook_method     as enum ('gas', 'induction', 'cooker');
create type order_status    as enum ('placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled');
create type payment_method  as enum ('upi', 'cod');
create type payment_status  as enum ('pending', 'paid', 'failed', 'refunded');
create type sub_status      as enum ('active', 'paused', 'cancelled');

-- ─── Users ───────────────────────────────────────────────────────────────
create table profiles (
  id          uuid primary key references auth.users on delete cascade,
  phone       text unique,
  name        text,
  role        user_role not null default 'customer',
  created_at  timestamptz not null default now()
);

-- create a profile automatically when someone signs up with phone OTP
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, phone) values (new.id, new.phone);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function handle_new_user();

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create table addresses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles on delete cascade,
  label       text not null default 'Hostel',     -- Hostel / PG / Home
  name        text not null,
  phone       text not null,
  line1       text not null,                       -- room no, hostel/PG name
  line2       text,
  city        text not null,
  pincode     text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  is_default  boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ─── Catalog ─────────────────────────────────────────────────────────────
create table products (
  id              uuid primary key default gen_random_uuid(),
  slug            text unique not null,
  name_en         text not null,
  name_hi         text not null,
  tagline_en      text not null default '',
  tagline_hi      text not null default '',
  description_en  text not null default '',
  description_hi  text not null default '',
  category        kit_category not null,
  is_veg          boolean not null,
  spice_level     smallint not null check (spice_level between 1 and 3),
  cook_minutes    smallint not null,
  color           text not null default '#B8321F',
  image_url       text,
  video_url       text,
  inside          jsonb not null default '[]',   -- [{en, hi}]
  you_need        jsonb not null default '[]',   -- [{en, hi, qty, unit}] per ONE person
  is_bestseller   boolean not null default false,
  is_active       boolean not null default true,
  sort_order      int not null default 0,
  created_at      timestamptz not null default now()
);

create table product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products on delete cascade,
  serves      smallint not null check (serves in (1, 2, 4)),
  price       int not null check (price > 0),
  mrp         int not null,
  stock       int not null default 0 check (stock >= 0),
  sku         text unique not null,
  unique (product_id, serves)
);

create table recipe_steps (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products on delete cascade,
  method      cook_method not null,
  position    smallint not null,
  text_en     text not null,
  text_hi     text not null,
  unique (product_id, method, position)
);

-- ─── Orders ──────────────────────────────────────────────────────────────
create table orders (
  id                   uuid primary key default gen_random_uuid(),
  order_no             bigint generated always as identity (start with 10001) unique,
  user_id              uuid not null references profiles,
  status               order_status not null default 'placed',
  payment_method       payment_method not null,
  payment_status       payment_status not null default 'pending',
  razorpay_order_id    text unique,
  razorpay_payment_id  text,
  subtotal             int not null,
  delivery_fee         int not null default 0,
  total                int not null,
  address              jsonb not null,               -- snapshot at order time
  subscription_id      uuid,
  created_at           timestamptz not null default now()
);

create table order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders on delete cascade,
  variant_id  uuid not null references product_variants,
  name_en     text not null,                         -- snapshot
  name_hi     text not null,
  serves      smallint not null,
  qty         smallint not null check (qty > 0),
  unit_price  int not null
);

-- tracking timeline shown on /orders/[id]
create table order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references orders on delete cascade,
  status      order_status not null,
  note        text,
  created_at  timestamptz not null default now()
);

-- ─── Student box subscription ────────────────────────────────────────────
create table subscription_plans (
  id            uuid primary key default gen_random_uuid(),
  name_en       text not null,
  name_hi       text not null,
  kits_per_week smallint not null,
  serves        smallint not null default 1,
  price         int not null,                       -- per week
  is_active     boolean not null default true
);

create table subscriptions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references profiles,
  plan_id          uuid not null references subscription_plans,
  status           sub_status not null default 'active',
  address          jsonb not null,
  next_dispatch_on date not null,
  razorpay_sub_id  text unique,
  created_at       timestamptz not null default now()
);

create table subscription_items (
  subscription_id  uuid references subscriptions on delete cascade,
  product_id       uuid references products,
  primary key (subscription_id, product_id)
);

alter table orders add foreign key (subscription_id) references subscriptions;

create index on orders (user_id, created_at desc);
create index on orders (status);
create index on order_items (order_id);

-- ─── Place order atomically (checks + decrements stock) ──────────────────
-- items: [{"variant_id": "...", "qty": 2}, ...]
create function place_order(items jsonb, p_address jsonb, p_payment payment_method)
returns orders
language plpgsql security definer set search_path = public as $$
declare
  o orders;
  it jsonb;
  v record;
  v_subtotal int := 0;
  v_fee int;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if jsonb_array_length(items) = 0 then raise exception 'cart is empty'; end if;

  for it in select * from jsonb_array_elements(items) loop
    select pv.*, p.name_en, p.name_hi into v
      from product_variants pv join products p on p.id = pv.product_id
      where pv.id = (it->>'variant_id')::uuid and p.is_active
      for update;
    if not found then raise exception 'item not available'; end if;
    if v.stock < (it->>'qty')::int then raise exception 'out of stock: %', v.name_en; end if;
    v_subtotal := v_subtotal + v.price * (it->>'qty')::int;
  end loop;

  v_fee := case when v_subtotal >= 19900 then 0 else 2900 end;

  insert into orders (user_id, payment_method, subtotal, delivery_fee, total, address)
    values (auth.uid(), p_payment, v_subtotal, v_fee, v_subtotal + v_fee, p_address)
    returning * into o;

  for it in select * from jsonb_array_elements(items) loop
    update product_variants set stock = stock - (it->>'qty')::int
      where id = (it->>'variant_id')::uuid;
    insert into order_items (order_id, variant_id, name_en, name_hi, serves, qty, unit_price)
      select o.id, pv.id, p.name_en, p.name_hi, pv.serves, (it->>'qty')::int, pv.price
      from product_variants pv join products p on p.id = pv.product_id
      where pv.id = (it->>'variant_id')::uuid;
  end loop;

  insert into order_events (order_id, status) values (o.id, 'placed');
  return o;
end $$;

-- ─── Row level security ──────────────────────────────────────────────────
alter table profiles           enable row level security;
alter table addresses          enable row level security;
alter table products           enable row level security;
alter table product_variants   enable row level security;
alter table recipe_steps       enable row level security;
alter table orders             enable row level security;
alter table order_items        enable row level security;
alter table order_events       enable row level security;
alter table subscription_plans enable row level security;
alter table subscriptions      enable row level security;
alter table subscription_items enable row level security;

-- catalog: anyone can read; only admins write
create policy "catalog read" on products           for select using (is_active or is_admin());
create policy "variants read" on product_variants  for select using (true);
create policy "steps read" on recipe_steps         for select using (true);
create policy "plans read" on subscription_plans   for select using (is_active or is_admin());
create policy "catalog admin" on products          for all using (is_admin()) with check (is_admin());
create policy "variants admin" on product_variants for all using (is_admin()) with check (is_admin());
create policy "steps admin" on recipe_steps        for all using (is_admin()) with check (is_admin());
create policy "plans admin" on subscription_plans  for all using (is_admin()) with check (is_admin());

-- profile: own row (role can't be self-promoted: column grant below)
create policy "own profile" on profiles for select using (id = auth.uid() or is_admin());
create policy "own profile update" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on profiles from authenticated;
grant update (name) on profiles to authenticated;

create policy "own addresses" on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- orders: created only via place_order(); users read own; admins read/update all
create policy "own orders" on orders for select using (user_id = auth.uid() or is_admin());
create policy "admin orders" on orders for update using (is_admin());
create policy "own order items" on order_items for select
  using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())));
create policy "own order events" on order_events for select
  using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())));
create policy "admin order events" on order_events for insert with check (is_admin());

create policy "own subs" on subscriptions for select using (user_id = auth.uid() or is_admin());
create policy "own subs update" on subscriptions for update using (user_id = auth.uid() or is_admin());
create policy "own sub items" on subscription_items for all
  using (exists (select 1 from subscriptions s where s.id = subscription_id and (s.user_id = auth.uid() or is_admin())));
