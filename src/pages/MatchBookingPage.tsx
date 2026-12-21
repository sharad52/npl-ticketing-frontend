// src/pages/MatchBookingPage.tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CalendarDays, LogOut, MapPin, RotateCw, X } from "lucide-react";
import {
  DEFAULT_MATCH,
  confirmSeatBooking,
  fetchMatch,
  fetchMatchSeats,
  fetchMyBookings,
  releaseSeatHold,
  requestSeatLock,
} from "../api/bookingApi";
import { friendlyError, statusOf } from "../api/errors";
import { HoldPanel } from "../components/HoldPanel";
import { MyTickets } from "../components/MyTickets";
import { SeatMap } from "../components/SeatMap";
import { TicketPass } from "../components/TicketPass";
import { Wordmark } from "../components/Wordmark";
import { useAuth } from "../context/AuthContext";
import { useSeatCountdown } from "../hooks/useSeatCountdown";
import { formatMatchTime } from "../lib/format";
import { newId } from "../lib/id";
import { buildStands, formatNpr } from "../lib/seatLayout";
import type { Booking, MatchInfo, MockPaymentPayload, Seat } from "../types/booking";

const MATCH_ID = DEFAULT_MATCH.match_id;
const DEFAULT_HOLD_SECONDS = 300;
const POLL_MS = 20_000;

interface Hold {
  seat: Seat;
  deadlineMs: number;
  totalSeconds: number;
  /** One key per checkout attempt: retries after a timeout reuse it, so no double charge. */
  idempotencyKey: string;
}

type LoadState = "loading" | "ready" | "error";

function restoreHold(seats: Seat[]): Hold | null {
  const mine = seats.find((s) => s.held_by_me && s.status === "LOCKED" && s.hold_expires_at);
  if (!mine?.hold_expires_at) return null;
  const deadlineMs = mine.hold_expires_at * 1000;
  if (deadlineMs <= Date.now()) return null;
  return { seat: mine, deadlineMs, totalSeconds: DEFAULT_HOLD_SECONDS, idempotencyKey: newId() };
}

function setSeatStatus(
  seats: Seat[],
  seatSk: string | null | undefined,
  patch: Partial<Seat>,
): Seat[] {
  if (!seatSk) return seats;
  return seats.map((s) => (s.seat_sk === seatSk ? { ...s, ...patch } : s));
}

