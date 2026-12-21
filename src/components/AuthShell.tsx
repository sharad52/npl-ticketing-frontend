import { useEffect, useState, type ReactNode } from "react";
import { DEFAULT_MATCH, fetchMatch } from "../api/bookingApi";
import { formatMatchTime } from "../lib/format";
import type { MatchInfo } from "../types/booking";
import { GroundIllustration } from "./GroundIllustration";
import { Wordmark } from "./Wordmark";

/** Form on the left; the ground and the match you're booking for on the right. */
export function AuthShell({ children }: { children: ReactNode }) {
  const [match, setMatch] = useState<MatchInfo>(DEFAULT_MATCH);

  useEffect(() => {
    let active = true;
    fetchMatch(DEFAULT_MATCH.match_id)
      .then((m) => {
        if (active) setMatch(m);
      })
      .catch(() => {
        /* keep the built-in fixture */
      });
    return () => {
      active = false;
    };
  }, []);

  const when = formatMatchTime(match.starts_at);

  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <Wordmark />
        <main className="auth-form-wrap">{children}</main>
      </div>
      <aside className="auth-scene" aria-label="Upcoming match">
        <GroundIllustration />
        <div className="auth-scene-caption">
          <p className="auth-scene-title">{match.title}</p>
          <p className="auth-scene-meta">
            {match.venue}
            {when ? ` · ${when}` : ""}
          </p>
        </div>
      </aside>
    </div>
  );
}
