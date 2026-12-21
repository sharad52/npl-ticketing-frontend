// src/components/TicketPass.tsx
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { formatMatchTime } from "../lib/format";
import { formatNpr } from "../lib/seatLayout";
import { makeQrDataUrl } from "../lib/ticketQr";
import type { Booking, MatchInfo } from "../types/booking";
import { downloadTicketPass } from "../utils/ticketDownload";

interface TicketPassProps {
  booking: Booking;
  match: MatchInfo;
  onClose: () => void;
}

const PROVIDER_NAME: Record<string, string> = {
  ESEWA_MOCK: "eSewa (sandbox)",
  KHALTI_MOCK: "Khalti (sandbox)",
  CARD_MOCK: "Card (sandbox)",
};

export function TicketPass({ booking, match, onClose }: TicketPassProps) {
  const [qr, setQr] = useState<{ id: string; url: string } | null>(null);

  useEffect(() => {
    let active = true;
    makeQrDataUrl(booking).then((url) => {
      if (active) setQr({ id: booking.booking_id, url });
    });
    return () => {
      active = false;
    };
  }, [booking]);

  const qrUrl = qr?.id === booking.booking_id ? qr.url : null;
  const when = formatMatchTime(match.starts_at);

  return (
    <article className="ticket" aria-label={`Gate pass for ${booking.seat_label}`}>
      <div className="ticket-band">
        <span>Gate pass</span>
        <span className="mono">{booking.booking_id.slice(0, 8).toUpperCase()}</span>
      </div>

      <div className="ticket-main">
        <div>
          <div className="ticket-match">{match.title}</div>
          <div className="ticket-venue">
            {match.venue}
            {when ? ` · ${when}` : ""}
          </div>
        </div>
        <dl className="ticket-grid">
          <div>
            <dt>Seat</dt>
            <dd className="mono" style={{ fontSize: 15 }}>
              {booking.seat_label}
            </dd>
          </div>
          <div>
            <dt>Stand</dt>
            <dd>{booking.zone ?? "—"}</dd>
          </div>
          <div>
            <dt>Paid</dt>
            <dd>{formatNpr(booking.amount_npr)}</dd>
          </div>
          <div>
            <dt>Via</dt>
            <dd>{PROVIDER_NAME[booking.payment_provider ?? ""] ?? "—"}</dd>
          </div>
        </dl>
      </div>

      <div className="ticket-perforation" aria-hidden="true" />

      <div className="ticket-stub">
        <div className="ticket-qr">
          {qrUrl && <img src={qrUrl} alt="Gate QR code" width={100} height={100} />}
        </div>
        <div className="ticket-sig">
          Show this code at the gate
          <span className="mono">{booking.qr_signature}</span>
        </div>
      </div>

      <div style={{ padding: "0 20px 20px" }} className="ticket-actions">
        <button
          type="button"
          className="btn btn-primary"
          style={{ background: "var(--paper-ink)", color: "var(--paper)" }}
          disabled={!qrUrl}
          onClick={() => qrUrl && downloadTicketPass(booking, match, qrUrl)}
        >
          <Download size={16} strokeWidth={1.75} aria-hidden="true" />
          Download pass
        </button>
        <button
          type="button"
          className="btn"
          style={{ color: "var(--paper-ink-2)", background: "var(--paper-2)" }}
          onClick={onClose}
        >
          Done
        </button>
      </div>
    </article>
  );
}
