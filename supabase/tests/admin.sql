\set ON_ERROR_STOP 1
insert into auth.users values ('aaaaaaaa-0000-4000-a000-000000000001', '919876543210');
insert into auth.users values ('bbbbbbbb-0000-4000-a000-000000000002', '919000000000');
update profiles set role = 'admin' where phone = '919000000000';
create or replace function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, false) $$;
create or replace function pg_temp.expect(q text, code text) returns void language plpgsql as $$
begin execute q; raise exception 'expected % but succeeded: %', code, q;
exception when others then if sqlerrm not like code then raise; end if; end $$;

-- customer places a COD and a UPI order
select pg_temp.as_user('aaaaaaaa-0000-4000-a000-000000000001');
set role authenticated;
create temp table ids as
  select (place_order('[{"slug":"dal-tadka","serves":1,"qty":2}]', '{"name":"R","phone":"9876543210","line1":"Room 1","city":"Pune","pincode":"411007"}', 'cod')).id as cod,
         (place_order('[{"slug":"egg-curry","serves":1,"qty":1}]', '{"name":"R","phone":"9876543210","line1":"Room 1","city":"Pune","pincode":"411007"}', 'upi')).id as upi;
-- customer is not admin
select pg_temp.expect('select admin_dashboard()', 'NOT_ADMIN');
select pg_temp.expect('select admin_set_order_status((select cod from ids), ''confirmed'')', 'NOT_ADMIN');
select pg_temp.expect('select admin_add_stock(''dal-tadka-1p'', 50)', 'NOT_ADMIN');
select pg_temp.expect($q$select admin_save_product('{"slug":"x"}', true)$q$, 'NOT_ADMIN');
select pg_temp.expect('select admin_generate_box_orders()', 'NOT_ADMIN');
-- and can't write catalog/orders directly
do $$ begin update product_variants set price = 1; if found then raise exception 'direct variant update allowed'; end if; end $$;
do $$ begin update orders set status = 'delivered'; if found then raise exception 'direct order update allowed'; end if; end $$;
select 'customer blocked' as ok;

-- admin
reset role;
select pg_temp.as_user('bbbbbbbb-0000-4000-a000-000000000002');
set role authenticated;
select (select count(*) from orders) as admin_sees_orders;
do $$ begin update orders set status = 'delivered'; if found then raise exception 'admin direct update allowed'; end if; end $$;
select admin_dashboard()->>'to_confirm' as to_confirm, admin_dashboard()->>'awaiting_payment' as awaiting, admin_dashboard()->>'today_revenue' as today_rev;
-- unpaid UPI can't be moved forward
select pg_temp.expect('select admin_set_order_status((select upi from ids), ''confirmed'')', 'NOT_PAID');
-- COD flow with note; backwards blocked; delivered marks cash paid
select (admin_set_order_status((select cod from ids), 'confirmed')).status;
select admin_dashboard()->'packing' as packing;
select (admin_set_order_status((select cod from ids), 'packed', 'Packed by Ravi')).status;
select pg_temp.expect('select admin_set_order_status((select cod from ids), ''confirmed'')', 'BAD_STATUS');
select r.status, r.payment_status from admin_set_order_status((select cod from ids), 'delivered') r;
select pg_temp.expect('select admin_set_order_status((select cod from ids), ''cancelled'')', 'ORDER_CLOSED');
select string_agg(status || coalesce(':' || note, ''), ',' order by id) as timeline from order_events where order_id = (select cod from ids);
-- admin cancels unpaid UPI → restocked; refund only for paid
select stock as egg_before from product_variants where sku = 'egg-curry-1p';
select (admin_set_order_status((select upi from ids), 'cancelled', 'Customer asked')).status;
select stock as egg_after from product_variants where sku = 'egg-curry-1p';
select pg_temp.expect('select admin_mark_refunded((select upi from ids))', 'CANNOT_REFUND');
reset role;
update orders set payment_status = 'paid' where id = (select upi from ids);
set role authenticated;
select (admin_mark_refunded((select upi from ids))).payment_status;

