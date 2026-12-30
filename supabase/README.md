# Shared site settings

The staff-only site editor stores its changes in Supabase so they appear to all visitors.

1. Create a Supabase project and run `migrations/20261223195000_site_settings.sql` in its SQL Editor.
2. Set these server-side environment variables before deploying:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `STAFF_SESSION_SECRET` (a random value with at least 32 characters)
   - `STAFF_PASSWORD_AR` and `STAFF_PASSWORD_HE` (no English password variant is used)
3. Keep `SUPABASE_SERVICE_ROLE_KEY` on the server. Never add an `EXPO_PUBLIC_` prefix to it.
4. Deploy with the Expo Router server output configured in `app.json`; a static-only host cannot run these API routes.

After staff sign-in from a desktop browser, the **Manage** tab edits the business name, welcome text, location, staff names and phone numbers, services, durations, and opening hours. Visitors see saved changes the next time they load the site. Customer-facing responses do not include staff phone numbers. Friday and Saturday bookings from 11:00 through 16:00 remain blocked.

The **Manage** tab can also reveal the Arabic and Hebrew staff passwords after an authenticated staff member requests them. Anyone with an active staff session can view both passwords, so share staff access only with trusted people. The passwords are fetched on demand and are not included in the public site settings.
