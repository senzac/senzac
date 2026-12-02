"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-store";
import WishlistButton from "@/components/WishlistButton";
import Stars from "@/components/Stars";
import {
  trackAddToCart,
  trackViewContent,
  whenTrackingReady,
} from "@/lib/track";

export type ViewVariant = {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  front_image_url: string | null;
  back_image_url: string | null;
};

export type ViewBundle = {
  id: string;
  name: string;
  quantity: number;
  total_price: number;
};

export type ViewProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  discount_price: number | null;
  front_image_url: string | null;
  back_image_url: string | null;
  size_chart: unknown;
};

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

function taka(n: number) {
  return "\u09F3" + Number(n).toLocaleString("en-US");
}

function sizeRank(s: string) {
  const i = SIZE_ORDER.indexOf(s);
  return i === -1 ? 99 : i;
}

type Chart = {
  unit: string;
  columns: string[];
  rows: { size: string; values: string[] }[];
};

function readChart(chart: unknown): Chart | null {
  const c = chart as {
    unit?: string;
    columns?: unknown;
    rows?: unknown;
  } | null;
  if (
    !c ||
    !Array.isArray(c.columns) ||
    !Array.isArray(c.rows) ||
    c.rows.length === 0
  ) {
    return null;
  }
  return {
    unit: c.unit === "cm" ? "cm" : "inch",
    columns: c.columns as string[],
    rows: c.rows as { size: string; values: string[] }[],
  };
}

