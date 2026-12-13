-- BBlind v2 — server-authoritative schema
-- Clients can only read what RLS allows and mutate state through the RPCs below.

create extension if not exists pgcrypto;

-- ─── Reset v1 ────────────────────────────────────────────────────────────────
drop function if exists public.join_waitlist(text, text);
drop function if exists public.join_matchmaking_queue(jsonb);
drop table if exists public.messages, public.contacts, public.rooms, public.matchmaking_queue,
  public.reports, public.blocks, public.purchases, public.user_skins, public.skins,
  public.private_photos, public.profiles, public.waitlist cascade;
do $$ begin
  delete from storage.objects where bucket_id = 'private-photos';
  delete from storage.buckets where id = 'private-photos';
exception when others then null;
end $$;

-- ─── Profiles ────────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null default ('anon' || substr(md5(random()::text), 1, 5))
    check (char_length(btrim(username)) between 2 and 20),
  bio text not null default '' check (char_length(bio) <= 160),
  avatar jsonb not null default '{}'::jsonb check (jsonb_typeof(avatar) = 'object'),
  role text not null default 'user' check (role in ('user', 'admin')),
  is_banned boolean not null default false,
  age_confirmed_at timestamptz,
  terms_accepted_at timestamptz,
  reveal_credits integer not null default 0 check (reveal_credits >= 0),
  referral_code text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)),
  referred_by uuid references public.profiles(id) on delete set null,
  referral_count integer not null default 0,
  created_at timestamptz not null default now()
);

create view public.public_profiles as
  select id, username, bio, avatar from public.profiles where not is_banned;

-- ─── Skins ───────────────────────────────────────────────────────────────────
create table public.skins (
  id text primary key,
  part text not null,
  value text not null,
  name text not null,
  unlock text not null check (unlock in ('free', 'iap', 'referral')),
  product_id text unique,
  referral_tier integer check (referral_tier in (3, 10, 25)),
  sort integer not null default 0,
  unique (part, value)
);

create table public.user_skins (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skin_id text not null references public.skins(id) on delete cascade,
  source text not null check (source in ('iap', 'referral', 'gift')),
  created_at timestamptz not null default now(),
  primary key (user_id, skin_id)
);

create table public.purchases (
  transaction_id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id text not null,
  store text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ─── Matchmaking, rooms, contacts, messages ──────────────────────────────────
create table public.match_queue (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  filters jsonb not null default '{}'::jsonb,
  joined_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'ended')),
  reveal_a boolean not null default false,
  reveal_b boolean not null default false,
  revealed_at timestamptz,
  contact_a boolean not null default false,
  contact_b boolean not null default false,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  check (user_a <> user_b)
);
create index rooms_user_a_idx on public.rooms (user_a, status);
create index rooms_user_b_idx on public.rooms (user_b, status);

create table public.contacts (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null default 'text' check (kind in ('text', 'reaction')),
  body text not null check (char_length(body) between 1 and 1000),
  flagged boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_room_idx on public.messages (room_id, created_at);
create index messages_sender_idx on public.messages (sender_id, created_at);

-- ─── Photos & reveal unlocks ─────────────────────────────────────────────────
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  position smallint not null check (position between 0 and 2),
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  unique (user_id, position)
);

create table public.photo_unlocks (
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  room_id uuid references public.rooms(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (viewer_id, owner_id)
);

-- ─── Moderation ──────────────────────────────────────────────────────────────
create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reported_id uuid not null references public.profiles(id) on delete cascade,
  room_id uuid references public.rooms(id) on delete set null,
  reason text not null check (reason in ('harassment', 'sexual', 'hate', 'spam', 'underage', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'dismissed', 'actioned')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id) on delete set null,
  check (reporter_id <> reported_id)
);

create table public.banned_words (word text primary key);

-- ─── Helpers (security definer, fixed search_path) ───────────────────────────
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and not is_banned);
$$;

create or replace function public.is_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

create or replace function public.is_room_member(p_room uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.rooms where id = p_room and auth.uid() in (user_a, user_b)
  );
