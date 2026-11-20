const WORDS = ["SENZAC", "Streetwear", "Bangladesh", "Wear it loud"];

export default function MarqueeBand() {
  const items = [...WORDS, ...WORDS, ...WORDS, ...WORDS];

  return (
    <div
      className="marquee marquee-slow overflow-hidden border-y border-line bg-white py-4 md:py-6"
      aria-hidden
    >
      <div className="marquee-track">
        {items.map((w, i) => (
          <span
            key={i}
            className={`mx-5 whitespace-nowrap font-brand text-5xl font-semibold uppercase tracking-[0.12em] md:mx-8 md:text-8xl ${
              i % 2 === 0 ? "" : "text-outline"
            }`}
          >
            {w}
          </span>
        ))}
      </div>
    </div>
  );
}