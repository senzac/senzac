"use client";

import { useEffect } from "react";
import {
  trackInitiateCheckout,
  trackPurchase,
  whenTrackingReady,
} from "@/lib/track";

type Props =
  | { event: "initiate_checkout" }
  | {
      event: "purchase";
      payload: { orderNumber: string; value: number; ids: string[] };
    };

export default function TrackEvent(props: Props) {
  const key =
    props.event === "purchase" ? `senzac_p_${props.payload.orderNumber}` : "";

  useEffect(() => {
    // Purchase refresh korle duibar jabe na
    if (key) {
      try {
        if (sessionStorage.getItem(key)) return;
      } catch {
        // storage nei
      }
    }

    return whenTrackingReady(() => {
      if (props.event === "purchase") {
        trackPurchase(props.payload);
        try {
          sessionStorage.setItem(key, "1");
        } catch {
          // storage nei
        }
      } else {
        trackInitiateCheckout();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}