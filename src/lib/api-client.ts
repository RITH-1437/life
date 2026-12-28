/** Browser-side calls to this app's own API. */
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401) {
    // The session ended. A full load clears everything held in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }

  const json = await response.json().catch(() => null);
  if (!response.ok) throw new Error(json?.error ?? "Request failed");
  return json.data as T;
}

/** Reads every page of a list route. */
export async function apiList<T>(resource: string, query: Record<string, string> = {}) {
  const limit = 100;
  const rows: T[] = [];
  for (let offset = 0; ; offset += limit) {
    const params = new URLSearchParams({ ...query, limit: String(limit), offset: String(offset) });
    const page = await api<T[]>(`${resource}?${params}`);
    rows.push(...page);
    if (page.length < limit) return rows;
  }
}
