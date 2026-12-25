-- =====================================================================
-- UGAT NG LAKBAY — SUPABASE POSTGRESQL SCHEMA + TRIGGERS + RLS
-- 2 Roles: 'volunteer_organizer' (default — can RSVP & manage drives)
--          'admin' (full CMS, role manager, broadcasts, delete any drive)
-- Run this entire file in Supabase Dashboard -> SQL Editor -> Run.
-- =====================================================================

create extension if not exists "pgcrypto";

-- Drop old enum if upgrading from an earlier schema (safe on fresh DB)
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('volunteer_organizer', 'admin');
  end if;
  if not exists (select 1 from pg_type where typname = 'drive_category') then
    create type public.drive_category as enum ('coastal_cleanup', 'tree_mangrove_planting');
  end if;
  if not exists (select 1 from pg_type where typname = 'photo_stage') then
    create type public.photo_stage as enum ('before', 'after', 'highlight');
  end if;
  if not exists (select 1 from pg_type where typname = 'rsvp_status') then
    create type public.rsvp_status as enum ('confirmed', 'attended', 'cancelled');
  end if;
end $$;

-- 1. Profiles (defaults to 'volunteer_organizer'; role locked against self-escalation)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  bio text default '',
  municipality text default 'Vigan City',
  barangay text default '',
  group_name text not null default '',
  avatar_url text,
  role public.user_role not null default 'volunteer_organizer',
  total_trash_kg numeric(10, 2) not null default 0,
  total_seedlings_planted integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe additive migration so existing DBs have group_name before RPC definitions
alter table public.profiles add column if not exists group_name text not null default '';

-- 2. Private Push Tokens (only readable by owner or admin)
create table if not exists public.user_push_tokens (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  expo_push_token text not null,
  platform text not null default 'android' check (platform in ('android', 'ios', 'web')),
  updated_at timestamptz not null default now()
);

-- 3. Events / Drives
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category public.drive_category not null,
  event_date date not null,
  end_time text default '6:00 AM – 9:30 AM',
  location_name text not null,
  municipality text not null,
  lead_group text not null default '',
  assembly_point text default '',
  bring_items text default 'Reusable water bottle, sun hat, and sturdy footwear',
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  max_volunteers integer not null default 50 check (max_volunteers > 0),
  is_completed boolean not null default false,
  trash_collected_kg numeric(10, 2) not null default 0,
  seedlings_planted integer not null default 0,
  cover_image_url text,
  before_image_url text,
  after_image_url text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.events add column if not exists lead_group text not null default '';

-- 4. RSVPs
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  full_name text not null default '',
  contact text not null default '',
  barangay text not null default '',
  group_size integer not null default 1 check (group_size between 1 and 15),
  status public.rsvp_status not null default 'confirmed',
  badge_code text not null unique default ('UNL-' || upper(substr(md5(random()::text), 1, 6))),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

