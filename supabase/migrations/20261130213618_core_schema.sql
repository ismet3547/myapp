create schema if not exists private;
create extension if not exists btree_gist with schema extensions;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 80),
  work_label text not null default 'Work',
  cta_label text not null default 'Get in touch',
  default_action text not null default 'contact' check (default_action in ('booking','quote','products','contact')),
  default_sections text[] not null default array['work','services','products','about'],
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.categories (slug,name,work_label,cta_label,default_action) values
 ('tattoo-artist','Tattoo artist','Tattoos','Request a tattoo','booking'),
 ('photographer','Photographer','Portfolio','Book a shoot','booking'),
 ('artist','Artist','Artwork','Request a commission','quote'),
 ('designer','Designer','Projects','Request a quote','quote'),
 ('real-estate-agent','Real estate agent','Properties','Schedule a viewing','booking'),
 ('beauty-professional','Beauty professional','Work','Request a booking','booking'),
 ('barber','Barber','Cuts','Request a booking','booking'),
 ('personal-trainer','Personal trainer','Results','Request a session','booking'),
 ('freelancer','Freelancer','Projects','Request a quote','quote'),
 ('handmade-products','Handmade products','Work','View products','products'),
 ('consultant','Consultant','Projects','Request a consultation','quote'),
 ('other','Other','Work','Get in touch','contact');
update public.categories set default_sections = array['products','work','services','about'] where slug = 'handmade-products';

create table private.reserved_usernames (username text primary key);
alter table private.reserved_usernames enable row level security;
insert into private.reserved_usernames values
 ('admin'), ('api'), ('auth'), ('billing'), ('dashboard'), ('examples'), ('features'),
 ('forgot-password'), ('login'), ('logout'), ('onboarding'), ('pricing'), ('privacy'),
 ('register'), ('reset-password'), ('support'), ('terms'), ('_next'), ('assets'), ('demo'),
 ('images'), ('media'), ('sitemap'), ('sitemaps'), ('robots'), ('favicon'), ('internal');

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_-]{3,30}$'),
  display_name text not null check (length(display_name) between 1 and 80),
  title text not null default '' check (length(title) <= 120),
  bio text not null default '' check (length(bio) <= 600),
  city text not null default '',
  country text not null default '',
  timezone text not null default 'UTC',
  remote_available boolean not null default false,
  availability text not null default 'accepting' check (availability in ('accepting','appointment','unavailable','commissions')),
  category_id uuid references public.categories(id) on delete restrict,
  avatar_media_id uuid,
  cover_media_id uuid,
  onboarding_step smallint not null default 2 check (onboarding_step between 2 and 5),
  onboarded_at timestamptz,
  published_at timestamptz,
  suspended_at timestamptz,
  deleting_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_public on public.profiles(username) where published_at is not null and suspended_at is null and deleting_at is null;

