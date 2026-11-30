"use client";

import { useEffect, useRef, useState } from "react";

export default function ShareButton({
  title,
  text,
  path,
}: {
  title: string;
  text: string;
  path: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function getUrl() {
    return window.location.origin + path;
  }

  async function onClick() {
    // Phone-e nijer share menu
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      window.matchMedia("(pointer: coarse)").matches
    ) {
      try {
        await navigator.share({ title, text, url: getUrl() });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    setOpen((o) => !o);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(getUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", getUrl());
    }
  }

  const url = open ? getUrl() : "";
  const message = encodeURIComponent(`${text} ${url}`);

  const items = [
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${message}`,
    },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      label: "Telegram",
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={onClick}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 border border-line bg-white px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] transition-colors hover:border-foreground"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
        </svg>
        Share
      </button>

      {open && (
        <div
          role="menu"
          className="fade-in absolute right-0 top-full z-30 mt-2 w-52 border border-line bg-white py-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={copy}
            className="block w-full px-4 py-2.5 text-left text-sm hover:bg-background"
          >
            {copied ? "Link copied!" : "Copy link"}
          </button>
          {items.map((i) => (
            <a
              key={i.label}
              role="menuitem"
              href={i.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-sm hover:bg-background"
            >
              {i.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}