-- 5. Event Photos (Before / After / Highlight)
create table if not exists public.event_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  stage public.photo_stage not null default 'after',
  image_url text not null,
  caption text default '',
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- 6. Field Impact Logs
create table if not exists public.impact_logs (
  id uuid primary key default gen_random_uuid(),
  location text not null,
  group_name text not null default '',
  trash_kg_added numeric(10, 2) not null default 0 check (trash_kg_added >= 0),
  seedlings_added integer not null default 0 check (seedlings_added >= 0),
  volunteers_added integer not null default 0 check (volunteers_added >= 0),
  drive_completed boolean not null default false,
  note text default '',
  logged_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.impact_logs add column if not exists group_name text not null default '';

-- 7. Partner Inquiries (Host or Sponsor a Drive)
create table if not exists public.partner_inquiries (
  id uuid primary key default gen_random_uuid(),
  organization text not null check (char_length(trim(organization)) between 1 and 160),
  contact_name text not null check (char_length(trim(contact_name)) between 1 and 120),
  contact_info text not null check (char_length(trim(contact_info)) between 1 and 160),
  partner_type text not null check (char_length(trim(partner_type)) between 1 and 80),
  message text default '' check (char_length(message) <= 2000),
  status text not null default 'new' check (status in ('new', 'reviewed', 'contacted')),
  email_notification_sent boolean not null default false,
  notified_emails text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Safe additive migrations if upgrading an existing database
alter table public.partner_inquiries add column if not exists status text not null default 'new';
alter table public.partner_inquiries add column if not exists email_notification_sent boolean not null default false;
alter table public.partner_inquiries add column if not exists notified_emails text[] not null default '{}';

-- 8. Auto-Created Event Group Chat Rooms (1:1 with events)
create table if not exists public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_room_members (
  room_id uuid not null references public.chat_rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- Realtime Chat Messages (supports text AND/OR uploaded picture URL)
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  sender_name text not null default 'Eco-Volunteer',
  sender_role text not null default 'volunteer_organizer',
  body text not null default '' check (char_length(body) <= 2000),
  image_url text,
  created_at timestamptz not null default now(),
  constraint chat_message_has_content check (char_length(trim(body)) > 0 or image_url is not null)
);

-- 9. Dynamic Site Settings (Super Admin CMS: About Advocate, Social Links & Copy)
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  app_name text not null default 'Ugat ng Lakbay',
  tagline text not null default 'Every step leaves a root. Every root builds a future.',
  hero_headline text not null default 'Every step leaves a root. Every root builds a future.',
  hero_subtext text not null default 'Turning every community journey into cleaner shorelines, thriving mangrove belts, and measurable action across Ilocos Sur.',
  about_eyebrow text not null default 'About the Advocate',
  about_title text not null default 'Rooted in service, built to last beyond the spotlight',
  about_mission text not null default 'Ugat ng Lakbay began with a simple belief: advocacy should be seen in footprints along the tide line and saplings taking hold in the soil—not only in speeches on a stage.',
  about_story text not null default 'By partnering directly with barangay leaders, SK youth councils, fisherfolk families, and local schools across Ilocos Sur, we turn environmental awareness into recurring, trackable community drives.',
  advocate_name text not null default '[Client''s Name]',
  advocate_role text not null default 'Environmental Advocate · Ilocos Sur',
  advocate_image_url text,
  advocate_gallery_urls jsonb not null default '[]'::jsonb,
  about_pillars jsonb not null default '[{"number":"01.","title":"Coastal Stewardship","detail":"Regular shoreline sweeps with full waste sorting and weigh-ins so barangays know exactly what debris reaches their coasts."},{"number":"02.","title":"Native Roots & Mangroves","detail":"Planting climate-resilient Rhizophora propagules and native hardwood saplings suited to Ilocos Sur estuaries and ridges."},{"number":"03.","title":"Action Beyond the Stage","detail":"Documented dates, local volunteer rosters, and transparent counts built to outlast a single pageant season."}]'::jsonb,
  facebook_url text not null default 'https://facebook.com',
  instagram_url text not null default 'https://instagram.com',
  tiktok_url text not null default 'https://tiktok.com',
  contact_email text not null default 'hello@ugatnglakbay.ph',
  footer_text text not null default 'Ugat ng Lakbay · Ilocos Sur, Philippines.',
  hide_sample_sites boolean not null default false,
  active_municipalities jsonb not null default '[]'::jsonb,
  partners jsonb not null default '[]'::jsonb,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Safe additive migrations if upgrading an existing database
alter table public.site_settings add column if not exists about_eyebrow text not null default 'About the Advocate';
alter table public.site_settings add column if not exists about_title text not null default 'Rooted in service, built to last beyond the spotlight';
alter table public.site_settings add column if not exists about_story text not null default 'By partnering directly with barangay leaders, SK youth councils, fisherfolk families, and local schools across Ilocos Sur, we turn environmental awareness into recurring, trackable community drives.';
alter table public.site_settings add column if not exists advocate_role text not null default 'Environmental Advocate · Ilocos Sur';
alter table public.site_settings add column if not exists advocate_image_url text;
alter table public.site_settings add column if not exists advocate_gallery_urls jsonb not null default '[]'::jsonb;
alter table public.site_settings add column if not exists about_pillars jsonb not null default '[{"number":"01.","title":"Coastal Stewardship","detail":"Regular shoreline sweeps with full waste sorting and weigh-ins so barangays know exactly what debris reaches their coasts."},{"number":"02.","title":"Native Roots & Mangroves","detail":"Planting climate-resilient Rhizophora propagules and native hardwood saplings suited to Ilocos Sur estuaries and ridges."},{"number":"03.","title":"Action Beyond the Stage","detail":"Documented dates, local volunteer rosters, and transparent counts built to outlast a single pageant season."}]'::jsonb;
alter table public.site_settings add column if not exists hide_sample_sites boolean not null default false;
alter table public.site_settings add column if not exists active_municipalities jsonb not null default '[]'::jsonb;
alter table public.site_settings add column if not exists partners jsonb not null default '[]'::jsonb;

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- 10. Broadcast Push / In-App Alert Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 120),
  body text not null check (char_length(trim(body)) between 1 and 500),
  sent_by uuid references public.profiles (id) on delete set null,
  sent_by_name text not null default 'Admin',
  recipient_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_events_date on public.events (event_date asc);
create index if not exists idx_rsvps_event on public.rsvps (event_id);
create index if not exists idx_rsvps_user on public.rsvps (user_id);
create index if not exists idx_chat_messages_room on public.chat_messages (room_id, created_at asc);
create index if not exists idx_chat_members_user on public.chat_room_members (user_id);

-- =====================================================================
-- HELPER FUNCTIONS (SECURITY DEFINER with locked search_path)
-- =====================================================================

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_room_member(p_room_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.chat_room_members
    where room_id = p_room_id and user_id = auth.uid()
  );
$$;

-- =====================================================================
-- AUTOMATION TRIGGERS
-- =====================================================================

-- Auto-create Volunteer/Organizer profile when someone signs up with Google
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    'volunteer_organizer'
  )
  on conflict (id) do update set
    full_name = case when public.profiles.full_name = '' then excluded.full_name else public.profiles.full_name end,
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Protect role column from non-admin API changes (still allows Supabase SQL Editor & service_role)
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role
     and auth.role() is not null
     and auth.role() <> 'service_role'
     and not public.is_admin() then
    raise exception 'Only Admins may change user roles.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role
  before update on public.profiles for each row execute function public.protect_profile_role();

