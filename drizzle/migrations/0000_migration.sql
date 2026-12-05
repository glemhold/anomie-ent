
create type public.app_role as enum ('admin','moderator','user');
create type public.payment_method as enum ('cashapp','zelle');
create type public.payment_status as enum ('awaiting_payment','payment_confirmed','payment_rejected','refunded');
create type public.order_status as enum ('new','processing','completed','cancelled');
create type public.discount_type as enum ('percent','fixed');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles" on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));

-- first account becomes admin
create or replace function public.handle_first_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_admin after insert on auth.users
for each row execute function public.handle_first_admin();

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(auth.uid(), 'admin')
$$;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- settings
create table public.site_settings (key text primary key, value text not null default '', updated_at timestamptz not null default now());
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "Anyone reads settings" on public.site_settings for select to anon, authenticated using (true);
create policy "Admins insert settings" on public.site_settings for insert to authenticated with check ((select public.is_admin()));
create policy "Admins update settings" on public.site_settings for update to authenticated using ((select public.is_admin()));
create policy "Admins delete settings" on public.site_settings for delete to authenticated using ((select public.is_admin()));

insert into public.site_settings(key,value) values
('announcement','NEW DROP OUT NOW'),
('promo','ORDER THROUGH THE SITE · PAY VIA CASH APP OR ZELLE ON INSTAGRAM'),
('hero_title','ANOMIE'),
('hero_subtitle','independent streetwear'),
('hero_image',''),
('home_heading','latest drop'),
('about','ANOMIE is an independent streetwear brand.'),
('contact_email',''),
('contact_phone',''),
('instagram_handle','anomie_ent'),
('instagram_url','https://instagram.com/anomie_ent'),
('tiktok_url',''),
('twitter_url',''),
('policies','All sales are final. Payment and shipping are arranged through Instagram after you place your order.');

-- media
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  path text not null,
  url text not null,
  folder text not null default 'general',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.media_assets to authenticated;
grant all on public.media_assets to service_role;
alter table public.media_assets enable row level security;
create policy "Admins select media" on public.media_assets for select to authenticated using ((select public.is_admin()));
create policy "Admins insert media" on public.media_assets for insert to authenticated with check ((select public.is_admin()));
create policy "Admins update media" on public.media_assets for update to authenticated using ((select public.is_admin()));
create policy "Admins delete media" on public.media_assets for delete to authenticated using ((select public.is_admin()));

-- catalog
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  cover_url text,
  banner_url text,
  release_info text not null default '',
  published boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  price numeric(10,2) not null default 0 check (price >= 0),
  sale_price numeric(10,2) check (sale_price is null or sale_price >= 0),
  published boolean not null default false,
  sold_out boolean not null default false,
  featured boolean not null default false,
  tags text[] not null default '{}',
  available_from timestamptz,
  available_until timestamptz,
  created_at timestamptz not null default now()
);
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  label text not null default 'front',
  position int not null default 0,
  is_primary boolean not null default false
);
create index on public.product_images(product_id, position);
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null default '',
  color text not null default '',
  stock int not null default 0 check (stock >= 0),
  unique (product_id, size, color)
);
create index on public.product_variants(product_id);
create table public.product_collections (
  product_id uuid not null references public.products(id) on delete cascade,
  collection_id uuid not null references public.collections(id) on delete cascade,
  position int not null default 0,
  primary key (product_id, collection_id)
);
create index on public.product_collections(collection_id, position);

create or replace function public.product_visible(_pid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.products p where p.id = _pid and p.published
    and (p.available_from is null or p.available_from <= now())
    and (p.available_until is null or p.available_until > now()))
$$;
grant execute on function public.product_visible(uuid) to anon, authenticated, service_role;

grant select on public.collections, public.products, public.product_images, public.product_variants, public.product_collections to anon, authenticated;
grant insert, update, delete on public.collections, public.products, public.product_images, public.product_variants, public.product_collections to authenticated;
grant all on public.collections, public.products, public.product_images, public.product_variants, public.product_collections to service_role;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_collections enable row level security;

create policy "Read collections" on public.collections for select to anon, authenticated using (published or (select public.is_admin()));
create policy "Read products" on public.products for select to anon, authenticated using (public.product_visible(id) or (select public.is_admin()));
create policy "Read images" on public.product_images for select to anon, authenticated using (public.product_visible(product_id) or (select public.is_admin()));
create policy "Read variants" on public.product_variants for select to anon, authenticated using (public.product_visible(product_id) or (select public.is_admin()));
create policy "Read product collections" on public.product_collections for select to anon, authenticated using (public.product_visible(product_id) or (select public.is_admin()));

