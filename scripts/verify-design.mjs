import { existsSync, readFileSync } from "node:fs";

const checks = [
  ["app/layout.tsx", ["<html", "<body", "metadataBase"], ["AnnouncementBar"]],
  ["app/(shop)/layout.tsx", ["AnnouncementBar", 'id="top"'], ["<html", "<body"]],
  ["app/(shop)/template.tsx", ["page-enter"], ["<html"]],
  ["app/(shop)/page.tsx", ["TrustStrip", "MarqueeBand", "BundleBanner"], ["<html"]],
  ["app/(shop)/cart/page.tsx", ["PaymentBadges", "CartView"], ["<html"]],
  ["app/(shop)/checkout/page.tsx", ["PaymentBadges", "CheckoutForm"], ["<html"]],
  ["app/(shop)/products/[slug]/page.tsx", ["SectionHeading", "ProductView", "notFound"], ["<html"]],
  ["app/globals.css", ["@keyframes page-in", "@keyframes marquee"], ["export default"]],
  ["lib/site-content.ts", ["ANNOUNCEMENTS", "TRUST_ITEMS"], []],
  ["components/Reveal.tsx", ["IntersectionObserver", "reveal"], []],
  ["components/AnnouncementBar.tsx", ["marquee-track"], []],
  ["components/PaymentBadges.tsx", ["USE_LOGO_FILES"], []],
  ["components/TrustStrip.tsx", ["TRUST_ITEMS"], []],
  ["components/SectionHeading.tsx", ["linkLabel"], []],
  ["components/MarqueeBand.tsx", ["WORDS"], []],
  ["components/BundleBanner.tsx", ["bundle_offers"], []],
  ["components/HeroSlider.tsx", ["setPlaying", "onTouchEnd"], []],
  ["components/HeroBanners.tsx", ["FallbackHero"], []],
  ["components/ProductCard.tsx", ["percent", "WishlistButton"], []],
  ["components/ProductSection.tsx", ["SectionHeading", "Reveal"], []],
  ["components/CollectionsSection.tsx", ["Shop now", "Reveal"], []],
  ["components/BrandStory.tsx", ["icon-white.svg", "getSiteSettings"], []],
  ["components/Header.tsx", ["MobileMenu", "link-underline"], []],
  ["components/MobileMenu.tsx", ["slide-in-left", "PaymentBadges"], []],
  ["components/Footer.tsx", ["Back to top", "PaymentBadges", "getSiteSettings"], []],
  ["components/ProductView.tsx", ["showBar", "PaymentBadges", "WishlistButton"], []],
];

let problems = 0;

for (const [file, must, mustNot] of checks) {
  if (!existsSync(file)) {
    problems++;
    console.log(`MISSING   ${file}`);
    continue;
  }
  const text = readFileSync(file, "utf8");
  const missing = must.filter((s) => !text.includes(s));
  const wrong = mustNot.filter((s) => text.includes(s));
  if (missing.length || wrong.length) {
    problems++;
    console.log(`VUL CODE  ${file}`);
    if (missing.length) console.log(`            nei: ${missing.join(", ")}`);
    if (wrong.length) console.log(`            thakar kotha na: ${wrong.join(", ")}`);
  }
}

console.log(
  problems === 0
    ? "\nShob file thik jaygay ache.\n"
    : `\n${problems} ta file-e somossa. Upor-er file-gulo-te ager design message-er sothik code paste koro.\n`
);