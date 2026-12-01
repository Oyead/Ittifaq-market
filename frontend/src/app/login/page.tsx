"use client";

import { useEffect, useState } from "react";

import {
  bootstrapSession,
  loginWithPassword,
  register,
  requestOtp,
  setPassword,
  verifyOtp,
  type CurrentUser,
} from "@/lib/auth";

type Mode = "login" | "register" | "verify";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    bootstrapSession()
      .then((current) => {
        if (active && current) setUser(current);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
  }

  async function submitLogin(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const next = await loginWithPassword(identifier, loginPassword);
      setUser(next);
      switchMode(next.phone_verified_at ? "login" : "verify");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    }
  }

  async function submitRegister(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const next = await register({
        user_name: name,
        user_email: email,
        phone,
        password: registerPassword,
      });
      setUser(next);
      switchMode("verify");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account");
    }
  }

  async function submitSendCode(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await requestOtp();
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send code");
    }
  }

  async function submitVerify(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      setUser(await verifyOtp(code));
      setSent(false);
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify code");
    }
  }

  async function submitSetPassword(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await setPassword(newPassword);
      setNewPassword("");
      setError("Password saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save password");
    }
  }

  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="mb-4 text-2xl font-semibold">Ittifaq account</h1>

      <div className="mb-6 flex gap-4">
        <button
          className={mode === "login" ? "font-semibold underline" : ""}
          onClick={() => switchMode("login")}
          type="button"
        >
          Sign in
        </button>
        <button
          className={mode === "register" ? "font-semibold underline" : ""}
          onClick={() => switchMode("register")}
          type="button"
        >
          Create account
        </button>
        <button
          className={mode === "verify" ? "font-semibold underline" : ""}
          onClick={() => switchMode("verify")}
          type="button"
        >
          Verify phone
        </button>
      </div>

      {mode === "login" && (
        <form onSubmit={submitLogin} className="space-y-4">
          <input
            className="w-full rounded border p-2"
            placeholder="Email or phone"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            required
          />
          <input
            className="w-full rounded border p-2"
            type="password"
            placeholder="Password"
            value={loginPassword}
            onChange={(event) => setLoginPassword(event.target.value)}
            required
          />
          <button className="rounded bg-amber-800 px-4 py-2 text-white" type="submit">
            Sign in
          </button>
        </form>
      )}

      {mode === "register" && (
        <form onSubmit={submitRegister} className="space-y-4">
          <input
            className="w-full rounded border p-2"
            placeholder="Your name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <input
            className="w-full rounded border p-2"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <input
            className="w-full rounded border p-2"
            placeholder="+971501234567"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
          />
          <input
            className="w-full rounded border p-2"
            type="password"
            placeholder="Password"
            value={registerPassword}
            onChange={(event) => setRegisterPassword(event.target.value)}
            required
          />
          <button className="rounded bg-amber-800 px-4 py-2 text-white" type="submit">
            Create account
          </button>
        </form>
      )}

      {mode === "verify" && (
        <div className="space-y-4">
          <p className="text-sm text-gray-700">
            Phone verification is required to create listings, place orders, or contact sellers.
          </p>
          {!user ? (
            <p>Sign in or create an account first.</p>
          ) : (
            <>
              <p>Code will be sent to {user.phone}</p>
              {!sent ? (
                <form onSubmit={submitSendCode}>
                  <button className="rounded bg-amber-800 px-4 py-2 text-white" type="submit">
                    Send code
                  </button>
                </form>
              ) : (
                <form onSubmit={submitVerify} className="space-y-4">
                  <input
                    className="w-full rounded border p-2"
                    placeholder="Verification code"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    required
                  />
                  <button className="rounded bg-amber-800 px-4 py-2 text-white" type="submit">
                    Verify phone
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {user && (
        <div className="mt-6 space-y-4 border-t pt-4">
          <p>
            Signed in as {user.user_name} ·{" "}
            {user.phone_verified_at ? "Phone verified" : "Phone not verified"}
          </p>
          <form onSubmit={submitSetPassword} className="space-y-4">
            <input
              className="w-full rounded border p-2"
              type="password"
              placeholder="Change password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
            <button className="rounded bg-amber-800 px-4 py-2 text-white" type="submit">
              Save password
            </button>
          </form>
        </div>
      )}

      {error && <p className="mt-4 text-red-700">{error}</p>}
    </main>
  );
}
