import { ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { motion } from "motion/react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";

import { Logo } from "../components/layout/Logo";
import { Button } from "../components/ui/Button";
import { Notice } from "../components/ui/Feedback";
import { useAuth } from "../lib/auth";
import { reveal, stagger } from "../lib/motion";

function Field({ label, type = "text", value, onChange, autoComplete, helper, required = true, minLength }: {
  label: string; type?: string; value: string; onChange: (v: string) => void;
  autoComplete?: string; helper?: string; required?: boolean; minLength?: number;
}) {
  const [show, setShow] = useState(false);
  const id = label.toLowerCase().replace(/\W+/g, "-");
  const isPassword = type === "password";
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[12px] tracking-[0.32px] text-text-2">{label}</label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          className="h-12 w-full border-0 border-b border-border-strong bg-field px-4 text-[14px] text-text outline-none transition-[outline] placeholder:text-text-3 focus:outline-2 focus:-outline-offset-2 focus:outline-blue"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-text-2 hover:text-text"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {helper && <p className="mt-1 text-[12px] text-text-3">{helper}</p>}
    </div>
  );
}

function AuthShell({ title, subtitle, children, footer }: {
  title: string; subtitle: ReactNode; children: ReactNode; footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <Logo />
          <Link to="/" className="link flex items-center gap-1 text-[14px]">
            <ArrowLeft className="size-4" /> Back to overview
          </Link>
        </div>
        <motion.main
          variants={stagger(0.06)}
          initial="hidden"
          animate="show"
          className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12"
        >
          <motion.h1 variants={reveal} className="text-[32px] font-light leading-tight tracking-tight">{title}</motion.h1>
          <motion.div variants={reveal} className="mt-3 text-[14px] leading-relaxed text-text-2">{subtitle}</motion.div>
          <motion.div variants={reveal} className="mt-8 border-t border-border pt-8">{children}</motion.div>
          {footer && <motion.div variants={reveal} className="mt-8 border-t border-border pt-6 text-[14px] text-text-2">{footer}</motion.div>}
        </motion.main>
        <p className="text-[12px] text-text-3">Academic research prototype. Not for clinical decision-making.</p>
      </div>

      <aside className="relative hidden overflow-hidden bg-inverse text-text-inverse lg:block">
        <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="relative flex h-full flex-col justify-end p-12 xl:p-16">
          <p className="text-[14px] text-blue-40">QHeartNet research platform</p>
          <p className="mt-4 max-w-md text-[32px] font-light leading-tight">
            Hybrid quantum CNN with Cuckoo Search qubit selection for heart-failure outcome prediction.
          </p>
          <ul className="mt-10 grid max-w-md gap-px bg-inverse-3 text-[14px]">
            {[
              "Run the trained model on anonymous clinical values",
              "Inspect the selected qubits and circuit layers",
              "Compare with classical baselines under the same cross-validation",
            ].map((t) => (
              <li key={t} className="flex gap-3 bg-inverse px-0 py-3">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-blue-40" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

const PAGE_NAMES: Record<string, string> = {
  "/app/predict": "Live prediction", "/app/architecture": "Quantum architecture",
  "/app/performance": "Model performance", "/app/research": "Research information",
};

function NotConfigured() {
  return (
    <Notice tone="warn">
      Sign-in is not configured for this build. Set <code className="font-mono text-[13px]">VITE_SUPABASE_URL</code> and{" "}
      <code className="font-mono text-[13px]">VITE_SUPABASE_PUBLISHABLE_KEY</code>.
    </Notice>
  );
}

export function LoginPage() {
  const { signIn, user, configured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/app";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Sign in to QHeartNet"
      subtitle={<>Don't have an account? <Link to="/signup" className="link">Create one</Link></>}
    >
      {!configured ? <NotConfigured /> : (
        <form onSubmit={submit} className="space-y-6" noValidate={false}>
          {from !== "/app" && from.startsWith("/app") && !error && (
            <Notice tone="info">Sign in to open <strong className="font-semibold">{PAGE_NAMES[from] ?? "the platform"}</strong>. You'll go straight there afterwards.</Notice>
          )}
          {error && <Notice tone="error">{error}</Notice>}
          <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <div>
            <Field label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" />
            <Link to="/forgot-password" className="link mt-2 inline-block text-[14px]">Forgot password?</Link>
          </div>
          <Button type="submit" arrow disabled={busy} className="w-full">{busy ? "Signing in…" : "Sign in"}</Button>
        </form>
      )}
    </AuthShell>
  );
}

export function SignupPage() {
  const { signUp, user, configured } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (user) return <Navigate to="/app" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { needsConfirmation } = await signUp(email.trim(), password, name.trim());
      if (needsConfirmation) setSent(true);
      else navigate("/app", { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title={sent ? "Check your email" : "Create your account"}
      subtitle={sent
        ? <>We sent a confirmation link to <strong className="text-text">{email}</strong>. Open it, then sign in.</>
        : <>Already have an account? <Link to="/login" className="link">Sign in</Link></>}
    >
      {!configured ? <NotConfigured /> : sent ? (
        <Button arrow className="w-full" onClick={() => navigate("/login")}>Go to sign in</Button>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          {error && <Notice tone="error">{error}</Notice>}
          <Field label="Full name" value={name} onChange={setName} autoComplete="name" />
          <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <Field label="Password" type="password" value={password} onChange={setPassword} autoComplete="new-password"
            helper="At least 8 characters." minLength={8} />
          <p className="text-[12px] leading-relaxed text-text-3">
            Your account keeps your own prediction history. Only anonymous clinical values are stored, never patient names or identifiers.
          </p>
          <Button type="submit" arrow disabled={busy} className="w-full">{busy ? "Creating account…" : "Create account"}</Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { resetPassword, configured } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle={<>Remembered it? <Link to="/login" className="link">Sign in</Link></>}
    >
      {!configured ? <NotConfigured /> : sent ? (
        <Notice tone="success">If an account exists for {email}, a reset link is on its way.</Notice>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          {error && <Notice tone="error">{error}</Notice>}
          <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <Button type="submit" arrow disabled={busy} className="w-full">{busy ? "Sending…" : "Send reset link"}</Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { updatePassword, user, loading } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updatePassword(password);
      navigate("/app", { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Enter a new password for your account.">
      {loading ? null : !user ? (
        <Notice tone="warn">This reset link is invalid or has expired. <Link to="/forgot-password" className="link">Request a new one</Link>.</Notice>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          {error && <Notice tone="error">{error}</Notice>}
          <Field label="New password" type="password" value={password} onChange={setPassword} autoComplete="new-password"
            helper="At least 8 characters." minLength={8} />
          <Button type="submit" arrow disabled={busy} className="w-full">{busy ? "Saving…" : "Save password"}</Button>
        </form>
      )}
    </AuthShell>
  );
}
