"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { capitalizeSelectedFields } from "@/lib/utils";

type Props = {
  routeId: string;
  routeNumber: string;
  name: string;
  deliveryWindowStart: string;
  deliveryWindowEnd: string;
  description: string;
};
export function EditRouteForm(props: Props) {
  const router = useRouter();
  const [values, setValues] = useState({
    routeNumber: props.routeNumber,
    name: props.name,
    deliveryWindowStart: props.deliveryWindowStart,
    deliveryWindowEnd: props.deliveryWindowEnd,
    description: props.description,
  });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  function change(name: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const routeFields = capitalizeSelectedFields(
        {
          routeNumber: values.routeNumber.trim(),
          name: values.name.trim(),
          deliveryWindowStart: values.deliveryWindowStart || null,
          deliveryWindowEnd: values.deliveryWindowEnd || null,
        },
        ["name"],
      );
      const response = await fetch(
        `/api/backend/routes/${encodeURIComponent(props.routeId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(routeFields),
        },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(readMessage(result, "Route details could not be saved."));
        return;
      }
      const descriptionResponse = await fetch(
        `/api/backend/routes/${encodeURIComponent(props.routeId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            description: values.description.trim() || null,
          }),
        },
      );
      if (!descriptionResponse.ok) {
        setNotice(
          "Route name and delivery-window changes were saved. The description was not saved because the backend API does not support route descriptions yet. See docs/backend-api-requirements.md.",
        );
        router.refresh();
        return;
      }
      const saved: unknown = await descriptionResponse.json().catch(() => null);
      if (
        !isRecord(saved) ||
        (saved.description ?? "") !== values.description.trim()
      ) {
        setNotice(
          "Route name and times were saved, but the backend did not return the requested description. Verify backend support before relying on it.",
        );
        router.refresh();
        return;
      }
      setNotice("Route details saved.");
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
        <h3 className="font-semibold text-slate-900">Edit route details</h3>
        <p className="mt-1 text-sm text-slate-500">
          Change its display name, delivery times, and description.
        </p>
      </div>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Route number"
            value={values.routeNumber}
            onChange={(value) => change("routeNumber", value)}
            required
          />
          <Input
            label="Route name"
            value={values.name}
            onChange={(value) => change("name", value)}
            required
          />
          <Input
            label="Window starts"
            type="time"
            value={values.deliveryWindowStart}
            onChange={(value) => change("deliveryWindowStart", value)}
          />
          <Input
            label="Window ends"
            type="time"
            value={values.deliveryWindowEnd}
            onChange={(value) => change("deliveryWindowEnd", value)}
          />
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Route description
            <textarea
              value={values.description}
              onChange={(event) => change("description", event.target.value)}
              maxLength={1000}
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
            href="/routes"
            className="rounded-lg px-4 py-2.5 text-sm text-slate-600"
          >
            Back
          </Link>
          <button
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save route"}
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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      {required && <span className="ml-1 text-rose-500">*</span>}
      <input
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
      />
    </label>
  );
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readMessage(payload: unknown, fallback: string): string {
  if (isRecord(payload) && typeof payload.message === "string")
    return payload.message;
  if (isRecord(payload) && Array.isArray(payload.message))
    return payload.message.join(" ");
  return fallback;
}
