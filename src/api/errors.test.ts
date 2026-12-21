import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";
import { friendlyError, statusOf } from "./errors";

function httpError(status: number, data: unknown): AxiosError {
  const response = {
    status,
    data,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
  } as AxiosResponse;
  return new AxiosError("Request failed", "ERR_BAD_RESPONSE", undefined, undefined, response);
}

describe("friendlyError", () => {
  it("prefers the server's human-written detail", () => {
    expect(friendlyError(httpError(409, { detail: "This seat is already held or sold." }), "x")).toBe(
      "This seat is already held or sold.",
    );
  });

  it("flattens FastAPI validation errors without the 'body' prefix", () => {
    const err = httpError(422, { detail: [{ loc: ["body", "email"], msg: "value is not a valid email" }] });
    expect(friendlyError(err, "x")).toBe("email: value is not a valid email");
  });

  it("maps bare statuses to plain sentences", () => {
    expect(friendlyError(httpError(503, {}), "x")).toMatch(/server hit a problem/);
    expect(friendlyError(httpError(401, {}), "x")).toMatch(/Sign in again/);
  });

  it("explains network failures", () => {
    expect(friendlyError(new AxiosError("Network Error", "ERR_NETWORK"), "x")).toMatch(/Can't reach/);
  });

  it("falls back for unknown values", () => {
    expect(friendlyError(42, "Fallback")).toBe("Fallback");
  });

  it("never leaks raw '[HTTP 409]' style prefixes", () => {
    expect(friendlyError(httpError(409, {}), "x")).not.toMatch(/HTTP/);
  });
});

describe("statusOf", () => {
  it("returns the HTTP status or undefined", () => {
    expect(statusOf(httpError(404, {}))).toBe(404);
    expect(statusOf(new Error("x"))).toBeUndefined();
  });
});
