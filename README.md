# Saraholly Bridal & Textiles website

- `index.html`: shop homepage
- `checkout.html`: bag and order form
- `admin.html`: order dashboard for the shop (staff login)
- `js/products.js`: every product and price, edited in one place
- `js/config.js`: Supabase keys and WhatsApp number
- `supabase/schema.sql`: database tables and security rules

## Demo mode
With `SUPABASE_URL` empty in `js/config.js`, orders are saved in the browser only.
Open `index.html` in one tab and `admin.html` in another to test.

## Going live with Supabase
1. Create a free project at supabase.com.
2. SQL Editor → paste `supabase/schema.sql` → Run.
3. Add who can manage orders (SQL Editor):
   `insert into public.admins (email) values ('her-email@example.com'), ('your-email@example.com');`
4. Authentication → Users → Add user → same emails, set passwords.
   (Authentication → Sign In / Providers: turn OFF "Allow new users to sign up".)
5. Project Settings → API: copy the Project URL and anon public key into `js/config.js`.
6. Push to GitHub; Cloudflare redeploys.

## Prices
In `js/products.js`, change `price: null` to a number, e.g. `price: 45`.
