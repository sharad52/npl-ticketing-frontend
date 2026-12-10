import { apiClient} from './client';
import type { ConfirmBookingResponse, LockSeatResponse } from '../types/booking';

export async function requestSeatLock(matchId: string, seatSk: string): Promise<LockSeatResponse> {
    const { data } = await apiClient.post<LockSeatResponse>('/bookings/lock', {
        match_id: matchId,
        seat_sk: seatSk,
    });
    return data;
}

export async function confirmSeatBooking(
    matchId: string,
    seatSk: string,
    amountNpr: number,
    idempotencyKey: string,
): Promise<ConfirmBookingResponse> {
    const { data } = await apiClient.post<ConfirmBookingResponse>(
        '/bookings/confirm', 
        { match_id: matchId, seat_sk: seatSk, amount_npr: amountNpr},
        { headers: { 'X-Idempotency-Key': idempotencyKey } },
    );
    return data;
}