-- Auto-create chat room when ANY drive is created & add creator as member
create or replace function public.create_chat_room_for_event()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_room_id uuid;
begin
  insert into public.chat_rooms (event_id, name)
  values (new.id, new.title || ' — Group Chat')
  on conflict (event_id) do nothing
  returning id into v_room_id;

  if v_room_id is not null and new.created_by is not null then
    insert into public.chat_room_members (room_id, user_id)
    values (v_room_id, new.created_by)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_event_created_make_chat on public.events;
create trigger on_event_created_make_chat
  after insert on public.events for each row execute function public.create_chat_room_for_event();

-- Auto-add/remove user from drive chat room when RSVP is created/updated
create or replace function public.sync_chat_member_on_rsvp()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_room_id uuid;
begin
  select id into v_room_id from public.chat_rooms where event_id = new.event_id;
  if v_room_id is null then return new; end if;

  if new.status in ('confirmed', 'attended') then
    insert into public.chat_room_members (room_id, user_id)
    values (v_room_id, new.user_id)
    on conflict do nothing;
  elsif new.status = 'cancelled' then
    delete from public.chat_room_members where room_id = v_room_id and user_id = new.user_id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_rsvp_sync_chat_member on public.rsvps;
create trigger on_rsvp_sync_chat_member
  after insert or update of status on public.rsvps for each row execute function public.sync_chat_member_on_rsvp();

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.user_push_tokens enable row level security;
alter table public.events enable row level security;
alter table public.rsvps enable row level security;
alter table public.event_photos enable row level security;
alter table public.impact_logs enable row level security;
alter table public.partner_inquiries enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.chat_room_members enable row level security;
alter table public.chat_messages enable row level security;
alter table public.site_settings enable row level security;
alter table public.notifications enable row level security;

-- Profiles (private emails visible strictly to owner or Admin; public info uses get_public_profiles())
drop policy if exists "Profiles readable by authenticated users" on public.profiles;
create policy "Profiles readable by authenticated users" on public.profiles for select to authenticated using (auth.uid() = id or public.is_admin());
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "Admins update any profile" on public.profiles;
create policy "Admins update any profile" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Push tokens
drop policy if exists "Users manage own push token" on public.user_push_tokens;
create policy "Users manage own push token" on public.user_push_tokens for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Admins read push tokens" on public.user_push_tokens;
create policy "Admins read push tokens" on public.user_push_tokens for select to authenticated using (public.is_admin());

