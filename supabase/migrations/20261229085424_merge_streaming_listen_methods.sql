alter table public.ratings
  drop constraint ratings_listen_method_check;

update public.ratings
set listen_method = 'streaming'
where listen_method in ('spotify', 'streaming_other');

alter table public.ratings
  add constraint ratings_listen_method_check
  check (listen_method in ('streaming', 'cd', 'vinyl', 'other'));