create table public.profile_settings (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'minimal' check (theme in ('minimal','dark','editorial')),
  accent text not null default '#18181b' check (accent ~ '^#[0-9a-fA-F]{6}$'),
  gallery_layout text not null default 'grid' check (gallery_layout in ('grid','list')),
  section_order text[] not null default array['work','services','products','about'],
  hidden_sections text[] not null default '{}',
  section_labels jsonb not null default '{}',
  primary_action text not null default 'default' check (primary_action in ('default','booking','quote','products','contact','website','whatsapp','email','phone')),
  secondary_action text not null default 'none' check (secondary_action in ('none','booking','quote','products','contact','website','whatsapp','email','phone')),
  primary_label text not null default '' check (length(primary_label) <= 50),
  cover_position smallint not null default 50 check (cover_position between 0 and 100),
  booking_enabled boolean not null default true,
  contact_enabled boolean not null default true,
  quote_enabled boolean not null default true,
  product_inquiries_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.profile_contacts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('email','phone','whatsapp','website')),
  value text not null check (length(value) between 1 and 400),
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id,kind)
);
create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  label text not null check (length(label) between 1 and 24),
  url text not null check (url ~ '^https://'),
  position smallint not null check (position between 0 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id,position)
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  path text not null unique,
  status text not null default 'pending' check (status in ('pending','processing','ready','rejected')),
  bytes int not null check (bytes between 1 and 10000000),
  width int,
  height int,
  finalized_at timestamptz,
  staging_removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id,id)
);
alter table public.profiles
 add foreign key (id,avatar_media_id) references public.media(profile_id,id) on delete set null (avatar_media_id),
 add foreign key (id,cover_media_id) references public.media(profile_id,id) on delete set null (cover_media_id);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 100),
  description text not null default '' check (length(description) <= 3000),
  price_type text not null default 'quote' check (price_type in ('fixed','starting','free','quote')),
  price_minor int check (price_minor between 0 and 100000000),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  duration_minutes int check (duration_minutes between 5 and 1440),
  delivery text not null default 'in_person' check (delivery in ('in_person','online','both')),
  availability text not null default '',
  active boolean not null default false,
  position int not null default 0,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id,slug), unique(profile_id,id),
  check ((price_type in ('fixed','starting')) = (price_minor is not null))
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 100),
  description text not null default '' check (length(description) <= 3000),
  price_minor int not null check (price_minor between 0 and 100000000),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  availability text not null default 'available' check (availability in ('available','made_to_order','sold_out')),
  external_url text check (external_url ~ '^https://'),
  position int not null default 0,
  published_at timestamptz,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id,slug), unique(profile_id,id)
);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(title) between 1 and 120),
  description text not null default '' check (length(description) <= 3000),
  kind text not null default 'update' check (kind in ('update','project','result')),
  tag text not null default '' check (length(tag) <= 36),
  location text not null default '' check (length(location) <= 100),
  service_id uuid,
  product_id uuid,
  action text not null default 'default' check (action in ('default','booking','quote','product','contact')),
  pinned boolean not null default false,
  published_at timestamptz,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id,slug), unique(profile_id,id),
  foreign key (profile_id,service_id) references public.services(profile_id,id) on delete set null (service_id),
  foreign key (profile_id,product_id) references public.products(profile_id,id) on delete set null (product_id)
);
create index posts_public on public.posts(profile_id,pinned desc,published_at desc,id) where published_at is not null and removed_at is null;
create index services_public on public.services(profile_id,position,id) where active and removed_at is null;
create index products_public on public.products(profile_id,position,id) where published_at is not null and removed_at is null;

create table public.post_media (
  profile_id uuid not null,
  post_id uuid not null,
  media_id uuid not null,
  position smallint not null check (position between 0 and 9),
  alt text not null default '' check (length(alt) <= 180),
  created_at timestamptz not null default now(),
  primary key (post_id,position),
  unique(post_id,media_id),
  foreign key (profile_id,post_id) references public.posts(profile_id,id) on delete cascade,
  foreign key (profile_id,media_id) references public.media(profile_id,id) on delete restrict
);
create table public.service_media (
  profile_id uuid not null,
  service_id uuid primary key,
  media_id uuid not null,
  alt text not null default '' check (length(alt) <= 180),
  created_at timestamptz not null default now(),
  foreign key (profile_id,service_id) references public.services(profile_id,id) on delete cascade,
  foreign key (profile_id,media_id) references public.media(profile_id,id) on delete restrict
);
create table public.product_media (
  profile_id uuid not null,
  product_id uuid not null,
  media_id uuid not null,
  position smallint not null check (position between 0 and 9),
  alt text not null default '' check (length(alt) <= 180),
  created_at timestamptz not null default now(),
  primary key (product_id,position),
  unique(product_id,media_id),
  foreign key (profile_id,product_id) references public.products(profile_id,id) on delete cascade,
  foreign key (profile_id,media_id) references public.media(profile_id,id) on delete restrict
);
create index post_media_asset on public.post_media(media_id);
create index service_media_asset on public.service_media(media_id);
create index product_media_asset on public.product_media(media_id);

