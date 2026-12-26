-- A shared daily budget for live checks, so that a public link cannot use up
-- the project's Sarvam credits. Serverless instances do not share memory, so
-- the count has to live in one place. No personal data is stored.

create schema if not exists private;

create table private.daily_spend (
  day date primary key,
  units integer not null default 0 check (units >= 0)
);

-- Holds the SHA-256 of the token the server must present. See README.
create table private.budget_token (
  id boolean primary key default true check (id),
  hash bytea not null
);

alter table private.daily_spend enable row level security;
alter table private.budget_token enable row level security;

-- Adds to today's count if it still fits, in one atomic statement.
-- Returns whether the spend was allowed.
create function public.spend_budget(token text, cost integer, daily_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  today constant date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not exists (
    select 1 from private.budget_token as expected
    where expected.hash = sha256(convert_to(token, 'UTF8'))
  ) then
    raise exception 'invalid token' using errcode = '28000';
  end if;

  if cost is null or daily_limit is null or cost < 1 or cost > daily_limit then
    return false;
  end if;

  insert into private.daily_spend as spend (day, units)
  values (today, cost)
  on conflict (day) do update
    set units = spend.units + excluded.units
    where spend.units + excluded.units <= daily_limit;

  return found;
end;
$$;

revoke all on function public.spend_budget(text, integer, integer) from public, authenticated;
grant execute on function public.spend_budget(text, integer, integer) to anon;
