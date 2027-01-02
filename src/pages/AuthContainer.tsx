import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, MountainSnow, Eye, EyeOff } from "lucide-react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth } from "../firebaseAuth";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./auth.css";

function authMessage(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? error.code : "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "";
    case "auth/popup-blocked":
      return "Allow pop-ups for this site, then try Continue with Google again.";
    case "auth/unauthorized-domain":
      return "This address is not authorized for Google sign-in. Open your main CareerFlow address.";
    case "auth/account-exists-with-different-credential":
      return "This email uses a different sign-in method. Sign in with that method first.";
    case "auth/network-request-failed":
      return "Could not reach Firebase. Check your connection and retry.";
    case "auth/operation-not-allowed":
      return "This sign-in method is unavailable. Choose another sign-in method.";
    case "auth/email-already-in-use":
      return "This email already has an account. Sign in instead.";
    case "auth/weak-password":
      return "Choose a password with at least six characters.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "The email or password is incorrect.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a moment and try again.";
    default:
      return "Sign-in could not finish. Try again.";
  }
}

export default function AuthContainer({ initialView = "login" }: { initialView?: "login" | "signup" }) {
  const [reset, setReset] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const submitting = useRef(false);
  const navigate = useNavigate();
  const { state } = useLocation();
  const from = typeof state?.from === "string" ? state.from : "";
  const redirect = /^\/(?:career-assistant|dashboard)(?:\?[^#]*)?$/.test(from) ? from : "/dashboard";
  const signup = initialView === "signup" && !reset;

  useEffect(() => onAuthStateChanged(auth, (user) => {
    if (user && !submitting.current) navigate(redirect, { replace: true });
  }), [navigate, redirect]);

  function finish(user: User, displayName?: string) {
    if (displayName) {
      void updateProfile(user, { displayName }).catch((error) => console.warn("Could not sync display name", error));
    }
    void import("../services/accountProfile")
      .then(({ ensureUserProfile }) => ensureUserProfile(user, displayName))
      .catch((error) => console.warn("Could not sync account profile", error));
    navigate(redirect, { replace: true });
  }

  async function submit(method: "email" | "google", operation: () => Promise<void>) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(method);
    setMessage(null);
    try {
      await operation();
    } catch (error) {
      const text = authMessage(error);
      if (text) setMessage({ text, error: true });
    } finally {
      submitting.current = false;
      setBusy(null);
    }
  }

  function google() {
    void submit("google", async () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      finish((await signInWithPopup(auth, provider)).user);
    });
  }

  function emailForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signup && !name.trim()) {
      setMessage({ text: "Enter your name.", error: true });
      return;
    }
    void submit("email", async () => {
      if (reset) {
        await sendPasswordResetEmail(auth, email.trim());
        setMessage({ text: "Check your inbox for the password reset link.", error: false });
        return;
      }
      const credential = signup
        ? await createUserWithEmailAndPassword(auth, email.trim(), password)
        : await signInWithEmailAndPassword(auth, email.trim(), password);
      finish(credential.user, signup ? name.trim() : undefined);
    });
  }

  return (
    <main className="auth-page">
      <header className="auth-header">
        <Link to="/"><span><MountainSnow size={21} aria-hidden="true" /></span> CareerFlow</Link>
        <ThemeToggle />
      </header>
      <section className="auth-panel" aria-labelledby="auth-title">
        <Link to="/" className="auth-back"><ArrowLeft size={15} aria-hidden="true" /> Home</Link>
        <h1 id="auth-title">{reset ? "Reset your password" : signup ? "Create an account" : "Welcome back"}</h1>
        <p>{reset ? "Enter the email address you use for CareerFlow." : "Sign in to save conversations and open your career dashboard."}</p>
        {!reset && (
          <>
            <button type="button" className="auth-google" disabled={Boolean(busy)} onClick={google}>
              {busy === "google" ? "Opening Google…" : "Continue with Google"}
            </button>
            <div className="auth-divider"><span>or use email</span></div>
          </>
        )}

        <form onSubmit={emailForm}>
          {signup && <label>Full name<input name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={90} /></label>}
          <label>Email address<input type="email" name="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          {!reset && (
            <>
              <label htmlFor="auth-password">Password</label>
              <div className="auth-password">
                <input id="auth-password" name="password" type={showPassword ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 6 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </>
          )}
          {message && <p role={message.error ? "alert" : "status"} className={message.error ? "auth-error" : "auth-success"}>{message.text}</p>}
          <button type="submit" className="auth-submit" disabled={Boolean(busy)}>
            {busy === "email" ? "Please wait…" : reset ? "Send reset link" : signup ? "Create account" : "Sign in"}
          </button>
        </form>

        <div className="auth-links">
          {reset ? <button type="button" onClick={() => { setReset(false); setMessage(null); }}>Back to sign in</button> : (
            <>
              <Link to={signup ? "/login" : "/signup"} state={state}>{signup ? "Already registered? Sign in" : "New here? Create an account"}</Link>
              {!signup && <button type="button" onClick={() => { setReset(true); setMessage(null); }}>Forgot password?</button>}
            </>
          )}
        </div>
        <Link className="auth-guest" to="/career-assistant">Open the assistant as a guest</Link>
      </section>
    </main>
  );
}