create table public.entitlements (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free','pro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table private.plan_limits (
  plan text primary key,
  published_posts int not null, services int not null, products int not null
);
insert into private.plan_limits values ('free',30,5,10), ('pro',300,50,100);
alter table private.plan_limits enable row level security;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('booking','product','quote','contact')),
  state text check (state in ('new','contacted','accepted','completed','declined')),
  customer_name text not null check (length(customer_name) between 1 and 100),
  customer_email text not null check (length(customer_email) <= 254),
  customer_phone text,
  message text not null check (length(message) <= 2000),
  post_id uuid,
  service_id uuid,
  product_id uuid,
  consent_at timestamptz not null default now(),
  consent_version text not null default '2026-11',
  idempotency_key uuid not null,
  payload_hash text not null,
  read_at timestamptz,
  contacted_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id,id), unique(profile_id,idempotency_key),
  check ((kind = 'booking') = (state is null)),
  foreign key (profile_id,post_id) references public.posts(profile_id,id) on delete set null (post_id),
  foreign key (profile_id,service_id) references public.services(profile_id,id) on delete set null (service_id),
  foreign key (profile_id,product_id) references public.products(profile_id,id) on delete set null (product_id)
);
create index inquiries_inbox on public.inquiries(profile_id,archived_at,created_at desc,id);
create index inquiries_state on public.inquiries(profile_id,kind,state);
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  inquiry_id uuid not null unique,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled','completed')),
  service_name text not null,
  timezone text not null,
  duration_minutes int not null check (duration_minutes between 5 and 1440),
  preferred_date date not null,
  preferred_time time,
  confirmed_start timestamptz,
  confirmed_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (profile_id,inquiry_id) references public.inquiries(profile_id,id) on delete cascade,
  check ((confirmed_start is null) = (confirmed_end is null)),
  check (confirmed_end > confirmed_start),
  check (status not in ('accepted','completed','cancelled') or confirmed_start is not null),
  exclude using gist (profile_id with =, tstzrange(confirmed_start,confirmed_end,'[)') with &&)
    where (status in ('accepted','completed'))
);
create table public.inquiry_notes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null,
  inquiry_id uuid not null,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (profile_id,inquiry_id) references public.inquiries(profile_id,id) on delete cascade
);
create index inquiry_notes_inquiry on public.inquiry_notes(inquiry_id,created_at);

create table public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (name in ('profile_view','post_view','service_view','product_view','contact_click','social_click','booking_submitted','booking_accepted','product_inquiry','quote_requested','external_shop_click','profile_shared','post_published')),
  post_id uuid,
  entity_id uuid,
  session_hash text,
  source_host text,
  dedupe_key text unique,
  created_at timestamptz not null default now(),
  foreign key (profile_id,post_id) references public.posts(profile_id,id) on delete set null (post_id)
);
create index analytics_profile_date on public.analytics_events(profile_id,created_at desc,name);
create index analytics_retention on public.analytics_events(created_at);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  target_type text not null check (target_type in ('profile','post','service','product')),
  target_id uuid not null,
  reason text not null check (reason in ('spam','impersonation','inappropriate','copyright','fraud','other')),
  detail text not null default '' check (length(detail) <= 800),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reports_queue on public.reports(status,created_at);
create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  administrator_id uuid references auth.users(id) on delete set null,
  target_type text not null,
  target_id uuid not null,
  action text not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create table private.admin_memberships (user_id uuid primary key references auth.users(id) on delete cascade);
create table private.rate_limits (
  window_key text primary key,
  hits int not null,
  expires_at timestamptz not null
);
create table private.jobs (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  kind text not null check (kind in ('welcome','new_inquiry','booking_received','booking_accepted','booking_declined','booking_cancelled','delete_account')),
  profile_id uuid references public.profiles(id) on delete set null,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  payload jsonb not null default '{}',
  status text not null default 'pending' check (status in ('pending','processing','sent','failed')),
  attempts int not null default 0,
  available_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now()
);
create index jobs_ready on private.jobs(status,available_at,created_at);
alter table private.admin_memberships enable row level security;
alter table private.rate_limits enable row level security;
alter table private.jobs enable row level security;
grant select,insert,update,delete on all tables in schema private to service_role;

