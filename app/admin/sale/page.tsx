"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";

type Row = {
  id: string;
  name: string;
  price_ngn: number;
  sale_price_ngn: number | null;
  active: boolean;
};

const inputClass = "w-full border border-line bg-surface-2 px-3 py-2 text-sm outline-none focus:border-white";
const labelClass = "text-muted mb-1 block text-[11px] font-semibold uppercase tracking-[0.2em]";

export default function SaleAdmin() {
  const [rows, setRows] = useState<Row[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);

  const [bannerOn, setBannerOn] = useState(false);
  const [bannerText, setBannerText] = useState("");
  const [percent, setPercent] = useState("15");

  async function load() {
    const [p, s] = await Promise.all([
      supabase.from("products").select("id, name, price_ngn, sale_price_ngn, active").order("name"),
      supabase.from("site_settings").select("banner_enabled, banner_text").eq("id", 1).maybeSingle(),
    ]);
    if (p.error) setMsg(p.error.message);

    const list: Row[] = ((p.data ?? []) as Row[]).map((r) => ({
      ...r,
      price_ngn: Number(r.price_ngn),
      sale_price_ngn: r.sale_price_ngn === null || r.sale_price_ngn === undefined ? null : Number(r.sale_price_ngn),
    }));
    setRows(list);
    setDrafts(Object.fromEntries(list.map((r) => [r.id, r.sale_price_ngn === null ? "" : String(r.sale_price_ngn)])));

    if (s.data) {
      setBannerOn(!!s.data.banner_enabled);
      setBannerText(s.data.banner_text ?? "");
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function reset() {
    setMsg("");
    setOk("");
  }

  async function saveBanner() {
    reset();
    setBusy(true);
    const { data, error } = await supabase
      .from("site_settings")
      .update({ banner_enabled: bannerOn, banner_text: bannerText.trim() })
      .eq("id", 1)
      .select();
    setBusy(false);
    if (error) return setMsg(error.message);
    if (!data || data.length === 0) return setMsg("The settings row is missing. Run the SQL step again.");
    setOk("Banner saved. The shop shows it within a few seconds.");
  }

  async function applyPercent() {
    reset();
    const n = Number(percent);
    if (!Number.isFinite(n) || n < 1 || n > 99) return setMsg("Enter a percentage between 1 and 99.");
    if (!window.confirm(`Put every product ${n}% off? This replaces any sale prices set before.`)) return;
    setBusy(true);
    const { error } = await supabase.rpc("apply_sale", { percent: n });
    setBusy(false);
    if (error) return setMsg(error.message);
    setOk(`${n}% off is now applied to every product.`);
    load();
  }

  async function clearAll() {
    reset();
    if (!window.confirm("End the sale and remove every sale price?")) return;
    setBusy(true);
    const { error } = await supabase.rpc("clear_sale");
    setBusy(false);
    if (error) return setMsg(error.message);
    setOk("All sale prices removed. Remember to switch the banner off if the sale is over.");
    load();
  }

  async function saveRows() {
    reset();
    const updates: { id: string; value: number | null }[] = [];
    for (const r of rows) {
      const raw = (drafts[r.id] ?? "").trim();
      const value = raw === "" ? null : Number(raw);
      if (value !== null && (!Number.isFinite(value) || value <= 0 || value >= r.price_ngn)) {
        return setMsg(
          `The sale price for "${r.name}" must be above 0 and lower than its normal price (${formatPrice(r.price_ngn, "NGN")}).`
        );
      }
      if (value !== r.sale_price_ngn) updates.push({ id: r.id, value });
    }
    if (updates.length === 0) return setOk("Nothing to save.");

    setBusy(true);
    for (const u of updates) {
      const { error } = await supabase.from("products").update({ sale_price_ngn: u.value }).eq("id", u.id);
      if (error) {
        setBusy(false);
        return setMsg(error.message);
      }
    }
    setBusy(false);
    setOk(`Saved ${updates.length} product${updates.length > 1 ? "s" : ""}.`);
    load();
  }

  return (
    <div>
      <h1 className="font-display mb-8 text-5xl">Sale</h1>

      {msg && <p className="mb-4 text-sm text-red-400">{msg}</p>}
      {ok && <p className="mb-4 text-sm text-emerald-400">{ok}</p>}

      {/* Banner */}
      <section className="mb-8 border border-line bg-surface p-6">
        <h2 className="font-display mb-4 text-3xl">Banner at the top of the site</h2>
        <label className="mb-4 flex items-center gap-3 text-sm">
          <input type="checkbox" checked={bannerOn} onChange={(e) => setBannerOn(e.target.checked)} />
          Show the banner
        </label>
        <label className={labelClass}>Banner text</label>
        <input
          value={bannerText}
          onChange={(e) => setBannerText(e.target.value)}
          placeholder="15% OFF EVERYTHING — SALE NOW ON"
          className={inputClass}
        />
        <button onClick={saveBanner} disabled={busy} className="btn-primary btn-sm mt-4">
          Save banner
        </button>
      </section>

      {/* Bulk */}
      <section className="mb-8 border border-line bg-surface p-6">
        <h2 className="font-display mb-2 text-3xl">Quick actions</h2>
        <p className="text-muted mb-4 text-sm">
          Put every product on sale at once, or end the sale. You can still change single products below afterwards.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className={labelClass}>Percent off</label>
            <input
              type="number"
              min="1"
              max="99"
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
              className={`${inputClass} w-28`}
            />
          </div>
          <button onClick={applyPercent} disabled={busy} className="btn-primary btn-sm">
            Apply to all products
          </button>
          <button onClick={clearAll} disabled={busy} className="btn-outline btn-sm">
            End the sale (remove all sale prices)
          </button>
        </div>
      </section>

      {/* Per product */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-3xl">Sale price for each product</h2>
          <button onClick={saveRows} disabled={busy} className="btn-primary btn-sm">
            Save sale prices
          </button>
        </div>
        <p className="text-muted mb-4 text-sm">Leave the box empty for no sale price on that product.</p>

        {loading ? (
          <p className="text-muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="text-muted">No products yet.</p>
        ) : (
          <ul className="border border-line">
            {rows.map((r) => {
              const raw = (drafts[r.id] ?? "").trim();
              const v = raw === "" ? null : Number(raw);
              const pct = v !== null && Number.isFinite(v) && v > 0 && v < r.price_ngn ? Math.round((1 - v / r.price_ngn) * 100) : null;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-4 border-b border-line p-4 last:border-b-0">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {r.name}
                      {!r.active && <span className="text-muted ml-2 text-xs uppercase">Hidden</span>}
                    </p>
                    <p className="text-muted text-sm">Normal price: {formatPrice(r.price_ngn, "NGN")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="1"
                      placeholder="Sale price ₦"
                      value={drafts[r.id] ?? ""}
                      onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
                      className={`${inputClass} w-36`}
                    />
                    <span className="text-muted w-14 text-sm">{pct !== null ? `-${pct}%` : ""}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}