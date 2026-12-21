import { describe, expect, it } from "vitest";
import type { Booking, MatchInfo } from "../types/booking";
import { buildTicketHtml, escapeHtml } from "./ticketDownload";

const booking: Booking = {
  booking_id: "3f2a9c1e-0000-4000-8000-000000000000",
  match_id: "NPL-2026-FINAL",
  seat_sk: "ZONE#VIP#ROW#A#SEAT#01",
  seat_label: "VIP A-1",
  zone: "VIP <Pavilion>",
  amount_npr: 3500,
  status: "CONFIRMED",
  qr_signature: "ab".repeat(32),
  payment_provider: "ESEWA_MOCK",
  payment_reference: "MOCK-ESEWA-12345678",
  created_at: "2026-12-21T10:00:00Z",
};

const match: MatchInfo = {
  match_id: "NPL-2026-FINAL",
  title: `Gurkhas "vs" Bolts <script>alert(1)</script>`,
  venue: "Kirtipur",
};

describe("ticket download", () => {
  it("escapes all HTML-significant characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });

  it("never lets match or seat text inject markup", () => {
    const html = buildTicketHtml(booking, match, "data:image/png;base64,AAAA");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("VIP &lt;Pavilion&gt;");
  });

  it("embeds only PNG data URLs for the QR", () => {
    expect(buildTicketHtml(booking, match, "data:image/png;base64,AAAA")).toContain(
      'src="data:image/png;base64,AAAA"',
    );
    expect(buildTicketHtml(booking, match, 'javascript:alert(1)" onerror="x')).not.toContain("javascript:");
  });
});