-- Events: Everyone can view; ANY signed-in Volunteer/Organizer or Admin can add/edit drives;
-- Creators can delete their own drives; Admins can delete ANY drive.
drop policy if exists "Events publicly viewable" on public.events;
create policy "Events publicly viewable" on public.events for select using (true);
drop policy if exists "Signed-in users can create drives" on public.events;
create policy "Signed-in users can create drives" on public.events for insert to authenticated with check (created_by = auth.uid() or public.is_admin());
drop policy if exists "Creators & Admins can update drives" on public.events;
create policy "Creators & Admins can update drives" on public.events for update to authenticated using (created_by = auth.uid() or public.is_admin()) with check (created_by = auth.uid() or public.is_admin());
drop policy if exists "Creators & Admins can delete drives" on public.events;
create policy "Creators & Admins can delete drives" on public.events for delete to authenticated using (created_by = auth.uid() or public.is_admin());

-- RSVPs (RA 10173 privacy: personal contact info visible only to the volunteer, drive creator, or Admin)
drop policy if exists "RSVPs readable publicly for counts or scoped to user" on public.rsvps;
create policy "RSVPs readable publicly for counts or scoped to user" on public.rsvps for select to authenticated using (
  auth.uid() = user_id
  or public.is_admin()
  or exists (select 1 from public.events e where e.id = rsvps.event_id and e.created_by = auth.uid())
);
drop policy if exists "Signed-in users RSVP for themselves" on public.rsvps;
create policy "Signed-in users RSVP for themselves" on public.rsvps for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users update own RSVP or Admin" on public.rsvps;
create policy "Users update own RSVP or Admin" on public.rsvps for update to authenticated using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Users delete own RSVP or Admin" on public.rsvps;
create policy "Users delete own RSVP or Admin" on public.rsvps for delete to authenticated using (auth.uid() = user_id or public.is_admin());

-- Event Photos
drop policy if exists "Photos publicly viewable" on public.event_photos;
create policy "Photos publicly viewable" on public.event_photos for select using (true);
drop policy if exists "Signed-in users upload drive photos" on public.event_photos;
create policy "Signed-in users upload drive photos" on public.event_photos for insert to authenticated with check (uploaded_by = auth.uid() or public.is_admin());
drop policy if exists "Uploaders & Admins delete photos" on public.event_photos;
create policy "Uploaders & Admins delete photos" on public.event_photos for delete to authenticated using (uploaded_by = auth.uid() or public.is_admin());

-- Impact Logs
drop policy if exists "Impact logs publicly viewable" on public.impact_logs;
create policy "Impact logs publicly viewable" on public.impact_logs for select using (true);
drop policy if exists "Signed-in users log impact" on public.impact_logs;
create policy "Signed-in users log impact" on public.impact_logs for insert to authenticated with check (logged_by = auth.uid() or public.is_admin());
drop policy if exists "Admins delete impact logs" on public.impact_logs;
create policy "Admins delete impact logs" on public.impact_logs for delete to authenticated using (public.is_admin());

-- Partner Inquiries (anyone can submit; only admins read, update status, or delete)
drop policy if exists "Anyone can submit partner inquiry" on public.partner_inquiries;
create policy "Anyone can submit partner inquiry" on public.partner_inquiries for insert with check (true);
drop policy if exists "Admins read partner inquiries" on public.partner_inquiries;
create policy "Admins read partner inquiries" on public.partner_inquiries for select to authenticated using (public.is_admin());
drop policy if exists "Admins update partner inquiries" on public.partner_inquiries;
create policy "Admins update partner inquiries" on public.partner_inquiries for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins delete partner inquiries" on public.partner_inquiries;
create policy "Admins delete partner inquiries" on public.partner_inquiries for delete to authenticated using (public.is_admin());

