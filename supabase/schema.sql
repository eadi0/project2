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
  user_id              uuid references profiles on delete set null,  -- null once the customer deletes their account
  status               order_status not null default 'placed',
  payment_method       payment_method not null,
  payment_status       payment_status not null default 'pending',
  razorpay_payment_id  text,
  subtotal             int not null,
  discount             int not null default 0,       -- student box saving
  delivery_fee         int not null default 0,
  total                int not null,                 -- subtotal - discount + delivery_fee
  address              jsonb not null,               -- snapshot at order time
  subscription_id      uuid,                         -- set for student box orders
  deliver_on           date,                         -- student box delivery date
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
-- A box is N kits a week for 1 or 2 people at a discount, delivered free.
-- Each week becomes a normal order (generate_box_orders), paid by UPI or cash.
create table subscription_plans (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  name_en       text not null,
  name_hi       text not null,
  kits_per_week smallint not null check (kits_per_week between 1 and 7),
  serves        smallint not null default 1 check (serves in (1, 2, 4)),
  discount_pct  smallint not null default 15 check (discount_pct between 0 and 50),
  is_active     boolean not null default true,
  sort_order    int not null default 0
);

create table subscriptions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references profiles on delete set null,
  plan_id          uuid not null references subscription_plans,
  status           sub_status not null default 'active',
  payment_method   payment_method not null,
  delivery_day     smallint not null check (delivery_day between 1 and 7),  -- ISO weekday, 1 = Monday
  address          jsonb not null,
  next_delivery_on date not null,          -- the next week that has NOT been turned into an order yet
  created_at       timestamptz not null default now()
);

-- one live box per customer
create unique index one_live_box_per_user on subscriptions (user_id) where status <> 'cancelled';

create table subscription_items (
  subscription_id  uuid not null references subscriptions on delete cascade,
  product_id       uuid not null references products,
  primary key (subscription_id, product_id)
);

alter table orders add foreign key (subscription_id) references subscriptions;
-- one order per box week
create unique index one_order_per_box_week on orders (subscription_id, deliver_on) where subscription_id is not null;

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

-- validates and normalises a delivery address
create function clean_address(a jsonb) returns jsonb
language plpgsql immutable as $$
begin
  if a is null
     or coalesce(trim(a->>'name'), '') = ''
     or coalesce(trim(a->>'line1'), '') = ''
     or coalesce(trim(a->>'city'), '') = ''
     or coalesce(a->>'pincode', '') !~ '^[1-9][0-9]{5}$'
     or coalesce(a->>'phone', '') !~ '^[6-9][0-9]{9}$' then
    raise exception 'INVALID_ADDRESS';
  end if;
  return jsonb_build_object(
    'name', trim(a->>'name'), 'phone', a->>'phone',
    'line1', trim(a->>'line1'), 'line2', nullif(trim(a->>'line2'), ''),
    'city', trim(a->>'city'), 'pincode', a->>'pincode',
    'label', case when a->>'label' in ('Hostel', 'PG', 'Home') then a->>'label' else 'Hostel' end);
end $$;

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
  p_address := clean_address(p_address);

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
    values (auth.uid(), p_payment, v_subtotal, v_fee, v_subtotal + v_fee, p_address)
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

