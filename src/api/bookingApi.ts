// src/api/bookingApi.ts
import { statusOf } from "./errors";
import { apiClient } from "./client";
import type {
  Booking,
  LockSeatResponse,
  MatchInfo,
  MockPaymentPayload,
  Seat,
} from "../types/booking";

export const DEFAULT_MATCH: MatchInfo = {
  match_id: import.meta.env.VITE_MATCH_ID || "NPL-2026-FINAL",
  title: "Kathmandu Gurkhas vs Janakpur Bolts",
  venue: "TU International Cricket Ground, Kirtipur",
  starts_at: null,
};

/** Match details; falls back to the built-in fixture if the server has no META row. */
export async function fetchMatch(matchId: string): Promise<MatchInfo> {
  try {
    const { data } = await apiClient.get<MatchInfo>(`/matches/${encodeURIComponent(matchId)}`);
    return data;
  } catch (err) {
    if (statusOf(err) === 404 && matchId === DEFAULT_MATCH.match_id) return DEFAULT_MATCH;
    throw err;
  }
}

export async function fetchMatchSeats(matchId: string): Promise<Seat[]> {
  const { data } = await apiClient.get<Seat[]>(`/matches/${encodeURIComponent(matchId)}/seats`);
  return data;
}

export async function requestSeatLock(matchId: string, seatSk: string): Promise<LockSeatResponse> {
  const { data } = await apiClient.post<LockSeatResponse>("/bookings/lock", {
    match_id: matchId,
    seat_sk: seatSk,
  });
  return data;
}

export async function releaseSeatHold(matchId: string, seatSk: string): Promise<void> {
  await apiClient.post("/bookings/release", { match_id: matchId, seat_sk: seatSk });
}

/**
 * `idempotencyKey` must stay the same across retries of one checkout, so a
 * timed-out request that actually succeeded is never charged twice.
 */
export async function confirmSeatBooking(
  matchId: string,
  seatSk: string,
  amountNpr: number,
  payment: MockPaymentPayload,
  idempotencyKey: string,
): Promise<Booking> {
  const { data } = await apiClient.post<Booking>(
    "/bookings/confirm",
    {
      match_id: matchId,
      seat_sk: seatSk,
      amount_npr: amountNpr,
      payment_provider: payment.provider,
      payment_reference: payment.transaction_ref,
    },
    { headers: { "X-Idempotency-Key": idempotencyKey } },
  );
  return data;
}

export async function fetchMyBookings(): Promise<Booking[]> {
  const { data } = await apiClient.get<Booking[]>("/bookings/me");
  return data;
}
