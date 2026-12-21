import { formatNpr } from "../lib/seatLayout";
import type { MockPaymentPayload, Seat } from "../types/booking";
import { MockPaymentCheckout } from "./MockPaymentCheckout";

interface HoldPanelProps {
  seat: Seat;
  secondsLeft: number;
  holdSeconds: number;
  confirming: boolean;
  onPay: (payment: MockPaymentPayload) => Promise<void>;
  onRelease: () => void;
}

function formatClock(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function HoldPanel({ seat, secondsLeft, holdSeconds, confirming, onPay, onRelease }: HoldPanelProps) {
  const urgent = secondsLeft <= 60;
  const fraction = holdSeconds > 0 ? Math.min(1, secondsLeft / holdSeconds) : 0;

  return (
    <>
      <div className="hold-stub" data-urgent={urgent}>
        <div className="hold-stub-top">
          <div>
            <div className="hold-seat">{seat.label}</div>
            <div className="hold-zone">{seat.zone}</div>
          </div>
          <div className="hold-price">
            <div className="hold-price-figure">{formatNpr(seat.price_npr)}</div>
            <div className="hold-price-label">1 seat</div>
          </div>
        </div>
        <div className="perforation" aria-hidden="true" />
        <div className="hold-timer">
          <div className="hold-timer-row">
            <span>Held for you</span>
            <span className="hold-timer-figure" role="timer" aria-live="off">
              {formatClock(secondsLeft)}
            </span>
          </div>
          <div
            className="track"
            role="progressbar"
            aria-label="Time left on your hold"
            aria-valuemin={0}
            aria-valuemax={holdSeconds}
            aria-valuenow={secondsLeft}
          >
            <div className="track-fill" style={{ transform: `scaleX(${fraction})` }} />
          </div>
          {urgent && secondsLeft > 0 && (
            <span className="visually-hidden" role="status">
              Less than a minute left on your hold
            </span>
          )}
        </div>
      </div>

      <MockPaymentCheckout
        amountNpr={seat.price_npr}
        disabled={secondsLeft === 0}
        submitting={confirming}
        onSubmitPayment={onPay}
      />

      <button type="button" className="btn btn-quiet btn-block" disabled={confirming} onClick={onRelease}>
        Release seat
      </button>
    </>
  );
}
