import { describe, expect, it } from "vitest";
import type { Seat } from "../types/booking";
import { buildStands, formatNpr, parseSeatKey } from "./seatLayout";

const seat = (sk: string, zone: string, price: number, status: Seat["status"] = "AVAILABLE"): Seat => ({
  seat_sk: sk,
  zone,
  label: sk,
  price_npr: price,
  status,
});

describe("parseSeatKey", () => {
  it("reads zone, row and number", () => {
    expect(parseSeatKey("ZONE#VIP#ROW#A#SEAT#07")).toEqual({ code: "VIP", row: "A", number: 7 });
  });
  it("returns null for keys outside the convention", () => {
    expect(parseSeatKey("SEAT-12")).toBeNull();
  });
});

describe("buildStands", () => {
  const seats = [
    seat("ZONE#EAST#ROW#B#SEAT#2", "General East", 800),
    seat("ZONE#EAST#ROW#A#SEAT#10", "General East", 800, "SOLD"),
    seat("ZONE#EAST#ROW#A#SEAT#2", "General East", 800),
    seat("ZONE#VIP#ROW#A#SEAT#1", "VIP Pavilion", 3500, "LOCKED"),
    seat("ODD-KEY", "Members", 1200),
  ];

  it("places stands around the ground by zone code", () => {
    const stands = buildStands(seats);
    const side = Object.fromEntries(stands.map((s) => [s.zone, s.side]));
    expect(side).toEqual({ "VIP Pavilion": "north", "General East": "east", Members: "other" });
  });

  it("orders rows alphabetically and seats numerically, not as strings", () => {
    const east = buildStands(seats).find((s) => s.zone === "General East")!;
    expect(east.rows.map((r) => r.row)).toEqual(["A", "B"]);
    expect(east.rows[0].seats.map((s) => s.seat_sk)).toEqual([
      "ZONE#EAST#ROW#A#SEAT#2",
      "ZONE#EAST#ROW#A#SEAT#10",
    ]);
  });

  it("counts availability and sorts stands by price, highest first", () => {
    const stands = buildStands(seats);
    expect(stands.map((s) => s.zone)).toEqual(["VIP Pavilion", "Members", "General East"]);
    const east = stands.find((s) => s.zone === "General East")!;
    expect([east.available, east.total]).toEqual([2, 3]);
  });

  it("demotes a second stand claiming the same side", () => {
    const stands = buildStands([
      seat("ZONE#VIP#ROW#A#SEAT#1", "VIP Pavilion", 3500),
      seat("ZONE#VIP#ROW#A#SEAT#1X", "VIP Annex", 3000),
      seat("ZONE#VIP#ROW#B#SEAT#1", "VIP Annex", 3000),
    ]);
    expect(stands.filter((s) => s.side === "north")).toHaveLength(1);
  });
});

describe("formatNpr", () => {
  it("uses South Asian digit grouping", () => {
    expect(formatNpr(125000)).toBe("NPR 1,25,000");
  });
});
