// src/utils/ticketDownload.ts
import { formatMatchTime } from "../lib/format";
import { formatNpr } from "../lib/seatLayout";
import type { Booking, MatchInfo } from "../types/booking";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** A self-contained, printable HTML pass with the gate QR embedded. */
export function buildTicketHtml(booking: Booking, match: MatchInfo, qrDataUrl: string): string {
  const e = (v: string | null | undefined) => escapeHtml(v ?? "—");
  const when = formatMatchTime(match.starts_at);
  // Only ever embed a PNG data URL we generated ourselves.
  const qr = qrDataUrl.startsWith("data:image/png;base64,") ? qrDataUrl : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>NPL gate pass ${e(booking.seat_label)}</title>
<style>
  body { margin: 0; padding: 32px 16px; background: #0b0d14; display: flex; justify-content: center;
         font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #1d1a15; }
  .pass { width: 100%; max-width: 420px; background: #f4efe4; border-radius: 14px; overflow: hidden; }
  .band { display: flex; justify-content: space-between; padding: 12px 20px; background: #f97316;
          color: #0b0d14; font-weight: 600; font-size: 13px; }
  .mono { font-family: ui-monospace, Menlo, monospace; }
  .main { padding: 20px; }
  .match { font-size: 18px; font-weight: 500; margin: 0; }
  .venue { margin: 4px 0 16px; font-size: 13px; color: #5e554a; }
  dl { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; margin: 0; }
  dt { font-size: 12px; color: #5e554a; }
  dd { margin: 2px 0 0; font-weight: 500; }
  .cut { border-top: 2px dashed rgba(29,26,21,.18); margin: 0 16px; }
  .stub { display: grid; grid-template-columns: 132px 1fr; gap: 16px; align-items: center; padding: 20px; }
  .stub img { width: 132px; height: 132px; background: #fff; padding: 6px; border-radius: 8px; box-sizing: border-box; }
  .sig { font-size: 12px; color: #5e554a; }
  .sig .mono { display: block; margin-top: 4px; font-size: 11px; color: #1d1a15; overflow-wrap: anywhere; }
  .ref { padding: 0 20px 20px; font-size: 12px; color: #5e554a; }
  button { margin-top: 16px; width: 100%; height: 40px; border: 0; border-radius: 8px; background: #1d1a15;
           color: #f4efe4; font: inherit; font-weight: 500; cursor: pointer; }
  @media print { body { background: #fff; padding: 0; } button { display: none; } }
</style>
</head>
<body>
  <div class="pass">
    <div class="band"><span>Nepal Premier League · Gate pass</span><span class="mono">${e(booking.booking_id.slice(0, 8).toUpperCase())}</span></div>
    <div class="main">
      <p class="match">${e(match.title)}</p>
      <p class="venue">${e(match.venue)}${when ? ` · ${e(when)}` : ""}</p>
      <dl>
        <div><dt>Seat</dt><dd class="mono">${e(booking.seat_label)}</dd></div>
        <div><dt>Stand</dt><dd>${e(booking.zone)}</dd></div>
        <div><dt>Paid</dt><dd>${e(formatNpr(booking.amount_npr))}</dd></div>
        <div><dt>Status</dt><dd>${e(booking.status === "ALREADY_PROCESSED" ? "CONFIRMED" : booking.status)}</dd></div>
      </dl>
    </div>
    <div class="cut"></div>
    <div class="stub">
      ${qr ? `<img src="${qr}" alt="Gate QR code" />` : ""}
      <div class="sig">Show this code at the gate<span class="mono">${e(booking.qr_signature)}</span></div>
    </div>
    <div class="ref">
      Booking <span class="mono">${e(booking.booking_id)}</span><br />
      Payment ref <span class="mono">${e(booking.payment_reference)}</span>
      <button type="button" onclick="window.print()">Print or save as PDF</button>
    </div>
  </div>
</body>
</html>`;
}

export function downloadTicketPass(booking: Booking, match: MatchInfo, qrDataUrl: string): void {
  const blob = new Blob([buildTicketHtml(booking, match, qrDataUrl)], {
    type: "text/html;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `npl-pass-${booking.seat_label.replace(/[^\w-]+/g, "-")}-${booking.booking_id.slice(0, 8)}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoking synchronously can cancel the download in some browsers.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
