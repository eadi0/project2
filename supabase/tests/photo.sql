\set ON_ERROR_STOP 1
insert into auth.users values ('aaaaaaaa-0000-4000-a000-000000000001', '919876543210');
insert into auth.users values ('bbbbbbbb-0000-4000-a000-000000000002', '919000000000');
update profiles set role = 'admin' where phone = '919000000000';
create or replace function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, false) $$;
create or replace function pg_temp.expect(q text, code text) returns void language plpgsql as $$
begin execute q; raise exception 'expected % but succeeded: %', code, q;
exception when others then if sqlerrm not like code then raise; end if; end $$;
select pg_temp.as_user('bbbbbbbb-0000-4000-a000-000000000002');
create or replace function pg_temp.kit(img text) returns jsonb language sql as $$
  select jsonb_build_object('slug','aloo-matar','name',jsonb_build_object('en','Aloo Matar','hi','आलू मटर'),'category','curry','spice',2,'cookMinutes',20,'color','#AA3311','imageUrl',img,'inside','[]'::jsonb,'youNeed','[]'::jsonb,'recipe','{}'::jsonb,'variants','[{"serves":1,"price":3000,"mrp":3500}]'::jsonb) $$;
select pg_temp.expect($q$select admin_save_product(pg_temp.kit('http://x.com/a.jpg'), true)$q$, 'INVALID_PRODUCT:imageUrl');
select pg_temp.expect($q$select admin_save_product(pg_temp.kit('https://x.com/a.jpg" onerror="x'), true)$q$, 'INVALID_PRODUCT:imageUrl');
select admin_save_product(pg_temp.kit('https://x.com/a.jpg'), true);
select image_url from products where slug = 'aloo-matar';
select admin_save_product(pg_temp.kit(''), false);
select coalesce(image_url, 'NULL') from products where slug = 'aloo-matar';
