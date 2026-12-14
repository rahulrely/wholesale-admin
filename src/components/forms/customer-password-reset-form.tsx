"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { InputOTP } from "@/components/ui/input-otp";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function apiMessage(value: unknown) {
  if (isRecord(value) && typeof value.message === "string") return value.message;
  if (isRecord(value) && Array.isArray(value.message)) {
    return value.message.filter((part): part is string => typeof part === "string").join(" ");
  }
  return "The customer password could not be reset. Check the code and try again.";
}

export function CustomerPasswordResetForm({ initialMobile = "" }: { initialMobile?: string }) {
  const [mobileNumber, setMobileNumber] = useState(initialMobile);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!/^\d{10}$/.test(mobileNumber)) {
      setError("Enter the customer’s 10-digit mobile number.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the six-digit reset code.");
      return;
    }
    if (password.length < 12 || password.length > 128) {
      setError("The new password must contain 12 to 128 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("The new password and confirmation do not match.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/customer-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: mobileNumber, otp, newPassword: password }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok || !isRecord(result) || result.success !== true) {
        setError(apiMessage(result));
        return;
      }
      setMobileNumber("");
      setOtp("");
      setPassword("");
      setConfirmation("");
      setSuccess("Customer password reset successfully. The customer can now sign in with the new password.");
    } catch {
      setError("The password reset service is unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100";
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="px-6 pt-6 text-sm font-semibold tracking-wide text-slate-900">octen <span className="ml-1 text-xs font-medium text-slate-400">CUSTOMER ACCOUNT</span></div>
        <header className="border-b border-slate-100 px-6 py-5">
          <h2 className="mt-1 text-xl font-semibold text-slate-900">Reset customer password</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Enter the sign-in identifier and six-digit reset code provided by your account administrator.</p>
        </header>
        <form onSubmit={(event) => void submit(event)} className="space-y-4 p-6">
          <label className="block text-sm font-medium text-slate-700">
            Mobile number
            <input required type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} pattern="[0-9]{10}" value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit mobile number" className={inputClass} />
          </label>
          <div className="block text-sm font-medium text-slate-700">
            <label htmlFor="customer-reset-otp">Six-digit reset code</label>
            <div className="mt-1.5">
              <InputOTP id="customer-reset-otp" aria-label="Six-digit reset code" autoComplete="one-time-code" maxLength={6} value={otp} onChange={setOtp} required />
            </div>
          </div>
          <label className="block text-sm font-medium text-slate-700">
            New password
            <input required type="password" autoComplete="new-password" minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
            <span className="mt-1 block text-xs font-normal text-slate-500">Use 12 to 128 characters.</span>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Confirm new password
            <input required type="password" autoComplete="new-password" minLength={12} maxLength={128} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className={inputClass} />
          </label>
          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
          {success && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">{success}</p>}
          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {busy && <LoaderCircle className="size-4 animate-spin" />}{busy ? "Resetting…" : "Reset password"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
