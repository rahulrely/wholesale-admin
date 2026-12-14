"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { capitalizeSelectedFields } from "@/lib/utils";
import type { ProductQuantityConfiguration } from "@/lib/api-types";

type Product = {
  id: string;
  sku: string;
  name: string;
  company: string | null;
  description: string | null;
  category: string | null;
  subcategory: string | null;
  sellingPrice: string;
  gstRate: string;
  lowStockThreshold: string;
  imageUrl: string | null;
  quantityLayerCount: 1 | 2 | 3 | null;
  quantityConfiguration: ProductQuantityConfiguration | null;
};
const fields = [
  "name",
  "company",
  "description",
  "category",
  "subcategory",
  "gstRate",
  "finalPrice",
  "lowStockThreshold",
] as const;
type FieldName = (typeof fields)[number];
const labels: Record<FieldName, string> = {
  name: "Product name",
  company: "Brand / company",
  description: "Description",
  category: "Category",
  subcategory: "Subcategory",
  gstRate: "GST rate (%)",
  finalPrice: "Selling price including GST (₹)",
  lowStockThreshold: "Low stock threshold",
};
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function message(value: unknown) {
  return isRecord(value) && typeof value.message === "string"
    ? value.message
    : "Product could not be updated. Your changes are still here; retry when ready.";
}

