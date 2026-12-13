"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";

type JsonRecord = Record<string, unknown>;
type PdfResult = { fileName: string; downloadUrl: string };

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorDetails(payload: unknown): { code: string; message: string } {
  if (!isRecord(payload)) return { code: "", message: "" };
  const nested = isRecord(payload.error) ? payload.error : isRecord(payload.data) ? payload.data : {};
  return {
    code: String(payload.code ?? nested.code ?? ""),
    message: String(payload.message ?? nested.message ?? ""),
  };
}

function parsePdfResult(payload: unknown): PdfResult | null {
  if (!isRecord(payload) || payload.success !== true || !isRecord(payload.data)) return null;
  const { fileName, downloadUrl } = payload.data;
  if (typeof fileName !== "string" || !fileName.trim() || typeof downloadUrl !== "string") return null;
  try {
    const url = new URL(downloadUrl);
    if (!["https:", "http:"].includes(url.protocol)) return null;
    return { fileName, downloadUrl: url.toString() };
  } catch {
    return null;
  }
}

export function InvoicePdfDownload({ invoiceId }: { invoiceId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [generated, setGenerated] = useState<PdfResult | null>(null);

  async function generate() {
    if (busy) return;
    setBusy(true);
    setError("");
    setGenerated(null);
    // Reserve a tab during the click gesture so popup blockers allow the later signed URL.
    const popup = window.open("about:blank", "_blank");
    try {
      const response = await fetch(`/api/backend/admin/invoices/${encodeURIComponent(invoiceId)}/pdf`, { method: "POST" });
      const payload: unknown = await response.json().catch(() => null);
      const details = errorDetails(payload);
      if (!response.ok || !isRecord(payload) || payload.success !== true) {
        popup?.close();
        setError(details.code === "PDF_GENERATION_LIMIT_EXCEEDED"
          ? "Invoice PDF generation limit has been exceeded. Please try again after 30 days."
          : details.message || "Invoice PDF could not be generated. Please try again.");
        return;
      }
      const result = parsePdfResult(payload);
      if (!result) {
        popup?.close();
        setError("The invoice was generated, but the response did not include a valid file name and download URL.");
        return;
      }
      setGenerated(result);
      if (popup) popup.location.replace(result.downloadUrl);
      else setError("The PDF is ready, but your browser blocked the new tab. Use the Open invoice PDF link below.");
    } catch {
      popup?.close();
      setError("Invoice PDF service is unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="print:hidden">
    <button type="button" onClick={generate} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
      {busy ? <LoaderCircle className="size-4 animate-spin"/> : <Download className="size-4"/>}
      {busy ? "Generating PDF..." : error ? "Retry PDF" : "Download Invoice"}
    </button>
    {error && <p role="alert" className="mt-2 max-w-sm text-right text-xs text-rose-700">{error}</p>}
    {generated && <a href={generated.downloadUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block text-right text-xs font-medium text-indigo-700 underline">Open invoice PDF ({generated.fileName})</a>}
  </div>;
}
