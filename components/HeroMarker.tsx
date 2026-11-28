"use client";

import { useEffect } from "react";

export default function HeroMarker() {
  useEffect(() => {
    document.documentElement.dataset.hero = "1";
    return () => {
      delete document.documentElement.dataset.hero;
    };
  }, []);

  return null;
}