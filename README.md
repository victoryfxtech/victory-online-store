# Victory Online Store

A Nigeria-focused multi-vendor marketplace starter built with Next.js, Supabase and Paystack.

## Included
- Marketplace homepage and public product catalogue (approved listings only).
- Supabase email/password authentication.
- Seller application workflow with application status.
- Approved sellers can upload product images to the `product-images` bucket and submit product details.
- Seller product dashboard displays pending, approved and rejected listing statuses.
- New seller products are always submitted as `pending`; seller UI cannot publish them directly.
- Orders, order items, pickup stations, delivery/pickup fulfilment, payment and commission schema.
- Paystack server-side initialization and transaction verification routes.
- NGN pricing and Nigeria state/city/address fields.

## Supabase setup already used for this project
The project is configured with the supplied Supabase project URL and publishable key in `.env.local`. Keep `.env.local` private and out of Git.

The database schema is in `supabase/schema.sql`. The `product-images` bucket must be public for public product image display; upload policies restrict authenticated uploads to a folder named with the uploader's user UUID.

## Run locally
1. Use Node.js 20.9+.
2. Install dependencies with `npm install`.
3. Ensure `.env.local` has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or publishable key) set.
4. Run `npm run dev` and open `http://localhost:3000`.

## Supabase authentication URL configuration
In Supabase Dashboard → Authentication → URL Configuration:
- Set **Site URL** to your deployed website origin, for example `https://victory-online-store.vercel.app`.
- Add `https://victory-online-store.vercel.app/auth/callback` to **Redirect URLs**.
- Also add `http://localhost:3000/auth/callback` for local development.
- In the signup confirmation email template, use the Supabase confirmation URL variable (normally `{{ .ConfirmationURL }}`) so the confirmation code is returned to the application's `/auth/callback` route.

The app now exchanges the confirmation code for a session at `/auth/callback` and safely returns the user to the requested internal page. Set `NEXT_PUBLIC_SUPABASE_URL` and either `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel. Never place the service-role key or Paystack secret in a `NEXT_PUBLIC_` variable.

## Seller workflow
1. A person creates an account at `/login`.
2. They submit business details at `/seller`.
3. An administrator reviews the seller application in Supabase and changes `seller_profiles.status` to `approved` only after checks.
4. Once approved, the seller opens `/seller/products`, uploads product images and submits listings.
5. New listings are stored as `pending`; an administrator must approve each listing before it appears in the public catalogue.

## Approve a seller safely
Find the seller row in Supabase Table Editor and change its `status` from `pending` to `approved` only after verifying the seller. Or use SQL with the exact seller row:
```sql
update public.seller_profiles
set status = 'approved'
where id = 'SELLER_PROFILE_UUID'
  and status = 'pending';
```

## Approve a product safely
Review the listing and image first, then update its status from `pending` to `approved` as a trusted administrator:
```sql
update public.products
set status = 'approved', admin_note = null, updated_at = now()
where id = 'PRODUCT_UUID'
  and status = 'pending';
```
To reject a listing, set `status = 'rejected'` and add a concise `admin_note`. Do not let sellers assign their own approval status.

## Create the first administrator
New users are buyers by default. Do not let users choose their own admin role. After registering your own account, use the Supabase SQL Editor as the project owner to promote that exact account:
```sql
update public.profiles
set role = 'admin'
where id = 'YOUR_AUTH_USER_UUID';
```

## Payments and commission
- Configure Paystack in test mode first, then complete Paystack business verification before switching to live keys.
- The SQL settings row starts with a 10% marketplace commission.
- Keep Paystack secret and Supabase service-role key server-side only.
- Do not release seller funds or mark an order fulfilled solely from a browser redirect. Add webhook signature validation and reconciliation before production payouts.

## Production checklist
- Complete cart, checkout and order-management UI.
- Build an admin dashboard for seller and product moderation.
- Add webhook endpoint with `x-paystack-signature` HMAC validation and idempotent event handling.
- Configure email verification, password reset, rate limits, backups and monitoring.
- Define seller identity/business verification and prohibited-item policy.
- Verify pickup station addresses, operators, opening hours and collection codes.
- Add delivery pricing, carrier integration, returns/refunds, disputes and seller payout workflow.
- Test RLS with buyer, seller, admin and anonymous accounts before launch.
- Deploy on Vercel and add production environment variables.

## Security notes
- Public product queries only return approved listings.
- Seller submissions are associated with the authenticated user.
- Seller roles and product approvals are not self-assignable.
- Admin-only actions must use server-verified sessions and RLS.
- Never expose the Supabase service-role key or Paystack secret in client-side code.

## Administrator dashboard
The administrator dashboard is available at `/admin`. It checks the signed-in Supabase user's trusted `app_metadata.role` claim on the server. The dashboard supports seller application approval/rejection and product approval/rejection. Rejected products receive a default moderation note; sellers can see the note in their product list.

After promoting the registered administrator in Supabase SQL Editor, sign out and sign back in so the browser receives a refreshed JWT containing the admin claim. Apply the administrator policies at the bottom of `supabase/schema.sql` (or run the updated admin setup SQL) before opening `/admin`. The admin UI uses the existing `seller_profiles` and `products` columns already queried by this application.

## Current implementation boundary
The admin moderation screens and the authenticated Paystack callback checks have been added. This ZIP is not yet a complete production marketplace: the repository's SQL file does not define the full tables/constraints described by the README, and there is no implemented cart/checkout/order-creation UI, Paystack webhook reconciliation, refunds, delivery integration or seller payouts. Confirm the actual deployed Supabase schema and test buyer, seller and admin RLS policies before production launch. Do not accept real customer payments until webhook-based payment reconciliation and operational support processes are implemented.