function ChartTable({ chart }: { chart: Chart }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-center text-sm">
        <thead>
          <tr className="bg-[#8a8a8a] text-white">
            <th className="px-3 py-3 text-left font-semibold">
              In {chart.unit === "cm" ? "cm" : "Inches"}
            </th>
            {chart.columns.map((col) => (
              <th key={col} className="px-3 py-3 font-semibold">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((r) => (
            <tr key={r.size} className="odd:bg-[#ececec]">
              <td className="px-3 py-2.5 text-left">{r.size}</td>
              {r.values.map((v, i) => (
                <td key={i} className="px-3 py-2.5 font-bold">
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TeeDiagram() {
  return (
    <svg
      viewBox="0 0 240 200"
      className="mx-auto w-full max-w-[240px]"
      role="img"
      aria-label="T-shirt measurement guide"
    >
      <defs>
        <marker
          id="tee-arrow"
          viewBox="0 0 6 6"
          refX="3"
          refY="3"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L6 3 L0 6 z" fill="#0a0a0a" />
        </marker>
      </defs>
      <path
        d="M78 22 L56 30 L16 62 L38 94 L58 80 L58 176 L182 176 L182 80 L202 94 L224 62 L184 30 L162 22 C156 38 138 44 120 44 C102 44 84 38 78 22 Z"
        fill="#ffffff"
        stroke="#0a0a0a"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <line
        x1="62"
        y1="108"
        x2="178"
        y2="108"
        stroke="#0a0a0a"
        strokeWidth="1"
        markerStart="url(#tee-arrow)"
        markerEnd="url(#tee-arrow)"
      />
      <text x="120" y="102" textAnchor="middle" fontSize="10" fill="#0a0a0a">
        Chest
      </text>
      <line
        x1="84"
        y1="48"
        x2="84"
        y2="172"
        stroke="#0a0a0a"
        strokeWidth="1"
        markerStart="url(#tee-arrow)"
        markerEnd="url(#tee-arrow)"
      />
      <text
        transform="translate(78 112) rotate(-90)"
        textAnchor="middle"
        fontSize="10"
        fill="#0a0a0a"
      >
        Length
      </text>
      <line
        x1="190"
        y1="22"
        x2="228"
        y2="54"
        stroke="#0a0a0a"
        strokeWidth="1"
        markerStart="url(#tee-arrow)"
        markerEnd="url(#tee-arrow)"
      />
      <text
        transform="translate(214 30) rotate(40)"
        textAnchor="middle"
        fontSize="10"
        fill="#0a0a0a"
      >
        Sleeve
      </text>
    </svg>
  );
}

function SizeGuideModal({
  chart,
  onClose,
}: {
  chart: Chart;
  onClose: () => void;
}) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/50 md:items-center md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Size chart"
    >
      <div
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto bg-white p-5 md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close size chart"
          className="absolute right-3 top-3 flex size-9 items-center justify-center"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <h2 className="mb-1 text-center text-lg font-semibold uppercase tracking-[0.12em]">
          Size chart
        </h2>
        <p className="mb-6 text-center text-xs text-muted">
          Measurements in {chart.unit === "cm" ? "centimeters" : "inches"}.
          Slight differences may occur.
        </p>

        <div className="grid items-center gap-6 md:grid-cols-[220px_1fr]">
          <TeeDiagram />
          <ChartTable chart={chart} />
        </div>
      </div>
    </div>
  );
}

type GalleryImage = { key: "front" | "back"; src: string };

function Lightbox({
  images,
  startIndex,
  name,
  onClose,
}: {
  images: GalleryImage[];
  startIndex: number;
  name: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const count = images.length;

  const go = useCallback(
    (d: number) => {
      setZoomed(false);
      setIndex((i) => (i + d + count) % count);
    },
    [count]
  );

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (count > 1 && e.key === "ArrowRight") go(1);
      if (count > 1 && e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, go, count]);

  useEffect(() => {
    if (zoomed && boxRef.current) {
      const el = boxRef.current;
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    }
  }, [zoomed]);

  const img = images[index];

  return (
    <div
      className="fade-in fixed inset-0 z-50 bg-black/95"
      role="dialog"
      aria-modal="true"
      aria-label={`${name} images`}
    >
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 py-3 text-white">
        <span className="text-xs uppercase tracking-[0.2em]">
          {index + 1} / {count}
        </span>
        <span className="hidden text-[11px] uppercase tracking-[0.2em] opacity-70 md:block">
          Click the image to zoom
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex size-10 items-center justify-center"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div ref={boxRef} className="absolute inset-0 overflow-auto pt-14">
        <div
          className={
            zoomed
              ? "w-max"
              : "flex h-[calc(100vh-3.5rem)] w-full items-center justify-center"
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.src}
            alt={`${name} ${img.key}`}
            onClick={() => setZoomed((z) => !z)}
            draggable={false}
            className={
              zoomed
                ? "w-[200vw] max-w-none cursor-zoom-out md:w-[110vw]"
                : "max-h-full max-w-full cursor-zoom-in object-contain"
            }
          />
        </div>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous image"
            className="absolute left-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black hover:bg-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next image"
            className="absolute right-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black hover:bg-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}

function Accordion({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group border-b border-line py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium uppercase tracking-[0.18em]">
        {title}
        <span className="text-lg transition-transform duration-300 group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="mt-3 text-sm leading-6 text-muted">{children}</div>
    </details>
  );
}

function Check() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

export default function ProductView({
  product,
  variants,
  bundles,
  rating,
}: {
  product: ViewProduct;
  variants: ViewVariant[];
  bundles: ViewBundle[];
  rating: { average: number; count: number };
}) {
  const router = useRouter();
  const cart = useCart();

  const chart = readChart(product.size_chart);

  const colors = Array.from(new Set(variants.map((v) => v.color)));
  const initial = variants.find((v) => v.stock > 0) ?? variants[0];

  const [size, setSize] = useState(initial?.size ?? "");
  const [color, setColor] = useState(initial?.color ?? "");
  const [qty, setQty] = useState(1);
  const [side, setSide] = useState<"front" | "back">("front");
  const [added, setAdded] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [lightbox, setLightbox] = useState(false);

  const buttonsRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

  const hasDiscount =
    product.discount_price !== null && product.discount_price < product.price;
  const percent = hasDiscount
    ? Math.round(
        ((product.price - (product.discount_price as number)) / product.price) *
          100
      )
    : 0;
  const currentPrice = hasDiscount
    ? (product.discount_price as number)
    : product.price;

  // Facebook/Google-e "product dekhechhe" event
  useEffect(() => {
    return whenTrackingReady(() =>
      trackViewContent({
        id: product.id,
        name: product.name,
        price: currentPrice,
      })
    );
  }, [product.id, product.name, currentPrice]);

  // Mobile-e button-gulo screen-er upor-e chole gele sticky bar
  useEffect(() => {
    const el = buttonsRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const closeLightbox = useCallback(() => setLightbox(false), []);
  const closeGuide = useCallback(() => setGuideOpen(false), []);

  const sizes = Array.from(
    new Set(variants.filter((v) => v.color === color).map((v) => v.size))
  ).sort((a, b) => sizeRank(a) - sizeRank(b));

  const variant = variants.find((v) => v.size === size && v.color === color);
  const inStock = !!variant && variant.stock > 0;
  const maxQty = variant ? Math.max(1, Math.min(variant.stock, 10)) : 1;

  const colorVariant = variants.find(
    (v) => v.color === color && (v.front_image_url || v.back_image_url)
  );
  const frontImg = colorVariant?.front_image_url ?? product.front_image_url;
  const backImg = colorVariant?.back_image_url ?? product.back_image_url;

  const images = (
    [
      { key: "front", src: frontImg },
      { key: "back", src: backImg },
    ] as { key: "front" | "back"; src: string | null }[]
  ).filter((i): i is GalleryImage => !!i.src);

  const activeKey = images.some((i) => i.key === side)
    ? side
    : images[0]?.key ?? "front";
  const activeIndex = Math.max(
    0,
    images.findIndex((i) => i.key === activeKey)
  );

  const sizeHasStock = (s: string) =>
    variants.some((v) => v.size === s && v.color === color && v.stock > 0);
  const colorHasStock = (c: string) =>
    variants.some((v) => v.color === c && v.stock > 0);

  function selectColor(c: string) {
    const next =
      variants.find((v) => v.color === c && v.size === size) ??
      variants.find((v) => v.color === c && v.stock > 0) ??
      variants.find((v) => v.color === c);
    setColor(c);
    if (next) setSize(next.size);
    setQty(1);
    setAdded(false);
  }

  function addToCart() {
    if (!variant || !inStock) return;
    cart.add(variant.id, qty);
    trackAddToCart({
      id: product.id,
      name: product.name,
      price: currentPrice,
      quantity: qty,
    });
    setAdded(true);
  }

  function buyNow() {
    if (!variant || !inStock) return;
    cart.add(variant.id, qty);
    trackAddToCart({
      id: product.id,
      name: product.name,
      price: currentPrice,
      quantity: qty,
    });
    router.push("/checkout");
  }

  function onTouchStart(e: React.TouchEvent) {
    touchX.current = e.touches[0].clientX;
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touchX.current;
    touchX.current = null;
    if (start === null || images.length < 2) return;
    const dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx) > 40) {
      setSide(activeKey === "front" ? "back" : "front");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 md:px-8 md:py-8">
      <nav className="mb-4 text-[11px] uppercase tracking-[0.18em] text-muted">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/shop" className="hover:text-foreground">
          Shop
        </Link>{" "}
        / <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:items-start md:gap-12">
        {/* Gallery */}
        <div className="flex flex-col gap-3 md:flex-row-reverse md:justify-center md:gap-4">
          <div
            className="group relative aspect-3/4 w-full cursor-zoom-in overflow-hidden bg-line md:h-[min(78vh,720px)] md:w-auto md:shrink-0"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            onClick={() => images.length > 0 && setLightbox(true)}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const el = e.currentTarget;
              const r = el.getBoundingClientRect();
              const x = Math.min(Math.max(e.clientX - r.left, 0), r.width);
              const y = Math.min(Math.max(e.clientY - r.top, 0), r.height);
              el.style.setProperty("--tx", `${-x}px`);
              el.style.setProperty("--ty", `${-y}px`);
              el.dataset.zoom = "true";
            }}
            onPointerLeave={(e) => {
              e.currentTarget.dataset.zoom = "false";
            }}
          >
            {images.length === 0 ? (
              <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                No image
              </div>
            ) : (
              images.map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={img.key}
                  src={img.src}
                  alt={`${product.name} ${img.key}`}
                  draggable={false}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                    activeKey === img.key ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))
            )}

            {/* Zoom layer (PC): scale nei, 2x size-er sharp chhobi, tai dag pore na */}
            {images.length > 0 && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-5 hidden overflow-hidden opacity-0 transition-opacity duration-150 group-data-[zoom=true]:opacity-100 md:block"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={images[activeIndex].src}
                  alt=""
                  draggable={false}
                  className="absolute max-w-none object-cover"
                  style={{
                    width: "200%",
                    height: "200%",
                    left: "var(--tx, 0px)",
                    top: "var(--ty, 0px)",
                  }}
                />
              </div>
            )}

            {percent > 0 && (
              <span className="absolute left-0 top-4 z-10 bg-foreground px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-background">
                -{percent}%
              </span>
            )}

            {images.length > 0 && (
              <span className="pointer-events-none absolute bottom-3 right-3 z-10 flex size-8 items-center justify-center rounded-full bg-white/85 text-black">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5M8 11h6M11 8v6" />
                </svg>
              </span>
            )}

            {images.length > 1 && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-2 md:hidden">
                {images.map((img) => (
                  <span
                    key={img.key}
                    className={`h-[3px] rounded-full transition-all ${
                      activeKey === img.key ? "w-6 bg-white" : "w-3 bg-white/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 md:flex-col">
              {images.map((img) => (
                <button
                  key={img.key}
                  type="button"
                  onClick={() => setSide(img.key)}
                  aria-label={`Show ${img.key}`}
                  className={`h-20 w-16 overflow-hidden border transition-colors md:h-24 md:w-20 ${
                    activeKey === img.key ? "border-foreground" : "border-line"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <h1 className="text-xl font-medium uppercase tracking-widest md:text-2xl">
            {product.name}
          </h1>

          <a
            href="#reviews"
            className="mt-2 flex items-center gap-2 text-xs text-muted hover:text-foreground"
          >
            {rating.count > 0 ? (
              <>
                <Stars value={rating.average} />
                <span>
                  {rating.average.toFixed(1)} ({rating.count}{" "}
                  {rating.count === 1 ? "review" : "reviews"})
                </span>
              </>
            ) : (
              <span>No reviews yet - be the first</span>
            )}
          </a>

          <p className="mt-3 text-lg">
            {hasDiscount ? (
              <>
                <span className="mr-3 text-muted line-through">
                  {taka(product.price)}
                </span>
                <span className="font-medium">{taka(currentPrice)}</span>
              </>
            ) : (
              <span className="font-medium">{taka(product.price)}</span>
            )}
          </p>

          <div className="mt-4 border-t border-foreground" />

          {variants.length === 0 ? (
            <p className="mt-8 text-sm uppercase tracking-wider text-muted">
              Not available yet
            </p>
          ) : (
            <>
              {/* Color */}
              <div className="mt-5">
                <p className="mb-2.5 text-[11px] uppercase tracking-[0.2em]">
                  Color: <span className="text-muted">{color}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => selectColor(c)}
                      className={`border px-3.5 py-1.5 text-xs uppercase tracking-wider transition-colors ${
                        c === color
                          ? "border-foreground bg-foreground text-background"
                          : "border-line hover:border-foreground"
                      } ${colorHasStock(c) ? "" : "text-muted line-through"}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size */}
              <div className="mt-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-[0.2em]">
                    Size: <span className="text-muted">{size}</span>
                  </p>
                  {chart && (
                    <button
                      type="button"
                      onClick={() => setGuideOpen(true)}
                      className="link-underline text-[11px] uppercase tracking-[0.2em]"
                    >
                      Size guide
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSize(s);
                        setQty(1);
                        setAdded(false);
                      }}
                      className={`min-w-11 border px-3.5 py-1.5 text-xs uppercase tracking-wider transition-colors ${
                        s === size
                          ? "border-foreground bg-foreground text-background"
                          : "border-line hover:border-foreground"
                      } ${sizeHasStock(s) ? "" : "text-muted line-through"}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stock + Quantity */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em]">
                  {!variant
                    ? "Not available"
                    : inStock
                    ? variant.stock <= 5
                      ? `Only ${variant.stock} left`
                      : "In stock"
                    : "Sold Out"}
                </p>
                <div className="flex items-center border border-line">
                  <button
                    type="button"
                    onClick={() => {
                      setQty((q) => Math.max(1, q - 1));
                      setAdded(false);
                    }}
                    disabled={!inStock}
                    className="size-9 text-lg disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    &minus;
                  </button>
                  <span className="w-9 text-center text-sm">{qty}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setQty((q) => Math.min(maxQty, q + 1));
                      setAdded(false);
                    }}
                    disabled={!inStock}
                    className="size-9 text-lg disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Bundle offers */}
          {bundles.length > 0 && (
            <div className="mt-5 border border-line bg-white p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em]">
                Bundle offers
              </p>
              <div className="grid grid-cols-3 gap-2">
                {bundles.map((b) => (
                  <div
                    key={b.id}
                    className="border border-line px-2 py-1.5 text-center"
                  >
                    <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
                      Buy {b.quantity}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold">
                      {taka(b.total_price)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Buttons */}
          <div ref={buttonsRef} className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={addToCart}
              disabled={!inStock}
              className="w-full bg-foreground py-3.5 text-xs uppercase tracking-[0.2em] text-background transition-opacity hover:opacity-85 disabled:opacity-40"
            >
              {inStock || !variant ? "Add to Cart" : "Sold Out"}
            </button>
            <button
              type="button"
              onClick={buyNow}
              disabled={!inStock}
              className="w-full border border-foreground py-3.5 text-xs uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background disabled:opacity-40"
            >
              Buy Now
            </button>
            <WishlistButton productId={product.id} variant="full" />

            {added && (
              <p className="fade-in text-sm">
                Added to your cart.{" "}
                <Link href="/cart" className="underline">
                  View cart
                </Link>
              </p>
            )}
          </div>

          {/* Small trust notes */}
          <ul className="mt-5 space-y-1.5 border-t border-line pt-4 text-[11px] uppercase tracking-[0.14em] text-muted">
            <li className="flex items-center gap-2">
              <Check /> Cash on Delivery, bKash &amp; Nagad
            </li>
            <li className="flex items-center gap-2">
              <Check /> Delivery all over Bangladesh
            </li>
          </ul>

          {/* Info sections */}
          <div className="mt-6 border-t border-line">
            <Accordion title="Product Details">
              {product.description ? (
                <p className="whitespace-pre-line">{product.description}</p>
              ) : (
                <p>Details will be added soon.</p>
              )}
            </Accordion>
            <Accordion title="Size & Fit">
              <p>
                Please check the size chart for exact measurements.
                {chart && (
                  <>
                    {" "}
                    <button
                      type="button"
                      onClick={() => setGuideOpen(true)}
                      className="underline"
                    >
                      Open size guide
                    </button>
                  </>
                )}
              </p>
            </Accordion>
            <Accordion title="Size Chart">
              {chart ? (
                <ChartTable chart={chart} />
              ) : (
                <p>Size chart will be added soon.</p>
              )}
            </Accordion>
            <Accordion title="Shipping Information">
              <p>
                Delivery charge depends on your delivery area and is shown at
                checkout. See our{" "}
                <Link href="/policies/shipping" className="underline">
                  Shipping Policy
                </Link>
                .
              </p>
            </Accordion>
            <Accordion title="Return Policy">
              <p>
                See our{" "}
                <Link href="/policies/returns" className="underline">
                  Return and Refund Policy
                </Link>
                .
              </p>
            </Accordion>
          </div>
        </div>
      </div>

      {guideOpen && chart && (
        <SizeGuideModal chart={chart} onClose={closeGuide} />
      )}

      {lightbox && images.length > 0 && (
        <Lightbox
          images={images}
          startIndex={activeIndex}
          name={product.name}
          onClose={closeLightbox}
        />
      )}

      {/* Mobile sticky bar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white px-4 pt-3 transition-transform duration-500 md:hidden ${
          showBar ? "translate-y-0" : "translate-y-full"
        }`}
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        aria-hidden={!showBar}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] uppercase tracking-[0.12em] text-muted">
            {product.name}
          </p>
          <p className="text-sm font-semibold">{taka(currentPrice)}</p>
        </div>
        <button
          type="button"
          onClick={addToCart}
          disabled={!inStock}
          tabIndex={showBar ? 0 : -1}
          className="bg-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-background disabled:opacity-40"
        >
          {inStock || !variant ? (added ? "Added" : "Add to Cart") : "Sold Out"}
        </button>
      </div>
    </div>
  );
}