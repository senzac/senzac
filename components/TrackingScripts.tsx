"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import type { Marketing } from "@/lib/marketing-types";
import "@/lib/track";

// Page bodlale (reload chhara) PageView pathay
function RouteTracker() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.fbq?.("track", "PageView");
    window.gtag?.("event", "page_view", { page_path: pathname });
    window.dataLayer?.push({ event: "page_view", page_path: pathname });
  }, [pathname]);

  return null;
}

export default function TrackingScripts(m: Marketing) {
  const gtagId = m.ga4 || m.adsId;
  if (!m.metaPixel && !gtagId && !m.gtm) return null;

  return (
    <>
      {m.gtm && (
        <Script id="gtm-init" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${m.gtm}');`}
        </Script>
      )}

      {gtagId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gtagId}`}
            strategy="afterInteractive"
          />
          <Script id="gtag-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());${
              m.ga4 ? `gtag('config','${m.ga4}',{send_page_view:false});` : ""
            }${m.adsId ? `gtag('config','${m.adsId}');` : ""}gtag('event','page_view');`}
          </Script>
        </>
      )}

      {m.metaPixel && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${m.metaPixel}');fbq('track','PageView');`}
        </Script>
      )}

      {m.adsId && m.adsLabel && (
        <Script id="ads-conversion" strategy="afterInteractive">
          {`window.senzacAdsConversion='${m.adsId}/${m.adsLabel}';`}
        </Script>
      )}

      <RouteTracker />
    </>
  );
}