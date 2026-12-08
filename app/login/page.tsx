"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const supabase = createClient();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("Please wait…");

    try {
      const params = new URLSearchParams(window.location.search);
      const next = params.get("next");
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

      if (signup) {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectTo }
        });
        if (error) throw error;

        if (data.session) {
          setMessage("Account created. You are signed in.");
          router.replace(safeNext);
          router.refresh();
        } else {
          setMessage("Account created. Check your email and open the confirmation link to finish registration.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (error) throw error;
        setMessage("Signed in successfully.");
        router.replace(safeNext);
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to complete your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container" style={{ maxWidth: 560 }}>
      <div className="panel">
        <div className="eyebrow">Victory account</div>
        <h1>{signup ? "Create your account" : "Welcome back"}</h1>
        <form className="formgrid" onSubmit={submit}>
          <div className="field wide">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" value={email}
              onChange={event => setEmail(event.target.value)} required />
          </div>
          <div className="field wide">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete={signup ? "new-password" : "current-password"}
              minLength={8} value={password} onChange={event => setPassword(event.target.value)} required />
          </div>
          <button className="button wide" disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
          </button>
        </form>
        {message && <p role="status" aria-live="polite">{message}</p>}
        <button className="button" type="button" disabled={busy} onClick={() => {
          setSignup(value => !value);
          setMessage("");
        }}>
          {signup ? "I already have an account" : "Create a new account"}
        </button>
      </div>
    </main>
  );
}
