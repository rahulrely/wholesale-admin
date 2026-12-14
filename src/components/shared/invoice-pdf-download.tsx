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
  const nested = isRecord(payload.error)
    ? payload.error
    : isRecord(payload.data)
      ? payload.data
      : {};
  const nestedError = isRecord(nested.error) ? nested.error : {};
  return {
    code: String(payload.code ?? nested.code ?? nestedError.code ?? ""),
    message: String(
      payload.message ?? nested.message ?? nestedError.message ?? "",
    ),
  };
}

function parsePdfResult(payload: unknown): PdfResult | null {
  if (!isRecord(payload) || payload.success !== true || !isRecord(payload.data))
    return null;
  const { fileName, downloadUrl } = payload.data;
  if (
    typeof fileName !== "string" ||
    !fileName.trim() ||
    typeof downloadUrl !== "string"
  )
    return null;
  try {
    const url = new URL(downloadUrl);
    if (!["https:", "http:"].includes(url.protocol)) return null;
    return { fileName, downloadUrl };
  } catch {
    return null;
  }
}

export function InvoicePdfDownload({ invoiceId }: { invoiceId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function responseError(response: Response): Promise<string> {
    const body = await response.text().catch(() => "");
    let payload: unknown = null;
    try {
      payload = JSON.parse(body) as unknown;
    } catch {
      /* Non-JSON error response */
    }
    const details = errorDetails(payload);
    if (
      /EXPIRED/i.test(details.code) ||
      /expired/i.test(details.message) ||
      response.status === 410 ||
      response.status === 404
    ) {
      return "The temporary download link has expired. Generate the PDF again to retry.";
    }
    if (details.message) return details.message;
    if (response.status === 401 || response.status === 403)
      return "Your session cannot access this invoice PDF. Sign in again or ask an administrator to check access.";
    return "The invoice PDF could not be downloaded. Please try again.";
  }

  function downloadBlob(blob: Blob, fileName: string) {
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  async function generate() {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/backend/admin/invoices/${encodeURIComponent(invoiceId)}/pdf`,
        { method: "POST" },
      );
      const payload: unknown = await response.json().catch(() => null);
      const details = errorDetails(payload);
      if (!response.ok || !isRecord(payload) || payload.success !== true) {
        setError(
          details.code === "PDF_GENERATION_LIMIT_EXCEEDED"
            ? "Invoice PDF generation limit has been exceeded. Please try again after 30 days."
            : details.message ||
                "Invoice PDF could not be generated. Please try again.",
        );
        return;
      }
      const result = parsePdfResult(payload);
      if (!result) {
        setError(
          "The invoice was generated, but the response did not include a valid file name and download URL. Please retry.",
        );
        return;
      }
      const downloadResponse = await fetch(
        "/api/backend/invoice-pdf-download",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ downloadUrl: result.downloadUrl }),
        },
      );
      if (!downloadResponse.ok) {
        setError(await responseError(downloadResponse));
        return;
      }
      const contentType = downloadResponse.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("application/pdf")) {
        setError(await responseError(downloadResponse));
        return;
      }
      const blob = await downloadResponse.blob();
      if (blob.size === 0) {
        setError(
          "The downloaded invoice PDF was empty. Generate it again to retry.",
        );
        return;
      }
      downloadBlob(blob, result.fileName);
      setNotice(`Downloaded ${result.fileName}.`);
    } catch {
      setError("Invoice PDF service is unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="print:hidden">
      <button
        type="button"
        onClick={generate}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
      >
        {busy ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <Download className="size-4" />
        )}
        {busy ? "Generating PDF..." : error ? "Retry PDF" : "Download Invoice"}
      </button>
      {error && (
        <p
          role="alert"
          className="mt-2 max-w-sm text-right text-xs text-rose-700"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mt-2 max-w-sm text-right text-xs text-emerald-700"
        >
          {notice}
        </p>
      )}
    </div>
  );
}
