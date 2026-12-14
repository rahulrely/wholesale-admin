"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2, RotateCcw, Archive } from "lucide-react";
import type { CustomerSpecialPrice } from "@/lib/api-types";

type Price = Pick<
  CustomerSpecialPrice,
  "id" | "productCode" | "productName" | "unitName" | "unitPrice" | "isActive"
>;
type RecordValue = Record<string, unknown>;
function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function errorMessage(value: unknown, fallback: string) {
  return isRecord(value) && typeof value.message === "string"
    ? value.message
    : fallback;
}

export function CustomerAdminActions({
  customerId,
  isActive,
}: {
  customerId: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<"archive" | "restore" | "delete" | null>(
    null,
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [prices, setPrices] = useState<Price[]>([]);
  const [priceError, setPriceError] = useState("");
  const [priceNotice, setPriceNotice] = useState("");
  const [priceBusy, setPriceBusy] = useState("");

  const loadPrices = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/backend/customers/${encodeURIComponent(customerId)}/special-prices`,
      );
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(payload))
        throw new Error(
          errorMessage(payload, "Saved prices could not be loaded."),
        );
      setPrices(
        payload
          .filter(isRecord)
          .filter(
            (row): row is Price =>
              typeof row.id === "string" &&
              typeof row.unitPrice === "string" &&
              typeof row.isActive === "boolean",
          )
          .map((row) => ({
            id: row.id as string,
            productCode:
              typeof row.productCode === "string" ? row.productCode : null,
            productName:
              typeof row.productName === "string" ? row.productName : null,
            unitName: typeof row.unitName === "string" ? row.unitName : null,
            unitPrice: row.unitPrice as string,
            isActive: row.isActive as boolean,
          })),
      );
    } catch (reason) {
      setPriceError(
        reason instanceof Error
          ? reason.message
          : "Saved prices could not be loaded.",
      );
    }
  }, [customerId]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPrices();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadPrices]);

  async function mutateCustomer() {
    if (!dialog) return;
    setBusy(true);
    setError("");
    const action = dialog;
    try {
      const response = await fetch(
        `/api/backend/customers/${encodeURIComponent(customerId)}${action === "delete" ? "" : `/${action}`}`,
        { method: action === "delete" ? "DELETE" : "PATCH" },
      );
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = errorMessage(payload, "Customer could not be updated.");
        setError(
          action === "delete" && response.status === 409
            ? `${message} You can archive this customer instead.`
            : message,
        );
        return;
      }
      setDialog(null);
      setSuccess(
        action === "archive"
          ? "Customer archived."
          : action === "restore"
            ? "Customer restored."
            : "Customer deleted.",
      );
      if (action === "delete") router.replace("/customers");
      router.refresh();
    } catch {
      setError("The customer service is unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function savePrice(
    price: Price,
    next: Partial<Pick<Price, "unitPrice" | "isActive">>,
  ) {
    setPriceBusy(price.id);
    setPriceError("");
    setPriceNotice("");
    try {
      const response = await fetch(
        `/api/backend/customers/${encodeURIComponent(customerId)}/special-prices/${encodeURIComponent(price.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(next.unitPrice === undefined
              ? {}
              : { unitPrice: Number(next.unitPrice) }),
            ...(next.isActive === undefined ? {} : { isActive: next.isActive }),
          }),
        },
      );
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(errorMessage(payload, "Price could not be updated."));
      await loadPrices();
      setPriceNotice("Saved price updated.");
      router.refresh();
    } catch (reason) {
      setPriceError(
        reason instanceof Error
          ? reason.message
          : "Price could not be updated.",
      );
    } finally {
      setPriceBusy("");
    }
  }
  async function removePrice(price: Price) {
    if (
      !window.confirm(
        `Remove the saved price for ${price.productName ?? price.productCode ?? "this product"}? Future orders will use regular pricing.`,
      )
    )
      return;
    setPriceBusy(price.id);
    setPriceError("");
    setPriceNotice("");
    try {
      const response = await fetch(
        `/api/backend/customers/${encodeURIComponent(customerId)}/special-prices/${encodeURIComponent(price.id)}`,
        { method: "DELETE" },
      );
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(
          errorMessage(payload, "Saved price could not be removed."),
        );
      await loadPrices();
      setPriceNotice("Saved price removed.");
      router.refresh();
    } catch (reason) {
      setPriceError(
        reason instanceof Error
          ? reason.message
          : "Saved price could not be removed.",
      );
    } finally {
      setPriceBusy("");
    }
  }

  const actionText =
    dialog === "archive"
      ? "Archive customer"
      : dialog === "restore"
        ? "Restore customer"
        : "Permanently delete customer";
  return (
    <>
      {success && (
        <p
          role="status"
          className="basis-full text-right text-sm text-emerald-700"
        >
          {success}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setError("");
            setDialog(isActive ? "archive" : "restore");
          }}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {isActive ? (
            <Archive className="size-4" />
          ) : (
            <RotateCcw className="size-4" />
          )}
          {isActive ? "Archive customer" : "Restore customer"}
        </button>
        <button
          type="button"
          onClick={() => {
            setError("");
            setDialog("delete");
          }}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-rose-200 bg-white px-3.5 text-sm font-medium text-rose-700 hover:bg-rose-50"
        >
          <Trash2 className="size-4" />
          Delete permanently
        </button>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-semibold text-slate-900">Special prices</h3>
        <p className="mt-1 text-sm text-slate-500">
          Saved customer prices apply to future order suggestions.
        </p>
        {priceError && (
          <p role="alert" className="mt-3 text-sm text-rose-700">
            {priceError}
          </p>
        )}
        {priceNotice && (
          <p role="status" className="mt-3 text-sm text-emerald-700">
            {priceNotice}
          </p>
        )}
        {prices.length ? (
          <div className="mt-4 divide-y divide-slate-100">
            {prices.map((price) => (
              <div
                key={price.id}
                className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {price.productName ?? "Product"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Product code: {price.productCode ?? "Unavailable"} ·{" "}
                    {price.unitName ?? "Unit unavailable"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`price-${price.id}`}>
                    Customer special price
                  </label>
                  <span className="text-sm text-slate-500">₹</span>
                  <input
                    id={`price-${price.id}`}
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue={price.unitPrice}
                    className="h-9 w-28 rounded-lg border border-slate-200 px-2 text-sm"
                    onBlur={(event) => {
                      if (event.target.value !== price.unitPrice)
                        void savePrice(price, {
                          unitPrice: event.target.value,
                        });
                    }}
                  />
                  <label className="flex items-center gap-1.5 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={price.isActive}
                      disabled={priceBusy === price.id}
                      onChange={(event) =>
                        void savePrice(price, {
                          isActive: event.target.checked,
                        })
                      }
                    />
                    Active
                  </label>
                </div>
                <button
                  type="button"
                  disabled={priceBusy === price.id}
                  onClick={() => void removePrice(price)}
                  className="justify-self-start text-xs font-semibold text-rose-700 hover:underline disabled:opacity-50"
                >
                  {priceBusy === price.id ? "Saving…" : "Remove"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          !priceError && (
            <p className="mt-4 text-sm text-slate-500">
              No saved customer prices.
            </p>
          )
        )}
      </section>
      {dialog && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-action-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3
              id="customer-action-title"
              className="text-lg font-semibold text-slate-900"
            >
              {actionText}?
            </h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {dialog === "archive"
                ? "This customer will no longer be able to sign in or place orders. Existing orders and invoices are preserved."
                : dialog === "restore"
                  ? "This reactivates the customer account and allows sign in and ordering again."
                  : "This permanently removes the customer. Deletion is available only when no orders, invoices, payments, ledger entries, returns, or saved price requests exist."}
            </p>
            {error && (
              <p role="alert" className="mt-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              {dialog === "delete" && error && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setError("");
                    setDialog("archive");
                  }}
                  className="mr-auto rounded-lg border border-amber-300 px-4 py-2.5 text-sm font-semibold text-amber-800"
                >
                  Archive instead
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => setDialog(null)}
                className="rounded-lg px-4 py-2.5 text-sm text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void mutateCustomer()}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${dialog === "delete" ? "bg-rose-600 hover:bg-rose-700" : "bg-indigo-600 hover:bg-indigo-700"}`}
              >
                {busy && <LoaderCircle className="size-4 animate-spin" />}
                {busy ? "Working…" : actionText}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
