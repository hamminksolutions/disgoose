alter table public.friendships
  add column accepted_at timestamptz;

update public.friendships
set accepted_at = created_at
where status = 'accepted';

create or replace function public.set_friendship_accepted_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'accepted' and (tg_op = 'INSERT' or old.status is distinct from 'accepted') then
    new.accepted_at := now();
  elsif new.status <> 'accepted' then
    new.accepted_at := null;
  end if;
  return new;
end;
$$;

create trigger friendships_set_accepted_at
before insert or update of status on public.friendships
for each row execute function public.set_friendship_accepted_at();

create table public.rating_activity_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.users (id) on delete cascade,
  rating_id uuid references public.ratings (id) on delete set null,
  album_id uuid references public.albums (id) on delete set null,
  album_title text not null,
  album_artist text not null,
  album_cover_url text,
  event_type text not null check (event_type in ('rating_added', 'rating_updated', 'ownership_changed', 'rating_removed')),
  listen_method text not null check (listen_method in ('streaming', 'cd', 'vinyl', 'other')),
  old_score integer,
  new_score integer,
  score_changed boolean not null default false,
  review_changed boolean not null default false,
  owned_added text[] not null default '{}',
  owned_removed text[] not null default '{}',
  rank_snapshot integer,
  artist_rating_number integer,
  revision_number integer,
  occurred_at timestamptz not null default now(),
  constraint rating_activity_owned_added_valid check (owned_added <@ array['vinyl', 'cd', 'other']::text[]),
  constraint rating_activity_owned_removed_valid check (owned_removed <@ array['vinyl', 'cd', 'other']::text[])
);
alter table public.rating_activity_events enable row level security;
revoke all on public.rating_activity_events from anon, authenticated;

create index rating_activity_events_actor_time_idx
  on public.rating_activity_events (actor_id, occurred_at desc, id desc);
create index rating_activity_events_rating_idx
  on public.rating_activity_events (rating_id, occurred_at desc)
  where rating_id is not null;

grant select, insert, update, delete on public.rating_activity_events to service_role;

create or replace function public.capture_rating_activity()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_title text;
  v_artist text;
  v_cover_url text;
  v_score_changed boolean;
  v_review_changed boolean;
  v_owned_added text[];
  v_owned_removed text[];
  v_rank integer;
  v_artist_number integer;
  v_revision integer;
begin
  if tg_op = 'DELETE' then
    if pg_trigger_depth() > 1 then
      return old;
    end if;
    select a.title, a.artist, a.cover_url
      into v_title, v_artist, v_cover_url
      from public.albums a where a.id = old.album_id;

    insert into public.rating_activity_events (
      actor_id, rating_id, album_id, album_title, album_artist, album_cover_url,
      event_type, listen_method, old_score, new_score
    ) values (
      old.user_id, null, old.album_id, coalesce(v_title, 'Unknown album'), coalesce(v_artist, 'Unknown artist'), v_cover_url,
      'rating_removed', old.listen_method, old.score, null
    );
    return old;
  end if;

  select a.title, a.artist, a.cover_url
    into v_title, v_artist, v_cover_url
    from public.albums a where a.id = new.album_id;

  if tg_op = 'INSERT' then
    select 1 + count(*)::integer
      into v_rank
      from public.ratings r
      where r.user_id = new.user_id
        and (r.score > new.score or (r.score = new.score and (r.created_at > new.created_at or (r.created_at = new.created_at and r.id > new.id))));

    select count(*)::integer
      into v_artist_number
      from public.ratings r
      join public.albums a on a.id = r.album_id
      where r.user_id = new.user_id and a.artist = v_artist;

    insert into public.rating_activity_events (
      actor_id, rating_id, album_id, album_title, album_artist, album_cover_url,
      event_type, listen_method, new_score, owned_added, rank_snapshot, artist_rating_number
    ) values (
      new.user_id, new.id, new.album_id, coalesce(v_title, 'Unknown album'), coalesce(v_artist, 'Unknown artist'), v_cover_url,
      'rating_added', new.listen_method, new.score, coalesce(new.owned_formats, '{}'), v_rank, v_artist_number
    );
    return new;
  end if;

  v_score_changed := old.score is distinct from new.score;
  v_review_changed := old.review_text is distinct from new.review_text;
  select coalesce(array_agg(value order by value), '{}') into v_owned_added
    from (select unnest(coalesce(new.owned_formats, '{}')) as value except select unnest(coalesce(old.owned_formats, '{}'))) changes;
  select coalesce(array_agg(value order by value), '{}') into v_owned_removed
    from (select unnest(coalesce(old.owned_formats, '{}')) as value except select unnest(coalesce(new.owned_formats, '{}'))) changes;

  if not v_score_changed and not v_review_changed and cardinality(v_owned_added) = 0 and cardinality(v_owned_removed) = 0 then
    return new;
  end if;

  if v_score_changed or v_review_changed then
    select 1 + count(*)::integer
      into v_rank
      from public.ratings r
      where r.user_id = new.user_id
        and (r.score > new.score or (r.score = new.score and (r.created_at > new.created_at or (r.created_at = new.created_at and r.id > new.id))));

    select count(*)::integer
      into v_revision
      from public.rating_activity_events e
      where e.rating_id = new.id and e.event_type = 'rating_updated';
    v_revision := v_revision + 2;
  end if;

  insert into public.rating_activity_events (
    actor_id, rating_id, album_id, album_title, album_artist, album_cover_url,
    event_type, listen_method, old_score, new_score, score_changed, review_changed,
    owned_added, owned_removed, rank_snapshot, revision_number
  ) values (
    new.user_id, new.id, new.album_id, coalesce(v_title, 'Unknown album'), coalesce(v_artist, 'Unknown artist'), v_cover_url,
    case when v_score_changed or v_review_changed then 'rating_updated' else 'ownership_changed' end,
    new.listen_method, old.score, new.score, v_score_changed, v_review_changed,
    v_owned_added, v_owned_removed, v_rank, v_revision
  );
  return new;
