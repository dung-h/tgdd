"use client";

import { useEffect, useMemo, useState } from "react";
import {
  deletePromotion,
  listPromotions,
  type Promotion,
  upsertPromotion,
} from "@/lib/api";
import { getToken } from "@/lib/token";

type Kind = "PERCENT" | "FIXED";

function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function PromotionsPage() {
  const token = useMemo(() => getToken(), []);
  const [items, setItems] = useState<Promotion[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [code, setCode] = useState("SAVE10");
  const [kind, setKind] = useState<Kind>("PERCENT");
  const [percent, setPercent] = useState(10);
  const [amount, setAmount] = useState(100000);
  const [minSubtotal, setMinSubtotal] = useState(0);
  const [maxDiscount, setMaxDiscount] = useState(500000);
  const [activeFrom, setActiveFrom] = useState("");
  const [activeTo, setActiveTo] = useState("");

  async function refresh() {
    if (!token) return;
    setBusy(true);
    setErr(null);
    try {
      setItems(await listPromotions(token));
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to load promotions");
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
            <h1 className="mt-2 text-2xl font-semibold">Promotions</h1>
            <div className="mt-1 text-sm text-[color:var(--muted)]">
              Create/update coupon codes for customer cart/checkout.
            </div>
          </div>
          <button className="btn text-sm" type="button" onClick={() => void refresh()} disabled={busy}>
            {busy ? "Loading..." : "Refresh"}
          </button>
        </div>

        <div className="mt-6 card p-5">
          <div className="text-sm font-semibold">Create / Update Coupon</div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <label className="grid gap-1 text-sm text-[color:var(--muted)]">
              Code
              <input className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            </label>
            <label className="grid gap-1 text-sm text-[color:var(--muted)]">
              Type
              <select className="input" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                <option value="PERCENT">PERCENT</option>
                <option value="FIXED">FIXED</option>
              </select>
            </label>
            {kind === "PERCENT" ? (
              <label className="grid gap-1 text-sm text-[color:var(--muted)]">
                Percent
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={100}
                  value={percent}
                  onChange={(e) => setPercent(Number(e.target.value))}
                />
              </label>
            ) : (
              <label className="grid gap-1 text-sm text-[color:var(--muted)]">
                Amount (VND)
                <input
                  className="input"
                  type="number"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                />
              </label>
            )}
            <label className="grid gap-1 text-sm text-[color:var(--muted)]">
              Min subtotal (VND)
              <input
                className="input"
                type="number"
                min={0}
                value={minSubtotal}
                onChange={(e) => setMinSubtotal(Number(e.target.value))}
              />
            </label>
            <label className="grid gap-1 text-sm text-[color:var(--muted)]">
              Max discount (percent only)
              <input
                className="input"
                type="number"
                min={0}
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(Number(e.target.value))}
                disabled={kind !== "PERCENT"}
              />
            </label>
            <label className="grid gap-1 text-sm text-[color:var(--muted)]">
              Active from
              <input
                className="input"
                type="datetime-local"
                value={activeFrom}
                onChange={(e) => setActiveFrom(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-sm text-[color:var(--muted)]">
              Active to
              <input
                className="input"
                type="datetime-local"
                value={activeTo}
                onChange={(e) => setActiveTo(e.target.value)}
              />
            </label>
          </div>

          <div className="mt-4">
            <button
              className="btn text-sm"
              type="button"
              onClick={async () => {
                try {
                  setErr(null);
                  setMsg(null);
                  const saved = await upsertPromotion(token, {
                    code,
                    kind,
                    ...(kind === "PERCENT" ? { percent, maxDiscount } : { amount }),
                    minSubtotal,
                    ...(activeFrom ? { activeFrom: new Date(activeFrom).toISOString() } : {}),
                    ...(activeTo ? { activeTo: new Date(activeTo).toISOString() } : {}),
                  });
                  setMsg(`Saved ${saved.code}`);
                  await refresh();
                } catch (e: unknown) {
                  setErr(e instanceof Error ? e.message : "Failed to save promotion");
                }
              }}
            >
              Save coupon
            </button>
          </div>
        </div>

        {err ? <div className="mt-4 text-sm text-[color:var(--danger)]">{err}</div> : null}
        {msg ? <div className="mt-2 text-sm text-[color:var(--muted)]">{msg}</div> : null}

        <div className="mt-6 grid gap-3">
          {items.map((p) => {
            const rules = (p.rules ?? {}) as Record<string, unknown>;
            return (
              <div key={p.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-sm">
                      <span className="font-semibold">{p.code}</span> <span className="text-[color:var(--muted)]">({p.type})</span>
                    </div>
                    <div className="mt-1 text-xs text-[color:var(--muted)] break-all">
                      rules: {JSON.stringify(rules)}
                    </div>
                    <div className="mt-1 text-xs text-[color:var(--muted2)]">
                      active: {toLocalInput(p.activeFrom) || "(always)"} - {toLocalInput(p.activeTo) || "(no end)"}
                    </div>
                  </div>
                  <button
                    className="btn text-sm"
                    type="button"
                    onClick={async () => {
                      try {
                        setErr(null);
                        await deletePromotion(token, p.id);
                        await refresh();
                      } catch (e: unknown) {
                        setErr(e instanceof Error ? e.message : "Failed to delete promotion");
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

