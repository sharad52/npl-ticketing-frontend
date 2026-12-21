import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSeatCountdown } from "./useSeatCountdown";

describe("useSeatCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-28T08:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("is zero with no deadline", () => {
    const { result } = renderHook(() => useSeatCountdown(null));
    expect(result.current).toBe(0);
  });

  it("counts down against the deadline and fires onExpire exactly once", () => {
    const onExpire = vi.fn();
    const deadline = Date.now() + 3_000;
    const { result } = renderHook(() => useSeatCountdown(deadline, onExpire));
    expect(result.current).toBe(3);

    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current).toBe(2);

    act(() => vi.advanceTimersByTime(5_000));
    expect(result.current).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("stays correct when timers are throttled (background tab)", () => {
    const deadline = Date.now() + 120_000;
    const { result } = renderHook(() => useSeatCountdown(deadline));
    // Simulate the tab sleeping: the clock jumps without intermediate ticks.
    act(() => {
      vi.setSystemTime(Date.now() + 90_000);
      vi.advanceTimersByTime(250);
    });
    expect(result.current).toBe(30);
  });

  it("uses the latest onExpire without restarting the timer", () => {
    const first = vi.fn();
    const second = vi.fn();
    const deadline = Date.now() + 1_000;
    const { rerender } = renderHook(({ cb }) => useSeatCountdown(deadline, cb), {
      initialProps: { cb: first },
    });
    rerender({ cb: second });
    act(() => vi.advanceTimersByTime(2_000));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
