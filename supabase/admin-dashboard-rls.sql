-- Run in Supabase SQL Editor to enable administrator product moderation.
-- Assumes public.is_admin() already exists from the admin setup script.

drop policy if exists "admin manages products" on public.products;
create policy "admin manages products"
on public.products for all to authenticated
using (public.is_admin()) with check (public.is_admin());

grant select, update on public.products to authenticated;
grant select, update on public.seller_profiles to authenticated;
