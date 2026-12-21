import { formatBookedAt } from "../lib/format";
import { formatNpr } from "../lib/seatLayout";
import type { Booking } from "../types/booking";

interface MyTicketsProps {
  bookings: Booking[];
  activeBookingId: string | null;
  onShow: (booking: Booking) => void;
}

export function MyTickets({ bookings, activeBookingId, onShow }: MyTicketsProps) {
  return (
    <section className="card my-tickets" aria-labelledby="my-tickets-title">
      <div className="card-head">
        <h2 className="card-title" id="my-tickets-title">
          Your tickets
        </h2>
        {bookings.length > 0 && <span className="hint num">{bookings.length}</span>}
      </div>
      <div className="card-body">
        {bookings.length === 0 ? (
          <p className="empty-note">Passes you buy show up here, ready to download at the gate.</p>
        ) : (
          <ul className="ticket-rows">
            {bookings.map((b) => (
              <li
                key={b.booking_id}
                className="ticket-row"
                aria-current={b.booking_id === activeBookingId || undefined}
              >
                <span className="ticket-row-seat">{b.seat_label}</span>
                <span className="ticket-row-meta">
                  {b.zone ?? b.match_id} · booked {formatBookedAt(b.created_at)}
                </span>
                <span className="ticket-row-price">{formatNpr(b.amount_npr)}</span>
                <button type="button" className="btn btn-secondary" onClick={() => onShow(b)}>
                  Show pass
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
