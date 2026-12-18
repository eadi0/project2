-- Step 6 upgrade for a database created from an earlier schema.sql.
-- Run once in the Supabase SQL editor. Safe to run again.

-- keep orders and boxes when a customer deletes their account (user_id becomes null)
alter table orders alter column user_id drop not null;
alter table orders drop constraint if exists orders_user_id_fkey;
alter table orders add constraint orders_user_id_fkey foreign key (user_id) references profiles on delete set null;
alter table subscriptions alter column user_id drop not null;
alter table subscriptions drop constraint if exists subscriptions_user_id_fkey;
alter table subscriptions add constraint subscriptions_user_id_fkey foreign key (user_id) references profiles on delete set null;

-- product photo links must be https
create or replace function admin_save_product(p jsonb, p_new boolean) returns text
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

-- "Delete my account" step 1 (the server then deletes the auth user, which removes the profile).
-- Orders stay for tax records, without the name, phone or street; addresses go.
create or replace function delete_my_account() returns void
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

revoke execute on function delete_my_account() from public, anon, authenticated;
grant execute on function delete_my_account() to authenticated;
