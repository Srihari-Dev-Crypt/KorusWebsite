"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";

import { createClient } from "../../lib/supabase/client";
export function LoginPanel({
  configured,
  step,
  expired,
}: {
  configured: boolean;
  step?: string;
  expired: boolean;
}) {
  const [mode, setMode] = useState(
    step === "booking-forgot" ? "forgot" : step === "reset" ? "reset" : step === "verify" ? "verify" : "login",
  );
  const [message, setMessage] = useState(
    expired ? "This sign-in link has expired. Request a new one." : "",
  );
  const [factor, setFactor] = useState("");
  const [secret, setSecret] = useState("");
 const [qr,setQr]=useState("");
  const [busy, setBusy] = useState(false);
  
  function go(path: string) {
    window.location.replace(new URLSearchParams(location.search).get('next')==='practice'?'/practice':path);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    setBusy(true);
    setMessage("");
    try {
      const db = createClient();
      if (mode === "forgot") {
        const { error } = await db.auth.resetPasswordForEmail(email.toLowerCase(), {
          redirectTo: location.origin + "/auth/confirm?next=reset",
        });
        if (error) {
          setMessage(error.status === 429
            ? "Too many requests. Wait a few minutes before requesting another link."
            : "The recovery request failed. Please try again later.");
          return;
        }
        setMessage(
          "If your account is eligible, a recovery link will arrive by email.",
        );
        return;
      }
      if (mode === "reset") {
        const result = await db.auth.updateUser({ password });
        if (result.error) {
          const factors = await db.auth.mfa.listFactors();
          if (factors.data?.totp.length) {
            setFactor(factors.data.totp[0].id);
            setMode("reset-verify");
            return;
          }
          throw result.error;
        }
        const { error } = await db.auth.signOut();
        setMessage(error ? "Password saved. Sign out before signing in again." : "Password updated. Sign in with your new password.");
        setMode("done");
        return;
      }
      if (mode === "login") {
        const result = await db.auth.signInWithPassword({ email, password });
        if (result.error?.code === "invalid_credentials") {
          setMessage("The email and password didn’t match. Check the saved password or choose Forgot password? to request a recovery link.");
          return;
        }
        if (result.error?.status === 429) {
          setMessage("Too many attempts. Wait a few minutes before signing in again.");
          return;
        }
        if (result.error || !result.data.user?.email_confirmed_at)
          throw new Error();
        const role = await db.rpc("has_admin_role");
        if (role.error) throw role.error;
        if (!role.data) {
          go("/");
          return;
        }
      }
      if (mode === "code" || mode === "reset-verify") {
        const result = await db.auth.mfa.challengeAndVerify({
          factorId: factor,
          code: String(fields.get("code") ?? ""),
        });
        if (result.error) throw result.error;
        setSecret("");
        setQr("");
        if (mode === "reset-verify") {
          setMode("reset");
          return;
        }
        go("/admin");
        return;
      }
      const assurance = await db.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assurance.data?.currentLevel === "aal2") {
        go("/admin");
        return;
      }
      const factors = await db.auth.mfa.listFactors();
      if (factors.error) throw factors.error;
      if (factors.data.totp.length) setFactor(factors.data.totp[0].id);
      else {
        const enrolled = await db.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "KORUS " + new Date().toISOString(),
        });
        if (enrolled.error) throw enrolled.error;
        setFactor(enrolled.data.id);
        setSecret(enrolled.data.totp.secret);
 setQr(enrolled.data.totp.qr_code);
      }
      setMode("code");
    } catch {
      setMessage(
        mode === "code" || mode === "reset-verify" ? "Verification failed. Use a fresh code from the entry paired with this QR code. Enable automatic date and time on your phone." : "We could not verify your request. Check your details and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (mode === "done") return (
    <div className="ka-stack">
      <p role="status">{message}</p>
      <a className="ka-primary" href="/practice/login">Book a Slot sign in</a>
      <a className="ka-link" href="/login">Archive sign in</a>
    </div>
  );
  return (
    <form className="ka-stack" onSubmit={submit} key={mode}>
      {!configured && (
        <p className="ka-note">
          Sign-in becomes available when the archive database is connected.
        </p>
      )}
      {["forgot", "login"].includes(mode) && (
        <label>
          Email address
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
      )}
      {["reset", "login"].includes(mode) && (
        <label>
          {mode === "reset" ? "New password" : "Password"}
          <input
            name="password"
            type="password"
            autoComplete={
              mode === "reset" ? "new-password" : "current-password"
            }
            required
            minLength={mode === "reset" ? 15 : 1}
            maxLength={mode === "reset" ? 128 : 256}
          />
        </label>
      )}
      {qr && <div className="ka-note"><p>Choose Scan QR code in your authenticator. Scan this code and use the new KORUS entry.</p><img src={qr} alt="KORUS authenticator setup QR code" width={240} height={240} style={{background:"white",padding:12,maxWidth:"100%"}} /></div>}
 {secret && (
        <p className="ka-note">
          Add KORUS to your authenticator using this setup key.{" "}
          <code>{secret}</code>
        </p>
      )}
      {["code", "reset-verify"].includes(mode) && (
        <label>
          Authenticator code
          <input
            name="code"
            required
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="one-time-code"
          />
        </label>
      )}
      {message && (
        <p role="status" className="ka-note">
          {message}
        </p>
      )}
      <button disabled={!configured || busy} className="ka-primary">
        {busy
          ? "Please wait…"
          : {
              reset: "Set new password",
              forgot: "Send recovery link",
              code: "Verify and continue",
              "reset-verify": "Verify code",
              verify: "Continue with authenticator",
              login: "Sign in",
            }[mode]}
      </button>
      {mode === "login" && (
        <button
          type="button"
          onClick={() => {
            setMode("forgot");
            setMessage("");
          }}
          className="ka-link"
        >
          Forgot password?
        </button>
      )}
      {step === "booking-forgot" ? (
        <a className="ka-link" href="/practice/login">Back to Book a Slot</a>
      ) : mode === "forgot" && (
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setMessage("");
          }}
          className="ka-link"
        >
          Back to sign in
        </button>
      )}
      <Link href="/" className="ka-link">
        Return to archive
      </Link>
    </form>
  );
}
