// src/pages/RegisterPage.tsx
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Check, Minus } from "lucide-react";
import { friendlyError } from "../api/errors";
import { AuthShell } from "../components/AuthShell";
import { useAuth } from "../context/AuthContext";
import { PASSWORD_RULES } from "../lib/passwordRules";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const results = PASSWORD_RULES.map((r) => ({ ...r, met: r.test(password) }));
  const passwordOk = results.every((r) => r.met);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordOk) {
      setError("Your password doesn't meet every requirement yet.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await register(email, fullName, password);
      navigate("/book", { replace: true });
    } catch (err) {
      setError(friendlyError(err, "Couldn't create your account. Try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <h1 className="auth-title">Create your account</h1>
      <p className="auth-lede">You'll use it to hold seats and keep your gate passes.</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label" htmlFor="reg-name">
            Full name
          </label>
          <input
            id="reg-name"
            className="input"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="reg-email">
            Email
          </label>
          <input
            id="reg-email"
            className="input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="reg-password">
            Password
          </label>
          <input
            id="reg-password"
            className="input"
            type="password"
            autoComplete="new-password"
            required
            maxLength={128}
            aria-describedby="reg-password-rules"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <ul className="password-rules" id="reg-password-rules" aria-label="Password requirements">
            {results.map((r) => (
              <li key={r.id} data-met={r.met}>
                {r.met ? (
                  <Check size={14} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Minus size={14} strokeWidth={2} aria-hidden="true" />
                )}
                {r.label}
                <span className="visually-hidden">{r.met ? " (met)" : " (not met)"}</span>
              </li>
            ))}
          </ul>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className="alert-body">{error}</span>
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
