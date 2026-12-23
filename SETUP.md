# Storefront — Setup & Deployment Guide

Step-by-step instructions for running the store locally and putting it live. For an overview of the project, see [README.md](README.md).

---

## 1. Local setup

```bash
git clone https://github.com/Umarfaaruk/Storefront.git
cd Storefront
npm install
cp .env.example .env.local   # fill in the values from steps 2 & 3 below
npm run dev                  # http://localhost:3000
```

Needs Node.js 22 or newer. Until the Supabase keys are set, the store runs in demo mode: sample products, a simulated payment and a read-only admin preview.

---

## 2. Supabase setup

1. Go to https://supabase.com → **New project**. Pick a region close to your customers (e.g. Mumbai/`ap-south-1` for India).
2. Once created, go to **Project Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (keep this secret — server-only, never in client code)
3. Go to **SQL Editor → New query**, paste the entire contents of `supabase/schema.sql`, and run it. This creates all tables, row-level security policies, the `product-images` storage bucket, and a few starter categories. It is safe to run again after an update.
4. Go to **Authentication → URL Configuration**. Set **Site URL** to your live address and add these **Redirect URLs**, so the link in the confirmation email works:
   - `http://localhost:3000/auth/callback**`
   - `https://YOUR-DOMAIN/auth/callback**`
5. **Create your admin login:**
   - Sign up for an account normally through your running app at `/signup` (or Dashboard → Authentication → Add user).
   - In **Table Editor → profiles**, find your row and change `role` from `customer` to `admin`.
   - You can now visit `/admin` while signed in as that user.
6. (Optional) Add real products via `/admin/products/new`, or insert rows directly in Table Editor.

---

## 3. Razorpay setup

1. Sign up at https://dashboard.razorpay.com/signup.
2. Complete KYC when you're ready to accept real payments — you can build and test everything in **Test Mode** first (toggle top-right of the dashboard).
3. Go to **Settings → API Keys → Generate Test Key** and copy:
   - `Key Id` → `RAZORPAY_KEY_ID`
   - `Key Secret` → `RAZORPAY_KEY_SECRET`
4. Go to **Settings → Webhooks → Add New Webhook**:
   - URL: `https://YOUR-DOMAIN/api/razorpay/webhook` (use your Vercel URL once deployed; you can update this later)
   - Active events: check `payment.captured` and `payment.failed`
   - Copy the **Webhook Secret** shown → `RAZORPAY_WEBHOOK_SECRET`
5. **Test card numbers** (test mode only): card `4111 1111 1111 1111`, any future expiry, any CVV, any OTP screen just click Success.
6. When ready to go live: finish KYC, switch to **Live Mode**, generate live API keys, and repeat step 4 for the live webhook. Update your Vercel env vars with the live keys.

---

## 4. Deploy to Vercel

1. Push this project to a GitHub repository.
2. Go to https://vercel.com/new and import that repository.
3. Under **Environment Variables**, add all six variables from your `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
   `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
4. Click **Deploy**. Vercel will build and give you a `*.vercel.app` URL. If you add or change variables later, redeploy: the `NEXT_PUBLIC_` ones are baked in at build time.
5. Go back to Razorpay's webhook settings and update the URL to `https://your-project.vercel.app/api/razorpay/webhook`. Vercel's Deployment Protection blocks Razorpay on protected addresses, so use your public production domain here.
6. (Optional) Add a custom domain under **Vercel → Project → Settings → Domains**.

---

## 5. How the payment flow works

1. Customer fills the shipping form at `/checkout` and clicks **Pay**.
2. `/api/razorpay/create-order` re-prices the cart server-side (never trusts client-sent amounts), stops if the total differs from what the customer saw, creates a `pending` row in `orders`, and creates a matching Razorpay order.
3. The Razorpay Checkout modal opens client-side for the actual card/UPI/wallet entry.
4. On success, the browser calls `/api/razorpay/verify`, which checks the HMAC signature Razorpay returns, then marks the order `paid` and reduces stock in one database transaction (`mark_order_paid`). The customer lands on `/checkout/success`.
5. The `/api/razorpay/webhook` route is a safety net that does the same thing asynchronously, in case the browser tab closes before step 4 finishes. Whichever arrives first wins; the second changes nothing.

---

## 6. Things to customize before launch

- Shipping cost is a flat ₹99 in `src/lib/constants.ts` (`FLAT_SHIPPING_PAISE`) — replace with real logic if needed (weight/location-based, free-shipping threshold, etc.).
- No email notifications are wired up yet (order confirmation, shipping updates) — Supabase Edge Functions or a service like Resend/SendGrid would be the next addition.
- The seed categories (Apparel / Home Goods / Accessories) in `schema.sql` are placeholders — edit or replace them for your actual catalog, and update the header links in `src/lib/constants.ts` to match.
- Stock is checked when checkout starts and reduced after payment, so two people can still buy the last item at the same moment. Watch for this on low-stock products.
- There is no "forgot password" page yet.