do $$ declare t text; begin
  foreach t in array array['collections','products','product_images','product_variants','product_collections'] loop
    execute format('create policy "Admin insert %1$s" on public.%1$I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "Admin update %1$s" on public.%1$I for update to authenticated using ((select public.is_admin()))', t);
    execute format('create policy "Admin delete %1$s" on public.%1$I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- customers & orders
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null,
  phone text not null default '',
  created_at timestamptz not null default now()
);
create table public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type discount_type not null default 'percent',
  value numeric(10,2) not null check (value > 0),
  expires_at timestamptz,
  usage_limit int,
  used_count int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create sequence public.order_number_seq start 1001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  idempotency_key uuid not null unique,
  access_token uuid not null default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete set null,
  full_name text not null, email text not null, phone text not null,
  address1 text not null, address2 text not null default '',
  city text not null, state text not null, zip text not null,
  payment_method payment_method not null,
  payment_status payment_status not null default 'awaiting_payment',
  order_status order_status not null default 'new',
  subtotal numeric(10,2) not null, discount_code text, discount_amount numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  internal_notes text not null default '',
  created_at timestamptz not null default now()
);
create index on public.orders(customer_id);
create index on public.orders(created_at desc);
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null, size text not null default '', color text not null default '',
  image_url text, unit_price numeric(10,2) not null, quantity int not null check (quantity > 0)
);
create index on public.order_items(order_id);
create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);
create index on public.order_events(order_id, created_at);

