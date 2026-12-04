const SF_BASE = "https://portal.packzy.com/api/v1";

const pathaoBase = () =>
  (process.env.PATHAO_BASE_URL || "https://api-hermes.pathao.com").replace(
    /\/$/,
    ""
  );

export async function getPathaoToken(): Promise<string> {
  const res = await fetch(`${pathaoBase()}/aladdin/api/v1/issue-token`, {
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
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.access_token) {
    throw new Error(`Pathao login failed: ${json?.message ?? res.statusText}`);
  }
  return json.access_token as string;
}

export async function fetchSteadfastStatus(cid: string): Promise<string> {
  const res = await fetch(`${SF_BASE}/status_by_cid/${encodeURIComponent(cid)}`, {
    headers: {
      "Api-Key": process.env.STEADFAST_API_KEY as string,
      "Secret-Key": process.env.STEADFAST_SECRET_KEY as string,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  const s = json?.delivery_status;
  if (!res.ok || typeof s !== "string") {
    throw new Error(
      `Steadfast: HTTP ${res.status} - ${json?.message ?? "no status returned"}`
    );
  }
  return s;
}

export async function fetchPathaoStatus(
  cid: string,
  token?: string
): Promise<string> {
  const tk = token ?? (await getPathaoToken());
  const res = await fetch(
    `${pathaoBase()}/aladdin/api/v1/orders/${encodeURIComponent(cid)}/info`,
    {
      headers: { Authorization: `Bearer ${tk}`, Accept: "application/json" },
      cache: "no-store",
    }
  );
  const json = await res.json().catch(() => null);
  const s = json?.data?.order_status ?? json?.data?.order_status_slug;
  if (!res.ok || typeof s !== "string") {
    throw new Error(
      `Pathao: HTTP ${res.status} - ${json?.message ?? "no status returned"}`
    );
  }
  return s;
}