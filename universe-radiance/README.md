# Universe Radiance

Premium gemstone jewelry e-commerce site — **Every Season Has a Story.**

Built with **Next.js 15 (App Router) · React · TypeScript · Tailwind CSS · Supabase · Vercel**.

## What's inside

**Storefront**
- Homepage: announcement bar, hero, intro, featured collections band, collection grid, search & discover, new arrivals, bestsellers, custom-order promo, about, testimonials, moderated website comments, events, contact CTA, Instagram grid, footer
- `/shop` — product listing with filters (category, gemstone, color, price range, availability) + search + sorting
- `/product/[slug]` — gallery, price, description, gemstone symbolism, size & quantity selection, stock status, **Inquire** popup form, related products, and moderated customer comments/reviews with optional ratings
- No cart, checkout, or online payment. Customers tap **Inquire** and the shop follows up personally.
- `/customize` — bespoke bracelet request form
- `/about`, `/events`, `/contact` — inquiry form

**Admin** (`/admin`, password-protected via Supabase Auth)
- Dashboard with stats (pending orders, inquiries, custom requests, revenue)
- Products: create, edit, archive, and restore products, prices, inventory, flags, and image uploads to Supabase Storage, plus a per-product Affirmation with its own tick controlling whether it shows on the product cards in every listing
- Categories, historical Orders, Inquiries (including product interest), Custom Requests, product Comments & Reviews moderation, Website Comments moderation, Events, Site Content (including per-collection display photos with restorable history, plus Featured, description and show/hide toggles) + Testimonials

## One-time setup (Supabase)

