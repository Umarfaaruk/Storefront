# Storefront

[![CI](https://github.com/Umarfaaruk/Storefront/actions/workflows/ci.yml/badge.svg)](https://github.com/Umarfaaruk/Storefront/actions/workflows/ci.yml)

An online store for a single seller, with a product catalog, cart, Razorpay payments and an admin dashboard.

## Features

- **Catalog:** search, category filters, product pages with an image gallery and sale prices
- **Cart:** saved in the browser, with live price and stock checks
- **Checkout:** cards, UPI and wallets through Razorpay, with or without an account
- **Accounts:** email sign-up, order history, saved items
- **Admin dashboard:** add and edit products, upload images, update order status

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Supabase (Postgres, auth, storage), Razorpay.

## Getting started

Needs Node.js 22 or newer, plus free Supabase and Razorpay (test mode) accounts.

```bash
git clone https://github.com/Umarfaaruk/Storefront.git
cd Storefront
npm install
cp .env.example .env.local   # then fill in your keys
npm run dev                  # http://localhost:3000
```

[SETUP.md](SETUP.md) explains where to find each key, how to create the database and admin login, and how to deploy to Vercel.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Run the production build |
| `npm run lint` | Check code style with ESLint |
| `npm run typecheck` | Check types |
| `npm test` | Run the tests, including the database security rules |

## Project structure

```
src/
  app/            Pages and API routes
    admin/        Dashboard, only for profiles with role = 'admin'
    api/razorpay/ create-order, verify, webhook
  components/     Shared UI
  context/        Cart and saved items
  hooks/          useUser
  lib/            Supabase clients, Razorpay, cart logic, helpers
  proxy.ts        Refreshes the login session on each request
supabase/
  schema.sql      Tables, security rules, storage bucket, starter categories
tests/            Unit and database tests
```

## How payments stay safe

- Prices and stock come from the database, never from the browser.
- An order is marked paid only after Razorpay's signature is verified on the server.
- Marking it paid and reducing stock happen in one transaction, so a repeated notification changes nothing.
- Row-level security limits customers to their own orders, and only admins can edit products.