-- Chat Rooms & Messages: STRICT — users only see rooms they JOINED (or created), Admins see all!
drop policy if exists "Members or Admins view chat rooms" on public.chat_rooms;
create policy "Members or Admins view chat rooms" on public.chat_rooms for select to authenticated using (
  public.is_admin() or public.is_room_member(chat_rooms.id)
);
drop policy if exists "Members or Admins view membership" on public.chat_room_members;
create policy "Members or Admins view membership" on public.chat_room_members for select to authenticated using (
  auth.uid() = user_id or public.is_admin() or public.is_room_member(chat_room_members.room_id)
);
drop policy if exists "Members or Admins read chat messages" on public.chat_messages;
create policy "Members or Admins read chat messages" on public.chat_messages for select to authenticated using (
  public.is_admin() or public.is_room_member(chat_messages.room_id)
);
drop policy if exists "Members or Admins send chat messages" on public.chat_messages;
create policy "Members or Admins send chat messages" on public.chat_messages for insert to authenticated with check (
  sender_id = auth.uid() and (public.is_admin() or public.is_room_member(chat_messages.room_id))
);
drop policy if exists "Senders delete own chat messages" on public.chat_messages;
create policy "Senders delete own chat messages" on public.chat_messages for delete to authenticated using (
  sender_id = auth.uid()
);

-- Site Settings (CMS)
drop policy if exists "Site settings publicly readable" on public.site_settings;
create policy "Site settings publicly readable" on public.site_settings for select using (true);
drop policy if exists "Only Admins insert site settings" on public.site_settings;
create policy "Only Admins insert site settings" on public.site_settings for insert to authenticated with check (public.is_admin());
drop policy if exists "Only Admins update site settings" on public.site_settings;
create policy "Only Admins update site settings" on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Notifications
drop policy if exists "Anyone signed in reads notifications" on public.notifications;
create policy "Anyone signed in reads notifications" on public.notifications for select using (true);
drop policy if exists "Only Admins create notifications" on public.notifications;
create policy "Only Admins create notifications" on public.notifications for insert to authenticated with check (public.is_admin());
drop policy if exists "Only Admins delete notifications" on public.notifications;
create policy "Only Admins delete notifications" on public.notifications for delete to authenticated using (public.is_admin());