grant select, insert, update, delete on public.customers, public.discounts, public.orders, public.order_items, public.order_events to authenticated;
grant all on public.customers, public.discounts, public.orders, public.order_items, public.order_events to service_role;
alter table public.customers enable row level security;
alter table public.discounts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
do $$ declare t text; begin
  foreach t in array array['customers','discounts','orders','order_items','order_events'] loop
    execute format('create policy "Admin select %1$s" on public.%1$I for select to authenticated using ((select public.is_admin()))', t);
    execute format('create policy "Admin insert %1$s" on public.%1$I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "Admin update %1$s" on public.%1$I for update to authenticated using ((select public.is_admin()))', t);
    execute format('create policy "Admin delete %1$s" on public.%1$I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- discount preview
create or replace function public.check_discount(_code text, _subtotal numeric)
returns numeric language plpgsql stable security definer set search_path = public as $$
declare d public.discounts;
begin
  select * into d from public.discounts where upper(code) = upper(trim(_code));
  if not found or not d.active or (d.expires_at is not null and d.expires_at <= now())
     or (d.usage_limit is not null and d.used_count >= d.usage_limit) then
    raise exception 'Invalid or expired discount code';
  end if;
  if d.type = 'percent' then return round(least(_subtotal, _subtotal * least(d.value,100) / 100), 2);
  else return least(_subtotal, d.value); end if;
end $$;
grant execute on function public.check_discount(text, numeric) to anon, authenticated;

-- place order (server-side validation, pricing, stock, idempotency)
create or replace function public.place_order(_payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  k uuid := (_payload->>'idempotency_key')::uuid;
  existing public.orders;
  it jsonb; v public.product_variants; p public.products;
  sub numeric := 0; disc numeric := 0; code text := nullif(trim(coalesce(_payload->>'discount_code','')),'');
  cust uuid; oid uuid; onum text; tok uuid; qty int; unit numeric; img text;
  em text := lower(trim(coalesce(_payload->>'email','')));
begin
  select * into existing from public.orders where idempotency_key = k;
  if found then return jsonb_build_object('order_number', existing.order_number, 'access_token', existing.access_token); end if;

  if length(trim(coalesce(_payload->>'full_name',''))) < 2 then raise exception 'Full name is required'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'A valid email is required'; end if;
  if length(regexp_replace(coalesce(_payload->>'phone',''),'\D','','g')) < 10 then raise exception 'A valid phone number is required'; end if;
  if length(trim(coalesce(_payload->>'address1',''))) < 3 then raise exception 'Shipping address is required'; end if;
  if length(trim(coalesce(_payload->>'city',''))) < 2 then raise exception 'City is required'; end if;
  if length(trim(coalesce(_payload->>'state',''))) < 2 then raise exception 'State is required'; end if;
  if coalesce(_payload->>'zip','') !~ '^\d{5}(-\d{4})?$' then raise exception 'A valid ZIP code is required'; end if;
  if coalesce(_payload->>'payment_method','') not in ('cashapp','zelle') then raise exception 'Choose Cash App or Zelle'; end if;
  if jsonb_array_length(coalesce(_payload->'items','[]'::jsonb)) = 0 then raise exception 'Your cart is empty'; end if;

  -- validate & lock
  for it in select * from jsonb_array_elements(_payload->'items') loop
    qty := (it->>'quantity')::int;
    if qty is null or qty < 1 or qty > 20 then raise exception 'Invalid quantity'; end if;
    select * into v from public.product_variants where id = (it->>'variant_id')::uuid for update;
    if not found then raise exception 'An item in your cart is no longer available'; end if;
    select * into p from public.products where id = v.product_id;
    if not public.product_visible(p.id) or p.sold_out then raise exception '% is no longer available', p.name; end if;
    if v.stock < qty then raise exception 'Only % left of % (% %)', v.stock, p.name, v.size, v.color; end if;
    sub := sub + coalesce(p.sale_price, p.price) * qty;
  end loop;

  if code is not null then
    disc := public.check_discount(code, sub);
    update public.discounts set used_count = used_count + 1 where upper(public.discounts.code) = upper(code);
  end if;

  insert into public.customers(email, full_name, phone) values (em, trim(_payload->>'full_name'), trim(_payload->>'phone'))
  on conflict (email) do update set full_name = excluded.full_name, phone = excluded.phone
  returning id into cust;

  onum := 'AN-' || nextval('public.order_number_seq');
  insert into public.orders(order_number, idempotency_key, customer_id, full_name, email, phone, address1, address2, city, state, zip,
    payment_method, subtotal, discount_code, discount_amount, total)
  values (onum, k, cust, trim(_payload->>'full_name'), em, trim(_payload->>'phone'), trim(_payload->>'address1'),
    trim(coalesce(_payload->>'address2','')), trim(_payload->>'city'), upper(trim(_payload->>'state')), trim(_payload->>'zip'),
    (_payload->>'payment_method')::payment_method, sub, upper(code), disc, sub - disc)
  returning id, access_token into oid, tok;

  for it in select * from jsonb_array_elements(_payload->'items') loop
    qty := (it->>'quantity')::int;
    select * into v from public.product_variants where id = (it->>'variant_id')::uuid;
    select * into p from public.products where id = v.product_id;
    select url into img from public.product_images where product_id = p.id order by is_primary desc, position limit 1;
    update public.product_variants set stock = stock - qty where id = v.id;
    insert into public.order_items(order_id, product_id, variant_id, product_name, size, color, image_url, unit_price, quantity)
    values (oid, p.id, v.id, p.name, v.size, v.color, img, coalesce(p.sale_price, p.price), qty);
  end loop;
  insert into public.order_events(order_id, message) values (oid, 'Order placed · payment via ' || (_payload->>'payment_method'));
  return jsonb_build_object('order_number', onum, 'access_token', tok);
end $$;
grant execute on function public.place_order(jsonb) to anon, authenticated;

create or replace function public.get_order_confirmation(_number text, _token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('order_number', o.order_number, 'full_name', o.full_name, 'payment_method', o.payment_method,
    'subtotal', o.subtotal, 'discount_amount', o.discount_amount, 'discount_code', o.discount_code, 'total', o.total, 'created_at', o.created_at,
    'items', coalesce((select jsonb_agg(jsonb_build_object('product_name', i.product_name, 'size', i.size, 'color', i.color,
      'quantity', i.quantity, 'unit_price', i.unit_price, 'image_url', i.image_url)) from public.order_items i where i.order_id = o.id), '[]'))
  from public.orders o where o.order_number = _number and o.access_token = _token
$$;
grant execute on function public.get_order_confirmation(text, uuid) to anon, authenticated;

-- status change history + restock on cancel
create or replace function public.log_order_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.order_status is distinct from old.order_status then
    insert into public.order_events(order_id, message) values (new.id, 'Order status: ' || old.order_status || ' → ' || new.order_status);
    if new.order_status = 'cancelled' then
      update public.product_variants pv set stock = pv.stock + i.quantity from public.order_items i where i.order_id = new.id and i.variant_id = pv.id;
      insert into public.order_events(order_id, message) values (new.id, 'Items returned to inventory');
    elsif old.order_status = 'cancelled' then
      update public.product_variants pv set stock = greatest(0, pv.stock - i.quantity) from public.order_items i where i.order_id = new.id and i.variant_id = pv.id;
    end if;
  end if;
  if new.payment_status is distinct from old.payment_status then
    insert into public.order_events(order_id, message) values (new.id, 'Payment status: ' || old.payment_status || ' → ' || new.payment_status);
  end if;
  if new.internal_notes is distinct from old.internal_notes then
    insert into public.order_events(order_id, message) values (new.id, 'Internal notes updated');
  end if;
  return new;
end $$;
create trigger orders_change after update on public.orders for each row execute function public.log_order_change();

revoke execute on function public.handle_first_admin() from public, anon, authenticated;
revoke execute on function public.log_order_change() from public, anon, authenticated;
