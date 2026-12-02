const base = () =>
  (process.env.PATHAO_BASE_URL || "https://api-hermes.pathao.com").replace(
    /\/$/,
    ""
  );

export type PathaoStore = { id: string; name: string; address: string };

export async function listPathaoStores(): Promise<PathaoStore[]> {
  const tokenRes = await fetch(`${base()}/aladdin/api/v1/issue-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      client_id: process.env.PATHAO_CLIENT_ID,
      client_secret: process.env.PATHAO_CLIENT_SECRET,
      username: process.env.PATHAO_USERNAME,
      password: process.env.PATHAO_PASSWORD,
      grant_type: "password",
    }),
  });
  const t = await tokenRes.json().catch(() => null);
  if (!tokenRes.ok || !t?.access_token) {
    throw new Error(
      `Pathao login failed: ${t?.message ?? "check your keys"}`
    );
  }

  const res = await fetch(`${base()}/aladdin/api/v1/stores`, {
    headers: {
      Authorization: `Bearer ${t.access_token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(`Pathao: ${json?.message ?? "could not load stores"}`);
  }

  const list: {
    store_id: number;
    store_name: string;
    store_address?: string;
  }[] = json?.data?.data ?? [];

  return list.map((s) => ({
    id: String(s.store_id),
    name: s.store_name,
    address: s.store_address ?? "",
  }));
}