-- Admin-only launch reset RPC (preserves profiles, admin roles, CMS & About settings)
create or replace function public.admin_reset_app_data(
  p_reset_impact boolean default true,
  p_clear_sites boolean default true,
  p_clear_events boolean default true,
  p_clear_notifications boolean default true,
  p_clear_inquiries boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_logs_deleted integer := 0;
  v_events_deleted integer := 0;
  v_notifs_deleted integer := 0;
  v_inquiries_deleted integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Only Admins may reset app data.';
  end if;

  if p_reset_impact then
    delete from public.impact_logs;
    get diagnostics v_logs_deleted = row_count;
    update public.profiles
      set total_trash_kg = 0,
          total_seedlings_planted = 0,
          updated_at = now();
  end if;

  if p_clear_events then
    delete from public.events;
    get diagnostics v_events_deleted = row_count;
  end if;

  if p_clear_notifications then
    delete from public.notifications;
    get diagnostics v_notifs_deleted = row_count;
  end if;

  if p_clear_inquiries then
    delete from public.partner_inquiries;
    get diagnostics v_inquiries_deleted = row_count;
  end if;

  if p_clear_sites then
    insert into public.site_settings (id, hide_sample_sites, updated_by, updated_at)
    values (1, true, auth.uid(), now())
    on conflict (id) do update
      set hide_sample_sites = true,
          updated_by = excluded.updated_by,
          updated_at = excluded.updated_at;
  end if;

  return jsonb_build_object(
    'logs_deleted', v_logs_deleted,
    'events_deleted', v_events_deleted,
    'notifications_deleted', v_notifs_deleted,
    'inquiries_deleted', v_inquiries_deleted,
    'sample_sites_hidden', p_clear_sites
  );
end;
$$;

revoke all on function public.admin_reset_app_data(boolean, boolean, boolean, boolean, boolean) from public;
grant execute on function public.admin_reset_app_data(boolean, boolean, boolean, boolean, boolean) to authenticated;

-- =====================================================================
-- ENABLE SUPABASE REALTIME
-- =====================================================================
do $$
begin
  alter publication supabase_realtime add table public.chat_messages;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.site_settings;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.events;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.rsvps;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.chat_rooms;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.chat_room_members;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.partner_inquiries;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.impact_logs;
exception when duplicate_object then null; end $$;

-- =====================================================================
-- STORAGE BUCKETS: avatars, event-photos, chat-photos
-- =====================================================================
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('event-photos', 'event-photos', true),
  ('chat-photos', 'chat-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public read avatars" on storage.objects;
create policy "Public read avatars" on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists "Users upload own avatar" on storage.objects;
create policy "Users upload own avatar" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users update own avatar" on storage.objects;
create policy "Users update own avatar" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Public read event photos" on storage.objects;
create policy "Public read event photos" on storage.objects for select using (bucket_id = 'event-photos');
drop policy if exists "Signed-in upload event photos" on storage.objects;
create policy "Signed-in upload event photos" on storage.objects for insert to authenticated with check (bucket_id = 'event-photos');
drop policy if exists "Uploaders or admins delete event photos" on storage.objects;
create policy "Uploaders or admins delete event photos" on storage.objects for delete to authenticated using (bucket_id = 'event-photos' and (owner = auth.uid() or public.is_admin()));

drop policy if exists "Public read chat photos" on storage.objects;
create policy "Public read chat photos" on storage.objects for select using (bucket_id = 'chat-photos');
drop policy if exists "Members upload chat photos" on storage.objects;
create policy "Members upload chat photos" on storage.objects for insert to authenticated with check (
  bucket_id = 'chat-photos' and (public.is_admin() or public.is_room_member(((storage.foldername(name))[1])::uuid))
);

-- =====================================================================
-- 11. COMMUNITY FEED (Environmental-only posts, eco reactions, comments)
-- =====================================================================

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null default '',
  author_avatar_url text,
  author_role text not null default 'volunteer_organizer',
  topic text not null default 'Coastal Cleanup' check (
    topic in (
      'Coastal Cleanup',
      'Tree & Mangrove',
      'Zero Waste & Recycling',
      'Wildlife & Nature',
      'Eco Tip',
      'Community Drive'
    )
  ),
  location text not null default '' check (char_length(location) <= 120),
  body text not null default '' check (char_length(body) <= 1500),
  image_url text,
  moderation_status text not null default 'pending_review' check (
    moderation_status in ('pending_review', 'approved', 'rejected')
  ),
  moderation_reason text not null default '',
  created_at timestamptz not null default now(),
  constraint community_post_has_content check (char_length(trim(body)) > 0 or image_url is not null)
);

create table if not exists public.community_post_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reaction_type text not null check (reaction_type in ('tree', 'water')),
  created_at timestamptz not null default now(),
  unique (post_id, user_id, reaction_type)
);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  parent_comment_id uuid references public.community_comments (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null default '',
  author_avatar_url text,
  author_role text not null default 'volunteer_organizer',
  body text not null check (char_length(trim(body)) between 1 and 800),
  created_at timestamptz not null default now()
);

alter table public.community_comments
  add column if not exists parent_comment_id uuid references public.community_comments (id) on delete cascade;

create table if not exists public.community_comment_reactions (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.community_comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reaction_type text not null check (reaction_type in ('tree', 'water')),
  created_at timestamptz not null default now(),
  unique (comment_id, user_id, reaction_type)
);

create index if not exists idx_community_posts_created on public.community_posts (created_at desc);
create index if not exists idx_community_posts_author on public.community_posts (author_id);
create index if not exists idx_community_reactions_post on public.community_post_reactions (post_id);
create index if not exists idx_community_comments_post on public.community_comments (post_id, created_at asc);
create index if not exists idx_community_comments_parent on public.community_comments (parent_comment_id);
create index if not exists idx_community_comment_reactions_comment on public.community_comment_reactions (comment_id);

alter table public.community_posts enable row level security;
alter table public.community_post_reactions enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_comment_reactions enable row level security;

drop policy if exists "Community posts publicly readable" on public.community_posts;
create policy "Community posts publicly readable" on public.community_posts
  for select using (moderation_status <> 'rejected');
