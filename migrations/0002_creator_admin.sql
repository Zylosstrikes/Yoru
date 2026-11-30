create table if not exists creator_admin (
  id text primary key,
  user_id text not null,
  claimed_at timestamptz not null default now()
);