$$;

create or replace function public.can_post(p_room uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.rooms r
    join public.profiles me on me.id = auth.uid()
    where r.id = p_room
      and auth.uid() in (r.user_a, r.user_b)
      and not me.is_banned
      and not public.is_blocked(r.user_a, r.user_b)
      and (r.status = 'active' or exists (select 1 from public.contacts c where c.room_id = r.id))
  );
$$;

create or replace function public.can_view_photo(p_owner uuid, p_position integer)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_owner = auth.uid()
    or (
      not public.is_blocked(auth.uid(), p_owner)
      and (
        exists (
          select 1 from public.rooms r
          where r.revealed_at is not null and r.revealed_at <= now()
            and ((r.user_a = auth.uid() and r.user_b = p_owner) or (r.user_b = auth.uid() and r.user_a = p_owner))
        )
        or (p_position = 0 and exists (
          select 1 from public.photo_unlocks u where u.viewer_id = auth.uid() and u.owner_id = p_owner
        ))
        or exists (
          select 1 from public.contacts c
          where (c.user_a = auth.uid() and c.user_b = p_owner) or (c.user_b = auth.uid() and c.user_a = p_owner)
        )
      )
    );
$$;

create or replace function public.can_view_storage_object(p_path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.photos p
    where p.storage_path = p_path and public.can_view_photo(p.user_id, p.position)
  );
$$;

-- ─── Triggers ────────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.enforce_avatar_ownership()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_skin text;
begin
  if new.avatar is distinct from old.avatar then
    select s.id into v_skin
    from public.skins s
    where s.unlock <> 'free'
      and new.avatar ->> s.part = s.value
      and not exists (select 1 from public.user_skins us where us.user_id = new.id and us.skin_id = s.id)
    limit 1;
    if v_skin is not null then
      raise exception 'skin_not_owned:%', v_skin using errcode = 'P0001';
    end if;
  end if;
  new.username := btrim(new.username);
  return new;
end;
$$;
create trigger profiles_enforce_avatar
  before update on public.profiles
  for each row execute function public.enforce_avatar_ownership();

create or replace function public.moderate_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  w record;
  v_body text := btrim(new.body);
begin
  if (select count(*) from public.messages
      where sender_id = new.sender_id and created_at > now() - interval '10 seconds') >= 8 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  if new.kind = 'reaction' then
    if v_body not in ('happy', 'laugh', 'love', 'shock', 'wink') then
      raise exception 'invalid_reaction' using errcode = 'P0001';
    end if;
  else
    for w in select word from public.banned_words loop
      if v_body ~* ('\m' || w.word || '\M') then
        v_body := regexp_replace(v_body, '\m' || w.word || '\M', '•••', 'gi');
        new.flagged := true;
      end if;
    end loop;
  end if;

  if char_length(v_body) = 0 then
    raise exception 'empty_message' using errcode = 'P0001';
  end if;
  new.body := v_body;
  new.created_at := now();
  return new;
end;
$$;
create trigger messages_moderate
  before insert on public.messages
  for each row execute function public.moderate_message();

create or replace function public.end_rooms_on_block()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.rooms set status = 'ended', ended_at = now()
  where status = 'active'
    and ((user_a = new.blocker_id and user_b = new.blocked_id) or (user_a = new.blocked_id and user_b = new.blocker_id));
  delete from public.contacts
  where (user_a = new.blocker_id and user_b = new.blocked_id) or (user_a = new.blocked_id and user_b = new.blocker_id);
  return new;
end;
$$;
create trigger blocks_end_rooms
  after insert on public.blocks
  for each row execute function public.end_rooms_on_block();