-- Cancels unpaid UPI orders and returns their stock:
--   normal orders after 30 minutes; student box orders on their delivery day.
-- Schedule with pg_cron (see README).
create function release_stale_orders() returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in
    select id from orders
    where payment_method = 'upi' and payment_status in ('pending', 'failed') and status = 'placed'
      and created_at < now() - interval '30 minutes'
      and (subscription_id is null or deliver_on <= current_date)
    for update skip locked
  loop
    update orders set status = 'cancelled' where id = r.id;
    perform restock_order(r.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- ─── Student box logic ───────────────────────────────────────────────────

-- first date on ISO weekday p_day that is at least 2 days away (packing time)
create function next_delivery_date(p_day int, p_from date default current_date) returns date
language sql stable as $$
  select d::date from generate_series(p_from + 2, p_from + 8, interval '1 day') d
  where extract(isodow from d) = p_day limit 1
$$;

-- box price: discount applied, rounded down to whole rupees (paise in, paise out)
create function box_total(p_subtotal int, p_discount_pct int) returns int
language sql immutable as $$ select (p_subtotal * (100 - p_discount_pct) / 10000) * 100 $$;

-- kits of a box that can be sent this week (active, right size, in stock)
create function box_lines(p_sub uuid)
returns table (variant_id uuid, slug text, name_en text, name_hi text, serves smallint, price int)
language sql stable set search_path = public as $$
  select pv.id, p.slug, p.name_en, p.name_hi, pv.serves, pv.price
  from subscriptions s
  join subscription_plans pl on pl.id = s.plan_id
  join subscription_items si on si.subscription_id = s.id
  join products p on p.id = si.product_id and p.is_active
  join product_variants pv on pv.product_id = p.id and pv.serves = pl.serves and pv.stock >= 1
  where s.id = p_sub
$$;

-- turns one week of a box into an order; kits that are out of stock are left out.
-- returns null if nothing could be sent (internal)
create function create_box_order(p_sub uuid, p_deliver date) returns orders
language plpgsql security definer set search_path = public as $$
declare
  s subscriptions;
  v_pct int;
  v_subtotal int;
  v_count int;
  v_total int;
  o orders;
begin
  select * into s from subscriptions where id = p_sub;
  select discount_pct into v_pct from subscription_plans where id = s.plan_id;

  perform 1 from product_variants pv
    where pv.id in (
      select pv2.id from subscription_items si
      join product_variants pv2 on pv2.product_id = si.product_id
      where si.subscription_id = p_sub)
    order by pv.id for update;

  select coalesce(sum(price), 0), count(*) into v_subtotal, v_count from box_lines(p_sub);
  if v_count = 0 then return null; end if;
  v_total := box_total(v_subtotal, v_pct);

  insert into orders (user_id, payment_method, subtotal, discount, delivery_fee, total, address, subscription_id, deliver_on)
    values (s.user_id, s.payment_method, v_subtotal, v_subtotal - v_total, 0, v_total, s.address, s.id, p_deliver)
    returning * into o;

  insert into order_items (order_id, variant_id, slug, name_en, name_hi, serves, qty, unit_price)
    select o.id, bl.variant_id, bl.slug, bl.name_en, bl.name_hi, bl.serves, 1, bl.price from box_lines(p_sub) bl;

  update product_variants pv set stock = pv.stock - 1
    from box_lines(p_sub) bl where pv.id = bl.variant_id;

  return o;
end $$;

-- checks a kit choice against a plan: exact count, no repeats, all available in the plan's size
create function check_box_kits(p_plan subscription_plans, p_kits text[]) returns void
language plpgsql stable set search_path = public as $$
begin
  if p_kits is null or cardinality(p_kits) <> p_plan.kits_per_week
     or (select count(distinct k) from unnest(p_kits) k) <> p_plan.kits_per_week then
    raise exception 'KIT_COUNT';
  end if;
  if (select count(*) from products p
        join product_variants pv on pv.product_id = p.id and pv.serves = p_plan.serves
        where p.slug = any(p_kits) and p.is_active) <> p_plan.kits_per_week then
    raise exception 'ITEM_UNAVAILABLE';
  end if;
end $$;

-- Starts a box and creates the first week's order (returned, so it can be paid right away).
create function create_subscription(p_plan text, p_kits text[], p_day int, p_address jsonb, p_payment payment_method)
returns orders
language plpgsql security definer set search_path = public as $$
declare
  pl subscription_plans;
  v_first date;
  v_sub uuid;
  o orders;
begin
  if auth.uid() is null then raise exception 'NOT_SIGNED_IN'; end if;
  select * into pl from subscription_plans where slug = p_plan and is_active;
  if not found then raise exception 'PLAN_UNAVAILABLE'; end if;
  -- delivery runs Mon, Wed, Fri, Sat (keep in sync with DELIVERY_DAYS in web/src/lib/orders.ts)
  if p_day is null or p_day not in (1, 3, 5, 6) then raise exception 'INVALID_DAY'; end if;
  perform check_box_kits(pl, p_kits);
  p_address := clean_address(p_address);
  if exists (select 1 from subscriptions where user_id = auth.uid() and status <> 'cancelled') then
    raise exception 'ALREADY_SUBSCRIBED';
  end if;

  v_first := next_delivery_date(p_day);
  insert into subscriptions (user_id, plan_id, payment_method, delivery_day, address, next_delivery_on)
    values (auth.uid(), pl.id, p_payment, p_day, p_address, v_first + 7)
    returning id into v_sub;
  insert into subscription_items (subscription_id, product_id)
    select v_sub, p.id from products p where p.slug = any(p_kits);

  o := create_box_order(v_sub, v_first);
  if o.id is null then raise exception 'OUT_OF_STOCK:Student box'; end if;
  return o;
end $$;

-- the caller's live box, locked (internal)
create function my_box() returns subscriptions
language plpgsql security definer set search_path = public as $$
declare s subscriptions;
begin
  select * into s from subscriptions where user_id = auth.uid() and status <> 'cancelled' for update;
  if not found then raise exception 'NO_SUBSCRIPTION'; end if;
  return s;
end $$;

-- change kits: applies from the next box that hasn't been ordered yet
create function update_box_kits(p_kits text[]) returns subscriptions
language plpgsql security definer set search_path = public as $$
declare s subscriptions; pl subscription_plans;
begin
  s := my_box();
  select * into pl from subscription_plans where id = s.plan_id;
  perform check_box_kits(pl, p_kits);
  delete from subscription_items where subscription_id = s.id;
  insert into subscription_items (subscription_id, product_id)
    select s.id, p.id from products p where p.slug = any(p_kits);
  return s;
end $$;

create function skip_next_box() returns subscriptions
language plpgsql security definer set search_path = public as $$
declare s subscriptions;
begin
  s := my_box();
  if s.status <> 'active' then raise exception 'NOT_ACTIVE'; end if;
  update subscriptions set next_delivery_on = next_delivery_on + 7 where id = s.id returning * into s;
  return s;
end $$;

create function pause_box() returns subscriptions
language plpgsql security definer set search_path = public as $$
declare s subscriptions;
begin
  s := my_box();
  update subscriptions set status = 'paused' where id = s.id returning * into s;
  return s;
end $$;

create function resume_box() returns subscriptions
language plpgsql security definer set search_path = public as $$
declare s subscriptions;
begin
  s := my_box();
  update subscriptions set
    status = 'active',
    next_delivery_on = greatest(next_delivery_on, next_delivery_date(delivery_day))
  where id = s.id returning * into s;
  return s;
end $$;

-- stops future boxes; orders already created stay (unpaid ones can be cancelled from the order page)
create function cancel_box() returns subscriptions
language plpgsql security definer set search_path = public as $$
declare s subscriptions;
begin
  s := my_box();
  update subscriptions set status = 'cancelled' where id = s.id returning * into s;
  return s;
end $$;

-- Daily job: creates each active box's order 2 days before delivery. Schedule with pg_cron.
create function generate_box_orders() returns int
language plpgsql security definer set search_path = public as $$
declare s subscriptions; o orders; n int := 0;
begin
  for s in
    select * from subscriptions
    where status = 'active' and next_delivery_on <= current_date + 2
    for update skip locked
  loop
    if s.next_delivery_on < current_date + 1 then
      -- the job didn't run for a while: don't send a box with no time to pay or pack
      update subscriptions set next_delivery_on = next_delivery_date(s.delivery_day) where id = s.id;
      continue;
    end if;
    o := create_box_order(s.id, s.next_delivery_on);
    update subscriptions set next_delivery_on = s.next_delivery_on + 7 where id = s.id;
    if o.id is not null then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- ─── Admin ───────────────────────────────────────────────────────────────
-- Admins read through RLS (the "or is_admin()" policies) and change data only
-- through these functions, so every change is checked and orders keep their timeline.
-- Make someone an admin in the SQL editor:
--   update profiles set role = 'admin' where phone = '91XXXXXXXXXX';

create function require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'NOT_ADMIN'; end if;
end $$;

-- numbers for /admin; "today" follows the database timezone (set it to Asia/Kolkata)
create function admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := current_date;
begin
  perform require_admin();
  return jsonb_build_object(
    'today_orders', (select count(*) from orders where created_at::date = v_today and status <> 'cancelled'),
    'today_revenue', (select coalesce(sum(total), 0) from orders
                        where created_at::date = v_today and status <> 'cancelled'
                          and (payment_status = 'paid' or payment_method = 'cod')),
    'week_revenue', (select coalesce(sum(total), 0) from orders
                        where created_at::date > v_today - 7 and status <> 'cancelled'
                          and (payment_status = 'paid' or payment_method = 'cod')),
    'to_confirm', (select count(*) from orders where status = 'placed'
                     and (payment_method = 'cod' or payment_status = 'paid')),
    'awaiting_payment', (select count(*) from orders where status = 'placed'
                           and payment_method = 'upi' and payment_status <> 'paid'),
    'to_pack', (select count(*) from orders where status = 'confirmed'),
    'to_ship', (select count(*) from orders where status = 'packed'),
    'on_the_way', (select count(*) from orders where status in ('shipped', 'out_for_delivery')),
    'refunds_due', (select count(*) from orders where status = 'cancelled' and payment_status = 'paid'),
    'active_boxes', (select count(*) from subscriptions where status = 'active'),
    'paused_boxes', (select count(*) from subscriptions where status = 'paused'),
    'low_stock', coalesce((
      select jsonb_agg(jsonb_build_object('sku', pv.sku, 'name_en', p.name_en, 'name_hi', p.name_hi,
                                          'serves', pv.serves, 'stock', pv.stock) order by pv.stock, pv.sku)
      from product_variants pv join products p on p.id = pv.product_id
      where p.is_active and pv.stock <= 10), '[]'),
    -- what to pack: confirmed orders, summed per packet
    'packing', coalesce((
      select jsonb_agg(x order by x.sku) from (
        select pv.sku, oi.name_en, oi.name_hi, oi.serves, sum(oi.qty)::int as qty
        from order_items oi join orders o on o.id = oi.order_id join product_variants pv on pv.id = oi.variant_id
        where o.status = 'confirmed' and (o.deliver_on is null or o.deliver_on <= v_today + 2)
        group by 1, 2, 3, 4) x), '[]'));
end $$;

-- move an order forward (placed → confirmed → packed → shipped → out_for_delivery → delivered) or cancel it
create function admin_set_order_status(p_order uuid, p_status order_status, p_note text default null)
returns orders
language plpgsql security definer set search_path = public as $$
declare
  o orders;
  v_flow constant order_status[] := array['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
begin
  perform require_admin();
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.status in ('delivered', 'cancelled') then raise exception 'ORDER_CLOSED'; end if;

  if p_status = 'cancelled' then
    update orders set status = 'cancelled' where id = p_order returning * into o;
    perform restock_order(p_order);
  else
    if array_position(v_flow, p_status) <= array_position(v_flow, o.status) then
      raise exception 'BAD_STATUS';
    end if;
    if o.payment_method = 'upi' and o.payment_status <> 'paid' then raise exception 'NOT_PAID'; end if;
    update orders set
      status = p_status,
      -- cash is collected at the door
      payment_status = case when p_status = 'delivered' and payment_method = 'cod' then 'paid' else payment_status end
    where id = p_order returning * into o;
  end if;

  if nullif(trim(p_note), '') is not null then
    update order_events set note = left(trim(p_note), 200)
      where id = (select max(id) from order_events where order_id = p_order);
  end if;
  return o;
end $$;

-- after refunding a cancelled UPI order in the Razorpay dashboard
create function admin_mark_refunded(p_order uuid) returns orders
language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  perform require_admin();
  update orders set payment_status = 'refunded'
    where id = p_order and status = 'cancelled' and payment_status = 'paid'
    returning * into o;
  if not found then raise exception 'CANNOT_REFUND'; end if;
  insert into order_events (order_id, status, note) values (p_order, 'cancelled', 'Refunded');
  return o;
end $$;

-- stock: add what arrived (safe while orders are coming in) or set a counted number
create function admin_add_stock(p_sku text, p_delta int) returns int
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  perform require_admin();
  if p_delta is null or p_delta = 0 or abs(p_delta) > 10000 then raise exception 'INVALID_STOCK'; end if;
  update product_variants set stock = stock + p_delta where sku = p_sku returning stock into v;
  if not found then raise exception 'NOT_FOUND'; end if;
  return v;
exception when check_violation then
  raise exception 'INVALID_STOCK';
end $$;

create function admin_set_stock(p_sku text, p_stock int) returns int
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  perform require_admin();
  if p_stock is null or p_stock < 0 or p_stock > 100000 then raise exception 'INVALID_STOCK'; end if;
  update product_variants set stock = p_stock where sku = p_sku returning stock into v;
  if not found then raise exception 'NOT_FOUND'; end if;
  return v;
end $$;

-- creates (p_new) or updates a kit with its sizes and recipe, in the same shape as kits.json.
-- Sizes can be added or re-priced but not removed (old orders point at them): set stock to 0 instead.
create function admin_save_product(p jsonb, p_new boolean) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_slug text := p->>'slug';
  v_method text;
  v jsonb;
  v_sizes int[];
begin
  perform require_admin();
  if v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 60 then
    raise exception 'INVALID_PRODUCT:slug';
  end if;
  if coalesce(trim(p#>>'{name,en}'), '') = '' or coalesce(trim(p#>>'{name,hi}'), '') = '' then
    raise exception 'INVALID_PRODUCT:name';
  end if;
  if coalesce(p->>'category', '') not in ('curry', 'biryani', 'dal') then raise exception 'INVALID_PRODUCT:category'; end if;
  if (p->>'spice') !~ '^[123]$' then raise exception 'INVALID_PRODUCT:spice'; end if;
  if (p->>'cookMinutes') !~ '^[0-9]{1,3}$' or (p->>'cookMinutes')::int not between 1 and 240 then
    raise exception 'INVALID_PRODUCT:cookMinutes';
  end if;
  if coalesce(p->>'color', '') !~ '^#[0-9A-Fa-f]{6}$' then raise exception 'INVALID_PRODUCT:color'; end if;
  if nullif(p->>'videoUrl', '') is not null and p->>'videoUrl' !~ '^https://' then
    raise exception 'INVALID_PRODUCT:videoUrl';
  end if;
  if nullif(p->>'imageUrl', '') is not null and p->>'imageUrl' !~ '^https://[^\s"<>]+$' then
    raise exception 'INVALID_PRODUCT:imageUrl';
  end if;
  if jsonb_typeof(p->'inside') <> 'array' or jsonb_typeof(p->'youNeed') <> 'array'
     or jsonb_typeof(p->'recipe') <> 'object' or jsonb_typeof(p->'variants') <> 'array' then
    raise exception 'INVALID_PRODUCT:shape';
  end if;
  -- sizes: 1, 2 or 4, no repeats, price > 0, mrp >= price
  select array_agg((x->>'serves')::int) into v_sizes from jsonb_array_elements(p->'variants') x;
  if v_sizes is null or exists (
       select 1 from jsonb_array_elements(p->'variants') x
       where (x->>'serves') not in ('1', '2', '4')
          or (x->>'price') !~ '^[0-9]{1,7}$' or (x->>'price')::int <= 0
          or (x->>'mrp') !~ '^[0-9]{1,7}$' or (x->>'mrp')::int < (x->>'price')::int)
     or (select count(distinct s) from unnest(v_sizes) s) <> cardinality(v_sizes) then
    raise exception 'INVALID_PRODUCT:price';
  end if;

  select id into v_id from products where slug = v_slug for update;
  if p_new and v_id is not null then raise exception 'SLUG_TAKEN'; end if;
  if not p_new and v_id is null then raise exception 'NOT_FOUND'; end if;
  if not p_new and exists (
       select 1 from product_variants pv where pv.product_id = v_id and pv.serves <> all (v_sizes)) then
    raise exception 'INVALID_PRODUCT:sizes';
  end if;

  if p_new then
    insert into products (slug, name_en, name_hi, category, is_veg, spice_level, cook_minutes, sort_order)
      values (v_slug, '', '', 'curry', true, 1, 1, (select coalesce(max(sort_order), 0) + 1 from products))
      returning id into v_id;
  end if;

  update products set
    name_en = trim(p#>>'{name,en}'), name_hi = trim(p#>>'{name,hi}'),
    tagline_en = coalesce(p#>>'{tagline,en}', ''), tagline_hi = coalesce(p#>>'{tagline,hi}', ''),
    description_en = coalesce(p#>>'{description,en}', ''), description_hi = coalesce(p#>>'{description,hi}', ''),
    category = (p->>'category')::kit_category,
    is_veg = coalesce((p->>'isVeg')::boolean, true),
    spice_level = (p->>'spice')::smallint,
    cook_minutes = (p->>'cookMinutes')::smallint,
    color = p->>'color',
    video_url = nullif(p->>'videoUrl', ''),
    image_url = nullif(p->>'imageUrl', ''),
    inside = p->'inside',
    you_need = p->'youNeed',
    is_bestseller = coalesce((p->>'bestseller')::boolean, false),
    is_active = coalesce((p->>'active')::boolean, true)
  where id = v_id;

  for v in select * from jsonb_array_elements(p->'variants') loop
    insert into product_variants (product_id, serves, price, mrp, stock, sku)
      values (v_id, (v->>'serves')::smallint, (v->>'price')::int, (v->>'mrp')::int, 0, v_slug || '-' || (v->>'serves') || 'p')
      on conflict (product_id, serves) do update set price = excluded.price, mrp = excluded.mrp;
  end loop;

  delete from recipe_steps where product_id = v_id;
  foreach v_method in array array['gas', 'induction', 'cooker'] loop
    insert into recipe_steps (product_id, method, position, text_en, text_hi)
      select v_id, v_method::cook_method, (s.ord - 1)::smallint, trim(s.step->>'en'), trim(s.step->>'hi')
      from jsonb_array_elements(coalesce(p->'recipe'->v_method, '[]')) with ordinality as s(step, ord)
      where coalesce(trim(s.step->>'en'), '') <> '';
  end loop;
  return v_slug;
end $$;

create function admin_set_product_active(p_slug text, p_active boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  update products set is_active = p_active where slug = p_slug;
  if not found then raise exception 'NOT_FOUND'; end if;
end $$;

-- "create this week's box orders now" (the same job pg_cron runs daily)
create function admin_generate_box_orders() returns int
language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  return generate_box_orders();
end $$;

-- "Delete my account" step 1 (the server then deletes the auth user, which removes the profile).
-- Orders stay for tax records, without the name, phone or street; addresses go.
create function delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  if exists (select 1 from profiles where id = uid and role = 'admin') then
    raise exception 'ADMIN_ACCOUNT';
  end if;
  -- an order still on its way, or a cancelled paid order not refunded yet
  if exists (select 1 from orders where user_id = uid
             and (status not in ('delivered', 'cancelled')
                  or (status = 'cancelled' and payment_status = 'paid'))) then
    raise exception 'OPEN_ORDERS';
  end if;
  update subscriptions set status = 'cancelled' where user_id = uid and status <> 'cancelled';
  update subscriptions set address = jsonb_build_object('city', address->>'city', 'pincode', address->>'pincode')
    where user_id = uid;
  update orders set address = jsonb_build_object('city', address->>'city', 'pincode', address->>'pincode')
    where user_id = uid;
  delete from addresses where user_id = uid;
  update profiles set name = null, phone = null where id = uid;
end $$;

-- function permissions: Postgres lets everyone execute new functions by default
revoke execute on function cart_lines(jsonb), restock_order(uuid), log_order_event(),
  mark_order_paid(text, text), mark_payment_failed(text), release_stale_orders(),
  place_order(jsonb, jsonb, payment_method), cancel_my_order(uuid), clean_address(jsonb),
  box_lines(uuid), create_box_order(uuid, date), check_box_kits(subscription_plans, text[]), my_box(),
  create_subscription(text, text[], int, jsonb, payment_method), update_box_kits(text[]),
  skip_next_box(), pause_box(), resume_box(), cancel_box(), generate_box_orders(),
  require_admin(), admin_dashboard(), admin_set_order_status(uuid, order_status, text), admin_mark_refunded(uuid),
  admin_add_stock(text, int), admin_set_stock(text, int), admin_save_product(jsonb, boolean),
  admin_set_product_active(text, boolean), admin_generate_box_orders(), delete_my_account()
  from public, anon, authenticated;
grant execute on function place_order(jsonb, jsonb, payment_method), cancel_my_order(uuid),
  create_subscription(text, text[], int, jsonb, payment_method), update_box_kits(text[]),
  skip_next_box(), pause_box(), resume_box(), cancel_box(), delete_my_account(),
  -- admin_* check is_admin() themselves
  admin_dashboard(), admin_set_order_status(uuid, order_status, text), admin_mark_refunded(uuid),
  admin_add_stock(text, int), admin_set_stock(text, int), admin_save_product(jsonb, boolean),
  admin_set_product_active(text, boolean), admin_generate_box_orders()
  to authenticated;
grant execute on function mark_order_paid(text, text), mark_payment_failed(text), release_stale_orders(),
  generate_box_orders()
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

-- catalog: anyone can read; admins change it through the admin_* functions
create policy "catalog read" on products           for select using (is_active or is_admin());
create policy "variants read" on product_variants  for select using (true);
create policy "steps read" on recipe_steps         for select using (true);
create policy "plans read" on subscription_plans   for select using (is_active or is_admin());

-- profile: own row (role can't be self-promoted: column grant below)
create policy "own profile" on profiles for select using (id = auth.uid() or is_admin());
create policy "own profile update" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on profiles from authenticated;
grant update (name) on profiles to authenticated;

create policy "own addresses" on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- orders: created only via place_order(); users read own, admins read all;
-- status changes go through admin_set_order_status()
create policy "own orders" on orders for select using (user_id = auth.uid() or is_admin());
create policy "own order items" on order_items for select
  using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())));
create policy "own order events" on order_events for select
  using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())));

-- boxes: customers read their own and change them only through the box functions
create policy "own subs" on subscriptions for select using (user_id = auth.uid() or is_admin());
create policy "own sub items" on subscription_items for select
  using (exists (select 1 from subscriptions s where s.id = subscription_id and (s.user_id = auth.uid() or is_admin())));
