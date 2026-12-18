\set ON_ERROR_STOP 1
insert into auth.users values ('aaaaaaaa-0000-4000-a000-000000000001', '919876543210');
create or replace function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, false) $$;
select pg_temp.as_user('aaaaaaaa-0000-4000-a000-000000000001');
set role authenticated;

-- wrong kit count / repeats / unknown plan
do $$ begin perform create_subscription('student', array['dal-tadka','egg-curry'], 1, '{"name":"R","phone":"9876543210","line1":"Room 1","city":"Pune","pincode":"411007"}', 'cod'); raise exception 'should fail'; exception when others then if sqlerrm <> 'KIT_COUNT' then raise; end if; end $$;
do $$ begin perform create_subscription('starter', array['dal-tadka','dal-tadka','egg-curry'], 1, '{"name":"R","phone":"9876543210","line1":"Room 1","city":"Pune","pincode":"411007"}', 'cod'); raise exception 'should fail'; exception when others then if sqlerrm <> 'KIT_COUNT' then raise; end if; end $$;
do $$ begin perform create_subscription('gold', array['dal-tadka'], 1, '{}', 'cod'); raise exception 'should fail'; exception when others then if sqlerrm <> 'PLAN_UNAVAILABLE' then raise; end if; end $$;
do $$ begin perform create_subscription('starter', array['dal-tadka','egg-curry','rajma-masala'], 1, '{"name":"R"}', 'cod'); raise exception 'should fail'; exception when others then if sqlerrm <> 'INVALID_ADDRESS' then raise; end if; end $$;

-- starter: dal 2500 + egg 2900 + rajma 3500 = 8900, 10% off = 8010 -> rounded down 8000
select total as first_total, subtotal, discount, delivery_fee, deliver_on - current_date >= 2 as two_days_ahead,
       extract(isodow from deliver_on) as dow
from create_subscription('starter', array['dal-tadka','egg-curry','rajma-masala'], 3,
  '{"name":"Rahul","phone":"9876543210","line1":"Room 204","city":"Pune","pincode":"411007","label":"PG"}', 'upi');

do $$ begin perform create_subscription('starter', array['dal-tadka','egg-curry','rajma-masala'], 3, '{"name":"R","phone":"9876543210","line1":"Room 1","city":"Pune","pincode":"411007"}', 'cod'); raise exception 'should fail'; exception when others then if sqlerrm <> 'ALREADY_SUBSCRIBED' then raise; end if; end $$;

select status, next_delivery_on - (select deliver_on from orders) as gap_days, address->>'label' as label from subscriptions;
-- customer can't edit the subscription table directly
do $$ begin update subscriptions set next_delivery_on = '2030-01-01'; if found then raise exception 'direct update allowed'; end if; end $$;
do $$ begin insert into subscription_items select id, (select id from products where slug='mutton-curry') from subscriptions; raise exception 'direct insert allowed'; exception when insufficient_privilege then null; when others then if sqlerrm like '%row-level security%' then null; else raise; end if; end $$;

select (skip_next_box()).next_delivery_on - current_date as after_skip;
select (pause_box()).status;
do $$ begin perform skip_next_box(); raise exception 'should fail'; exception when others then if sqlerrm <> 'NOT_ACTIVE' then raise; end if; end $$;
select (resume_box()).status;
reset role;
create or replace function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, false) $$;
select pg_temp.as_user('aaaaaaaa-0000-4000-a000-000000000001');
set role authenticated;
select (update_box_kits(array['mutton-curry','chole-masala','paneer-butter-masala'])).id is not null as kits_updated;
do $$ begin perform update_box_kits(array['mutton-curry']); raise exception 'should fail'; exception when others then if sqlerrm <> 'KIT_COUNT' then raise; end if; end $$;
do $$ begin perform generate_box_orders(); raise exception 'customer ran job'; exception when insufficient_privilege then null; end $$;
reset role;

-- pretend the next box is due in 2 days, make one kit out of stock, run the daily job
update subscriptions set next_delivery_on = current_date + 2;
update product_variants set stock = 0 where sku = 'chole-masala-1p';
set role service_role;
select generate_box_orders() as created;
select generate_box_orders() as created_again;   -- idempotent: nothing new
reset role;
select o.deliver_on - current_date as in_days, o.subtotal, o.discount, o.total, o.payment_method,
       string_agg(oi.slug, ',' order by oi.slug) as kits
from orders o join order_items oi on oi.order_id = o.id
where o.deliver_on = current_date + 2 group by o.id;
select next_delivery_on - current_date as next_in from subscriptions;

-- box order unpaid: still there after 30 min, cancelled on delivery day
update orders set created_at = now() - interval '2 hours';
set role service_role; select release_stale_orders() as released_early; reset role;
update orders set deliver_on = current_date where deliver_on = current_date + 2;
set role service_role; select release_stale_orders() as released_on_day; reset role;
select status from orders where deliver_on = current_date;

-- missed job: a box due yesterday is not created late
update subscriptions set next_delivery_on = current_date - 1;
set role service_role; select generate_box_orders() as created_late; reset role;
select next_delivery_on - current_date >= 2 as moved_forward from subscriptions;

-- cancel box: future generation stops
set role authenticated;
select (cancel_box()).status;
reset role;
update subscriptions set next_delivery_on = current_date + 2;
set role service_role; select generate_box_orders() as after_cancel; reset role;