export function EditProductForm({ product }: { product: Product }) {
  const router = useRouter();
  const initial: Record<string, string> = {
    name: product.name,
    company: product.company ?? "",
    description: product.description ?? "",
    category: product.category ?? "",
    subcategory: product.subcategory ?? "",
    gstRate: product.gstRate,
    finalPrice: product.sellingPrice,
    lowStockThreshold: product.lowStockThreshold,
    quantityLayerCount: String(product.quantityLayerCount ?? product.quantityConfiguration?.layerCount ?? 1),
    layerAName: product.quantityConfiguration?.layerA?.name ?? "",
    layerBName: product.quantityConfiguration?.layerB?.name ?? "",
    layerCName: product.quantityConfiguration?.layerC.name ?? "",
    layerCPerLayerB: product.quantityConfiguration?.layerCPerLayerB != null
      ? String(product.quantityConfiguration.layerCPerLayerB)
      : "",
    layerBPerLayerA: product.quantityConfiguration?.layerBPerLayerA != null
      ? String(product.quantityConfiguration.layerBPerLayerA)
      : "",
  };
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(product.imageUrl);
  const previewUrl = useRef<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(false);
  useEffect(
    () => () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    },
    [],
  );
  function selectImage(file: File | null) {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = file ? URL.createObjectURL(file) : null;
    setImage(file);
    setPreview(file ? previewUrl.current : product.imageUrl);
    setRemoveImage(false);
  }
  function setField(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (
      image &&
      !["image/jpeg", "image/png", "image/webp"].includes(image.type)
    ) {
      setError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (image && image.size > 5 * 1024 * 1024) {
      setError("Product images must be 5 MB or smaller.");
      return;
    }
    if (
      values.gstRate !== initial.gstRate &&
      (!/^(?:\d{1,2}|100)(?:\.\d{1,2})?$/.test(values.gstRate) ||
        Number(values.gstRate) < 0 ||
        Number(values.gstRate) > 100)
    ) {
      setError(
        "GST rate must be between 0 and 100 with at most 2 decimal places.",
      );
      return;
    }
    if (
      values.finalPrice !== initial.finalPrice &&
      (!/^(?:\d+)(?:\.\d{1,2})?$/.test(values.finalPrice) ||
        !Number.isFinite(Number(values.finalPrice)))
    ) {
      setError(
        "Selling price must be a non-negative amount with at most 2 decimal places.",
      );
      return;
    }
    const count = Number(values.quantityLayerCount);
    const oldCount = product.quantityLayerCount ?? product.quantityConfiguration?.layerCount ?? 1;
    const layer = { layerAName: values.layerAName.trim(), layerBName: values.layerBName.trim(), layerCName: values.layerCName.trim(), layerCPerLayerB: values.layerCPerLayerB.trim(), layerBPerLayerA: values.layerBPerLayerA.trim() };
    if (![1, 2, 3].includes(count)) { setError("Choose one, two, or three quantity units."); return; }
    const leaveLegacyUnconfigured = !product.quantityConfiguration && !Object.values(layer).some(Boolean) && count === 1;
    const names = [...(count === 3 ? [layer.layerAName] : []), ...(count >= 2 ? [layer.layerBName] : []), layer.layerCName];
    if (!leaveLegacyUnconfigured && names.some((name) => !name || name.length > 40)) { setError("Enter a name of up to 40 characters for each configured unit."); return; }
    if (!leaveLegacyUnconfigured && new Set(names.map((name) => name.toLocaleLowerCase())).size !== names.length) { setError("Quantity unit names must be distinct."); return; }
    const factors = [...(count >= 2 ? [layer.layerCPerLayerB] : []), ...(count === 3 ? [layer.layerBPerLayerA] : [])];
    if (!leaveLegacyUnconfigured && factors.some((factor) => !/^[1-9]\d*$/.test(factor) || !Number.isSafeInteger(Number(factor)))) { setError("Conversion factors must be positive whole numbers."); return; }
    const layerChanged = !leaveLegacyUnconfigured && (count !== oldCount || ["layerAName", "layerBName", "layerCName", "layerCPerLayerB", "layerBPerLayerA"].some((key) => layer[key as keyof typeof layer] !== initial[key]));
    setBusy(true);
    const payload: Record<string, string | number | null> = {};
    for (const key of fields)
      if (values[key] !== initial[key])
        payload[key] = ["gstRate", "finalPrice", "lowStockThreshold"].includes(
          key,
        )
          ? Number(values[key])
          : values[key].trim();
    if (Object.hasOwn(payload, "finalPrice"))
      payload.gstRate = Number(values.gstRate);
    if (layerChanged) {
      const changed = (key: keyof typeof layer) => layer[key] !== initial[key];
      if (changed("layerCName")) payload.layerCName = layer.layerCName;
      if (count === 1) {
        if (oldCount >= 2) { payload.layerBName = null; payload.layerCPerLayerB = null; }
        if (oldCount === 3) { payload.layerAName = null; payload.layerBPerLayerA = null; }
      } else {
        if (changed("layerBName") || count > oldCount) payload.layerBName = layer.layerBName;
        if (changed("layerCPerLayerB") || count > oldCount) payload.layerCPerLayerB = Number(layer.layerCPerLayerB);
        if (count === 2 && oldCount === 3) { payload.layerAName = null; payload.layerBPerLayerA = null; }
        if (count === 3) {
          if (changed("layerAName") || count > oldCount) payload.layerAName = layer.layerAName;
          if (changed("layerBPerLayerA") || count > oldCount) payload.layerBPerLayerA = Number(layer.layerBPerLayerA);
        }
      }
    }
    if (removeImage && !image) payload.imageUrl = null;
    const normalized = capitalizeSelectedFields(payload, [
      "name",
      "company",
      "category",
      "subcategory",
    ]);
    try {
      let body: BodyInit;
      const headers: HeadersInit = {};
      if (image) {
        const form = new FormData();
        for (const [key, value] of Object.entries(normalized))
          if (value !== null) form.append(key, String(value));
        form.append("image", image);
        body = form;
      } else {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(normalized);
      }
      const response = await fetch(
        `/api/backend/products/${encodeURIComponent(product.id)}`,
        { method: "PATCH", headers, body },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(message(result));
        return;
      }
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = null;
      router.refresh();
      setImage(null);
      setRemoveImage(false);
      setPreview(
        isRecord(result) && typeof result.imageUrl === "string"
          ? result.imageUrl
          : removeImage
            ? null
            : product.imageUrl,
      );
      setNotice("Product updated successfully.");
    } catch {
      setError(
        "The product service is unavailable. Your changes are still here; retry when ready.",
      );
    } finally {
      setBusy(false);
    }
  }
  const display = (
    <div className="mb-4 grid size-28 place-items-center overflow-hidden rounded-xl bg-slate-100 text-xs text-slate-400">
      {preview && !removeImage ? (
        <Image
          src={preview}
          alt="Product image"
          width={112}
          height={112}
          unoptimized
          className="size-28 object-cover"
        />
      ) : (
        "No image"
      )}
    </div>
  );
  if (!editing) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Edit product details
        </button>
      </div>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Edit product</h3>
          <p className="mt-1 text-sm text-slate-500">
            Image and quantity updates are validated by the backend. Stock and order
            history can restrict unit conversion changes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(false)}
          disabled={busy}
          className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Close editor
        </button>
      </div>
      <form onSubmit={submit} className="mt-5 space-y-5">
        <div>
          <p className="text-sm font-medium text-slate-700">Product image</p>
          {display}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => selectImage(event.target.files?.[0] ?? null)}
          />{" "}
          <span className="ml-2 text-xs text-slate-500">
            JPEG, PNG, or WebP · up to 5 MB
          </span>
          <div className="mt-2 flex gap-3">
            {image && (
              <button
                type="button"
                onClick={() => selectImage(null)}
                className="text-xs font-medium text-indigo-700"
              >
                Keep current image
              </button>
            )}
            {product.imageUrl && !removeImage && (
              <button
                type="button"
                onClick={() => {
                  selectImage(null);
                  setRemoveImage(true);
                  setPreview(null);
                }}
                className="text-xs font-medium text-rose-700"
              >
                Remove image
              </button>
            )}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((key) => (
            <label
              key={key}
              className={`block text-sm font-medium text-slate-700 ${key === "description" ? "sm:col-span-2" : ""}`}
            >
              {labels[key]}
              {key === "description" ? (
                <textarea
                  rows={3}
                  value={values[key]}
                  onChange={(event) => setField(key, event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              ) : (
                <input
                  type={
                    ["gstRate", "finalPrice", "lowStockThreshold"].includes(key)
                      ? "number"
                      : "text"
                  }
                  min={
                    key === "gstRate" ||
                    key === "finalPrice" ||
                    key === "lowStockThreshold"
                      ? "0"
                      : undefined
                  }
                  max={key === "gstRate" ? "100" : undefined}
                  step={
                    key === "gstRate" || key === "finalPrice"
                      ? "0.01"
                      : key === "lowStockThreshold"
                        ? "any"
                        : undefined
                  }
                  value={values[key]}
                  onChange={(event) => setField(key, event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                />
              )}
            </label>
          ))}
        </div>
        <div className="rounded-xl border border-slate-200 p-4">
          <h4 className="font-semibold text-slate-800">
            Quantity Configuration
          </h4>
          <p className="mt-1 text-xs text-slate-500">
            Leave all fields blank to keep legacy products unconfigured.
            Changing configured units may be blocked when stock, orders, or
            saved prices exist.
          </p>
          <label className="mt-3 block max-w-xs text-xs text-slate-600">Number of units<select value={values.quantityLayerCount} onChange={(event) => setField("quantityLayerCount", event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-sm"><option value="1">1 unit</option><option value="2">2 units</option><option value="3">3 units</option></select></label>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {(["layerAName", "layerBName", "layerCName"] as const).map(
              (key, index) => (
                (index === 0 && Number(values.quantityLayerCount) !== 3) || (index === 1 && Number(values.quantityLayerCount) < 2) ? null :
                <label key={key} className="text-xs text-slate-600">
                  {
                    ["Largest unit", "Intermediate unit", "Smallest unit"][
                      index
                    ]
                  }
                  <input
                    value={values[key]}
                    onChange={(event) => setField(key, event.target.value)}
                    maxLength={40}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-sm"
                  />
                </label>
              ),
            )}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(["layerCPerLayerB", "layerBPerLayerA"] as const).map(
              (key, index) => (
                (index === 0 && Number(values.quantityLayerCount) < 2) || (index === 1 && Number(values.quantityLayerCount) !== 3) ? null :
                <label key={key} className="text-xs text-slate-600">
                  {index === 0
                    ? "Smallest units per intermediate unit"
                    : "Intermediate units per largest unit"}
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={values[key]}
                    onChange={(event) => setField(key, event.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-sm"
                  />
                </label>
              ),
            )}
          </div>
          {values.layerCName && (Number(values.quantityLayerCount) === 1 || values.layerCPerLayerB) && (Number(values.quantityLayerCount) < 3 || values.layerBPerLayerA) && (
              <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              {Number(values.quantityLayerCount) >= 2 && <>1 {values.layerBName} = {values.layerCPerLayerB}{" "}
                {values.layerCName}
              </>}{Number(values.quantityLayerCount) === 3 && <><br />1 {values.layerAName} = {values.layerBPerLayerA}{" "}
                {values.layerBName} ={" "}
                {Number(values.layerCPerLayerB) *
                  Number(values.layerBPerLayerA)}{" "}
              {values.layerCName}</>}
              </div>
            )}
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm text-emerald-700">
            {notice}
          </p>
        )}
        <div className="flex justify-end">
          <button
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save product"}
          </button>
        </div>
      </form>
    </section>
  );
}
