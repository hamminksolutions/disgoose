alter table public.ratings
  add column owned_formats text[] not null default '{}',
  add column want_to_own_format text;

update public.ratings
set owned_formats = array[listen_method]
where owned = true;

alter table public.ratings
  add constraint ratings_owned_formats_valid
    check (owned_formats <@ array['vinyl', 'cd', 'other']::text[]),
  add constraint ratings_want_to_own_format_valid
    check (
      want_to_own_format is null
      or (
        want_to_own_format in ('vinyl', 'cd', 'other')
        and not (want_to_own_format = any(owned_formats))
      )
    );
