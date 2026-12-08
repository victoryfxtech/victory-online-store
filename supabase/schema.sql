-- Victory Online Store: secure admin role setup and admin RLS policies.
-- Replace the email below with the email address you use to sign in.
-- Run this once in Supabase SQL Editor after the user has registered.

-- Admin authorization reads the trusted app_metadata claim from the signed-in JWT.
-- Ordinary users cannot change app_metadata through the public client.
create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- Allow admins to review and update seller applications and profile roles.
drop policy if exists "admin manages seller applications" on public.seller_profiles;
create policy "admin manages seller applications"
on public.seller_profiles for all to authenticated
using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manages profiles" on public.profiles;
create policy "admin manages profiles"
on public.profiles for update to authenticated
using (public.is_admin()) with check (public.is_admin());

-- Allow admins to update order fulfilment/status while retaining buyer-only writes otherwise.
drop policy if exists "admin updates orders" on public.orders;
create policy "admin updates orders"
on public.orders for update to authenticated
using (public.is_admin()) with check (public.is_admin());

-- Assign the administrator claim to an existing registered account.
-- CHANGE the email value before running this statement.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where lower(email) = lower('victoryobadiah741@gmail.com');

-- Keep the public profile role in sync for display purposes. Authorization uses app_metadata.
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('victoryobadiah741@gmail.com');

-- Confirm that exactly one account was targeted and inspect its role metadata.
select id, email, raw_app_meta_data ->> 'role' as assigned_role
from auth.users
where lower(email) = lower('victoryobadiah741@gmail.com');

grant update on public.orders to authenticated;

-- Admin listing moderation. The admin dashboard reads and updates these known product fields.
drop policy if exists "admin manages products" on public.products;
create policy "admin manages products"
on public.products for all to authenticated
using (public.is_admin()) with check (public.is_admin());

grant select, update on public.products to authenticated;
grant select, update on public.seller_profiles to authenticated;
