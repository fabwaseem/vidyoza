"use client";

import {
  ArrowRight,
  CircleNotch,
  CreditCard,
  EnvelopeSimple,
  GithubLogo,
  GoogleLogo,
  LockSimple,
  NumberCircleSix,
  Timer,
  User,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { ShaderField } from "@/components/motion/ShaderField";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { authClient, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type Mode = "signin" | "signup";
type Method = "password" | "otp";

/* Three true claims. No cards, no numbers, no limits to audit. */
const BENEFITS = [
  { icon: Timer, text: "Download longer videos" },
  { icon: CreditCard, text: "Free, and no card needed" },
  { icon: ArrowRight, text: "Whatever you were grabbing resumes after sign-in" },
];

export function LoginPanel() {
  return (
    <Suspense>
      <LoginPanelInner />
    </Suspense>
  );
}

function LoginPanelInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { data: session, isPending } = useSession();

  const [mode, setMode] = useState<Mode>("signin");
  const [method, setMethod] = useState<Method>("password");
  const [busy, setBusy] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");

  // Where to land after auth. Always same-origin paths.
  const nextPath = params.get("next")?.startsWith("/") ? params.get("next")! : "/";
  /* Arrived from the download gate: say so, and keep the promise visible. */
  const fromLimit = params.get("reason") === "duration";

  useEffect(() => {
    if (session) router.replace(nextPath);
  }, [session, router, nextPath]);

  const finish = () => {
    toast.success("You're signed in");
    router.replace(nextPath);
  };

  const social = async (provider: "google" | "github") => {
    setBusy(provider);
    const { error } = await authClient.signIn.social({ provider, callbackURL: nextPath });
    if (error) {
      toast.error(error.message ?? `Could not start ${provider} sign-in.`);
      setBusy(null);
    }
    // On success the browser navigates away; no state to reset.
  };

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault();
    setBusy("password");
    const { error } =
      mode === "signup"
        ? await authClient.signUp.email({
            name: name.trim() || email.split("@")[0],
            email,
            password,
          })
        : await authClient.signIn.email({ email, password });
    setBusy(null);
    if (error) {
      toast.error(error.message ?? "Authentication failed.");
      return;
    }
    finish();
  };

  const sendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setBusy("otp-send");
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "sign-in",
    });
    setBusy(null);
    if (error) {
      toast.error(error.message ?? "Could not send the code.");
      return;
    }
    setOtpSent(true);
    toast.success("Code sent. Check your inbox.");
  };

  const submitOtp = async (e: FormEvent) => {
    e.preventDefault();
    setBusy("otp-verify");
    const { error } = await authClient.signIn.emailOtp({ email, otp: otp.trim() });
    setBusy(null);
    if (error) {
      toast.error(error.message ?? "That code didn't work.");
      return;
    }
    finish();
  };

  // Signed-in visitors are being redirected; hold the field, not a flash of form.
  if (isPending || session) {
    return (
      <section className="relative isolate flex min-h-dvh items-center overflow-hidden">
        <ShaderField />
      </section>
    );
  }

  return (
    <section className="relative isolate flex min-h-dvh items-center overflow-hidden">
      <ShaderField />

      <div className="relative z-10 w-full pt-24 pb-16 sm:pt-28 sm:pb-20">
        <div className="shell grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-20">
          {/* Pitch */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="min-w-0"
          >
            {/* Solid rather than tinted: accent text on accent-soft only
                reaches 3.6:1, under AA for 13px. */}
            {fromLimit && (
              <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-[13px] font-medium text-accent-fg">
                <LockSimple size={14} weight="bold" />
                Your download is waiting
              </p>
            )}

            <h1 className="display max-w-[13ch] text-[clamp(2.25rem,6vw,3.75rem)] text-fg">
              Longer downloads, one free account.
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted sm:text-[17px]">
              A free account lifts the length limit on downloads. No card, no spam, nothing
              to install.
            </p>

            <ul className="mt-8 hidden flex-col gap-4 sm:flex">
              {BENEFITS.map((benefit) => (
                <li key={benefit.text} className="flex items-center gap-3 text-[15px] text-fg">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface text-accent shadow-[var(--shadow-sm)]">
                    <benefit.icon size={15} weight="bold" />
                  </span>
                  {benefit.text}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Form */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="glass rounded-[28px] p-6 sm:p-8"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Button
                variant="inverted"
                onClick={() => social("google")}
                disabled={busy !== null}
              >
                {busy === "google" ? (
                  <CircleNotch size={17} className="animate-spin" />
                ) : (
                  <GoogleLogo size={17} weight="bold" />
                )}
                Google
              </Button>
              <Button
                variant="secondary"
                onClick={() => social("github")}
                disabled={busy !== null}
              >
                {busy === "github" ? (
                  <CircleNotch size={17} className="animate-spin" />
                ) : (
                  <GithubLogo size={17} weight="bold" />
                )}
                GitHub
              </Button>
            </div>

            <div className="my-6 flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-line" />
              or with email
              <span className="h-px flex-1 bg-line" />
            </div>

            <Segmented<Method>
              fullWidth
              value={method}
              onChange={(m) => {
                setMethod(m);
                setOtpSent(false);
              }}
              options={[
                {
                  value: "password",
                  label: "Password",
                  icon: <LockSimple size={15} weight="bold" />,
                },
                {
                  value: "otp",
                  label: "Email code",
                  icon: <NumberCircleSix size={15} weight="bold" />,
                },
              ]}
            />

            {/*
              No AnimatePresence: an exit animation would have to finish before
              the next form could mount, so a throttled tab leaves the panel
              stuck between the two. Keying swaps instantly and animates in.
            */}
            <div>
              {method === "password" ? (
                <motion.form
                  key={`password-${mode}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  onSubmit={submitPassword}
                  className="mt-5 space-y-3"
                >
                  {mode === "signup" && (
                    <Field label="Name" icon={<User size={17} />}>
                      <input
                        type="text"
                        autoComplete="name"
                        placeholder="Your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="field-input"
                      />
                    </Field>
                  )}
                  <Field label="Email" icon={<EnvelopeSimple size={17} />}>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="field-input"
                    />
                  </Field>
                  <Field label="Password" icon={<LockSimple size={17} />}>
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      placeholder={mode === "signup" ? "8 characters or more" : "Your password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="field-input"
                    />
                  </Field>
                  <SubmitButton busy={busy !== null} loading={busy === "password"}>
                    {mode === "signup" ? "Create account" : "Sign in"}
                  </SubmitButton>
                </motion.form>
              ) : (
                <motion.form
                  key={otpSent ? "otp-verify" : "otp-send"}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  onSubmit={otpSent ? submitOtp : sendOtp}
                  className="mt-5 space-y-3"
                >
                  <Field label="Email" icon={<EnvelopeSimple size={17} />}>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      disabled={otpSent}
                      onChange={(e) => setEmail(e.target.value)}
                      className="field-input disabled:opacity-70"
                    />
                  </Field>
                  {otpSent && (
                    <Field label="Six-digit code" icon={<NumberCircleSix size={17} />}>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        autoComplete="one-time-code"
                        placeholder="000000"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        className="field-input tracking-[0.35em]"
                      />
                    </Field>
                  )}
                  <SubmitButton
                    busy={busy !== null}
                    loading={busy === "otp-send" || busy === "otp-verify"}
                  >
                    {otpSent ? "Verify code" : "Email me a code"}
                  </SubmitButton>
                  {otpSent && (
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp("");
                      }}
                      className="w-full py-1 text-center text-[13px] text-muted transition-colors hover:text-fg"
                    >
                      Use a different email
                    </button>
                  )}
                </motion.form>
              )}
            </div>

            {method === "password" && (
              <p className="mt-6 border-t border-line pt-5 text-center text-[13px] text-muted">
                {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
                <button
                  onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
                  className="font-medium text-accent transition-opacity hover:opacity-80"
                >
                  {mode === "signup" ? "Sign in" : "Create an account"}
                </button>
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** Label above, input below. The icon marks the field, it never replaces the label. */
function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </span>
      <span
        className={cn(
          "flex items-center gap-3 rounded-2xl bg-surface-sunk px-4",
          "outline outline-2 outline-transparent transition-[outline-color] duration-300 focus-within:outline-accent/40",
        )}
      >
        <span className="shrink-0 text-muted">{icon}</span>
        <span className="min-w-0 flex-1 [&>.field-input]:h-12 [&>.field-input]:w-full [&>.field-input]:bg-transparent [&>.field-input]:text-[15px] [&>.field-input]:text-fg [&>.field-input]:outline-none [&>.field-input]:placeholder:text-muted">
          {children}
        </span>
      </span>
    </label>
  );
}

function SubmitButton({
  children,
  busy,
  loading,
}: {
  children: string;
  busy: boolean;
  loading: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={busy}
      className={cn(
        "group mt-1 flex h-13 w-full items-center justify-center gap-2.5 rounded-full bg-accent px-6",
        "text-[15px] font-semibold text-accent-fg shadow-[var(--shadow-sm)]",
        "transition-[transform,box-shadow] duration-300 ease-[var(--ease-out-quint)]",
        "hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] active:translate-y-0",
        "disabled:pointer-events-none disabled:opacity-60",
      )}
    >
      {loading && <CircleNotch size={17} className="animate-spin" />}
      {children}
      {!loading && (
        <ArrowRight
          size={16}
          weight="bold"
          className="transition-transform duration-300 group-hover:translate-x-0.5"
        />
      )}
    </button>
  );
}