-- stock
select admin_add_stock('dal-tadka-1p', 50) as dal_after_add;
select admin_set_stock('dal-tadka-1p', 7) as dal_set;
select pg_temp.expect('select admin_add_stock(''dal-tadka-1p'', -8)', 'INVALID_STOCK');
select pg_temp.expect('select admin_set_stock(''dal-tadka-1p'', -1)', 'INVALID_STOCK');
select pg_temp.expect('select admin_set_stock(''nope'', 1)', 'NOT_FOUND');
select jsonb_path_query_array(admin_dashboard()->'low_stock', '$[*].sku') as low;

-- products: create, validation, update with new size + recipe, deactivate
select pg_temp.expect($q$select admin_save_product('{"slug":"Bad Slug","name":{"en":"a","hi":"b"}}', true)$q$, 'INVALID_PRODUCT:slug');
select pg_temp.expect($q$select admin_save_product('{"slug":"aloo-matar","name":{"en":"Aloo Matar","hi":""}}', true)$q$, 'INVALID_PRODUCT:name');
select pg_temp.expect($q$select admin_save_product('{"slug":"aloo-matar","name":{"en":"Aloo Matar","hi":"आलू मटर"},"category":"curry","spice":2,"cookMinutes":20,"color":"#AA3311","inside":[],"youNeed":[],"recipe":{},"variants":[{"serves":1,"price":3000,"mrp":2000}]}', true)$q$, 'INVALID_PRODUCT:price');
select pg_temp.expect($q$select admin_save_product('{"slug":"aloo-matar","name":{"en":"Aloo Matar","hi":"आलू मटर"},"category":"curry","spice":2,"cookMinutes":20,"color":"#AA3311","videoUrl":"javascript:alert(1)","inside":[],"youNeed":[],"recipe":{},"variants":[{"serves":1,"price":3000,"mrp":3500}]}', true)$q$, 'INVALID_PRODUCT:videoUrl');
select admin_save_product('{"slug":"aloo-matar","name":{"en":"Aloo Matar","hi":"आलू मटर"},"category":"curry","isVeg":true,"spice":2,"cookMinutes":20,"color":"#AA3311","inside":[{"en":"Masala","hi":"मसाला"}],"youNeed":[{"en":"Potato","hi":"आलू","qty":2,"unit":"pc"}],"recipe":{"gas":[{"en":"Heat oil","hi":"तेल गरम करें"},{"en":"","hi":""}]},"variants":[{"serves":1,"price":3000,"mrp":3500}],"active":true}', true);
select pg_temp.expect($q$select admin_save_product('{"slug":"aloo-matar","name":{"en":"x","hi":"y"},"category":"curry","spice":2,"cookMinutes":20,"color":"#AA3311","inside":[],"youNeed":[],"recipe":{},"variants":[{"serves":1,"price":3000,"mrp":3500}]}', true)$q$, 'SLUG_TAKEN');
select admin_save_product('{"slug":"aloo-matar","name":{"en":"Aloo Matar","hi":"आलू मटर"},"category":"curry","isVeg":true,"spice":2,"cookMinutes":20,"color":"#AA3311","inside":[],"youNeed":[],"recipe":{"gas":[{"en":"One","hi":"एक"}],"cooker":[{"en":"A","hi":"अ"},{"en":"B","hi":"ब"}]},"variants":[{"serves":1,"price":3200,"mrp":3500},{"serves":2,"price":5800,"mrp":6500}],"active":true}', false);
select pg_temp.expect($q$select admin_save_product('{"slug":"aloo-matar","name":{"en":"Aloo Matar","hi":"आलू मटर"},"category":"curry","spice":2,"cookMinutes":20,"color":"#AA3311","inside":[],"youNeed":[],"recipe":{},"variants":[{"serves":2,"price":5800,"mrp":6500}]}', false)$q$, 'INVALID_PRODUCT:sizes');
select string_agg(sku || '=' || price || '/' || stock, ',' order by serves) as aloo_variants from product_variants pv join products p on p.id = pv.product_id where p.slug = 'aloo-matar';
select string_agg(method::text || position || ':' || text_en, ',' order by method, position) as aloo_steps from recipe_steps r join products p on p.id = r.product_id where p.slug = 'aloo-matar';
select admin_set_product_active('aloo-matar', false);
reset role;
set role anon;
select count(*) as anon_sees_inactive from products where slug = 'aloo-matar';
