-- Which language version of the funnel the lead used (/brief/en, /brief/tr, /brief/fa), so replies match it.
alter table public.funnel_leads add column if not exists lang text;
alter table public.funnel_leads drop constraint if exists funnel_leads_lang_check;
alter table public.funnel_leads add constraint funnel_leads_lang_check check (lang is null or lang in ('en', 'tr', 'fa'));
create index if not exists funnel_leads_lang_idx on public.funnel_leads (lang);
