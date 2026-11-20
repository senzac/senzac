export default function TextPage({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      <h1 className="mb-8 text-center font-brand text-3xl font-semibold uppercase tracking-[0.15em] md:text-4xl">
        {title}
      </h1>
      {paragraphs.length === 0 ? (
        <p className="text-center text-sm text-muted">
          This page will be available soon.
        </p>
      ) : (
        <div className="space-y-4 text-sm leading-7">
          {paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}