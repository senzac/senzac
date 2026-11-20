import { Suspense } from "react";
import { connection } from "next/server";
import { getSiteSettings } from "@/lib/site-data";

async function Content() {
  await connection();
  const s = await getSiteSettings();
  const c = s.contact;
  const socials = Object.entries(s.social).filter(([, v]) => v);
  const hasAny = c.phone || c.email || c.address || c.hours || socials.length > 0;

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <h1 className="mb-8 text-center font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        Contact
      </h1>

      {!hasAny ? (
        <p className="text-center text-sm text-muted">
          Contact details will be available soon.
        </p>
      ) : (
        <dl className="space-y-5 text-sm">
          {c.phone && (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Phone</dt>
              <dd className="mt-1">
                <a href={`tel:${c.phone}`} className="underline">
                  {c.phone}
                </a>
              </dd>
            </div>
          )}
          {c.email && (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Email</dt>
              <dd className="mt-1">
                <a href={`mailto:${c.email}`} className="underline">
                  {c.email}
                </a>
              </dd>
            </div>
          )}
          {c.address && (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Address</dt>
              <dd className="mt-1">{c.address}</dd>
            </div>
          )}
          {c.hours && (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">
                Support hours
              </dt>
              <dd className="mt-1">{c.hours}</dd>
            </div>
          )}
          {socials.length > 0 && (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Follow us</dt>
              <dd className="mt-1 flex flex-wrap gap-4">
                {socials.map(([k, v]) => (
                  <a
                    key={k}
                    href={v}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="capitalize underline"
                  >
                    {k}
                  </a>
                ))}
              </dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Content />
    </Suspense>
  );
}