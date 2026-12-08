-- ARFINITY Studio: funnel_leads (the /brief 3D funnel: intro → quiz → WhatsApp)
-- Additive: does not touch brand_leads. Same security model as brand_leads:
-- RLS on, no policies, no anon/authenticated grants. Only the Vercel function
-- (service role, server-side) writes here. Review rows in Supabase → Table Editor.

create table if not exists public.funnel_leads (
  id                   uuid primary key default gen_random_uuid(),
  created_at           timestamptz not null default now(),
  visitor_id           text check (visitor_id is null or char_length(visitor_id) <= 64),

  name                 text check (name is null or char_length(name) <= 60),
  brand                text check (brand is null or char_length(brand) <= 80),  -- business name or @instagram (optional)
  business             text check (business is null or business in ('local','ecom','creator','b2b','other')),
  needs                text[] not null default '{}',
  goal                 text check (goal is null or goal in ('leads','sales','audience','authority')),
  volume               text check (volume is null or volume in ('starter','steady','scale','unsure')),
  recommended_package  text check (recommended_package is null or recommended_package in ('ignite','orbit','infinity')),

  -- set when the visitor taps "Order on WhatsApp"
  chosen_package       text check (chosen_package is null or chosen_package in ('ignite','orbit','infinity')),
  whatsapp_clicked_at  timestamptz,

  -- which ad brought them (first touch)
  utm_source           text,
  utm_medium           text,
  utm_campaign         text,
  utm_content          text,
  utm_term             text,
  fbclid               text,
  page                 text,

  status               text not null default 'new' check (status in ('new','chatting','quoted','won','lost')),
  notes                text,

  notified_at          timestamptz,
  notification_error   text
);

create index if not exists funnel_leads_created_at_idx on public.funnel_leads (created_at desc);
create index if not exists funnel_leads_clicked_idx on public.funnel_leads (whatsapp_clicked_at desc) where whatsapp_clicked_at is not null;

alter table public.funnel_leads enable row level security;
revoke all on public.funnel_leads from anon, authenticated;

comment on table public.funnel_leads is 'Briefs from the /brief funnel. whatsapp_clicked_at set = they opened WhatsApp to order.';

-- Small key/value store for server-side settings (e.g. the paired Telegram chat id).
create table if not exists public.funnel_settings (
  key         text primary key check (char_length(key) <= 64),
  value       text not null check (char_length(value) <= 200),
  updated_at  timestamptz not null default now()
);
alter table public.funnel_settings enable row level security;
revoke all on public.funnel_settings from anon, authenticated;
