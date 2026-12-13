-- BBlind — Complete Supabase Schema (Auth, Waitlist, Profiles, Private Photos,
-- Matchmaking, Realtime Chat, Reveal, Contacts, Skins/Purchases, Moderation)

create extension if not exists "pgcrypto";

-- 1. WAITLIST WITH REFERRAL SYSTEM
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  position bigserial not null unique,
  referral_code text not null unique,
  referred_by_code text references public.waitlist(referral_code) on delete set null,
  referral_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

create policy "Anyone can join waitlist"
  on public.waitlist for insert
  with check (true);

create policy "Users can view waitlist entry by email or code"
  on public.waitlist for select
  using (true);

create or replace function public.join_waitlist(
  p_email text,
  p_referred_by text default null
)
returns public.waitlist
language plpgsql
security definer
as $$
declare
  v_existing public.waitlist;
  v_code text;
  v_row public.waitlist;
begin
  select * into v_existing from public.waitlist where lower(email) = lower(trim(p_email));
  if found then
    return v_existing;
  end if;

  v_code := 'BB-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));

  insert into public.waitlist (email, referral_code, referred_by_code)
  values (
    lower(trim(p_email)),
    v_code,
    case
      when p_referred_by is not null and exists (
        select 1 from public.waitlist where upper(referral_code) = upper(trim(p_referred_by))
      ) then upper(trim(p_referred_by))
      else null
    end
  )
  returning * into v_row;

  if v_row.referred_by_code is not null then
    update public.waitlist
    set referral_count = referral_count + 1
    where referral_code = v_row.referred_by_code;
  end if;

  return v_row;
end;
$$;

-- 2. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  email text not null,
  bio text not null default '',
  avatar_config jsonb not null default '{}'::jsonb,
  referral_code text not null unique,
  referral_count integer not null default 0,
  is_admin boolean not null default false,
  is_banned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Authenticated users can read non-banned profiles"
  on public.profiles for select
  to authenticated
  using (not is_banned or id = auth.uid());

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- 3. PRIVATE PHOTOS (NEVER VISIBLE BEFORE REVEAL)
create table if not exists public.private_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  order_index smallint not null check (order_index between 0 and 2),
  created_at timestamptz not null default now(),
  unique (user_id, order_index)
);

alter table public.private_photos enable row level security;

-- 4. SKINS, INVENTORY & PURCHASES (RevenueCat + Referral Tiers)
create table if not exists public.skins (
  id text primary key,
  name text not null,
  description text not null,
  category text not null check (category in ('glasses', 'accessory', 'outfit', 'background', 'effect')),
  part_id text not null,
  unlock_type text not null check (unlock_type in ('free', 'iap', 'referral')),
  price_label text,
  revenuecat_product_id text,
  referral_tier integer check (referral_tier in (3, 10, 25)),
  tier_label text
);

alter table public.skins enable row level security;

create policy "Skins catalog is readable by everyone"
  on public.skins for select
  using (true);

create table if not exists public.user_skins (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skin_id text not null references public.skins(id) on delete cascade,
  source text not null check (source in ('free', 'iap', 'referral')),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, skin_id)
);

alter table public.user_skins enable row level security;

create policy "Users can read own unlocked skins"
  on public.user_skins for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can insert own unlocked skins"
  on public.user_skins for insert
  to authenticated
  with check (user_id = auth.uid());

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id text not null,
  skin_id text references public.skins(id) on delete set null,
  room_id uuid,
  platform text not null check (platform in ('ios', 'android', 'web')),
  transaction_id text,
  created_at timestamptz not null default now()
);

alter table public.purchases enable row level security;

create policy "Users read own purchases"
  on public.purchases for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users record own purchases"
  on public.purchases for insert
  to authenticated
  with check (user_id = auth.uid());

-- 5. MODERATION: BLOCKS & REPORTS (Admin Queue)
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

alter table public.blocks enable row level security;

create policy "Users manage own blocks"
  on public.blocks for all
  to authenticated
  using (blocker_id = auth.uid())
  with check (blocker_id = auth.uid());

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid not null references public.profiles(id) on delete cascade,
  room_id uuid,
  reason text not null check (reason in ('harassment', 'spam', 'inappropriate', 'underage', 'other')),
  details text not null default '',
  status text not null default 'pending' check (status in ('pending', 'reviewed', 'dismissed', 'banned')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "Users can create reports"
  on public.reports for insert
  to authenticated
  with check (reporter_id = auth.uid());

create policy "Admins can view and update all reports"
  on public.reports for all
  to authenticated
  using (
    reporter_id = auth.uid()
    or exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

-- 6. MATCHMAKING QUEUE & REALTIME ROOMS
create table if not exists public.matchmaking_queue (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  -- Extensible JSONB column for future filters (age, gender, language); unused in MVP
  filters jsonb not null default '{}'::jsonb,
  joined_at timestamptz not null default now()
);

alter table public.matchmaking_queue enable row level security;

create policy "Users manage own queue entry"
  on public.matchmaking_queue for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'ended', 'contact')),
  reveal_a boolean not null default false,
  reveal_b boolean not null default false,
  reveal_status text not null default 'hidden' check (reveal_status in ('hidden', 'countdown', 'revealed')),
  paid_reveal_a boolean not null default false,
  paid_reveal_b boolean not null default false,
  friend_req_a boolean not null default false,
  friend_req_b boolean not null default false,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

alter table public.rooms enable row level security;

