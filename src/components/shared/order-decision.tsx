"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import type { AdminOrderItem, AcceptedOrderItemPrice } from "@/lib/api-types";

function message(value: unknown) {
  return typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
    ? value.message
    : "The order could not be updated.";
}
function numeric(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}
function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);
}

export function OrderDecision({
  id,
  items,
}: {
  id: string;
  items: AdminOrderItem[];
}) {
  const router = useRouter();
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      items
        .filter((item) => typeof item.id === "string")
        .map((item) => [
          String(item.id),
          String(item.suggestedUnitPrice ?? item.estimatedUnitPrice ?? ""),
        ]),
    ),
  );
  const [save, setSave] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [success, setSuccess] = useState("");
  async function decide(
    decision: "CONFIRM" | "REJECT",
    event?: FormEvent<HTMLFormElement>,
  ) {
    event?.preventDefault();
    const prompt =
      decision === "CONFIRM"
        ? "Confirm this order using the shown accepted prices? This reserves stock."
        : "Reject this order? This cannot be undone.";
    if (!window.confirm(prompt)) return;
    const payload: Record<string, unknown> = { decision };
    if (decision === "CONFIRM" && items.length) {
      const entries: AcceptedOrderItemPrice[] = [];
      for (const item of items) {
        if (typeof item.id !== "string") continue;
        const value = prices[item.id] ?? "";
        if (
          !/^(?:\d+)(?:\.\d{1,2})?$/.test(value) ||
          !Number.isFinite(Number(value))
        ) {
          setMessageText(
            `Enter a non-negative price with at most 2 decimal places for ${String(item.productName ?? "the product")}.`,
          );
          return;
        }
        entries.push({
          orderItemId: item.id,
          acceptedUnitPrice: Number(value).toFixed(2),
          saveAsCustomerSpecialPrice: save[item.id] === true,
        });
      }
      payload.items = entries;
    }
    setBusy(true);
    setMessageText("");
    setSuccess("");
    try {
      const response = await fetch(
        `/api/backend/orders/${encodeURIComponent(id)}/decision`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setMessageText(message(result));
        return;
      }
      setSuccess(
        decision === "CONFIRM"
          ? "Order confirmed with the submitted prices."
          : "Order rejected.",
      );
      router.refresh();
    } catch {
      setMessageText("The order service is unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
      <h3 className="font-semibold text-slate-900">Merchant decision</h3>
      <p className="mt-1 text-sm text-slate-600">
        Review suggested accepted prices. Saved special prices are optional and
        affect future orders.
      </p>
      {items.length === 0 && (
        <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          No order items were returned, so prices cannot be edited or saved as customer special prices. The order detail API must include item IDs and price details; see the backend API requirements.
        </p>
      )}
      <form
        onSubmit={(event) => void decide("CONFIRM", event)}
        className="mt-4 space-y-3"
      >
        {items.map((item, index) => {
          const itemId = typeof item.id === "string" ? item.id : String(index);
          const unit = String(item.unitNameSnapshot ?? "unit");
          const quantity = numeric(item.confirmedQuantity ?? item.quantity);
          const price = numeric(prices[itemId]);
          return (
            <article
              key={itemId}
              className="rounded-xl border border-amber-200/70 bg-white p-4"
            >
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900">
                    {String(item.productName ?? "Product")}
                  </p>
                  <p className="text-xs text-slate-500">
                    Product code: {String(item.productCode ?? "Unavailable")} ·
                    Quantity: {String(item.quantity ?? "—")} {unit}
                  </p>
                </div>
                <p className="text-sm font-semibold">
                  Item total: {money(quantity * price)}
                </p>
              </div>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                <p>
                  Regular price:{" "}
                  <strong>
                    {money(numeric(item.regularUnitPrice))} / {unit}
                  </strong>
                </p>
                <p>
                  Customer special price:{" "}
                  <strong>
                    {item.customerSpecialPrice == null
                      ? "None"
                      : `${money(numeric(item.customerSpecialPrice))} / ${unit}`}
                  </strong>
                </p>
                <label className="font-medium">
                  Accepted unit price ({unit})
                  <span className="mt-1 flex items-center gap-2">
                    <span>₹</span>
                    <input
                      required
                      inputMode="decimal"
                      value={prices[itemId] ?? ""}
                      onChange={(event) =>
                        setPrices((current) => ({
                          ...current,
                          [itemId]: event.target.value,
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-2 text-sm"
                    />
                  </span>
                </label>
              </div>
              {item.hasCustomerSpecialPrice === true && (
                <p className="mt-2 text-xs font-medium text-emerald-700">
                  Using the saved customer price as the suggestion.
                </p>
              )}
              <label className="mt-3 flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={save[itemId] === true}
                  onChange={(event) =>
                    setSave((current) => ({
                      ...current,
                      [itemId]: event.target.checked,
                    }))
                  }
                />
                Save as Customer Special Price
              </label>
              <p className="mt-1 text-xs text-slate-500">
                Leave unchecked to apply the accepted price only to this order.
              </p>
            </article>
          );
        })}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy || items.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {busy && <LoaderCircle className="size-4 animate-spin" />}Confirm
            order
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void decide("REJECT")}
            className="rounded-lg border border-rose-200 bg-white px-4 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-60"
          >
            Reject order
          </button>
        </div>
      </form>
      {messageText && (
        <p role="alert" className="mt-3 text-sm text-rose-700">
          {messageText}
        </p>
      )}
      {success && (
        <p role="status" className="mt-3 text-sm text-emerald-700">
          {success}
        </p>
      )}
    </section>
  );
}
