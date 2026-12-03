import { useState, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PublicShell, PageHeading, Tag } from "./primitives";
import { Button } from "@/components/ui/button";
import { mutateWorkspace } from "@/lib/app.functions";
import { useServerFn } from "@tanstack/react-start";
import { SocialLogin } from "./social-login";
export function AuthPage({ mode }: { mode: "login" | "signup" | "forgot" | "reset" | "callback" }) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const nav = useNavigate();
  useEffect(() => {
    if (mode !== "callback") return;
    void (async () => {
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const r = await supabase.auth.exchangeCodeForSession(code);
        if (r.error) {
          setMessage("This email link could not be verified. Request a new link.");
          return;
        }
      }
      const r = await supabase.auth.getUser();
      if (r.data.user) void nav({ to: "/teacher" });
      else setMessage("Please sign in to continue.");
    })();
  }, [mode, nav]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        const r = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: { full_name: name },
          },
        });
        if (r.error) throw r.error;
        setMessage(
          "Check your email to verify your account. Then sign in to finish your teacher or student setup.",
        );
      } else if (mode === "login") {
        const r = await supabase.auth.signInWithPassword({ email, password });
        if (r.error) throw r.error;
        void nav({ to: "/teacher" });
      } else if (mode === "forgot") {
        const r = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset`,
        });
        if (r.error) throw r.error;
        setMessage("If this email has an account, a password reset link is on its way.");
      } else if (mode === "reset") {
        const u = await supabase.auth.getUser();
        if (!u.data.user) throw new Error("Open the password reset link from your email first.");
        const r = await supabase.auth.updateUser({ password });
        if (r.error) throw r.error;
        setMessage("Your password is updated. You can continue to your workspace.");
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to continue. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const title =
    mode === "signup"
      ? "Start with your class"
      : mode === "forgot"
        ? "Reset your password"
        : mode === "reset"
          ? "Choose a new password"
          : mode === "callback"
            ? "Verify your email"
            : "Welcome back";
  return (
    <PublicShell>
      <main className="auth-box">
        <Tag>MisconceptionIQ</Tag>
        <h1 className="mt-5">{title}</h1>
        <p className="text-muted-foreground text-sm mb-6">
          {mode === "signup"
            ? "Teacher-reviewed insights for Math and English Language Arts."
            : mode === "login"
              ? "Your students. Their work. A clearer next step."
              : "Keep your account secure."}
        </p>
        {mode !== "callback" && (
          <form onSubmit={submit}>
            {mode === "signup" && (
              <label>
                Full name
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            {mode !== "reset" && (
              <label>
                Email address
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            )}
            {mode !== "forgot" && (
              <label>
                Password
                <input
                  required
                  type="password"
                  minLength={10}
                  maxLength={128}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <span className="text-xs text-muted-foreground">At least 10 characters.</span>
              </label>
            )}
            <Button disabled={busy} type="submit">
              {busy
                ? "Please wait…"
                : mode === "signup"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : mode === "reset"
                      ? "Update password"
                      : "Log in"}
            </Button>
          </form>
        )}
        {(mode === "login" || mode === "signup") && <SocialLogin onError={setMessage} />}{" "}
        {message && (
          <p role="status" className="notice mt-5">
            {message}
          </p>
        )}
        <div className="mt-6 text-sm flex flex-wrap gap-4">
          {mode === "login" ? (
            <>
              <Link to="/forgot">Forgot password?</Link>
              <Link to="/signup">Create an account</Link>
            </>
          ) : (
            <Link to="/login">Back to log in</Link>
          )}
          {mode === "reset" && <Link to="/teacher">Continue to workspace</Link>}
        </div>
      </main>
    </PublicShell>
  );
}
export function Onboarding() {
  const [role, setRole] = useState<"teacher" | "student">("teacher"),
    [name, setName] = useState(""),
    [school, setSchool] = useState(""),
    [error, setError] = useState("");
  const mutate = useServerFn(mutateWorkspace);
  return (
    <div className="auth-box">
      <PageHeading title="Make yourself at home" description="Finish setting up your account." />
      <form
        className="grid gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await mutate({ data: { action: "onboard", role, name, school } });
            window.location.reload();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Setup failed");
          }
        }}
      >
        <label>
          Account type
          <select
            value={role}
            onChange={(e) => setRole(e.target.value === "teacher" ? "teacher" : "student")}
          >
            <option>teacher</option>
            <option>student</option>
          </select>
        </label>
        <label>
          Full name
          <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {role === "teacher" && (
          <label>
            School name
            <input value={school} onChange={(e) => setSchool(e.target.value)} />
          </label>
        )}
        <Button type="submit">Continue</Button>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  );
}