create function private.set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := statement_timestamp(); return new; end;
$$;
create function private.valid_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.username <> new.username then raise exception 'Username is fixed' using errcode = '23514'; end if;
  if exists(select 1 from private.reserved_usernames where username = new.username) then raise exception 'Username is reserved' using errcode = '23514'; end if;
  if not exists(select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then raise exception 'Invalid timezone' using errcode = '23514'; end if;
  return new;
end;
$$;
create trigger valid_profile before insert or update of username,timezone on public.profiles for each row execute function private.valid_profile();

do $$
declare t text;
begin
  foreach t in array array['categories','profiles','profile_settings','profile_contacts','social_links','media','posts','services','products','inquiries','bookings','inquiry_notes','reports','entitlements'] loop
    execute format('create trigger touch_updated before update on public.%I for each row execute function private.set_updated_at()',t);
  end loop;
  foreach t in array array['categories','profiles','profile_settings','profile_contacts','social_links','media','posts','services','products','post_media','service_media','product_media','inquiries','bookings','inquiry_notes','analytics_events','reports','moderation_actions','entitlements'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant all on public.%I to service_role',t);
  end loop;
end;
$$;

create policy categories_active on public.categories for select to anon, authenticated using (is_active);
create policy profiles_published on public.profiles for select to anon, authenticated using (published_at is not null and suspended_at is null and deleting_at is null);
create policy profiles_owned on public.profiles for select to authenticated using (owner_id = (select auth.uid()) and deleting_at is null);
grant select (id,username,display_name,title,bio,city,country,timezone,remote_available,availability,category_id,avatar_media_id,cover_media_id,published_at,created_at,updated_at) on public.profiles to anon;
grant select on public.profiles to authenticated;
grant select on public.categories to anon,authenticated;

-- The public predicate keeps draft parent profiles private even for signed-in visitors.
create function private.profile_public(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles where id=p_id and published_at is not null and suspended_at is null and deleting_at is null)
$$;
create function private.owns_profile(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles where id=p_id and owner_id=(select auth.uid()) and deleting_at is null)
$$;
grant usage on schema private to anon,authenticated;
revoke execute on function private.profile_public(uuid), private.owns_profile(uuid) from public;
grant execute on function private.profile_public(uuid) to anon,authenticated;
grant execute on function private.owns_profile(uuid) to authenticated;

do $$
declare t text;
begin
  foreach t in array array['profile_settings','profile_contacts','social_links','media','posts','services','products','post_media','service_media','product_media','inquiries','bookings','inquiry_notes','analytics_events','entitlements'] loop
    execute format('create policy owned_read on public.%I for select to authenticated using (private.owns_profile(profile_id))',t);
    execute format('grant select on public.%I to authenticated',t);
  end loop;
  foreach t in array array['profile_settings','social_links'] loop
    execute format('create policy published_read on public.%I for select to anon,authenticated using (private.profile_public(profile_id))',t);
  end loop;
end;
$$;
create policy contact_public on public.profile_contacts for select to anon,authenticated using (enabled and private.profile_public(profile_id));
create policy post_public on public.posts for select to anon,authenticated using (published_at is not null and removed_at is null and private.profile_public(profile_id));
create policy service_public on public.services for select to anon,authenticated using (active and removed_at is null and private.profile_public(profile_id));
create policy product_public on public.products for select to anon,authenticated using (published_at is not null and removed_at is null and private.profile_public(profile_id));
create policy post_media_public on public.post_media for select to anon,authenticated using (
  exists(select 1 from public.posts where id=post_id and published_at is not null and removed_at is null and private.profile_public(profile_id))
);
create policy service_media_public on public.service_media for select to anon,authenticated using (
  exists(select 1 from public.services where id=service_id and active and removed_at is null and private.profile_public(profile_id))
);
create policy product_media_public on public.product_media for select to anon,authenticated using (
  exists(select 1 from public.products where id=product_id and published_at is not null and removed_at is null and private.profile_public(profile_id))
);
grant select on public.profile_settings,public.profile_contacts,public.social_links,public.posts,public.services,public.products,public.post_media,public.service_media,public.product_media to anon;

-- Buckets are server-managed. Signed upload and preview capabilities are scoped to exact object names.
insert into storage.buckets (id,name,public,file_size_limit)
values ('myapp-staging','myapp-staging',false,10000000),('myapp-images','myapp-images',false,2500000);
