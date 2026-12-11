# Tedose — Bake 'n' Cream

Bakery storefront and admin dashboard built with **Next.js 16 (App Router, Cache Components)**, **Prisma 7 + Postgres (Supabase)**, **Auth.js v5**, **ImageKit**, **Tailwind CSS v4** and **Paystack**.

## Getting started

```bash
npm install                  # also runs `prisma generate`
cp .env.example .env         # fill in the values
npm run db:deploy            # create the tables
npm run db:seed              # starter catalog, Lagos delivery areas, first admin
npm run dev                  # http://localhost:3000, admin at /admin
```

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` / `DIRECT_URL` | Supabase transaction pooler (app) and session pooler (migrations) |
| `AUTH_SECRET` | Signs admin session cookies |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Optional Google sign-in for admins and customers. Add both redirect URIs in Google Cloud: `https://<domain>/api/auth/callback/google` (admins) and `https://<domain>/api/customer-auth/callback/google` (customers) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | First admin, created by `npm run db:seed` |
| `IMAGEKIT_PRIVATE_KEY` / `IMAGEKIT_URL_ENDPOINT` | Photo uploads and delivery through ImageKit. Once set, the bundled photos in `public/images` are copied to ImageKit automatically (on the next server start or build) and the site switches to them |
| `RESEND_API_KEY` / `EMAIL_FROM` | Emails every active admin when an order comes in (WhatsApp orders when placed, online orders once paid) |
| `PAYSTACK_SECRET_KEY` | Online payments. Without it, the "Pay online" button is hidden |
| `NEXT_PUBLIC_SITE_URL` | Public site URL for Paystack's callback |

## Storefront

| Route | What it does |
| --- | --- |
| `/`, `/shop`, `/product/[slug]` | Catalog from the database (cached, refreshed instantly when an admin saves) |
| `/cart`, `/checkout` | Cart in `localStorage`. Checkout asks for pickup or delivery, the Lagos delivery area, the address, and saves the details on the device for next time |
| `/checkout/verify` | Order confirmation: Paystack result, or the "Send order on WhatsApp" step |
| `/track-order` | Look up an order's status by reference |
| `/account` | Customer accounts: sign in with Google, phone/email + password, or an emailed one-time link. Lists the customer's orders, saved details, password change. Forgot password by email |

### Checkout

1. The browser posts the cart (ids and quantities only) to `POST /api/orders`.
2. The server re-prices everything from the database, adds the delivery fee of the chosen area (free for pickup or above the free-delivery threshold), and saves the order.
3. **Pay online:** the order goes to Paystack's hosted checkout. The return page and `POST /api/paystack/webhook` both verify the payment with Paystack and mark the order paid (idempotent, and the amount must match).
4. **Order on WhatsApp:** the confirmation page opens WhatsApp with the order pre-filled to the store's number. The admin marks it paid once the transfer arrives.

### Customer accounts

- Separate from admin sign-in (own Auth.js instance at `/api/customer-auth` and own cookies), so a customer session can never open `/admin`.
- Customers can create an account at checkout by ticking "Create an account".
- An order appears in a customer's account if it was placed while signed in, or if its email matches an email the customer has proved they own (Google, sign-in link or reset link). A phone number alone never reveals orders.
- Password sign-in has the same limit as admins: 5 failures per phone/email (20 per IP) in 15 minutes.

## Admin (`/admin`)

Only emails listed under **Admins** can sign in, with a password or with Google. Pages: overview, orders (status and payment updates, WhatsApp the customer), products (photos, options/sizes, featured/popular, hide), categories, delivery areas (fee per Lagos area), settings (WhatsApp number, pickup address/hours, free-delivery threshold), admins.

### Security

- Admin password sign-in allows 5 failed attempts per email (and 20 per IP address) every 15 minutes, then blocks further tries until the window passes. Attempts are logged in the `LoginAttempt` table.

## Database

- Schema: `prisma/schema.prisma`. Change it, then `npm run db:migrate -- --name <change>`.
- `npm run db:studio` opens Prisma Studio.
- The generated client lives in `src/generated/prisma` (gitignored).

### Testing payments

Use a `sk_test_` key and Paystack's [test cards](https://paystack.com/docs/payments/test-payments/), e.g. `4084 0840 8408 4081`, any future expiry, CVV `408`, PIN `0000`, OTP `123456`. Set the webhook URL in the Paystack dashboard to `https://<your-domain>/api/paystack/webhook`.
