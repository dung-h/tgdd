"use client";

import { useEffect, useMemo, useState } from "react";
import { getToken } from "@/lib/token";
import { listAuditLogs, type AuditLog } from "@/lib/api";

export default function AuditLogsPage() {
  const token = useMemo(() => getToken(), []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<AuditLog[] | null>(null);

  async function refresh(nextQ?: string) {
    if (!token) return;
    setBusy(true);
    setErr(null);
    try {
      setRows(await listAuditLogs(token, { take: 80, q: (nextQ ?? q).trim() || undefined }));
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to load audit logs");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (!token) {
    return (
      <main className="container py-6 sm:py-8 md:py-10">
        <section className="card p-5 sm:p-6 md:p-8">
          <div className="text-[color:var(--muted)]">Not logged in. Go to /login.</div>
        </section>
      </main>
    );
  }

  return (
    <main className="container py-6 sm:py-8 md:py-10">
      <section className="card p-5 sm:p-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">ADMIN</div>
            <h1 className="mt-2 text-2xl font-semibold">Audit logs</h1>
            <div className="mt-1 text-sm text-[color:var(--muted)]">
              Lightweight audit trail for sensitive write actions (auth/admin/orders/shipping).
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              className="input text-sm"
              placeholder="Search (path, email, UA, ip...)"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search audit logs"
            />
            <button
              className="btn text-sm"
              type="button"
              onClick={() => void refresh(q)}
              disabled={busy}
            >
              {busy ? "Loading..." : "Search"}
            </button>
            <button className="btn text-sm" type="button" onClick={() => void refresh()} disabled={busy}>
              Refresh
            </button>
          </div>
        </div>

        {err ? <div className="mt-6 text-sm text-[color:var(--danger)]">{err}</div> : null}

        <div className="mt-6 grid gap-3">
          {!rows ? (
            <div className="text-sm text-[color:var(--muted)]">No data.</div>
          ) : rows.length === 0 ? (
            <div className="text-sm text-[color:var(--muted)]">No audit logs yet.</div>
          ) : (
            rows.map((r) => (
              <div key={r.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-sm text-[color:var(--text)]">
                      <span className="font-semibold">{r.method}</span>{" "}
                      <span className="text-[color:var(--muted)]">{r.path}</span>{" "}
                      <span className="text-[color:var(--muted2)]">
                        ({r.statusCode} in {r.durationMs}ms)
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[color:var(--muted)]">
                      {new Date(r.createdAt).toLocaleString("en-US")}  -  user: {r.user?.email ?? "-"}  -  ip:{" "}
                      {r.ip ?? "-"}
                    </div>
                    {r.userAgent ? (
                      <div className="mt-1 text-xs text-[color:var(--muted2)] break-words">ua: {r.userAgent}</div>
                    ) : null}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}