create policy "Participants can read and update their rooms"
  on public.rooms for all
  to authenticated
  using (user_a = auth.uid() or user_b = auth.uid())
  with check (user_a = auth.uid() or user_b = auth.uid());

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  reaction text,
  flagged boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

create policy "Room participants can read messages"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.rooms r
      where r.id = room_id and (r.user_a = auth.uid() or r.user_b = auth.uid())
    )
  );

create policy "Room participants can send messages"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and (r.user_a = auth.uid() or r.user_b = auth.uid())
    )
  );

-- 7. POST-REVEAL CONTACTS
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b)
);

alter table public.contacts enable row level security;

create policy "Participants manage own contacts"
  on public.contacts for all
  to authenticated
  using (user_a = auth.uid() or user_b = auth.uid())
  with check (user_a = auth.uid() or user_b = auth.uid());

-- Private photo visibility policy: only self, revealed room partner, paid single-photo reveal, or mutual contact
create policy "Private photos visible only to owner or after reveal"
  on public.private_photos for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.rooms r
      where (
        (r.user_a = auth.uid() and r.user_b = private_photos.user_id and (r.reveal_status = 'revealed' or (r.paid_reveal_a and private_photos.order_index = 0)))
        or
        (r.user_b = auth.uid() and r.user_a = private_photos.user_id and (r.reveal_status = 'revealed' or (r.paid_reveal_b and private_photos.order_index = 0)))
      )
    )
    or exists (
      select 1 from public.contacts c
      where (c.user_a = auth.uid() and c.user_b = private_photos.user_id)
         or (c.user_b = auth.uid() and c.user_a = private_photos.user_id)
    )
  );

create policy "Users manage own private photos"
  on public.private_photos for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 8. ATOMIC RANDOM MATCHMAKING RPC (Pure random MVP; accepts extensible p_filters)
create or replace function public.join_matchmaking_queue(
  p_filters jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_me uuid := auth.uid();
  v_partner uuid;
  v_room_id uuid;
begin
  if v_me is null then
    raise exception 'Not authenticated';
  end if;

  -- Pick a random waiting user who is not blocked in either direction
  select q.user_id into v_partner
  from public.matchmaking_queue q
  where q.user_id <> v_me
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = v_me and b.blocked_id = q.user_id)
         or (b.blocker_id = q.user_id and b.blocked_id = v_me)
    )
  order by random()
  limit 1
  for update skip locked;

  if v_partner is not null then
    delete from public.matchmaking_queue where user_id in (v_me, v_partner);
    insert into public.rooms (user_a, user_b)
    values (v_partner, v_me)
    returning id into v_room_id;
    return v_room_id;
  end if;

  insert into public.matchmaking_queue (user_id, filters)
  values (v_me, coalesce(p_filters, '{}'::jsonb))
  on conflict (user_id) do update
  set filters = excluded.filters, joined_at = now();

  return null;
end;
$$;

-- 9. ENABLE REALTIME
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.messages;

-- 10. STORAGE BUCKET FOR PRIVATE PHOTOS
insert into storage.buckets (id, name, public)
values ('private-photos', 'private-photos', false)
on conflict (id) do nothing;

-- 11. SEED SKINS CATALOG (IAP + Referral Tier Rewards)
insert into public.skins (id, name, description, category, part_id, unlock_type, price_label, revenuecat_product_id, referral_tier, tier_label)
values
  ('skin_ref_bronze', 'Monocle Encre Bronze', 'Récompense parrainage (3 invitations) — monture gravée à l''encre.', 'glasses', 'monocle_bronze', 'referral', null, null, 3, 'BRONZE'),
  ('skin_ref_silver', 'Trench Nocturne Argent', 'Récompense parrainage (10 invitations) — manteau noir & blanc iconique.', 'outfit', 'trench_silver', 'referral', null, null, 10, 'ARGENT'),
  ('skin_ref_gold', 'Couronne & Visière Or', 'Récompense parrainage (25 invitations) — skin légendaire des fondateurs.', 'accessory', 'crown_gold', 'referral', null, null, 25, 'OR'),
  ('skin_iap_shades', 'Lunettes BBlind Signature', 'Les lunettes "b" couché cultes de BBlind.', 'glasses', 'bblind_shades', 'iap', '1,99 €', 'bblind_skin_shades', null, null),
  ('skin_iap_cateye', 'Cat-Eye Téhéran', 'Monture graphique inspirée bande dessinée.', 'glasses', 'cat_eye', 'iap', '1,99 €', 'bblind_skin_cateye', null, null),
  ('skin_iap_cape', 'Cape Persepolis', 'Silhouette dramatique à l''encre de Chine.', 'outfit', 'cape_gold', 'iap', '2,99 €', 'bblind_skin_cape', null, null),
  ('skin_iap_halo', 'Auréole d''Encre', 'Un halo dessiné à la plume au-dessus de ton avatar.', 'accessory', 'halo_silver', 'iap', '2,99 €', 'bblind_skin_halo', null, null),
  ('skin_iap_eclipse', 'Fond Éclipse Noire', 'Arrière-plan nocturne à fort contraste.', 'background', 'noir_eclipse', 'iap', '1,99 €', 'bblind_skin_eclipse', null, null),
  ('skin_iap_aura', 'Effet Aura d''Encre', 'Particules et éclats d''encre animés autour de ton avatar.', 'effect', 'noir_aura', 'iap', '3,99 €', 'bblind_skin_aura', null, null)
on conflict (id) do nothing;
