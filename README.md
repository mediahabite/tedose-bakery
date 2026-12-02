# Tedose — Bake 'n' Cream

Bakery & pastry storefront built with **Next.js 16 (App Router, Cache Components)**, **Tailwind CSS v4** and **Paystack** payments.

## Getting started

```bash
npm install
cp .env.example .env.local   # then add your Paystack secret key
npm run dev                  # http://localhost:3000
```

| Variable | Purpose |
| --- | --- |
| `PAYSTACK_SECRET_KEY` | Secret key from Paystack Dashboard → Settings → API Keys & Webhooks. Use `sk_test_…` while developing. **Server-only — never expose it.** |
| `NEXT_PUBLIC_SITE_URL` | Public site URL, used to build the Paystack `callback_url`. Falls back to the request origin. |

## Pages

| Route | What it does |
| --- | --- |
| `/` | Hero, feature strip, featured products, categories, popular products |
| `/shop` | Catalog with category filter, search (`?q=`) and sorting |
| `/product/[slug]` | Product detail with size/pack options, quantity, wishlist |
| `/cart`, `/checkout` | Cart (saved in `localStorage`) and delivery form |
| `/checkout/verify` | Paystack returns here; payment is verified server-side |
| `/track-order` | Look up an order by its reference |
| `/wishlist`, `/about`, `/contact`, `/login` | Supporting pages (`/login` is UI only for now) |

## How payment works

1. Checkout posts the cart (product IDs, option IDs, quantities only) to `POST /api/paystack/initialize`.
2. The server **re-prices everything from the catalog** in `src/lib/products.ts` (the browser never sets prices), adds delivery, and calls Paystack's [Initialize Transaction](https://paystack.com/docs/api/transaction/#initialize) with the amount in kobo and the order in `metadata`.
3. The customer pays on Paystack's hosted checkout (card, transfer, USSD, …) and is redirected to `/checkout/verify?reference=…`.
4. That page calls [Verify Transaction](https://paystack.com/docs/api/transaction/#verify) server-side and shows the receipt; the cart is cleared on success.
5. `POST /api/paystack/webhook` receives `charge.success` events, checked with an HMAC-SHA512 signature. Set the webhook URL in your Paystack dashboard to `https://<your-domain>/api/paystack/webhook`.

### Testing payments

Use a `sk_test_` key and Paystack's [test cards](https://paystack.com/docs/payments/test-payments/), e.g. `4084 0840 8408 4081`, any future expiry, CVV `408`, PIN `0000`, OTP `123456`.

To test webhooks locally, expose your dev server with a tunnel (e.g. `ngrok http 3000`) and use that URL in the dashboard.

## Before going live

- **Persist orders.** Orders currently live only in Paystack (in transaction metadata). Add a database and save or fulfil orders in the webhook's `charge.success` handler. Make that handler idempotent, because Paystack can send the same event more than once.
- Replace the placeholder contact details in `src/app/contact/page.tsx` and `src/components/footer.tsx`.
- Replace the Unsplash photos in `public/images` with your own product photography, and edit the catalog in `src/lib/products.ts` (or move it to a CMS/database).
- `/login` is a placeholder. Add auth if you want customer accounts.
- Switch to your `sk_live_` key and set `NEXT_PUBLIC_SITE_URL` in production.
