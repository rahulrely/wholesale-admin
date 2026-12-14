"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, Share2, X } from "lucide-react";
import { CustomerAccountTemplate } from "@/components/customers/customer-account-template";
import {
  downloadCustomerAccountPng,
  generateCustomerAccountPng,
} from "@/lib/generate-customer-account-png";
import type { CustomerAccountCredentialsData } from "@/types/customer-account";

function safeFileSegment(value: string) {
  return value.trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "ACCOUNT";
}

export function CustomerCreationSuccessDialog({
  data,
  customerCode,
  onClose,
}: {
  data: CustomerAccountCredentialsData;
  customerCode: string;
  onClose: () => void;
}) {
  const fileName = `OCTEN-Account-${safeFileSegment(customerCode)}.png`;
  const target = useRef<HTMLElement | null>(null);
  const active = useRef(false);
  const inProgress = useRef(false);
  const closeRef = useRef(onClose);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [available, setAvailable] = useState(120);
  const [png, setPng] = useState<Blob | null>(null);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  const createPng = useCallback(async () => {
    if (!target.current) throw new Error("The credentials preview is not ready yet.");
    return generateCustomerAccountPng(target.current);
  }, []);

  const download = useCallback(async (automatic = false) => {
    if (inProgress.current) return;
    inProgress.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const blob = await createPng();
      if (!active.current) return;
      setPng(blob);
      downloadCustomerAccountPng(blob, fileName);
      setMessage(automatic ? "The credentials PNG download has started." : "Credentials PNG downloaded.");
    } catch {
      if (active.current) setError("PNG generation failed. Retry while this credentials dialog is open.");
    } finally {
      inProgress.current = false;
      if (active.current) setBusy(false);
    }
  }, [createPng, fileName]);

  useEffect(() => {
    active.current = true;
    const startedAt = Date.now();
    const refresh = () => {
      const remaining = Math.max(0, 120 - Math.floor((Date.now() - startedAt) / 1000));
      setAvailable(remaining);
    };
    const interval = window.setInterval(refresh, 1000);
    const expiry = window.setTimeout(() => closeRef.current(), 120000);
    const autoDownload = window.setTimeout(() => void download(true), 100);
    return () => {
      active.current = false;
      window.clearInterval(interval);
      window.clearTimeout(expiry);
      window.clearTimeout(autoDownload);
    };
  }, [download]);

  async function share() {
    if (inProgress.current) return;
    inProgress.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const blob = png ?? await createPng();
      if (!active.current) return;
      setPng(blob);
      const file = new File([blob], fileName, { type: "image/png" });
      if (typeof navigator.share !== "function" || !navigator.canShare?.({ files: [file] })) {
        setError("File sharing is not supported here. Use Download PNG instead.");
        return;
      }
      await navigator.share({ files: [file], title: "OCTEN customer account details" });
      if (active.current) setMessage("Credentials image shared.");
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") {
        if (active.current) setMessage("Sharing was cancelled. You can still download the PNG.");
      } else if (active.current) {
        setError("The image could not be shared. Download the PNG and share it manually.");
      }
    } finally {
      inProgress.current = false;
      if (active.current) setBusy(false);
    }
  }

  const remaining = `${Math.floor(available / 60)}:${String(available % 60).padStart(2, "0")}`;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/55 p-3 sm:p-6">
      <section role="dialog" aria-modal="true" aria-labelledby="customer-created-title" className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Customer created successfully</p>
            <h2 id="customer-created-title" className="mt-1 text-lg font-semibold text-slate-900">{data.outletName || data.billingName || customerCode || "Customer account"}</h2>
            {customerCode && <p className="mt-1 text-sm text-slate-500">Customer code: {customerCode}</p>}
            <p className="mt-1 text-xs text-amber-700">Credentials are available for {remaining}; the dialog will clear them automatically.</p>
          </div>
          <button type="button" aria-label="Close and clear credentials" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="size-5" /></button>
        </header>
        <div className="overflow-auto bg-slate-100 p-3 sm:p-5">
          <div className="mx-auto w-[650px] max-w-none shadow-sm" ref={(node) => { target.current = node?.querySelector<HTMLElement>("#customer-account-card") ?? null; }}>
            <CustomerAccountTemplate data={data} />
          </div>
        </div>
        <footer className="border-t border-slate-100 p-4 sm:px-6">
          {error && <p role="alert" className="mb-3 text-sm text-rose-700">{error}</p>}
          {message && <p role="status" className="mb-3 text-sm text-emerald-700">{message}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">The temporary password will be cleared when this dialog closes or after two minutes.</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" disabled={busy} onClick={() => void share()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Share2 className="size-4" />}Share</button>
              <button type="button" disabled={busy} onClick={() => void download()} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" />}{busy ? "Generating PNG…" : "Download PNG"}</button>
              <button type="button" onClick={onClose} className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100">Close</button>
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
}
