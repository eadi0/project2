"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { backend, BackendError } from "@/lib/backend";
import { errorKey, T, type DictKey } from "@/lib/i18n";
import { PHONE_RE } from "@/lib/orders";

const RESEND_AFTER = 30;

/** only same-site paths, never "//evil.com" */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/orders";
}

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { user } = useAuth();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DictKey | null>(null);
  const [wait, setWait] = useState(0);
  const otpRef = useRef<HTMLInputElement>(null);

  // already logged in (or just verified): continue
  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!PHONE_RE.test(phone)) return setError("auth.badphone");
    setBusy(true);
    setError(null);
    try {
      await backend.sendOtp(phone);
      setStep("otp");
      setCode("");
      setWait(RESEND_AFTER);
      setTimeout(() => otpRef.current?.focus(), 50);
    } catch (err) {
      setError(errorKey(err instanceof BackendError ? err.code : "UNKNOWN"));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      await backend.verifyOtp(phone, code);
      router.replace(next);
    } catch (err) {
      setError(errorKey(err instanceof BackendError ? err.code : "UNKNOWN"));
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm">
      {backend.mode === "demo" && (
        <p className="mb-4 rounded-xl bg-haldi-soft px-3 py-2 text-sm">
          🧪 <T k="auth.demo" />
        </p>
      )}

      {step === "phone" ? (
        <form onSubmit={send} noValidate>
          <label htmlFor="phone" className="text-sm font-bold">
            <T k="auth.phone" />
          </label>
          <div className="mt-1 flex rounded-xl border-2 border-cream-dark focus-within:border-mirchi">
            <span className="flex items-center border-r border-cream-dark px-3 font-semibold text-masala-soft">+91</span>
            <input
              id="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              className="w-full rounded-r-xl px-3 py-3 text-lg tracking-wider outline-none"
              placeholder="98765 43210"
              aria-invalid={error === "auth.badphone"}
              aria-describedby={error ? "login-error" : undefined}
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={busy || phone.length !== 10}
            className="mt-4 w-full rounded-full bg-mirchi py-3 text-lg font-bold text-white disabled:opacity-50"
          >
            <T k="auth.send" />
          </button>
        </form>
      ) : (
        <form onSubmit={verify}>
          <p className="text-sm text-masala-soft">
            <T k="auth.sentto" /> <span className="font-bold text-masala">+91 {phone}</span>{" "}
            <button type="button" onClick={() => setStep("phone")} className="font-bold text-mirchi underline">
              <T k="auth.change" />
            </button>
          </p>
          <label htmlFor="otp" className="mt-4 block text-sm font-bold">
            <T k="auth.otp" />
          </label>
          <input
            id="otp"
            ref={otpRef}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="mt-1 w-full rounded-xl border-2 border-cream-dark px-3 py-3 text-center text-2xl tracking-[0.5em] outline-none focus:border-mirchi"
            placeholder="••••••"
            aria-describedby={error ? "login-error" : undefined}
          />
          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="mt-4 w-full rounded-full bg-mirchi py-3 text-lg font-bold text-white disabled:opacity-50"
          >
            <T k="auth.verify" />
          </button>
          <p className="mt-3 text-center text-sm">
            {wait > 0 ? (
              <span className="text-masala-soft">
                <T k="auth.resendin" /> {wait}s
              </span>
            ) : (
              <button type="button" onClick={() => send()} disabled={busy} className="font-bold text-mirchi underline">
                <T k="auth.resend" />
              </button>
            )}
          </p>
        </form>
      )}

      {error && (
        <p id="login-error" role="alert" className="mt-3 text-sm font-semibold text-mirchi">
          <T k={error} />
        </p>
      )}
    </div>
  );
}
