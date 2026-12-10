export type SeatStatus = 'AVAILABLE' | 'LOCKED' | 'SOLD';

export interface Seat {
    sk: string;
    label: string;
    zone: 'VIP_PARAPET' | 'GENERAL_STAND';
    priceNpr: number;
    status: SeatStatus;
}

export interface TokenPair {
    access_token: string;
    refresh_token: string;
    token_type: string;
}

export interface LockSeatResponse {
    status: 'LOCKED';
    expires_in_seconds: number;
    seat_sk: string;
}

export interface ConfirmBookingResponse {
    booking_id: string;
    status: 'CONFIRMED' | 'ALREADY_PROCESSED';
    qr_signature?: string;
}
