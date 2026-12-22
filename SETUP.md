# Casa Feliz @ Fame: Setup and Deployment

Project folder: `C:\Users\bonaj\StudioProjects\casa-feliz`. Live site: `https://casa-feliz-fame.vercel.app`.
Use the VS Code terminal (PowerShell). **Always put the whole `NAME=value` in quotes** when setting secrets.

## 1. Database (Supabase SQL Editor)

Run these files, in this order, each one once:

1. `001_schema.sql`
2. `002_passkeys.sql`
3. `003_username.sql`
4. `004_booking_functions.sql`
5. `005_payments.sql`
6. `006_cancellation_refunds.sql`
7. `007_qr_checkin.sql`
8. `008_cohost_management.sql`
9. `009_reviews_notifications.sql`
10. `010_social_links.sql`
11. `011_avatars.sql`

Check afterwards: Table Editor lists `bookings`, `payments`, `notifications`, `reviews`; `properties` has a `social_links` column. Storage has `property-images` (public), `avatars` (public), `payment-qr` and `payment-proofs` (private).

## 2. Authentication

Supabase, Authentication:
- **Providers**: Google enabled with your Google client ID and secret.
- **Sign In / Providers**: turn on **Allow manual linking**. Without it, the Link Google account button on the Profile and Settings pages will not work.
- **URL Configuration**: Site URL `https://casa-feliz-fame.vercel.app`. Redirect URLs: `https://casa-feliz-fame.vercel.app/**` and `http://localhost:5173/**`.
- Google Cloud Console, OAuth client, Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.

## 3. Edge functions

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase functions deploy passkey --use-api
npx supabase functions deploy username-login --use-api
npx supabase functions deploy send-email --use-api
```

## 4. Secrets

```powershell
npx supabase secrets set "RP_ID=casa-feliz-fame.vercel.app"
npx supabase secrets set "RP_ORIGIN=https://casa-feliz-fame.vercel.app,http://localhost:5173"
npx supabase secrets set "SITE_URL=https://casa-feliz-fame.vercel.app"
npx supabase secrets set "GMAIL_USER=youraddress@gmail.com"
npx supabase secrets set "GMAIL_APP_PASSWORD=xxxxxxxxxxxxxxxx"
npx supabase secrets set "MAIL_FROM_NAME=Casa Feliz @ Fame"
npx supabase secrets list
```

Gmail app password: Google Account, Security, turn on 2-Step Verification, then App passwords, create one, paste the 16 characters without spaces. Never use your normal Gmail password.

Passkeys are tied to `RP_ID`. If you later move to a custom domain, change `RP_ID`, `RP_ORIGIN` and `SITE_URL`. Existing passkeys will stop working, so guests must register again.

## 5. Frontend environment

Local `.env` (never committed) and Vercel, Project Settings, Environment Variables (Production, Preview and Development):

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon or publishable key>
VITE_MAPBOX_TOKEN=<Mapbox public token, starts with pk.>
```

Use only the anon key. The `service_role` key must never appear in the frontend or on GitHub. If it ever did, rotate it in Supabase, Project Settings, API.
The same public token powers the map, the address search and the guest route directions. Mapbox free tier is enough for normal use.
In Mapbox, optionally restrict the token to your Vercel URL.

After changing Vercel variables, redeploy: Deployments, the latest one, Redeploy.

## 6. Deploy

```powershell
git add .
git commit -m "Update"
git push origin main
```

Vercel builds on every push to `main`. `vercel.json` already rewrites all routes to the app, so deep links work on refresh.

## 7. First Superhost

1. Open the site and sign up with the Google account that will own the property, then finish the username and fingerprint steps.
2. In the SQL Editor run (the SQL Editor runs as the project owner, so the role guard allows it):

```sql
update public.profiles set role = 'superhost' where email = 'your.email@gmail.com';
```

3. Sign out and in again. You land on `/superhost`.

More co-hosts: Superhost, Co-hosts page, enter the email of someone who already signed up.
Removing a user: Supabase, Authentication, Users, delete. Their profile is removed with them.

## 8. Property configuration (Superhost dashboard)

1. Property, Details: real name, description, price per night, capacity, fees, check-in and check-out times.
2. Property, Location: set the pin.
3. Property, Amenities and Photos: tick amenities, upload photos (the first is the main photo).
4. Payment accounts: add accounts and their QR images.
5. Property, Contact & links: contact email and phone, plus Facebook, Instagram and other links for the footer.
6. Emails: send yourself a test email.
7. Availability: block any dates the property is not offered.

## 9. Go-live checklist

- [ ] Migrations 001 to 011 ran without errors
- [ ] Google sign-in works on the Vercel URL
- [ ] Passkey registration and login work on a phone
- [ ] Three functions deployed, secrets listed
- [ ] A test email arrives
- [ ] Map shows on the public page
- [ ] Real price, photos, amenities, payment accounts set
- [ ] Full guest-to-check-in run from `TESTING.md` completed
- [ ] `.env` not in GitHub, no `service_role` key anywhere
- [ ] Supabase backups understood: free plan has no point-in-time restore. Export important data periodically.

## 10. Troubleshooting

| Symptom | Fix |
|---|---|
| Passkey: "Unexpected registration response origin" | `RP_ORIGIN` was split by PowerShell. Re-set it with the whole `NAME=value` in quotes. |
| Google login returns to the login page | Check redirect URLs in section 2. |
| "Linking Google accounts is not available" | Turn on Allow manual linking in Supabase, Authentication, Sign In / Providers. |
| Pages blank after deploy | Vercel environment variables missing, then redeploy. |
| Map shows a fallback panel | `VITE_MAPBOX_TOKEN` missing or invalid. |
| No emails | `npx supabase functions logs send-email`, confirm the app password and secrets. Check spam. |
| "Permission denied" or empty data | A migration was skipped. Re-check section 1 order. |
| Edge function change not live | Redeploy with `--use-api`. |
