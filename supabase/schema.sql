-- =====================================================================
-- UGAT NG LAKBAY — SUPABASE POSTGRESQL SCHEMA + TRIGGERS + RLS
-- Paste and run in your Supabase project's SQL Editor.
-- =====================================================================

create extension if not exists "pgcrypto";

create type public.user_role as enum ('volunteer', 'organizer', 'admin');
create type public.drive_category as enum ('coastal_cleanup', 'tree_mangrove_planting');
create type public.photo_stage as enum ('before', 'after', 'highlight');
create type public.rsvp_status as enum ('confirmed', 'attended', 'cancelled');

-- 1. Profiles (public display info; role locked by trigger + RLS)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  bio text default '',
  municipality text default 'Vigan City',
  barangay text default '',
  avatar_url text,
  role public.user_role not null default 'volunteer',
  total_trash_kg numeric(10, 2) not null default 0,
  total_seedlings_planted integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Private Push Tokens (kept out of public profile reads)
create table public.user_push_tokens (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  expo_push_token text not null,
  platform text not null default 'android' check (platform in ('android', 'ios')),
  updated_at timestamptz not null default now()
);

-- 3. Events / Drives
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category public.drive_category not null,
  event_date timestamptz not null,
  end_time text default '',
  location_name text not null,
  municipality text not null,
  assembly_point text default '',
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  max_volunteers integer not null default 50 check (max_volunteers > 0),
  is_completed boolean not null default false,
  trash_collected_kg numeric(10, 2) not null default 0,
  seedlings_planted integer not null default 0,
  cover_image_url text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. RSVPs
create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  group_size integer not null default 1 check (group_size between 1 and 15),
  status public.rsvp_status not null default 'confirmed',
  badge_code text not null unique default ('UNL-' || upper(substr(md5(random()::text), 1, 6))),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

-- 5. Event Photos (Before / After / Highlight)
create table public.event_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  stage public.photo_stage not null default 'after',
  image_url text not null,
  caption text default '',
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- 6. Auto-Created Community Chat Rooms
create table public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.chat_room_members (
  room_id uuid not null references public.chat_rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- 7. Dynamic Site Settings (Super Admin CMS)
create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  app_name text not null default 'Ugat ng Lakbay',
  tagline text not null default 'Every step leaves a root. Every root builds a future.',
  hero_headline text not null default 'Every step leaves a root. Every root builds a future.',
  hero_subtext text not null default 'Turning every community journey into cleaner shorelines, thriving mangrove belts, and measurable action across Ilocos Sur.',
  about_mission text not null default 'Ugat ng Lakbay began with a simple belief: advocacy should be seen in footprints along the tide line and saplings taking hold in the soil—not only in speeches on a stage.',
  advocate_name text not null default '[Client''s Name]',
  facebook_url text not null default 'https://facebook.com',
  instagram_url text not null default 'https://instagram.com',
  tiktok_url text not null default 'https://tiktok.com',
  contact_email text not null default 'hello@ugatnglakbay.ph',
  footer_text text not null default 'Ugat ng Lakbay · Ilocos Sur, Philippines.',
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- 8. Notifications Broadcast Log
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 120),
  body text not null check (char_length(trim(body)) between 1 and 500),
  sent_by uuid references public.profiles (id) on delete set null,
  recipient_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index idx_events_date on public.events (event_date asc);
create index idx_rsvps_event on public.rsvps (event_id);
create index idx_rsvps_user on public.rsvps (user_id);
create index idx_chat_messages_room on public.chat_messages (room_id, created_at desc);

-- Helper Functions (SECURITY DEFINER with locked search_path)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_organizer_or_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role in ('organizer', 'admin') from public.profiles where id = auth.uid()), false);
$$;

-- Trigger: Create Volunteer Profile on Signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    new.raw_user_meta_data ->> 'avatar_url',
    'volunteer'
  ) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Trigger: Protect role column from non-admin changes
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only Super Admins may change user roles.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_protect_profile_role
  before update on public.profiles for each row execute function public.protect_profile_role();

-- Trigger: Auto-create chat room when event is inserted
create or replace function public.create_chat_room_for_event()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_room_id uuid;
begin
  insert into public.chat_rooms (event_id, name)
  values (new.id, new.title || ' — Community Chat')
  on conflict (event_id) do nothing
  returning id into v_room_id;

  if v_room_id is not null and new.created_by is not null then
    insert into public.chat_room_members (room_id, user_id)
    values (v_room_id, new.created_by) on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger on_event_created_make_chat
  after insert on public.events for each row execute function public.create_chat_room_for_event();

