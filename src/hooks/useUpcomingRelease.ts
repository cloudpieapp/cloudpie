import { useEffect, useState } from "react";

export const getReleaseTimestamp = (releaseDate?: string) => {
  if (!releaseDate || !/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) return null;
  const timestamp = Date.parse(`${releaseDate}T00:00:00Z`);
  return Number.isFinite(timestamp) ? timestamp : null;
};

export const useUpcomingRelease = (releaseDate?: string) => {
  const [now, setNow] = useState(Date.now());
  const releaseTimestamp = getReleaseTimestamp(releaseDate);

  useEffect(() => {
    if (releaseTimestamp === null || releaseTimestamp <= Date.now()) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [releaseTimestamp]);

  return releaseTimestamp !== null && releaseTimestamp > now;
};
