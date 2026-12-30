-- Saved AI answers: the same question is only paid for once. The key is a fingerprint (hash) of the question.
create table ai_answers (
  key text primary key,
  answer jsonb not null,
  created_at timestamptz not null default now()
);

-- How many times we asked the AI each day, so a busy day can't run up a bill.
create table ai_days (
  day date primary key,
  calls int not null
);