-- Trigger: Auto-add/remove chat member on RSVP status change
create or replace function public.sync_chat_member_on_rsvp()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_room_id uuid;
begin
  select id into v_room_id from public.chat_rooms where event_id = new.event_id;
  if v_room_id is null then return new; end if;

  if new.status in ('confirmed', 'attended') then
    insert into public.chat_room_members (room_id, user_id)
    values (v_room_id, new.user_id) on conflict do nothing;
  elsif new.status = 'cancelled' then
    delete from public.chat_room_members where room_id = v_room_id and user_id = new.user_id;
  end if;
  return new;
end;
$$;

create trigger on_rsvp_sync_chat_member
  after insert or update of status on public.rsvps for each row execute function public.sync_chat_member_on_rsvp();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.user_push_tokens enable row level security;
alter table public.events enable row level security;
alter table public.rsvps enable row level security;
alter table public.event_photos enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.chat_room_members enable row level security;
alter table public.chat_messages enable row level security;
alter table public.site_settings enable row level security;
alter table public.notifications enable row level security;

create policy "Profiles readable by authenticated" on public.profiles for select to authenticated using (true);
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Admins update any profile" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Users manage own push token" on public.user_push_tokens for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Admins read push tokens" on public.user_push_tokens for select to authenticated using (public.is_admin());

create policy "Events publicly viewable" on public.events for select using (true);
create policy "Staff create events" on public.events for insert to authenticated with check (public.is_organizer_or_admin());
create policy "Staff update events" on public.events for update to authenticated using (public.is_organizer_or_admin()) with check (public.is_organizer_or_admin());
create policy "Admins delete events" on public.events for delete to authenticated using (public.is_admin());

create policy "Users read own RSVPs; staff read all" on public.rsvps for select to authenticated using (auth.uid() = user_id or public.is_organizer_or_admin());
create policy "Users create own RSVP" on public.rsvps for insert to authenticated with check (auth.uid() = user_id);
create policy "Users/staff update RSVP" on public.rsvps for update to authenticated using (auth.uid() = user_id or public.is_organizer_or_admin());
create policy "Users/admin delete RSVP" on public.rsvps for delete to authenticated using (auth.uid() = user_id or public.is_admin());

create policy "Photos publicly viewable" on public.event_photos for select using (true);
create policy "Staff insert photos" on public.event_photos for insert to authenticated with check (public.is_organizer_or_admin());
create policy "Staff delete photos" on public.event_photos for delete to authenticated using (public.is_organizer_or_admin());

create policy "Members read chat rooms" on public.chat_rooms for select to authenticated using (
  public.is_organizer_or_admin() or exists (select 1 from public.chat_room_members m where m.room_id = chat_rooms.id and m.user_id = auth.uid())
);
create policy "Members read membership" on public.chat_room_members for select to authenticated using (
  auth.uid() = user_id or public.is_organizer_or_admin() or exists (select 1 from public.chat_room_members m where m.room_id = chat_room_members.room_id and m.user_id = auth.uid())
);
create policy "Members read chat messages" on public.chat_messages for select to authenticated using (
  public.is_organizer_or_admin() or exists (select 1 from public.chat_room_members m where m.room_id = chat_messages.room_id and m.user_id = auth.uid())
);
create policy "Members send chat messages" on public.chat_messages for insert to authenticated with check (
  sender_id = auth.uid() and (
    public.is_organizer_or_admin() or exists (select 1 from public.chat_room_members m where m.room_id = chat_messages.room_id and m.user_id = auth.uid())
  )
);

create policy "Site settings public read" on public.site_settings for select using (true);
create policy "Admins update site settings" on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Authenticated read notifications" on public.notifications for select to authenticated using (true);
create policy "Admins insert notifications" on public.notifications for insert to authenticated with check (public.is_admin());

alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.site_settings;

-- Storage Buckets
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true), ('event-photos', 'event-photos', true) on conflict (id) do nothing;

create policy "Public read avatars" on storage.objects for select using (bucket_id = 'avatars');
create policy "Users upload own avatar" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update own avatar" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Public read event photos" on storage.objects for select using (bucket_id = 'event-photos');
create policy "Staff upload event photos" on storage.objects for insert to authenticated with check (bucket_id = 'event-photos' and public.is_organizer_or_admin());
create policy "Staff delete event photos" on storage.objects for delete to authenticated using (bucket_id = 'event-photos' and public.is_organizer_or_admin());

-- After your first Google sign-in, promote yourself to Super Admin:
-- update public.profiles set role = 'admin' where email = 'you@gmail.com';
