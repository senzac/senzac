function Row({ size, fill }: { size: number; fill: string }) {
  return (
    <span className="inline-flex gap-[2px]">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg
          key={i}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={fill}
          aria-hidden
        >
          <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
        </svg>
      ))}
    </span>
  );
}

export default function Stars({
  value,
  size = 14,
}: {
  value: number;
  size?: number;
}) {
  const v = Math.max(0, Math.min(5, value));
  return (
    <span
      className="relative inline-flex"
      role="img"
      aria-label={`${v.toFixed(1)} out of 5 stars`}
    >
      <Row size={size} fill="#d4d4d4" />
      <span
        className="absolute inset-y-0 left-0 overflow-hidden"
        style={{ width: `${(v / 5) * 100}%` }}
      >
        <Row size={size} fill="#0a0a0a" />
      </span>
    </span>
  );
}