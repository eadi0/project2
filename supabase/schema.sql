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
  slug        text not null,                         -- snapshot, used by reorder
  name_en     text not null,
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

-- ─── Order logic ─────────────────────────────────────────────────────────
-- Errors are raised as stable CODES (EMPTY_CART, OUT_OF_STOCK:<name>, ...) that the apps translate.

-- every insert / status change is written to the tracking timeline
create function log_order_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into order_events (order_id, status) values (new.id, new.status);
  end if;
  return new;
end $$;

create trigger orders_log_event
  after insert or update of status on orders for each row execute function log_order_event();

-- resolves cart lines [{slug, serves, qty}] to variants (duplicates merged)
create function cart_lines(items jsonb)
returns table (variant_id uuid, slug text, name_en text, name_hi text, serves smallint, price int, qty int)
language sql stable set search_path = public as $$
  select pv.id, p.slug, p.name_en, p.name_hi, pv.serves, pv.price, agg.qty
  from (
    select i.slug, i.serves, sum(i.qty)::int as qty
    from jsonb_to_recordset(items) as i(slug text, serves int, qty int)
    group by 1, 2
  ) agg
  join products p on p.slug = agg.slug and p.is_active
  join product_variants pv on pv.product_id = p.id and pv.serves = agg.serves
$$;

-- Creates the order, checks and decrements stock, all in one transaction.
-- Prices come from the database, never from the client.
create function place_order(items jsonb, p_address jsonb, p_payment payment_method)
returns orders
language plpgsql security definer set search_path = public as $$
declare
  o orders;
  r record;
  v_lines int := 0;
  v_wanted int;
  v_subtotal int := 0;
  v_fee int;
begin
  if auth.uid() is null then raise exception 'NOT_SIGNED_IN'; end if;
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then
    raise exception 'EMPTY_CART';
  end if;
  if jsonb_array_length(items) > 30 or exists (
    select 1 from jsonb_to_recordset(items) as i(qty int) where i.qty is null or i.qty < 1 or i.qty > 20
  ) then
    raise exception 'INVALID_QTY';
  end if;
  if coalesce(trim(p_address->>'name'), '') = ''
     or coalesce(trim(p_address->>'line1'), '') = ''
     or coalesce(trim(p_address->>'city'), '') = ''
     or coalesce(p_address->>'pincode', '') !~ '^[1-9][0-9]{5}$'
     or coalesce(p_address->>'phone', '') !~ '^[6-9][0-9]{9}$' then
    raise exception 'INVALID_ADDRESS';
  end if;

  select count(*) into v_wanted
    from (select distinct i.slug, i.serves from jsonb_to_recordset(items) as i(slug text, serves int)) d;

  -- lock the variant rows in a fixed order so concurrent orders can't oversell
  perform 1 from product_variants
    where id in (select variant_id from cart_lines(items)) order by id for update;

  for r in select cl.*, pv.stock from cart_lines(items) cl join product_variants pv on pv.id = cl.variant_id loop
    if r.stock < r.qty then raise exception 'OUT_OF_STOCK:%', r.name_en; end if;
    v_subtotal := v_subtotal + r.price * r.qty;
    v_lines := v_lines + 1;
  end loop;
  if v_lines <> v_wanted then raise exception 'ITEM_UNAVAILABLE'; end if;

  v_fee := case when v_subtotal >= 19900 then 0 else 2900 end;
  if p_payment = 'cod' and v_subtotal + v_fee > 100000 then raise exception 'COD_LIMIT'; end if;

  insert into orders (user_id, payment_method, subtotal, delivery_fee, total, address)
    values (auth.uid(), p_payment, v_subtotal, v_fee, v_subtotal + v_fee,
            jsonb_build_object(
              'name', trim(p_address->>'name'), 'phone', p_address->>'phone',
              'line1', trim(p_address->>'line1'), 'line2', nullif(trim(p_address->>'line2'), ''),
              'city', trim(p_address->>'city'), 'pincode', p_address->>'pincode',
              'label', coalesce(p_address->>'label', 'Hostel')))
    returning * into o;

  insert into order_items (order_id, variant_id, slug, name_en, name_hi, serves, qty, unit_price)
    select o.id, cl.variant_id, cl.slug, cl.name_en, cl.name_hi, cl.serves, cl.qty, cl.price
    from cart_lines(items) cl;

  update product_variants pv set stock = pv.stock - cl.qty
    from cart_lines(items) cl where pv.id = cl.variant_id;

  return o;