export function MatchBookingPage() {
  const { logout, user } = useAuth();

  const [match, setMatch] = useState<MatchInfo>(DEFAULT_MATCH);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [reloadToken, setReloadToken] = useState(0);

  const [hold, setHold] = useState<Hold | null>(null);
  const [pendingSeatSk, setPendingSeatSk] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [focusZone, setFocusZone] = useState("ALL");
  const [error, setError] = useState<string | null>(null);

  // Initial load (and retry).
  useEffect(() => {
    let active = true;
    Promise.all([
      fetchMatch(MATCH_ID).catch(() => DEFAULT_MATCH),
      fetchMatchSeats(MATCH_ID),
      fetchMyBookings().catch(() => [] as Booking[]),
    ])
      .then(([m, s, b]) => {
        if (!active) return;
        setMatch(m);
        setSeats(s);
        setBookings(b);
        setHold(restoreHold(s));
        setLoadState("ready");
      })
      .catch((err) => {
        if (!active) return;
        setError(
          statusOf(err) === 404
            ? `No seats are on sale for ${MATCH_ID} yet. Seed the inventory on the server, then retry.`
            : friendlyError(err, "Couldn't load the seat map."),
        );
        setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  // Keep other fans' holds and sales current while the page is visible.
  useEffect(() => {
    if (loadState !== "ready") return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      fetchMatchSeats(MATCH_ID)
        .then(setSeats)
        .catch(() => {
          /* transient; next poll retries */
        });
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [loadState]);

  const handleExpire = useCallback(() => {
    if (!hold) return;
    setSeats((prev) =>
      setSeatStatus(prev, hold.seat.seat_sk, { status: "AVAILABLE", held_by_me: false }),
    );
    setError(`Your hold on ${hold.seat.label} ran out. Pick a seat again to continue.`);
    setHold(null);
  }, [hold]);

  const secondsLeft = useSeatCountdown(hold?.deadlineMs ?? null, handleExpire);

  const stands = useMemo(() => buildStands(seats), [seats]);
  const available = useMemo(() => seats.filter((s) => s.status === "AVAILABLE").length, [seats]);
  const busy = pendingSeatSk !== null || confirming;

  const handleSelectSeat = useCallback(
    async (seat: Seat) => {
      if (busy || (hold && hold.seat.seat_sk === seat.seat_sk)) return;
      setError(null);
      setActiveBooking(null);
      setPendingSeatSk(seat.seat_sk);
      try {
        const res = await requestSeatLock(MATCH_ID, seat.seat_sk);
        const seconds = res.expires_in_seconds || DEFAULT_HOLD_SECONDS;
        const previousSk = res.released_seat_sk ?? hold?.seat.seat_sk;
        setSeats((prev) =>
          setSeatStatus(
            setSeatStatus(prev, previousSk !== seat.seat_sk ? previousSk : null, {
              status: "AVAILABLE",
              held_by_me: false,
            }),
            seat.seat_sk,
            { status: "LOCKED", held_by_me: true },
          ),
        );
        setHold({
          seat: { ...seat, status: "LOCKED", held_by_me: true },
          // Client clock + duration: immune to server/client clock skew.
          deadlineMs: Date.now() + seconds * 1000,
          totalSeconds: seconds,
          idempotencyKey: newId(),
        });
        // Single-column layouts put checkout below the map: bring it into view.
        if (window.matchMedia?.("(max-width: 1100px)").matches) {
          document.getElementById("checkout")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      } catch (err) {
        setError(friendlyError(err, `Couldn't hold ${seat.label}.`));
        if (statusOf(err) === 409) {
          fetchMatchSeats(MATCH_ID).then(setSeats).catch(() => undefined);
        }
      } finally {
        setPendingSeatSk(null);
      }
    },
    [busy, hold],
  );

  const handleRelease = useCallback(() => {
    if (!hold) return;
    const sk = hold.seat.seat_sk;
    setHold(null);
    setError(null);
    setSeats((prev) => setSeatStatus(prev, sk, { status: "AVAILABLE", held_by_me: false }));
    releaseSeatHold(MATCH_ID, sk).catch(() => {
      /* the server-side hold lapses on its own */
    });
  }, [hold]);

  const handlePay = useCallback(
    async (payment: MockPaymentPayload) => {
      if (!hold || confirming) return;
      setError(null);
      setConfirming(true);
      try {
        const booking = await confirmSeatBooking(
          MATCH_ID,
          hold.seat.seat_sk,
          hold.seat.price_npr,
          payment,
          hold.idempotencyKey,
        );
        setBookings((prev) => [booking, ...prev.filter((b) => b.booking_id !== booking.booking_id)]);
        setSeats((prev) =>
          setSeatStatus(prev, hold.seat.seat_sk, { status: "SOLD", held_by_me: false }),
        );
        setHold(null);
        setActiveBooking(booking);
      } catch (err) {
        setError(friendlyError(err, "Payment didn't go through. Your seat is still held."));
      } finally {
        setConfirming(false);
      }
    },
    [hold, confirming],
  );

  const when = formatMatchTime(match.starts_at);

  return (
    <>
      <header className="app-bar">
        <div className="app-bar-inner">
          <Wordmark />
          <div className="app-bar-user">
            {user && <span className="user-name">{user.full_name}</span>}
            <button type="button" className="btn btn-quiet" onClick={logout}>
              <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="page">
        <div className="match-head">
          <div>
            <h1 className="match-title">{match.title}</h1>
            <p className="match-meta">
              <span>
                <MapPin size={16} strokeWidth={1.75} aria-hidden="true" />
                {match.venue}
              </span>
              {when && (
                <span>
                  <CalendarDays size={16} strokeWidth={1.75} aria-hidden="true" />
                  {when}
                </span>
              )}
              <span className="mono" style={{ fontSize: 12, color: "var(--text-3)" }}>
                {match.match_id}
              </span>
            </p>
          </div>
          {loadState === "ready" && (
            <div className="match-stat">
              <div className="match-stat-figure">{available}</div>
              <div className="match-stat-label">of {seats.length} seats open</div>
            </div>
          )}
        </div>

        {error && (
          <div className="alerts">
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
              <span className="alert-body">{error}</span>
              {loadState === "error" ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setError(null);
                    setLoadState("loading");
                    setReloadToken((t) => t + 1);
                  }}
                >
                  <RotateCw size={14} strokeWidth={1.75} aria-hidden="true" />
                  Retry
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-quiet"
                  aria-label="Dismiss"
                  onClick={() => setError(null)}
                >
                  <X size={16} strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="layout">
          <div>
            <section className="card" aria-labelledby="map-title">
              <div className="card-head">
                <h2 className="card-title" id="map-title">
                  Choose a seat
                </h2>
                {stands.length > 1 && (
                  <div className="stand-filter" role="group" aria-label="Highlight a stand">
                    {["ALL", ...stands.map((s) => s.zone)].map((zone) => (
                      <button
                        key={zone}
                        type="button"
                        className="chip"
                        aria-pressed={focusZone === zone}
                        onClick={() => setFocusZone(zone)}
                      >
                        {zone === "ALL" ? "All stands" : zone}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="card-body">
                {loadState === "ready" ? (
                  <SeatMap
                    stands={stands}
                    focusZone={focusZone}
                    pendingSeatSk={pendingSeatSk}
                    disabled={busy}
                    onSelectSeat={handleSelectSeat}
                  />
                ) : (
                  <div className="map-skeleton" aria-busy={loadState === "loading"}>
                    {loadState === "loading" ? "Loading the ground…" : "Seat map unavailable"}
                  </div>
                )}
              </div>
            </section>

            <MyTickets
              bookings={bookings}
              activeBookingId={activeBooking?.booking_id ?? null}
              onShow={(b) => {
                setActiveBooking(b);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </div>

          <aside className="checkout" id="checkout" aria-label="Your seat and payment">
            <section className="card">
              <div className="card-head">
                <h2 className="card-title">
                  {activeBooking ? "You're in" : hold ? "Your seat" : "How it works"}
                </h2>
                {pendingSeatSk && <span className="hint">Holding seat…</span>}
              </div>
              <div className="card-body checkout-empty">
                {activeBooking ? (
                  <TicketPass
                    booking={activeBooking}
                    match={match}
                    onClose={() => setActiveBooking(null)}
                  />
                ) : hold ? (
                  <HoldPanel
                    seat={hold.seat}
                    secondsLeft={secondsLeft}
                    holdSeconds={hold.totalSeconds}
                    confirming={confirming}
                    onPay={handlePay}
                    onRelease={handleRelease}
                  />
                ) : (
                  <>
                    <p>
                      Tap an open seat on the map. It's held for you for 5 minutes while you pay,
                      then your gate pass appears here.
                    </p>
                    {stands.length > 0 && (
                      <ul className="price-list" aria-label="Prices by stand">
                        {stands.map((s) => (
                          <li key={s.zone}>
                            <span>
                              <span className="zone-name">{s.zone}</span>{" "}
                              <span className="zone-meta num">· {s.available} open</span>
                            </span>
                            <span className="mono num">{formatNpr(s.minPrice)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>
            </section>
          </aside>
        </div>
      </main>
    </>
  );
}
