\set ON_ERROR_STOP 1
insert into auth.users values ('aaaaaaaa-0000-4000-a000-000000000001', '919876543210');
insert into auth.users values ('bbbbbbbb-0000-4000-a000-000000000002', '919000000000');
update profiles set role = 'admin' where phone = '919000000000';
create or replace function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, false) $$;
create or replace function pg_temp.expect(q text, code text) returns void language plpgsql as $$
begin execute q; raise exception 'expected % but succeeded: %', code, q;
exception when others then if sqlerrm not like code then raise; end if; end $$;
create or replace function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'check failed: %', what; end if; end $$;

-- nobody signed in; admins can't delete themselves
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select pg_temp.expect('select delete_my_account()', 'NOT_SIGNED_IN');
select pg_temp.as_user('bbbbbbbb-0000-4000-a000-000000000002');
select pg_temp.expect('select delete_my_account()', 'ADMIN_ACCOUNT');

-- an order on its way blocks deletion
select pg_temp.as_user('aaaaaaaa-0000-4000-a000-000000000001');
insert into addresses (user_id, label, name, phone, line1, city, pincode)
  values ('aaaaaaaa-0000-4000-a000-000000000001', 'Hostel', 'Riya', '9876543210', 'Room 1', 'Pune', '411007');
create temp table ids as select (place_order('[{"slug":"dal-tadka","serves":1,"qty":2}]',
  '{"name":"Riya","phone":"9876543210","line1":"Room 1","city":"Pune","pincode":"411007"}', 'cod')).id as o;
select pg_temp.expect('select delete_my_account()', 'OPEN_ORDERS');

-- so does a cancelled paid order that isn't refunded yet
update orders set status = 'cancelled', payment_status = 'paid' where id = (select o from ids);
select pg_temp.expect('select delete_my_account()', 'OPEN_ORDERS');
update orders set status = 'delivered' where id = (select o from ids);

insert into subscriptions (user_id, plan_id, payment_method, delivery_day, address, next_delivery_on)
  select 'aaaaaaaa-0000-4000-a000-000000000001', id, 'cod', 1,
    '{"name":"Riya","phone":"9876543210","line1":"Room 1","city":"Pune","pincode":"411007"}', current_date + 7
  from subscription_plans limit 1;

select delete_my_account();
select pg_temp.check((select status = 'cancelled' and address = '{"city":"Pune","pincode":"411007"}' from subscriptions), 'box cancelled and stripped');
select pg_temp.check(not exists (select 1 from addresses where user_id = 'aaaaaaaa-0000-4000-a000-000000000001'), 'addresses deleted');
select pg_temp.check((select address = '{"city":"Pune","pincode":"411007"}' from orders where id = (select o from ids)), 'order address stripped');
select pg_temp.check((select phone is null and name is null from profiles where id = 'aaaaaaaa-0000-4000-a000-000000000001'), 'profile cleared');

-- the server then deletes the login: profile goes, the order stays without an owner
delete from auth.users where id = 'aaaaaaaa-0000-4000-a000-000000000001';
select pg_temp.check(not exists (select 1 from profiles where id = 'aaaaaaaa-0000-4000-a000-000000000001'), 'profile deleted');
select pg_temp.check((select user_id is null and total > 0 from orders where id = (select o from ids)), 'order kept without owner');

-- the same number signing up again gets a fresh account that sees none of it
insert into auth.users values ('aaaaaaaa-0000-4000-a000-000000000009', '919876543210');
select pg_temp.as_user('aaaaaaaa-0000-4000-a000-000000000009');
set role authenticated;
select pg_temp.check((select count(*) = 0 from orders), 'new account sees no old orders');
reset role;
select 'account deletion ok';
