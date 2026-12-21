// src/components/SeatMap.tsx
import { memo } from "react";
import { formatNpr, type Stand } from "../lib/seatLayout";
import type { Seat } from "../types/booking";
import { GroundIllustration } from "./GroundIllustration";

type SeatState = "mine" | "held" | "sold" | undefined;

function seatState(seat: Seat): SeatState {
  if (seat.held_by_me && seat.status === "LOCKED") return "mine";
  if (seat.status === "LOCKED") return "held";
  if (seat.status === "SOLD") return "sold";
  return undefined;
}

const STATE_TEXT: Record<NonNullable<SeatState> | "open", string> = {
  open: "available",
  mine: "held by you",
  held: "held by another fan",
  sold: "sold",
};

interface SeatMapProps {
  stands: Stand[];
  /** Zone name to highlight, or "ALL". */
  focusZone: string;
  pendingSeatSk: string | null;
  disabled: boolean;
  onSelectSeat: (seat: Seat) => void;
}

const SeatButton = memo(function SeatButton({
  seat,
  pending,
  disabled,
  onSelect,
}: {
  seat: Seat;
  pending: boolean;
  disabled: boolean;
  onSelect: (seat: Seat) => void;
}) {
  const state = seatState(seat);
  const label = `${seat.label}, ${seat.zone}, ${formatNpr(seat.price_npr)}, ${STATE_TEXT[state ?? "open"]}`;
  return (
    <button
      type="button"
      className="seat"
      data-state={state}
      data-busy={pending || undefined}
      aria-label={label}
      aria-pressed={state === "mine"}
      title={label}
      disabled={disabled || state === "held" || state === "sold"}
      onClick={() => onSelect(seat)}
    />
  );
});

function StandBlock({
  stand,
  dimmed,
  pendingSeatSk,
  disabled,
  onSelectSeat,
}: {
  stand: Stand;
  dimmed: boolean;
  pendingSeatSk: string | null;
  disabled: boolean;
  onSelectSeat: (seat: Seat) => void;
}) {
  return (
    <div
      className={`stand stand-${stand.side}`}
      data-dimmed={dimmed}
      role="group"
      aria-label={`${stand.zone}, ${stand.available} of ${stand.total} seats available`}
    >
      <div className="stand-head">
        <span className="stand-name">{stand.zone}</span>
        <span className="stand-price">{formatNpr(stand.minPrice)}</span>
      </div>
      <div className="stand-rows">
        {stand.rows.map((row) => (
          <div className="seat-row" key={row.row}>
            <span className="row-label" aria-hidden="true">
              {row.row}
            </span>
            {row.seats.map((seat) => (
              <SeatButton
                key={seat.seat_sk}
                seat={seat}
                pending={pendingSeatSk === seat.seat_sk}
                disabled={disabled}
                onSelect={onSelectSeat}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SeatMap({ stands, focusZone, pendingSeatSk, disabled, onSelectSeat }: SeatMapProps) {
  const placed = stands.filter((s) => s.side !== "other");
  const others = stands.filter((s) => s.side === "other");
  const block = (stand: Stand) => (
    <StandBlock
      key={stand.zone}
      stand={stand}
      dimmed={focusZone !== "ALL" && focusZone !== stand.zone}
      pendingSeatSk={pendingSeatSk}
      disabled={disabled}
      onSelectSeat={onSelectSeat}
    />
  );

  return (
    <>
      <div className="ground-map">
        <GroundIllustration />
        {placed.map(block)}
      </div>
      {others.length > 0 && <div className="stand-list" style={{ marginTop: 24 }}>{others.map(block)}</div>}
      <div className="legend" aria-hidden="true">
        <span className="legend-item">
          <span className="seat" />
          Available
        </span>
        <span className="legend-item">
          <span className="seat" data-state="mine" />
          Your hold
        </span>
        <span className="legend-item">
          <span className="seat" data-state="held" />
          Held by another fan
        </span>
        <span className="legend-item">
          <span className="seat" data-state="sold" />
          Sold
        </span>
      </div>
    </>
  );
}
