"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { capitalizeSelectedFields } from "@/lib/utils";

type RouteChoice = {
  id: string;
  routeNumber: string;
  name: string;
  isActive: boolean;
};
type Props = {
  customerId: string;
  outletName: string;
  billingName: string;
  shopAddress: string;
  billingAddress: string;
  state: string;
  stateCode: string;
  defaultRouteId: string;
  deliveryWindowStart: string;
  deliveryWindowEnd: string;
  notes: string;
};

export function EditCustomerForm(props: Props) {
  const router = useRouter();
  const [values, setValues] = useState({
    outletName: props.outletName,
    billingName: props.billingName,
    shopAddress: props.shopAddress,
    billingAddress: props.billingAddress,
    state: props.state,
    stateCode: props.stateCode,
    defaultRouteId: props.defaultRouteId,
    deliveryWindowStart: props.deliveryWindowStart,
    deliveryWindowEnd: props.deliveryWindowEnd,
    notes: props.notes,
  });
  const [routes, setRoutes] = useState<RouteChoice[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/backend/routes")
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const payload: unknown = await response.json();
        if (!Array.isArray(payload)) throw new Error();
        const choices = payload
          .filter(
            (row): row is Record<string, unknown> =>
              typeof row === "object" && row !== null && !Array.isArray(row),
          )
          .map((row) => ({
            id: String(row.id ?? ""),
            routeNumber: String(row.routeNumber ?? "Route"),
            name: String(row.name ?? ""),
            isActive: row.isActive !== false,
          }))
          .filter((row) => row.id);
        if (active) setRoutes(choices);
      })
      .catch(() => {
        if (active)
          setError(
            "Delivery routes could not be loaded. Other customer fields can still be updated.",
          );
      });
    return () => {
      active = false;
    };
  }, []);

  function change(name: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!values.state.trim()) {
      setError("State is required.");
      return;
    }
    if (!/^\d{2}$/.test(values.stateCode)) {
      setError("State code must contain exactly two digits.");
      return;
    }
    setBusy(true);
    const supportedFields = capitalizeSelectedFields(
      {
        outletName: values.outletName.trim(),
        billingName: values.billingName.trim(),
        shopAddress: values.shopAddress.trim(),
        billingAddress: values.billingAddress.trim(),
        state: values.state.trim(),
        stateCode: values.stateCode,
        defaultRouteId: values.defaultRouteId || null,
        deliveryWindowStart: values.deliveryWindowStart || null,
        deliveryWindowEnd: values.deliveryWindowEnd || null,
        notes: values.notes.trim(),
      },
      ["outletName", "billingName", "shopAddress", "billingAddress", "state"],
    );
    try {
      const response = await fetch(
        `/api/backend/customers/${encodeURIComponent(props.customerId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(supportedFields),
        },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(message(result, "Customer details could not be saved."));
        return;
      }
      setNotice("Customer details saved.");
      router.refresh();
    } catch {
      setError("The backend service could not be reached.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-5">
        <h3 className="font-semibold text-slate-900">Edit customer details</h3>
        <p className="mt-1 text-sm text-slate-500">
          Update billing, address, place of supply, and default delivery
          information.
        </p>
      </div>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Outlet / shop name"
            value={values.outletName}
            onChange={(value) => change("outletName", value)}
            required
          />
          <Input
            label="Billing name"
            value={values.billingName}
            onChange={(value) => change("billingName", value)}
            required
          />
          <Input
            label="Shop address"
            value={values.shopAddress}
            onChange={(value) => change("shopAddress", value)}
            required
            wide
          />
          <Input
            label="Billing address"
            value={values.billingAddress}
            onChange={(value) => change("billingAddress", value)}
            required
            wide
          />
          <Input
            label="State"
            value={values.state}
            onChange={(value) => change("state", value)}
            required
          />
          <Input
            label="State code"
            value={values.stateCode}
            onChange={(value) =>
              change("stateCode", value.replace(/\D/g, "").slice(0, 2))
            }
            required
            maxLength={2}
            inputMode="numeric"
            hint="Two digits, for example 09 for Uttar Pradesh."
          />
          <label className="block text-sm font-medium text-slate-700">
            Default delivery route
            <select
              value={values.defaultRouteId}
              onChange={(event) => change("defaultRouteId", event.target.value)}
              className="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="">Unassigned</option>
              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.routeNumber} · {route.name}
                  {route.isActive ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </label>
          <Input
            label="Delivery window starts"
            type="time"
            value={values.deliveryWindowStart}
            onChange={(value) => change("deliveryWindowStart", value)}
          />
          <Input
            label="Delivery window ends"
            type="time"
            value={values.deliveryWindowEnd}
            onChange={(value) => change("deliveryWindowEnd", value)}
          />
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Notes
            <textarea
              value={values.notes}
              onChange={(event) => change("notes", event.target.value)}
              rows={3}
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
        </div>
        {notice && (
          <p
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
          >
            {notice}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Link
            href="/customers"
            className="rounded-lg px-4 py-2.5 text-sm text-slate-600"
          >
            Back
          </Link>
          <button
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save customer"}
          </button>
        </div>
      </form>
    </section>
  );
}

function Input({
  label,
  value,
  onChange,
  required,
  type = "text",
  maxLength,
  inputMode,
  hint,
  wide,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  maxLength?: number;
  inputMode?: "numeric";
  hint?: string;
  wide?: boolean;
}) {
  return (
    <label
      className={`block text-sm font-medium text-slate-700 ${wide ? "sm:col-span-2" : ""}`}
    >
      {label}
      {required && <span className="ml-1 text-rose-500">*</span>}
      <input
        type={type}
        required={required}
        maxLength={maxLength}
        inputMode={inputMode}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
      />
      {hint && (
        <span className="mt-1 block text-xs font-normal text-slate-500">
          {hint}
        </span>
      )}
    </label>
  );
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function message(payload: unknown, fallback: string): string {
  if (isRecord(payload) && typeof payload.message === "string")
    return payload.message;
  if (isRecord(payload) && Array.isArray(payload.message))
    return payload.message.join(" ");
  return fallback;
}
