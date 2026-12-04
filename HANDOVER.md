# SENZAC website - handover

## Rules for the assistant
- Owner: Tanvir Ahmed Nafi, complete beginner. Reply in Banglish (Bangla in English letters), short, step by step.
- Always give FULL replacement files (small edits failed before). He pastes with Ctrl+A, Ctrl+S.
- Terminal: Command Prompt (cmd), NOT PowerShell. Dev server: npm run dev (keep one terminal running).
- Project: C:\projects\senzac (Windows, VS Code). Never ask him to paste secret keys.
- Do NOT start the Deploy step until he says so.
- Most common bug: code pasted in the wrong folder. Check paths.

## Stack
Next.js App Router (cacheComponents style: Suspense + await connection()), TypeScript, Tailwind v4, Supabase (Postgres, Auth, Storage), Resend email, Vercel (planned).

## Brand
SENZAC, premium streetwear T-shirts, Bangladesh. Black/white minimal, Prada-like. Customer UI in English.

## Done
- Storefront: home (admin-ordered sections, hero banners desktop+mobile), shop/search/filters, product page (size guide, zoom, reviews, share + link preview, related), cart, checkout (bKash/Nagad manual + COD, bundles, coupons, delivery zones), accounts, wishlist, order tracking, emails, message widget.
- Admin: dashboard, products/variants, inventory, orders, customers, collections, banners, homepage layout, bundles, coupons, shipping, payment, settings, messages, reviews, Ads & Tracking (Meta Pixel, GA4, Google Ads, GTM, product feed, sitemap), courier (Steadfast + Pathao booking and status sync), invoice/packing slip, CSV export, staff accounts (admin/staff roles).
- Security: RLS, rate limits, security headers.

## Not done yet
- Deploy (GitHub, Vercel, domain, production Supabase, Google OAuth live URL, Resend domain, CRON_SECRET + cron, courier webhooks).
- Steadfast account activation (API says Account is not active).
- Ideas: phone OTP, payment gateway, newsletter, countdown timer, star rating on product cards, image compression on upload, Bangla toggle.

## Env variable names (no values)
- NEXT_PUBLIC_SUPABASE_URL (set)
- NEXT_PUBLIC_SUPABASE_ANON_KEY (set)
- SUPABASE_SERVICE_ROLE_KEY (set)
- RESEND_API_KEY (set)
- EMAIL_FROM (set)
- NEXT_PUBLIC_SITE_URL (set)
- STEADFAST_API_KEY (set)
- STEADFAST_SECRET_KEY (set)
- PATHAO_BASE_URL (set)
- PATHAO_CLIENT_ID (set)
- PATHAO_CLIENT_SECRET (set)
- PATHAO_USERNAME (set)
- PATHAO_PASSWORD (set)
- PATHAO_STORE_ID (set)

## Migrations run
- 001_catalog.sql
- 002_store_setup.sql
- 003_orders.sql
- 004_storage.sql
- 005_collection_image.sql
- 006_size_chart_templates.sql
- 007_best_selling.sql
- 008_orders.sql
- 009_analytics_tracking.sql
- 010_profile_trigger.sql
- 011_customers.sql
- 012_rate_limits.sql
- 013_related_products.sql
- 014_admin_cleanup.sql
- 015_banner_mobile.sql
- 016_reviews_messages.sql
- 017_staff_courier.sql
- 018_courier_sync.sql

## Dependencies
- @supabase/ssr ^0.12.7
- @supabase/supabase-js ^2.119.0
- next 16.4.6
- react 19.3.0
- react-dom 19.3.0
- server-only ^0.0.1
- @tailwindcss/turbopack 4.3.3
- @types/node ^20
- @types/react ^19
- @types/react-dom ^19
- eslint ^9
- eslint-config-next 16.4.6
- tailwindcss 4.3.3
- typescript ^5

## Recent commits
0f04831 Courier status sync and courier page
9ceaecf Courier setup
fb15a2e Before class cleanup
70423d7 Messages, reviews, ads tracking, image zoom
e077a9f Prada-style header, shorter hero, minimal footer
e984f7f Banner mobile images, header above banner
96b2a2a Bento collections, glass header, size guide, product page fit
2f40c08 Design upgrade
6ad5ae8 English UI, mobile, policies, upload button
a05140e Before English text conversion
cf8663a Color images, related products, 404, robots
f045002 Security: rate limits, headers, tests
d2118ee Admin: banners, settings, customers, inventory, public pages
3efed77 Email notifications
6174ac8 Customer accounts and wishlist
3729a05 Order tracking and analytics dashboard
0607850 Phase 7-10: cart, checkout, orders
a76f825 Phase 5-6: admin catalog, shop, search, collections
f3c4b5a Phase 4: homepage
0f03e15 Phase 1-3: setup, Supabase, database
37cbbc2 Initial commit from Create Next App


