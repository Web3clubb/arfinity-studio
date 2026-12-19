-- The /brief funnel now asks for the visitor's Instagram username instead of a first name.
-- Additive: a nullable column; the old name column stays for earlier briefs.
alter table public.funnel_leads add column if not exists instagram text;
alter table public.funnel_leads drop constraint if exists funnel_leads_instagram_check;
alter table public.funnel_leads add constraint funnel_leads_instagram_check
  check (instagram is null or instagram ~ '^[a-z0-9._]{1,30}$');
comment on column public.funnel_leads.instagram is 'Instagram username from the brief, without @ (https://www.instagram.com/<instagram>/).';
