export type SeatStatus = "AVAILABLE" | "LOCKED" | "SOLD";

export interface Seat {
  seat_sk: string;
  zone: string;
  label: string;
  price_npr: number;
  status: SeatStatus;
  /** True when the current user holds this seat (lets a reload restore the hold). */
  held_by_me?: boolean;
  /** Epoch seconds; only present on the current user's own hold. */
  hold_expires_at?: number | null;
}

export interface MatchInfo {
  match_id: string;
  title: string;
  venue: string;
  starts_at?: string | null;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
}

export interface LockSeatResponse {
  seat_sk: string;
  status: "LOCKED";
  expires_in_seconds: number;
  /** Epoch seconds when the hold lapses. */
  expires_at: number;
  released_seat_sk?: string | null;
}

export type MockPaymentProvider = "ESEWA_MOCK" | "KHALTI_MOCK" | "CARD_MOCK";

export interface MockPaymentPayload {
  provider: MockPaymentProvider;
  payer_phone_or_card: string;
  transaction_ref: string;
}

/** A booking as the server stores it (GET /bookings/me, POST /bookings/confirm). */
export interface Booking {
  booking_id: string;
  match_id: string;
  seat_sk: string;
  seat_label: string;
  zone: string | null;
  amount_npr: number;
  status: "CONFIRMED" | "ALREADY_PROCESSED" | "PENDING" | "FAILED" | "CANCELLED";
  qr_signature: string | null;
  payment_provider: string | null;
  payment_reference: string | null;
  created_at: string | null;
}
