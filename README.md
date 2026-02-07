# Micro-Store Template

## Overview
This is a production-ready Micro-Store Template built with **Next.js 14+ (App Router)**, **Supabase**, **Stripe**, **Google Sheets**, and **Resend**. It is designed to be easily deployed to **Google Cloud Run** using the provided `Dockerfile`.

## 1. Environment Setup
Rename `.env.example` to `.env` and fill in the required keys:

```bash
cp .env.example .env
```

- **Supabase**: Get URL and Keys from Project Settings > API.
- **Stripe**: Get Secret/Publishable keys from Developer Dashboard. Set `STRIPE_WEBHOOK_SECRET` after setting up the webhook endpoint.
- **Resend**: Get API Key from Resend Dashboard.
- **Google Sheets**:
    1. Create a Service Account in Google Cloud Console.
    2. Download the JSON key file.
    3. Enable Google Sheets API.
    4. Share your Google Sheet with the Service Account email.
    5. Fill in `GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, and `GOOGLE_PRIVATE_KEY` (copy the private key including `-----BEGIN...` and `...END-----`).

## 2. Database Setup (Supabase)
Run the following SQL in your Supabase Query Editor to create the `orders` table:

```sql
create type order_status as enum ('paid', 'boxed', 'shipped', 'delivered');

create table public.orders (
  id uuid not null default gen_random_uuid (),
  created_at timestamp with time zone not null default now(),
  stripe_payment_id text not null,
  customer_name text not null,
  customer_email text not null,
  customer_address jsonb not null,
  shipping_cost numeric not null,
  product_price numeric not null,
  total_amount numeric not null,
  status order_status not null default 'paid'::order_status,
  tracking_number text null,
  constraint orders_pkey primary key (id)
);

-- Enable RLS
alter table public.orders enable row level security;

-- Policy: Only Service Role (Admin/API) can insert/update/select default
-- Frontend cannot read this table directly.
create policy "Enable insert for service key only" on public.orders for insert to service_role with check (true);
create policy "Enable select for service key only" on public.orders for select to service_role using (true);
create policy "Enable update for service key only" on public.orders for update to service_role using (true);
```

## 3. Google Sheets CRM Integration
1. Open your Google Sheet.
2. Go to **Extensions > Apps Script**.
3. Copy the content from `scripts/google-apps-script.js` into the script editor.
4. Go to **File > Project Properties > Script Properties**.
5. Add two properties:
    - `API_URL`: `https://your-deployed-domain.com/api/crm/update-status`
    - `SECRET_KEY`: Same as `CRM_SECRET_KEY` in your `.env`.
6. Save and Run the script once to authorize permissions.
7. Any change to "Status" (Col 5) or "Tracking Number" (Col 7) will trigger an update to your backend.

## 4. Deployment (Google Cloud Run)
1. Build the Docker image:
   ```bash
   docker build -t micro-store .
   ```
2. Push to Google Container Registry or Artifact Registry.
3. Deploy to Cloud Run, ensuring you set all Environment Variables in the Cloud Run configuration.

## 5. Stripe Webhook
1. In Stripe Dashboard, go to **Developers > Webhooks**.
2. Add Endpoint: `https://your-deployed-domain.com/api/webhooks/stripe`.
3. Select event: `payment_intent.succeeded`.
4. Copy the Signing Secret to `STRIPE_WEBHOOK_SECRET` in `.env`.

## Customization
- **Product Details**: Edit `config/product.ts` to change name, price, description, etc.
- **Styling**: `app/globals.css` and Tailwind classes.
- **Shipping Logic**: `app/api/shipping/calculate/route.ts` (currently mock logic).
