// src/components/MockPaymentCheckout.tsx
import { useId, useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { formatNpr } from "../lib/seatLayout";
import type { MockPaymentPayload, MockPaymentProvider } from "../types/booking";

interface MockPaymentCheckoutProps {
  amountNpr: number;
  disabled?: boolean;
  submitting?: boolean;
  onSubmitPayment: (payload: MockPaymentPayload) => Promise<void>;
}

const PROVIDERS: { value: MockPaymentProvider; label: string; field: string; placeholder: string }[] = [
  { value: "ESEWA_MOCK", label: "eSewa", field: "eSewa mobile number", placeholder: "98XXXXXXXX" },
  { value: "KHALTI_MOCK", label: "Khalti", field: "Khalti mobile number", placeholder: "98XXXXXXXX" },
  { value: "CARD_MOCK", label: "Card", field: "Card number", placeholder: "4111 1111 1111 1111" },
];

function isValidPayer(provider: MockPaymentProvider, value: string): boolean {
  const digits = value.replace(/[\s-]/g, "");
  if (provider === "CARD_MOCK") return /^\d{12,19}$/.test(digits);
  return /^9[678]\d{8}$/.test(digits);
}

export function MockPaymentCheckout({
  amountNpr,
  disabled = false,
  submitting = false,
  onSubmitPayment,
}: MockPaymentCheckoutProps) {
  const fieldId = useId();
  const [provider, setProvider] = useState<MockPaymentProvider>("ESEWA_MOCK");
  const [payer, setPayer] = useState("9841000000");
  const [touched, setTouched] = useState(false);

  const current = PROVIDERS.find((p) => p.value === provider) ?? PROVIDERS[0];
  const valid = isValidPayer(provider, payer);
  const showInvalid = touched && !valid;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    await onSubmitPayment({
      provider,
      payer_phone_or_card: payer.replace(/[\s-]/g, ""),
      transaction_ref: `MOCK-${provider.split("_")[0]}-${Date.now().toString().slice(-8)}`,
    });
  };

  const busy = disabled || submitting;

  return (
    <form className="pay-form" onSubmit={handleSubmit} noValidate>
      <fieldset className="field" style={{ border: 0, margin: 0, padding: 0 }} disabled={busy}>
        <legend className="field-label" style={{ marginBottom: 8 }}>
          Pay with
        </legend>
        <div className="segmented">
          {PROVIDERS.map((p) => (
            <label key={p.value}>
              <input
                type="radio"
                name="provider"
                value={p.value}
                checked={provider === p.value}
                onChange={() => {
                  setProvider(p.value);
                  setPayer(p.value === "CARD_MOCK" ? "4111111111111111" : "9841000000");
                  setTouched(false);
                }}
              />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label className="field-label" htmlFor={fieldId}>
          {current.field}
        </label>
        <input
          id={fieldId}
          className="input mono"
          inputMode="numeric"
          autoComplete={provider === "CARD_MOCK" ? "cc-number" : "tel"}
          value={payer}
          placeholder={current.placeholder}
          disabled={busy}
          aria-invalid={showInvalid}
          aria-describedby={`${fieldId}-hint`}
          onChange={(e) => setPayer(e.target.value)}
          onBlur={() => setTouched(true)}
        />
        <p className="hint" id={`${fieldId}-hint`} style={showInvalid ? { color: "#f5a3a6" } : undefined}>
          {showInvalid
            ? provider === "CARD_MOCK"
              ? "Enter 12 to 19 digits"
              : "Enter a 10-digit Nepali mobile number starting with 98, 97 or 96"
            : "Sandbox only. No money moves"}
        </p>
      </div>

      <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
        <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
        {submitting ? "Confirming payment…" : `Pay ${formatNpr(amountNpr)}`}
      </button>
    </form>
  );
}
