import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ActionForm, Submit } from "./action-form";
import { Field } from "./ui";
import { UsernameHint } from "./username-check";
import { forgotPassword, login, register, resetPassword } from "@/lib/auth-actions";
import { authSetupMessage, googleEnabled } from "@/lib/server-config";
import { usernameSchema } from "@/lib/domain";

export function AuthPanel({ mode, username, callback }: { mode: "login" | "register" | "forgot" | "reset"; username?: string; callback?: string }) {
  const signUp = mode === "register", signIn = mode === "login", recovery = mode === "forgot";
  const hint = usernameSchema.safeParse(username);
  const label = signUp ? "Create your account" : signIn ? "Welcome back" : recovery ? "Reset your password" : "Choose a new password";
  const description = signUp ? "Give your work a place of its own." : signIn ? "Sign in to manage your page and inquiries." : recovery ? "We’ll send a link to the email on your account." : "Use at least eight characters.";
  const action = signUp ? register : signIn ? login : recovery ? forgotPassword : resetPassword;
  const setup = authSetupMessage();
  if (setup) return <section className="auth-panel"><h1>{label}</h1><p className="form-error" role="status">{setup}</p></section>;
  return <section className="auth-panel">
    <h1>{label}</h1><p>{description}</p>
    {signUp && hint.success && <UsernameHint value={hint.data} />}
    {callback && <p className="form-error" role="alert">{callback === "expired" ? "That link expired or was already used. Sign in or request a new one." : "Google sign-in is currently unavailable."}</p>}
    {(signIn || signUp) && googleEnabled() && <><Link className="button secondary wide" href="/auth/google" prefetch={false}>Continue with Google</Link><div className="divider-text">or use email</div></>}
    <ActionForm action={action}>
      {mode !== "reset" && <Field label="Email"><input type="email" name="email" autoComplete="email" placeholder="you@example.com" required /></Field>}
      {!recovery && <Field label="Password"><input type="password" name="password" autoComplete={signIn ? "current-password" : "new-password"} minLength={8} maxLength={128} required /></Field>}
      {signIn && <Link className="inline-link" href="/forgot-password">Forgot password?</Link>}
      <Submit>{signUp ? "Create account" : signIn ? "Log in" : recovery ? "Send reset link" : "Update password"}<ArrowRight size={17} /></Submit>
    </ActionForm>
    <div className="auth-other">{signIn ? <>New to MyApp? <Link href="/register">Get started</Link></> : signUp ? <>Already have an account? <Link href="/login">Log in</Link></> : <Link href="/login">Back to log in</Link>}</div>
    {signUp && <small className="auth-agreement">By creating an account you agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</small>}
  </section>;
}
