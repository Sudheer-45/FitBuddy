-- Run once in a dedicated Supabase project.
begin;
create table public.fitbuddy_journals (
 owner uuid primary key references auth.users(id) on delete cascade,
 version uuid not null,
 payload text not null check (octet_length(payload) between 1 and 5000000)
);
alter table public.fitbuddy_journals enable row level security;
revoke all on public.fitbuddy_journals from public, anon, authenticated;
grant select, insert, update(version,payload) on public.fitbuddy_journals to authenticated;
create policy own_journal on public.fitbuddy_journals for all to authenticated
 using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
commit;
