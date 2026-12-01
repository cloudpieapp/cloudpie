import { useEffect, useState } from "react";
import { img } from "@/lib/tmdb";
import { getReleaseTimestamp } from "@/hooks/useUpcomingRelease";

const ReleaseCountdown = ({
  releaseDate,
  posterPath,
  title,
}: {
  releaseDate?: string;
  posterPath?: string | null;
  title: string;
}) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const releaseTimestamp = getReleaseTimestamp(releaseDate);
  if (releaseTimestamp === null || releaseTimestamp <= now) return null;

  const remaining = releaseTimestamp - now;
  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);
  const displayDate = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(releaseTimestamp);

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-primary/25 bg-card/85 p-3 backdrop-blur">
      {posterPath && (
        <img
          src={img(posterPath, "w200")}
          alt=""
          className="h-16 w-11 shrink-0 rounded-lg object-cover"
        />
      )}
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{title} is coming soon</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Release date: {displayDate}</p>
        <p className="mt-1 text-xs font-medium text-primary">
          {days}d {String(hours).padStart(2, "0")}h {String(minutes).padStart(2, "0")}m{" "}
          {String(seconds).padStart(2, "0")}s
        </p>
      </div>
    </div>
  );
};

export default ReleaseCountdown;