1. Go to [supabase.com](https://supabase.com) and create a free account, then **New Project** (remember the database password you set).
2. In the project dashboard, click **SQL Editor** (icon in the left sidebar) → **+ New query**.
3. Open `supabase/schema.sql` from this project, copy the entire file, paste into the query editor, click **RUN**.
4. Click **+ New query** again, open `supabase/seed.sql`, copy everything, paste, click **RUN**. (This loads the 10 starter products, categories, testimonials, events, and site text.)
5. Existing projects must also run `supabase/migrations/20261127000000_interest_and_moderation.sql` once in the SQL Editor. It adds product-interest fields, optional ratings, moderation statuses, and tighter RLS policies without deleting existing data.
6. Before deploying the archive-enabled app, run `supabase/migrations/20261128000000_soft_archives.sql` once in the SQL Editor. It adds recoverable archives, hides archived records publicly, and removes hard-delete access.
7. Before deploying website comments, run `supabase/migrations/20261130000000_site_comments.sql` once in the SQL Editor. It adds moderated homepage comments, private contact details, submission RLS, and recoverable archives.
8. Before deploying featured collections, run `supabase/migrations/20261203000000_featured_collections.sql` once in the SQL Editor. It adds a `Featured` flag on collections and a `category_images` photo-history table so replaced display photos stay restorable.
9. Before deploying the product-card "Add in post" text, run `supabase/migrations/20261216000000_card_text_flags.sql` once in the SQL Editor. It adds `show_description_on_card` and `show_symbolism_on_card` on products, both defaulting to off so existing cards look unchanged until you tick them. Superseded by the Affirmation field in step 12: those columns stay in the database but nothing reads them anymore.
10. Before deploying collection descriptions on the homepage, run `supabase/migrations/20261216120000_collection_description_flag.sql` once in the SQL Editor. It adds `show_description_on_site` on categories, off by default, so a collection's Description only appears on its homepage tile when you tick it.
11. Before deploying the collection display switch, run `supabase/migrations/20261217000000_collection_display_flag.sql` once in the SQL Editor. It adds `display_on_site` on categories, on by default, so every collection that is live today keeps showing until you untick it.
12. Before deploying the listing affirmation, run `supabase/migrations/20261218000000_product_affirmation.sql` once in the SQL Editor. It adds `affirmation` on products and fills it with the shortened message for the 20 pieces that already had one written into their Description. Products left empty show no message on their card.
13. Before deploying the per-product affirmation switch, run `supabase/migrations/20261218120000_affirmation_display_flag.sql` once in the SQL Editor. It adds `show_affirmation_on_card` on products, on by default, so every product that already shows a message keeps showing it and new products show theirs until you untick the box.
14. Get your API keys: click the gear icon **Project Settings** → **API Keys**.
   - Copy the **Project URL** (looks like `https://abcdefghij.supabase.co`)
   - Copy the **Publishable key** (`sb_publishable_...`)
   - Copy the **Secret key** (`sb_secret_...`) for server-only admin features; never expose it in browser code
15. Create your admin login: click **Authentication** in the left sidebar → **Add user** → **Create new user**. Enter the email and password you want for `/admin`. Click **Create user**.

The app retains the legacy environment-variable names for deployment compatibility, but their values must be the new publishable and secret keys. Do not use the retired `anon` or `service_role` JWT keys.

## One-time setup (Vercel deploy)

1. Push this folder to a **GitHub** repository (private is fine).
2. Go to [vercel.com](https://vercel.com) and sign in with the same account you already use.
3. Click **Add New...** → **Project** → **Import** the GitHub repository.
4. Vercel auto-detects Next.js — no build settings to change.
5. Before deploying, open **Environment Variables** and add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Project URL from step 14 above
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Publishable key (`sb_publishable_...`); the variable name is retained for compatibility
   - `SUPABASE_SERVICE_ROLE_KEY` = your Secret key (`sb_secret_...`), server-only; the variable name is retained for compatibility
   - `RESEND_API_KEY` = your Resend sending key for inquiry, product-interest, comment/review, and website-comment email notifications
6. Click **Deploy**. First build takes ~2 minutes.
7. Your site is live at `https://your-project.vercel.app`. In **Settings → Domains** you can add a custom domain later.

## Local development (on a machine with Node.js)

```bash
npm install
cp .env.local.example .env.local   # fill in your Supabase URL + publishable key + secret key
npm run dev
```

Open http://localhost:3000 — the storefront works immediately with your Supabase data.

## Day-to-day use

- **Manage the store:** visit `your-site.vercel.app/admin` and log in with the user you created in step 15.
- **Edit anything:** announcement bar, hero text, about copy, contact details → Admin → Site Content.
- **Collection display photos:** Admin → Site Content → Collection Display Photos → **Upload Photo** / **Replace Photo**. **Archive photo** hides it from the site; every photo you replace stays listed under **Recent photos** with a **Use this** button to bring it back. Tick **Show in Featured Collections band** to feature that collection on the homepage.
- **Collection description:** Admin → Categories → tick **Show this description on the homepage collection tiles** (or use the **Description on site** tick column in the table). The collection's Description then appears under its name on both the Featured Collections band and the Shop by Collection grid, cut to two lines. Rows showing **no text** have an empty Description — write one first.
- **Hide a collection:** Admin → Categories → untick **Display on site** in the table (the row is marked **hidden**). The collection drops off the Shop by Collection grid, the Featured Collections band, and the Category list in the shop filters — useful while a collection has no pieces yet. Tick it again to bring it back. Pieces already filed under that collection stay visible and reachable, and the collection still appears in Admin → Products.
- **Add products:** Admin → Products → New Product → upload photos from your device.
- **Message on product cards:** Admin → Products → Edit → write the **Affirmation**, then leave **Affirmation on listings** ticked (the box next to Bestseller). The message prints in full under the product name in every listing — never cut off — so keep it to one sentence. Untick it to hide that message from the listings while it stays on the product page. New products start ticked. Description and Traditional Symbolism show on the product page only.
- **Product inquiries (the Inquire button):** appear in Admin → Inquiries with the product, size, quantity, and customer contact details.
- **Comments and reviews:** appear in Admin → Comments & Reviews as Pending Approval. Approve, edit, reject, unpublish, or archive them; only approved submissions appear on product pages. Restore archived items from Admin → Archives.
- **Website comments:** visitors use **Add Comment** on the homepage to send comments, feedback, suggestions, or questions. They stay private and pending in Admin → Website Comments until an admin publishes them. Contact details are never shown publicly. Archived comments can be restored from Admin → Archives.
- **Historical orders:** remain available in Admin → Orders. New storefront orders are disabled.

## Notes

- Product/order photos seeded under `public/images` are cropped from your Instagram posts and can be replaced via the admin image uploader.
- Row Level Security is enabled: visitors can read the catalog and submit inquiries or pending comments/reviews, but only recognized admin accounts can manage data. Public review and website-comment inserts cannot approve themselves, website-comment contact details are admin-only, and public order creation is disabled.
