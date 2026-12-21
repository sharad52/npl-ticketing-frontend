import QRCode from "qrcode";
import type { Booking } from "../types/booking";

/**
 * What a gate scanner reads. The server signs `booking:match:seat` with HMAC,
 * so the scanner recomputes the signature from the first three fields.
 */
export function qrPayload(booking: Booking): string {
  return [
    "NPL1",
    booking.booking_id,
    booking.match_id,
    booking.seat_sk,
    booking.qr_signature ?? "",
  ].join("|");
}

export function makeQrDataUrl(booking: Booking): Promise<string> {
  return QRCode.toDataURL(qrPayload(booking), {
    errorCorrectionLevel: "M",
    margin: 0,
    width: 240,
    color: { dark: "#1d1a15", light: "#ffffff" },
  });
}