end;
$$;

create trigger ratings_capture_activity_insert
after insert on public.ratings
for each row execute function public.capture_rating_activity();
create trigger ratings_capture_activity_update
after update on public.ratings
for each row execute function public.capture_rating_activity();
create trigger ratings_capture_activity_delete
after delete on public.ratings
for each row execute function public.capture_rating_activity();

create or replace function public.get_friends_activity_feed(
  p_viewer_id uuid,
  p_limit integer default 21,
  p_offset integer default 0
)
returns table (
  id uuid,
  actor_id uuid,
  username text,
  avatar_url text,
  rating_id uuid,
  album_id uuid,
  album_title text,
  album_artist text,
  album_cover_url text,
  event_type text,
  listen_method text,
  old_score integer,
  new_score integer,
  score_changed boolean,
  review_changed boolean,
  review_text text,
  owned_added text[],
  owned_removed text[],
  rank_snapshot integer,
  artist_rating_number integer,
  revision_number integer,
  occurred_at timestamptz
)
language sql
stable
set search_path = public
as $$
  select
    e.id,
    e.actor_id,
    u.username,
    u.avatar_url,
    e.rating_id,
    e.album_id,
    e.album_title,
    e.album_artist,
    e.album_cover_url,
    e.event_type,
    e.listen_method,
    e.old_score,
    e.new_score,
    e.score_changed,
    e.review_changed,
    case when e.event_type in ('rating_added', 'rating_updated') then r.review_text else null end,
    e.owned_added,
    e.owned_removed,
    e.rank_snapshot,
    e.artist_rating_number,
    e.revision_number,
    e.occurred_at
  from public.rating_activity_events e
  join public.users u on u.id = e.actor_id
  left join public.ratings r on r.id = e.rating_id
  where e.actor_id <> p_viewer_id
    and exists (
      select 1
      from public.friendships f
      where f.status = 'accepted'
        and f.accepted_at is not null
        and e.occurred_at >= f.accepted_at
        and ((f.requester_id = p_viewer_id and f.addressee_id = e.actor_id)
          or (f.addressee_id = p_viewer_id and f.requester_id = e.actor_id))
    )
  order by e.occurred_at desc, e.id desc
  limit greatest(1, least(coalesce(p_limit, 21), 101))
  offset greatest(0, coalesce(p_offset, 0));
$$;

revoke all on function public.get_friends_activity_feed(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.get_friends_activity_feed(uuid, integer, integer) to service_role;