drop policy if exists "Signed-in users create community posts" on public.community_posts;
create policy "Signed-in users create community posts" on public.community_posts
  for insert to authenticated with check (author_id = auth.uid() and moderation_status = 'pending_review');
drop policy if exists "Only Admins update community posts" on public.community_posts;
create policy "Only Admins update community posts" on public.community_posts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Authors & Admins delete community posts" on public.community_posts;
create policy "Authors & Admins delete community posts" on public.community_posts
  for delete to authenticated using (author_id = auth.uid() or public.is_admin());

drop policy if exists "Community reactions publicly readable" on public.community_post_reactions;
create policy "Community reactions publicly readable" on public.community_post_reactions
  for select using (true);
drop policy if exists "Signed-in users add own eco reaction" on public.community_post_reactions;
create policy "Signed-in users add own eco reaction" on public.community_post_reactions
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users & Admins remove own eco reaction" on public.community_post_reactions;
create policy "Users & Admins remove own eco reaction" on public.community_post_reactions
  for delete to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Community comments publicly readable" on public.community_comments;
create policy "Community comments publicly readable" on public.community_comments
  for select using (true);
drop policy if exists "Signed-in users post comments" on public.community_comments;
create policy "Signed-in users post comments" on public.community_comments
  for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "Authors & Admins delete comments" on public.community_comments;
create policy "Authors & Admins delete comments" on public.community_comments
  for delete to authenticated using (author_id = auth.uid());

drop policy if exists "Comment reactions publicly readable" on public.community_comment_reactions;
create policy "Comment reactions publicly readable" on public.community_comment_reactions
  for select using (true);
drop policy if exists "Signed-in users add own comment reaction" on public.community_comment_reactions;
create policy "Signed-in users add own comment reaction" on public.community_comment_reactions
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users & Admins remove own comment reaction" on public.community_comment_reactions;
create policy "Users & Admins remove own comment reaction" on public.community_comment_reactions
  for delete to authenticated using (user_id = auth.uid() or public.is_admin());

-- Privacy-safe public volunteer profile directory (never exposes private email addresses)
drop function if exists public.get_public_profiles();
create or replace function public.get_public_profiles()
returns table (
  id uuid,
  full_name text,
  bio text,
  municipality text,
  barangay text,
  group_name text,
  avatar_url text,
  role public.user_role,
  total_trash_kg numeric,
  total_seedlings_planted integer,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.full_name,
    coalesce(p.bio, ''),
    coalesce(p.municipality, 'Ilocos Sur'),
    coalesce(p.barangay, ''),
    coalesce(p.group_name, ''),
    p.avatar_url,
    p.role,
    coalesce(p.total_trash_kg, 0),
    coalesce(p.total_seedlings_planted, 0),
    p.created_at
  from public.profiles p
  order by p.created_at asc;
$$;

grant execute on function public.get_public_profiles() to anon, authenticated;

do $$
begin
  alter publication supabase_realtime add table public.community_posts;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.community_post_reactions;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.community_comments;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.community_comment_reactions;
exception when duplicate_object then null; end $$;

insert into storage.buckets (id, name, public)
values ('community-photos', 'community-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public read community photos" on storage.objects;
create policy "Public read community photos" on storage.objects
  for select using (bucket_id = 'community-photos');
drop policy if exists "Users upload own community photos" on storage.objects;
create policy "Users upload own community photos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'community-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );
drop policy if exists "Owners or admins delete community photos" on storage.objects;
create policy "Owners or admins delete community photos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'community-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- =====================================================================
-- 12. VOLUNTEER & ORGANIZER LIVING TREES (Water once per shared drive)
-- =====================================================================

create or replace function public.is_event_participant(p_event_id uuid, p_user_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.events
    where id = p_event_id and created_by = p_user_id
  )
  or exists (
    select 1 from public.rsvps
    where event_id = p_event_id
      and user_id = p_user_id
      and status in ('confirmed', 'attended')
  );
$$;

create table if not exists public.volunteer_tree_waterings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  waterer_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (owner_id, waterer_id, event_id)
);

create index if not exists idx_tree_waterings_owner on public.volunteer_tree_waterings (owner_id);
create index if not exists idx_tree_waterings_event on public.volunteer_tree_waterings (event_id);

alter table public.volunteer_tree_waterings enable row level security;

drop policy if exists "Tree waterings publicly readable" on public.volunteer_tree_waterings;
create policy "Tree waterings publicly readable" on public.volunteer_tree_waterings
  for select using (true);

drop policy if exists "Event participants can water trees once per drive" on public.volunteer_tree_waterings;
create policy "Event participants can water trees once per drive" on public.volunteer_tree_waterings
  for insert to authenticated with check (
    waterer_id = auth.uid()
    and public.is_event_participant(event_id, auth.uid())
    and public.is_event_participant(event_id, owner_id)
  );

drop policy if exists "Admins delete tree waterings" on public.volunteer_tree_waterings;
create policy "Admins delete tree waterings" on public.volunteer_tree_waterings
  for delete to authenticated using (public.is_admin());

do $$
begin
  alter publication supabase_realtime add table public.volunteer_tree_waterings;
exception when duplicate_object then null; end $$;

-- =====================================================================
-- 13. DATA PRIVACY ACT (RA 10173) SAFEGUARDS & DELETE-FOR-EVERYONE
-- =====================================================================

-- Ensure DELETE realtime events carry the deleted row ID to all members
alter table public.chat_messages replica identity full;
alter table public.community_comments replica identity full;

-- Allow chat message senders to delete their own uploaded chat photos
drop policy if exists "Senders delete own chat photos" on storage.objects;
create policy "Senders delete own chat photos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'chat-photos' and owner = auth.uid()
  );