-- ─── RPCs: onboarding ────────────────────────────────────────────────────────
create or replace function public.accept_terms(p_is_adult boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  if not coalesce(p_is_adult, false) then raise exception 'must_be_adult' using errcode = 'P0001'; end if;
  update public.profiles
  set age_confirmed_at = coalesce(age_confirmed_at, now()),
      terms_accepted_at = coalesce(terms_accepted_at, now())
  where id = auth.uid();
end;
$$;

-- ─── RPCs: matchmaking ───────────────────────────────────────────────────────
create or replace function public.find_match(p_filters jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_profile public.profiles;
  v_room uuid;
  v_partner uuid;
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  select * into v_profile from public.profiles where id = v_me;
  if v_profile.is_banned then raise exception 'banned' using errcode = 'P0001'; end if;
  if v_profile.age_confirmed_at is null or v_profile.terms_accepted_at is null then
    raise exception 'onboarding_required' using errcode = 'P0001';
  end if;

  -- Serialize with anyone who is currently pairing with me.
  perform 1 from public.match_queue where user_id = v_me for update;

  select id into v_room from public.rooms
  where status = 'active' and v_me in (user_a, user_b)
  order by created_at desc limit 1;
  if v_room is not null then
    delete from public.match_queue where user_id = v_me;
    return v_room;
  end if;

  delete from public.match_queue where joined_at < now() - interval '45 seconds' and user_id <> v_me;

  select q.user_id into v_partner
  from public.match_queue q
  join public.profiles p on p.id = q.user_id
  where q.user_id <> v_me
    and not p.is_banned
    and not public.is_blocked(v_me, q.user_id)
    and not exists (
      select 1 from public.rooms r
      where r.created_at > now() - interval '5 minutes'
        and ((r.user_a = v_me and r.user_b = q.user_id) or (r.user_b = v_me and r.user_a = q.user_id))
    )
  order by random()
  limit 1
  for update of q skip locked;

  if v_partner is not null then
    delete from public.match_queue where user_id in (v_me, v_partner);
    insert into public.rooms (user_a, user_b) values (v_partner, v_me) returning id into v_room;
    return v_room;
  end if;

  insert into public.match_queue (user_id, filters)
  values (v_me, coalesce(p_filters, '{}'::jsonb))
  on conflict (user_id) do update set filters = excluded.filters, joined_at = now();
  return null;
end;
$$;

create or replace function public.leave_queue()
returns void language sql security definer set search_path = '' as $$
  delete from public.match_queue where user_id = auth.uid();
$$;

create or replace function public.end_room(p_room uuid)
returns void language sql security definer set search_path = '' as $$
  update public.rooms set status = 'ended', ended_at = now()
  where id = p_room and status = 'active' and auth.uid() in (user_a, user_b);
$$;

-- ─── RPCs: reveal & contacts ─────────────────────────────────────────────────
create or replace function public.request_reveal(p_room uuid)
returns public.rooms language plpgsql security definer set search_path = '' as $$
declare
  v_room public.rooms;
begin
  select * into v_room from public.rooms where id = p_room for update;
  if v_room.id is null or auth.uid() not in (v_room.user_a, v_room.user_b) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;
  if v_room.status <> 'active' then raise exception 'room_ended' using errcode = 'P0001'; end if;
  if v_room.revealed_at is not null then return v_room; end if;

  if auth.uid() = v_room.user_a then v_room.reveal_a := true; else v_room.reveal_b := true; end if;
  if v_room.reveal_a and v_room.reveal_b then
    v_room.revealed_at := now() + interval '3 seconds';
  end if;

  update public.rooms
  set reveal_a = v_room.reveal_a, reveal_b = v_room.reveal_b, revealed_at = v_room.revealed_at
  where id = p_room
  returning * into v_room;
  return v_room;
end;
$$;

create or replace function public.request_contact(p_room uuid)
returns public.rooms language plpgsql security definer set search_path = '' as $$
declare
  v_room public.rooms;
begin
  select * into v_room from public.rooms where id = p_room for update;
  if v_room.id is null or auth.uid() not in (v_room.user_a, v_room.user_b) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;
  if v_room.revealed_at is null or v_room.revealed_at > now() then
    raise exception 'not_revealed' using errcode = 'P0001';
  end if;
  if public.is_blocked(v_room.user_a, v_room.user_b) then raise exception 'blocked' using errcode = 'P0001'; end if;

  update public.rooms
  set contact_a = contact_a or auth.uid() = user_a,
      contact_b = contact_b or auth.uid() = user_b
  where id = p_room
  returning * into v_room;

  if v_room.contact_a and v_room.contact_b then
    insert into public.contacts (room_id, user_a, user_b)
    values (v_room.id, v_room.user_a, v_room.user_b)
    on conflict (room_id) do nothing;
  end if;
  return v_room;
end;
$$;

create or replace function public.remove_contact(p_room uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.contacts where room_id = p_room and auth.uid() in (user_a, user_b);
$$;

create or replace function public.use_reveal_credit(p_room uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_room public.rooms;
  v_owner uuid;
begin
  select * into v_room from public.rooms where id = p_room;
  if v_room.id is null or auth.uid() not in (v_room.user_a, v_room.user_b) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;
  v_owner := case when auth.uid() = v_room.user_a then v_room.user_b else v_room.user_a end;
  if exists (select 1 from public.photo_unlocks where viewer_id = auth.uid() and owner_id = v_owner) then
    return;
  end if;
  update public.profiles set reveal_credits = reveal_credits - 1
  where id = auth.uid() and reveal_credits > 0;
  if not found then raise exception 'no_credits' using errcode = 'P0001'; end if;
  insert into public.photo_unlocks (viewer_id, owner_id, room_id) values (auth.uid(), v_owner, p_room);
end;
$$;

create or replace function public.get_visible_photos(p_owner uuid)
returns table (photo_position smallint, storage_path text)
language sql stable security definer set search_path = '' as $$
  select p.position, p.storage_path from public.photos p
  where p.user_id = p_owner and public.can_view_photo(p.user_id, p.position)
  order by p.position;
$$;

-- ─── RPCs: referrals ─────────────────────────────────────────────────────────
create or replace function public.redeem_referral(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me public.profiles;
  v_referrer public.profiles;
begin
  select * into v_me from public.profiles where id = auth.uid() for update;
  if v_me.id is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  if coalesce((select is_anonymous from auth.users where id = auth.uid()), true) then
    raise exception 'account_required' using errcode = 'P0001';
  end if;
  if v_me.referred_by is not null then raise exception 'already_referred' using errcode = 'P0001'; end if;
  if v_me.created_at < now() - interval '7 days' then raise exception 'too_late' using errcode = 'P0001'; end if;

  select * into v_referrer from public.profiles where referral_code = upper(btrim(p_code)) for update;
  if v_referrer.id is null or v_referrer.id = v_me.id then
    raise exception 'invalid_code' using errcode = 'P0001';
  end if;

  update public.profiles set referred_by = v_referrer.id where id = v_me.id;
  update public.profiles set referral_count = referral_count + 1 where id = v_referrer.id
  returning * into v_referrer;

  insert into public.user_skins (user_id, skin_id, source)
  select v_referrer.id, s.id, 'referral' from public.skins s
  where s.unlock = 'referral' and s.referral_tier <= v_referrer.referral_count
  on conflict do nothing;
end;
$$;

-- ─── RPCs: service role (RevenueCat webhook) ─────────────────────────────────
create or replace function public.record_purchase(
  p_transaction_id text, p_user uuid, p_product_id text, p_store text, p_payload jsonb
)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_skin text;
begin
  insert into public.purchases (transaction_id, user_id, product_id, store, payload)
  values (p_transaction_id, p_user, p_product_id, p_store, coalesce(p_payload, '{}'::jsonb))
  on conflict (transaction_id) do nothing;
  if not found then return 'duplicate'; end if;

  if p_product_id = 'bblind_reveal_1' then
    update public.profiles set reveal_credits = reveal_credits + 1 where id = p_user;
    return 'reveal_credit';
  end if;

  select id into v_skin from public.skins where product_id = p_product_id;
  if v_skin is null then return 'unknown_product'; end if;
  insert into public.user_skins (user_id, skin_id, source) values (p_user, v_skin, 'iap')
  on conflict do nothing;
  return 'skin';
end;
$$;

-- ─── RPCs: admin ─────────────────────────────────────────────────────────────
create or replace function public.admin_list_reports()
returns table (
  id uuid, reason text, details text, status text, created_at timestamptz,
  reporter_id uuid, reporter_name text, reported_id uuid, reported_name text,
  reported_banned boolean, room_id uuid, recent_messages jsonb
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = 'P0001'; end if;
  return query
  select r.id, r.reason, r.details, r.status, r.created_at,
         r.reporter_id, rp.username, r.reported_id, dp.username, dp.is_banned, r.room_id,
         coalesce((
           select jsonb_agg(jsonb_build_object('sender_id', m.sender_id, 'body', m.body, 'flagged', m.flagged, 'created_at', m.created_at) order by m.created_at)
           from (select * from public.messages mm where mm.room_id = r.room_id order by mm.created_at desc limit 30) m
         ), '[]'::jsonb)
  from public.reports r
  join public.profiles rp on rp.id = r.reporter_id
  join public.profiles dp on dp.id = r.reported_id
  order by (r.status = 'open') desc, r.created_at desc
  limit 200;
end;
$$;

create or replace function public.admin_resolve_report(p_report uuid, p_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_reported uuid;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = 'P0001'; end if;
  if p_action not in ('dismiss', 'ban') then raise exception 'invalid_action' using errcode = 'P0001'; end if;
  update public.reports
  set status = case when p_action = 'ban' then 'actioned' else 'dismissed' end,
      resolved_at = now(), resolved_by = auth.uid()
  where id = p_report
  returning reported_id into v_reported;
  if v_reported is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_action = 'ban' then
    update public.profiles set is_banned = true where id = v_reported;
    update public.rooms set status = 'ended', ended_at = now()
    where status = 'active' and v_reported in (user_a, user_b);
    delete from public.match_queue where user_id = v_reported;
  end if;
end;
$$;

-- ─── Privileges & RLS ────────────────────────────────────────────────────────
revoke all on public.profiles, public.skins, public.user_skins, public.purchases, public.match_queue,
  public.rooms, public.contacts, public.messages, public.photos, public.photo_unlocks,
  public.blocks, public.reports, public.banned_words, public.public_profiles
  from anon, authenticated;

alter table public.profiles enable row level security;
alter table public.skins enable row level security;
alter table public.user_skins enable row level security;
alter table public.purchases enable row level security;
alter table public.match_queue enable row level security;
alter table public.rooms enable row level security;
alter table public.contacts enable row level security;
alter table public.messages enable row level security;
alter table public.photos enable row level security;
alter table public.photo_unlocks enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.banned_words enable row level security;

grant select on public.profiles to authenticated;
grant update (username, bio, avatar) on public.profiles to authenticated;
create policy profiles_select_self on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

grant select on public.public_profiles to authenticated;

grant select on public.skins to anon, authenticated;
create policy skins_read on public.skins for select to anon, authenticated using (true);

grant select on public.user_skins to authenticated;
create policy user_skins_self on public.user_skins for select to authenticated using (user_id = auth.uid());

grant select on public.purchases to authenticated;
create policy purchases_self on public.purchases for select to authenticated using (user_id = auth.uid());

grant select on public.match_queue to authenticated;
create policy queue_self on public.match_queue for select to authenticated using (user_id = auth.uid());

grant select on public.rooms to authenticated;
create policy rooms_members on public.rooms for select to authenticated using (auth.uid() in (user_a, user_b));

grant select on public.contacts to authenticated;
create policy contacts_members on public.contacts for select to authenticated using (auth.uid() in (user_a, user_b));

grant select on public.messages to authenticated;
grant insert (room_id, kind, body) on public.messages to authenticated;
create policy messages_read on public.messages for select to authenticated using (public.is_room_member(room_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.can_post(room_id));

grant select, delete on public.photos to authenticated;
grant insert (position, storage_path) on public.photos to authenticated;
create policy photos_select_self on public.photos for select to authenticated using (user_id = auth.uid());
create policy photos_insert_self on public.photos for insert to authenticated
  with check (user_id = auth.uid() and storage_path like auth.uid()::text || '/%');
create policy photos_delete_self on public.photos for delete to authenticated using (user_id = auth.uid());

grant select on public.photo_unlocks to authenticated;
create policy unlocks_self on public.photo_unlocks for select to authenticated using (viewer_id = auth.uid());

grant select, delete on public.blocks to authenticated;
grant insert (blocked_id) on public.blocks to authenticated;
create policy blocks_select on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy blocks_insert on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy blocks_delete on public.blocks for delete to authenticated using (blocker_id = auth.uid());

grant select on public.reports to authenticated;
grant insert (reported_id, room_id, reason, details) on public.reports to authenticated;
create policy reports_select_self on public.reports for select to authenticated using (reporter_id = auth.uid());
create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and (room_id is null or public.is_room_member(room_id)));

-- Functions: nothing callable by anon; service-only functions hidden from clients.
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.accept_terms(boolean), public.find_match(jsonb), public.leave_queue(), public.end_room(uuid),
  public.request_reveal(uuid), public.request_contact(uuid), public.remove_contact(uuid),
  public.use_reveal_credit(uuid), public.get_visible_photos(uuid), public.redeem_referral(text),
  public.admin_list_reports(), public.admin_resolve_report(uuid, text),
  public.is_admin(), public.is_blocked(uuid, uuid), public.is_room_member(uuid), public.can_post(uuid),
  public.can_view_photo(uuid, integer), public.can_view_storage_object(text)
  to authenticated;
revoke execute on function public.record_purchase(text, uuid, text, text, jsonb) from authenticated;
grant execute on function public.record_purchase(text, uuid, text, text, jsonb) to service_role;

-- ─── Storage ─────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy photos_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_read on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (
    (storage.foldername(name))[1] = auth.uid()::text or public.can_view_storage_object(name)
  ));

-- ─── Realtime ────────────────────────────────────────────────────────────────
alter publication supabase_realtime add table public.rooms, public.messages, public.contacts;

-- ─── Seed: skins catalog ─────────────────────────────────────────────────────
insert into public.skins (id, part, value, name, unlock, product_id, referral_tier, sort) values
  ('eyewear_visor',      'eyewear',   'visor',      'Visière néon',       'iap',      'bblind_skin_visor',      null, 10),
  ('headwear_headphones','headwear',  'headphones', 'Casque studio',      'iap',      'bblind_skin_headphones', null, 20),
  ('headwear_halo',      'headwear',  'halo',       'Auréole',            'iap',      'bblind_skin_halo',       null, 30),
  ('top_jacket',         'top',       'jacket',     'Veste bomber',       'iap',      'bblind_skin_jacket',     null, 40),
  ('haircolor_pink',     'hairColor', 'pink',       'Cheveux bubblegum',  'iap',      'bblind_skin_hair_pink',  null, 50),
  ('haircolor_blue',     'hairColor', 'blue',       'Cheveux électrique', 'iap',      'bblind_skin_hair_blue',  null, 60),
  ('eyewear_heart',      'eyewear',   'heart',      'Lunettes cœur',      'referral', null,                     3,    70),
  ('top_varsity',        'top',       'varsity',    'Teddy BBlind',       'referral', null,                     10,   80),
  ('headwear_crown',     'headwear',  'crown',      'Couronne fondateur', 'referral', null,                     25,   90);

-- ─── Seed: banned words (FR/EN, extend from the admin side) ──────────────────
insert into public.banned_words (word) values
  ('connard'), ('connasse'), ('salope'), ('pute'), ('encul[eé]+'), ('nique ta m[eè]re'), ('fdp'),
  ('p[eé]d[eé]'), ('n[eè]gre'), ('bougnoule'), ('youpin'), ('sale arabe'), ('sale noir'),
  ('fuck you'), ('bitch'), ('whore'), ('slut'), ('faggot'), ('nigg[ae]r?'), ('retard'),
  ('kys'), ('kill yourself'), ('suicide toi'), ('cr[eè]ve');
