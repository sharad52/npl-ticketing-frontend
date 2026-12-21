import type { Seat } from "../types/booking";

export type StandSide = "north" | "south" | "west" | "east" | "other";

export interface SeatRow {
  row: string;
  seats: Seat[];
}

export interface Stand {
  zone: string;
  code: string;
  side: StandSide;
  rows: SeatRow[];
  minPrice: number;
  available: number;
  total: number;
}

const SIDE_BY_CODE: Record<string, StandSide> = {
  VIP: "north",
  CORP: "south",
  WEST: "west",
  EAST: "east",
};

const SEAT_KEY = /^ZONE#([^#]+)#ROW#([^#]+)#SEAT#(\d+)$/;

export interface ParsedSeatKey {
  code: string;
  row: string;
  number: number;
}

export function parseSeatKey(seatSk: string): ParsedSeatKey | null {
  const m = SEAT_KEY.exec(seatSk);
  return m ? { code: m[1], row: m[2], number: Number(m[3]) } : null;
}

/** Group a flat seat list into stands → rows → seats, ordered for drawing. */
export function buildStands(seats: Seat[]): Stand[] {
  const byZone = new Map<string, { code: string; rows: Map<string, Seat[]> }>();

  for (const seat of seats) {
    const parsed = parseSeatKey(seat.seat_sk);
    const code = parsed?.code ?? "OTHER";
    const row = parsed?.row ?? "–";
    const entry = byZone.get(seat.zone) ?? { code, rows: new Map<string, Seat[]>() };
    const list = entry.rows.get(row) ?? [];
    list.push(seat);
    entry.rows.set(row, list);
    byZone.set(seat.zone, entry);
  }

  const stands: Stand[] = [];
  for (const [zone, { code, rows }] of byZone) {
    const sortedRows: SeatRow[] = [...rows.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([row, rowSeats]) => ({
        row,
        seats: [...rowSeats].sort(
          (a, b) =>
            (parseSeatKey(a.seat_sk)?.number ?? 0) - (parseSeatKey(b.seat_sk)?.number ?? 0) ||
            a.seat_sk.localeCompare(b.seat_sk),
        ),
      }));
    const all = sortedRows.flatMap((r) => r.seats);
    stands.push({
      zone,
      code,
      side: SIDE_BY_CODE[code] ?? "other",
      rows: sortedRows,
      minPrice: Math.min(...all.map((s) => s.price_npr)),
      available: all.filter((s) => s.status === "AVAILABLE").length,
      total: all.length,
    });
  }

  // Sides each hold their first stand; extras fall to "other" below the ground.
  const taken = new Set<StandSide>();
  for (const stand of stands) {
    if (stand.side !== "other" && taken.has(stand.side)) stand.side = "other";
    taken.add(stand.side);
  }
  return stands.sort((a, b) => b.minPrice - a.minPrice);
}

export function formatNpr(amount: number): string {
  return `NPR ${amount.toLocaleString("en-IN")}`;
}
