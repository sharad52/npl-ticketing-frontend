import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { buildStands } from "../lib/seatLayout";
import type { Seat } from "../types/booking";
import { SeatMap } from "./SeatMap";

const seats: Seat[] = [
  { seat_sk: "ZONE#VIP#ROW#A#SEAT#1", zone: "VIP Pavilion", label: "VIP A-1", price_npr: 3500, status: "AVAILABLE" },
  { seat_sk: "ZONE#VIP#ROW#A#SEAT#2", zone: "VIP Pavilion", label: "VIP A-2", price_npr: 3500, status: "LOCKED" },
  { seat_sk: "ZONE#VIP#ROW#A#SEAT#3", zone: "VIP Pavilion", label: "VIP A-3", price_npr: 3500, status: "SOLD" },
  {
    seat_sk: "ZONE#VIP#ROW#A#SEAT#4",
    zone: "VIP Pavilion",
    label: "VIP A-4",
    price_npr: 3500,
    status: "LOCKED",
    held_by_me: true,
  },
];

function setup(overrides: Partial<Parameters<typeof SeatMap>[0]> = {}) {
  const onSelectSeat = vi.fn();
  render(
    <SeatMap
      stands={buildStands(seats)}
      focusZone="ALL"
      pendingSeatSk={null}
      disabled={false}
      onSelectSeat={onSelectSeat}
      {...overrides}
    />,
  );
  return { onSelectSeat };
}

describe("SeatMap", () => {
  it("names every seat with its price and state for screen readers", () => {
    setup();
    expect(screen.getByRole("button", { name: /VIP A-1, VIP Pavilion, NPR 3,500, available/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /VIP A-2.*held by another fan/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /VIP A-3.*sold/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /VIP A-4.*held by you/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("selects an open seat", async () => {
    const { onSelectSeat } = setup();
    await userEvent.click(screen.getByRole("button", { name: /VIP A-1,/ }));
    expect(onSelectSeat).toHaveBeenCalledWith(expect.objectContaining({ seat_sk: "ZONE#VIP#ROW#A#SEAT#1" }));
  });

  it("blocks all seats while a request is in flight", () => {
    setup({ disabled: true });
    expect(screen.getByRole("button", { name: /VIP A-1,/ })).toBeDisabled();
  });

  it("summarises each stand's availability", () => {
    setup();
    expect(screen.getByRole("group", { name: "VIP Pavilion, 1 of 4 seats available" })).toBeInTheDocument();
  });
});