-- Self-service Right to Erasure (RA 10173 Sec. 16(e))
-- Permanently deletes ONLY the signed-in caller's account and cascaded personal records.
create or replace function public.delete_my_account()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  delete from auth.users where id = v_uid;
  return true;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- =====================================================================
-- 14. VOLUNTEER GROUPS & ORGANIZATIONS (Lead Groups + Group Filtering)
-- =====================================================================

-- Safe additive columns on existing tables
alter table public.profiles add column if not exists group_name text not null default '';
alter table public.events add column if not exists lead_group text not null default '';
alter table public.impact_logs add column if not exists group_name text not null default '';

create index if not exists idx_profiles_group on public.profiles (group_name);
create index if not exists idx_events_lead_group on public.events (lead_group);
create index if not exists idx_impact_logs_group on public.impact_logs (group_name);

-- Shared directory of volunteer groups / organizations
create table if not exists public.volunteer_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  normalized_name text generated always as (lower(trim(name))) stored,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (normalized_name)
);

alter table public.volunteer_groups enable row level security;

drop policy if exists "Volunteer groups publicly readable" on public.volunteer_groups;
create policy "Volunteer groups publicly readable" on public.volunteer_groups
  for select using (true);

drop policy if exists "Signed-in users can add volunteer groups" on public.volunteer_groups;
create policy "Signed-in users can add volunteer groups" on public.volunteer_groups
  for insert to authenticated with check (char_length(trim(name)) between 1 and 120);

drop policy if exists "Admins delete volunteer groups" on public.volunteer_groups;
create policy "Admins delete volunteer groups" on public.volunteer_groups
  for delete to authenticated using (public.is_admin());

-- Auto-register any lead group typed during drive creation or update
create or replace function public.register_lead_group_from_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(coalesce(new.lead_group, ''));
begin
  if v_name <> '' then
    insert into public.volunteer_groups (name, created_by)
    values (v_name, new.created_by)
    on conflict (normalized_name) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_register_lead_group_from_event on public.events;
create trigger trg_register_lead_group_from_event
  after insert or update of lead_group on public.events
  for each row execute function public.register_lead_group_from_event();

-- Backfill any existing non-empty lead groups
insert into public.volunteer_groups (name, created_by)
select distinct on (lower(trim(lead_group))) trim(lead_group), created_by
from public.events
where trim(coalesce(lead_group, '')) <> ''
on conflict (normalized_name) do nothing;

do $$
begin
  alter publication supabase_realtime add table public.volunteer_groups;
exception when duplicate_object then null; end $$;

-- AFTER YOUR FIRST GOOGLE SIGN-IN, PROMOTE YOURSELF TO ADMIN:
-- update public.profiles set role = 'admin' where email = 'baitajay25@gmail.com';