end $$;

-- puts an order's items back into stock (internal)
create function restock_order(p_order uuid) returns void
language sql security definer set search_path = public as $$
  update product_variants pv set stock = pv.stock + oi.qty
  from order_items oi where oi.order_id = p_order and pv.id = oi.variant_id;
$$;

-- customer cancels their own order before it is packed (unpaid orders only;
-- paid UPI orders need a refund, so support handles those)
create function cancel_my_order(p_order uuid) returns orders
language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  select * into o from orders where id = p_order and user_id = auth.uid() for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.status not in ('placed', 'confirmed') or o.payment_status = 'paid' then
    raise exception 'CANNOT_CANCEL';
  end if;
  update orders set status = 'cancelled' where id = p_order returning * into o;
  perform restock_order(p_order);
  return o;
end $$;

-- Razorpay: one row per Razorpay order we create (a retry creates a new one)
create table payment_attempts (
  razorpay_order_id  text primary key,
  order_id           uuid not null references orders on delete cascade,
  created_at         timestamptz not null default now()
);

-- called by the server after verifying the Razorpay signature, and by the webhook; idempotent
create function mark_order_paid(p_razorpay_order text, p_payment_id text) returns orders
language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  select o2.* into o from orders o2
    join payment_attempts pa on pa.order_id = o2.id
    where pa.razorpay_order_id = p_razorpay_order for update of o2;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.payment_status = 'paid' then return o; end if;

  update orders set
    payment_status = 'paid',
    razorpay_payment_id = p_payment_id,
    status = case when status = 'placed' then 'confirmed'::order_status else status end
  where id = o.id returning * into o;

  if o.status = 'cancelled' then
    insert into order_events (order_id, status, note)
      values (o.id, 'cancelled', 'Payment received after cancellation: refund needed');
  end if;
  return o;
end $$;

create function mark_payment_failed(p_razorpay_order text) returns void
language sql security definer set search_path = public as $$
  update orders set payment_status = 'failed'
  where id = (select order_id from payment_attempts where razorpay_order_id = p_razorpay_order)
    and payment_status = 'pending';
$$;

-- Cancels UPI orders left unpaid for 30 minutes and returns their stock.
-- Schedule with pg_cron (Database → Extensions → pg_cron), e.g.:
--   select cron.schedule('release-stale-orders', '*/10 * * * *', 'select release_stale_orders()');
create function release_stale_orders() returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in
    select id from orders
    where payment_method = 'upi' and payment_status in ('pending', 'failed') and status = 'placed'
      and created_at < now() - interval '30 minutes'
    for update skip locked
  loop
    update orders set status = 'cancelled' where id = r.id;
    perform restock_order(r.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- function permissions: Postgres lets everyone execute new functions by default
revoke execute on function cart_lines(jsonb), restock_order(uuid), log_order_event(),
  mark_order_paid(text, text), mark_payment_failed(text), release_stale_orders(),
  place_order(jsonb, jsonb, payment_method), cancel_my_order(uuid)
  from public, anon, authenticated;
grant execute on function place_order(jsonb, jsonb, payment_method), cancel_my_order(uuid) to authenticated;
grant execute on function mark_order_paid(text, text), mark_payment_failed(text), release_stale_orders()
  to service_role;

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
alter table payment_attempts   enable row level security;  -- no policies: server (service role) only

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

create policy "own subs" on subscriptions for select using (user_id = auth.uid() or is_admin());
create policy "own subs update" on subscriptions for update using (user_id = auth.uid() or is_admin());
create policy "own sub items" on subscription_items for all
  using (exists (select 1 from subscriptions s where s.id = subscription_id and (s.user_id = auth.uid() or is_admin())));
