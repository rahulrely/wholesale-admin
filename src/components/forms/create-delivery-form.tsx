"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
type Pick = { id: string; label: string };
export function CreateDeliveryForm() {
  const router = useRouter();
  const [orders, setOrders] = useState<Pick[]>([]);
  const [routes, setRoutes] = useState<Pick[]>([]);
  const [orderId, setOrderId] = useState("");
  const [routeId, setRouteId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([fetch("/api/backend/orders"), fetch("/api/backend/routes")])
      .then(async ([o, r]) => {
        if (!o.ok || !r.ok) throw new Error();
        const [ordersData, routesData] = await Promise.all([
          o.json() as Promise<Record<string, unknown>[]>,
          r.json() as Promise<Record<string, unknown>[]>,
        ]);
        setOrders(
          ordersData
            .filter((x) =>
              ["CONFIRMED", "PROCESSING", "READY_FOR_DELIVERY"].includes(
                String(x.status),
              ),
            )
            .map((x) => ({
              id: String(x.id),
              label: `Order code: ${String(x.orderCode ?? "unavailable")} · ${String(x.status)}`,
            })),
        );
        setRoutes(
          routesData
            .filter((x) => x.isActive !== false)
            .map((x) => ({
              id: String(x.id),
              label: `${String(x.routeNumber ?? "Route")} · ${String(x.name ?? "")}`,
            })),
        );
      })
      .catch(() => setError("Orders and routes could not be loaded."));
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!orderId) {
      setError("Choose a confirmed order.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/backend/deliveries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          ...(routeId ? { routeId } : {}),
          ...(scheduledAt
            ? { scheduledAt: new Date(scheduledAt).toISOString() }
            : {}),
          ...(deliveryNote.trim() ? { deliveryNote: deliveryNote.trim() } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data.message === "string"
            ? data.message
            : "Delivery could not be scheduled.",
        );
        return;
      }
      router.replace("/deliveries");
      router.refresh();
    } catch {
      setError("Delivery service unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/deliveries"
        className="text-sm text-slate-500 hover:text-indigo-600"
      >
        ← Back to deliveries
      </Link>
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-5">
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            Fulfillment
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            Schedule a delivery
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Only confirmed or fulfillment-ready orders can be scheduled.
          </p>
        </div>
        <form onSubmit={submit} className="space-y-5 p-6">
          <label className="block text-sm font-medium text-slate-700">
            Order
            <select
              required
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="">Choose an order</option>
              {orders.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Route <span className="font-normal text-slate-400">(optional)</span>
            <select
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="">No route selected</option>
              {routes.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Scheduled date and time{" "}
            <span className="font-normal text-slate-400">(optional)</span>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Delivery instructions{" "}
            <textarea
              value={deliveryNote}
              onChange={(e) => setDeliveryNote(e.target.value)}
              maxLength={2000}
              rows={3}
              className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-rose-700">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Link
              href="/deliveries"
              className="rounded-lg px-4 py-2.5 text-sm text-slate-600"
            >
              Cancel
            </Link>
            <button
              disabled={busy || !orders.length}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {busy && <LoaderCircle className="size-4 animate-spin" />}Schedule
              delivery
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
