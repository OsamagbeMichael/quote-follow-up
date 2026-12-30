-- One desk is one owner's set of quotes. In the demo, every visitor gets their own.
create table desks (
  id uuid primary key default gen_random_uuid(),
  day int not null default 1 check (day between 1 and 30),
  started_on date not null,
  created_at timestamptz not null default now()
);

create table quotes (
  id int generated always as identity primary key,
  desk_id uuid not null references desks on delete cascade,
  slug text not null,
  name text not null,
  job text not null,
  price int not null check (price > 0),
  lines text[] not null,                 -- the quote itself: the only facts the AI may use
  requested_on date not null,            -- when the customer asked. Six months from here, we stop.
  status text not null default 'open' check (status in ('open', 'talking', 'yes', 'no', 'later', 'stopped')),
  unique (desk_id, slug)
);

create table replies (
  id int generated always as identity primary key,
  quote_id int not null references quotes on delete cascade,
  day int not null,
  body text not null check (length(body) between 1 and 600),
  kind text check (kind in ('yes', 'question', 'price', 'later', 'no', 'stop')),
  sorted_by text check (sorted_by in ('rule', 'ai', 'owner')),
  why text,
  facts int[] not null default '{}',     -- which quote lines the draft used
  draft text,
  warning text,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table sent (
  id int generated always as identity primary key,
  quote_id int not null references quotes on delete cascade,
  day int not null,
  step int check (step between 1 and 3), -- 1, 2 or 3 for a follow-up, empty for an answer
  reply_id int unique references replies on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  unique (quote_id, step)                -- the same follow-up can never go out twice
);

create index on quotes (desk_id);
create index on replies (quote_id);
create index on sent (quote_id);