## File tree
app/
  (shop)/
    about/
      page.tsx
    account/
      forgot-password/
        page.tsx
      login/
        page.tsx
      orders/
        [id]/
          page.tsx
        page.tsx
      register/
        page.tsx
      reset-password/
        page.tsx
      actions.ts
      AuthForms.tsx
      page.tsx
      ProfileForm.tsx
    cart/
      actions.ts
      CartView.tsx
      page.tsx
    checkout/
      actions.ts
      CheckoutForm.tsx
      page.tsx
    collections/
      [slug]/
        page.tsx
      page.tsx
    contact/
      page.tsx
    order-success/
      page.tsx
    policies/
      [slug]/
        page.tsx
    products/
      [slug]/
        notify-actions.ts
        page.tsx
        review-actions.ts
    search/
      page.tsx
    shop/
      page.tsx
    track-order/
      actions.ts
      page.tsx
      TrackOrder.tsx
    wishlist/
      actions.ts
      page.tsx
      WishlistGrid.tsx
    layout.tsx
    message-actions.ts
    page.tsx
    template.tsx
  admin/
    (panel)/
      banners/
        actions.ts
        BannersManager.tsx
        page.tsx
      bundles/
        actions.ts
        BundlesManager.tsx
        page.tsx
      collections/
        actions.ts
        CollectionsManager.tsx
        page.tsx
      coupons/
        actions.ts
        CouponsManager.tsx
        page.tsx
      courier/
        actions.ts
        CourierTest.tsx
        DefaultsForm.tsx
        page.tsx
        ShipmentsPanel.tsx
        sync-actions.ts
      customers/
        [phone]/
          page.tsx
        page.tsx
      homepage/
        actions.ts
        HomepageManager.tsx
        page.tsx
      inventory/
        InventoryTable.tsx
        page.tsx
      marketing/
        actions.ts
        MarketingForm.tsx
        page.tsx
      messages/
        actions.ts
        MessagesManager.tsx
        page.tsx
      orders/
        [id]/
          CourierPanel.tsx
          OrderControls.tsx
          page.tsx
        actions.ts
        courier-actions.ts
        DangerZone.tsx
        page.tsx
      payment/
        actions.ts
        page.tsx
        PaymentForm.tsx
      products/
        [id]/
          actions.ts
          collection-actions.ts
          color-image-actions.ts
          ColorImages.tsx
          EditForm.tsx
          page.tsx
          ProductCollections.tsx
          related-actions.ts
          RelatedProducts.tsx
          size-chart-actions.ts
          SizeChartEditor.tsx
          variant-actions.ts
          VariantsManager.tsx
        new/
          actions.ts
          page.tsx
          ProductForm.tsx
        page.tsx
      reviews/
        actions.ts
        page.tsx
        ReviewsManager.tsx
      settings/
        actions.ts
        page.tsx
        SettingsForm.tsx
      shipping/
        actions.ts
        page.tsx
        ShippingForm.tsx
      size-charts/
        actions.ts
        page.tsx
        TemplatesManager.tsx
      staff/
        actions.ts
        page.tsx
        StaffManager.tsx
      admin.css
      AdminNav.tsx
      layout.tsx
      loading.tsx
      page.tsx
    export/
      orders/
        route.ts
    login/
      actions.ts
      page.tsx
    print/
      [id]/
        page.tsx
        PrintToolbar.tsx
  api/
    cron/
      courier-sync/
        route.ts
  auth/
    callback/
      route.ts
  feed/
    products.xml/
      route.ts
  sitemap.xml/
    route.ts
  globals.css
  layout.tsx
  not-found.tsx
  proxy.ts
  robots.ts
components/
  admin/
    ChartGrid.tsx
  AccountNav.tsx
  AnnouncementBar.tsx
  BrandStory.tsx
  BundleBanner.tsx
  CartLink.tsx
  CatalogView.tsx
  ChatDock.tsx
  CollectionsSection.tsx
  Footer.tsx
  header.css
  Header.tsx
  HeroBanners.tsx
  HeroMarker.tsx
  HeroSlider.tsx
  LogoutButton.tsx
  MarqueeBand.tsx
  MessageWidget.tsx
  MobileMenu.tsx
  NotifyMe.tsx
  PaymentBadges.tsx
  ProductCard.tsx
  ProductReviews.tsx
  ProductSection.tsx
  ProductView.tsx
  Reveal.tsx
  ReviewForm.tsx
  SectionHeading.tsx
  ShareButton.tsx
  Stars.tsx
  TextPage.tsx
  TrackEvent.tsx
  Tracking.tsx
  TrackingScripts.tsx
  TrustStrip.tsx
  WishlistButton.tsx
lib/
  couriers/
    index.ts
    pathao-stores.ts
    pathao.ts
    status.ts
    steadfast.ts
    sync.ts
    track.ts
    types.ts
  supabase/
    admin.ts
    client.ts
    public.ts
    server.ts
  admin.ts
  bd-locations.ts
  cart-pricing.ts
  cart-store.ts
  cart-types.ts
  chat-config.ts
  chat-types.ts
  courier-settings.ts
  customer.ts
  email-templates.ts
  email.ts
  homepage.ts
  marketing-types.ts
  marketing.ts
  order-emails.ts
  order-status.ts
  payment-settings.ts
  phone.ts
  pricing.ts
  rate-limit.ts
  shop.ts
  site-content.ts
  site-data.ts
  site-settings.ts
  size-chart.ts
  stock-notify.ts
  track.ts
  wishlist-store.ts
public/
  logo/
    icon-black-on-white.svg
    icon-black.svg
    icon-white-on-black.svg
    icon-white.svg
  file.svg
  globe.svg
  next.svg
  vercel.svg
  window.svg
scripts/
  doctor.mjs
  english-ui.mjs
  fix-classes.mjs
  make-handover.mjs
  pathao-check.mjs
  rls-check.mjs
  steadfast-check.mjs
  verify-design.mjs
supabase/
  migrations/
    001_catalog.sql
    002_store_setup.sql
    003_orders.sql
    004_storage.sql
    005_collection_image.sql
    006_size_chart_templates.sql
    007_best_selling.sql
    008_orders.sql
    009_analytics_tracking.sql
    010_profile_trigger.sql
    011_customers.sql
    012_rate_limits.sql
    013_related_products.sql
    014_admin_cleanup.sql
    015_banner_mobile.sql
    016_reviews_messages.sql
    017_staff_courier.sql
    018_courier_sync.sql
types/
.gitignore
AGENTS.md
eslint.config.mjs
next-env.d.ts
next.config.ts
package-lock.json
package.json
README.md
tsconfig.json
tsconfig.tsbuildinfo
