"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

export function ProductActions({
  id,
  active,
}: {
  id: string;
  active: boolean;
}) {
  const router = useRouter();
  const [type, setType] = useState("PURCHASE");
  const [delta, setDelta] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function adjust(e: FormEvent) {
    e.preventDefault();
    const value = Number(delta);
    if (!Number.isFinite(value) || value === 0) {
      setError("Enter a non-zero quantity.");
      return;
    }
    if (
      (type === "DAMAGE" && value > 0) ||
      (type !== "DAMAGE" && value < 0 && type !== "MANUAL_ADJUSTMENT")
    ) {
      setError(
        "Quantity direction does not match the selected adjustment type.",
      );
      return;
    }
    if (
      !window.confirm(
        `Apply ${value > 0 ? "+" : ""}${value} stock units as ${type.replaceAll("_", " ").toLowerCase()}?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/backend/products/${encodeURIComponent(id)}/stock-adjustments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, quantityDelta: value, note }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data.message === "string"
            ? data.message
            : "Stock adjustment failed.",
        );
        return;
      }
      setDelta("");
      setNote("");
      router.refresh();
    } catch {
      setError("Inventory service unavailable.");
    } finally {
      setBusy(false);
    }
  }
  async function toggle() {
    if (!window.confirm(`${active ? "Deactivate" : "Activate"} this product?`))
      return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/backend/products/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !active }),
        },
      );
      if (!res.ok) {
        setError("Product status could not be changed.");
        return;
      }
      router.refresh();
    } catch {
      setError("Product service unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-5 lg:grid-cols-2">
      <div>
        <h3 className="font-semibold text-slate-900">Inventory adjustment</h3>
        <p className="mt-1 text-sm text-slate-500">
          Changes are recorded through the backend stock ledger.
        </p>
        <form onSubmit={adjust} className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-slate-600">
            Adjustment type
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="PURCHASE">Purchase (+)</option>
              <option value="OPENING_STOCK">Opening stock (+)</option>
              <option value="CUSTOMER_RETURN">Customer return (+)</option>
              <option value="DAMAGE">Damage (−)</option>
              <option value="MANUAL_ADJUSTMENT">Manual adjustment (+/−)</option>
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-600">
              Quantity delta
              <input
                required
                type="number"
                step="0.001"
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Reason / note
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </label>
          </div>
          <button
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {busy && <LoaderCircle className="size-4 animate-spin" />}Apply
            adjustment
          </button>
        </form>
      </div>
      <div className="rounded-xl bg-slate-50 p-5">
        <h3 className="font-semibold text-slate-900">Catalog status</h3>
        <p className="mt-1 text-sm text-slate-500">
          {active
            ? "This product is active and available in the catalog."
            : "This product is inactive."}
        </p>
        <button
          onClick={toggle}
          disabled={busy}
          className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          {active ? "Deactivate product" : "Activate product"}
        </button>
        <p className="mt-5 text-xs text-slate-400">
          Product unit definitions and stock movement history can be managed
          through the same API. This page currently focuses on quantity
          adjustment and availability.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-700 lg:col-span-2">
          {error}
        </p>
      )}
    </section>
  );
}
