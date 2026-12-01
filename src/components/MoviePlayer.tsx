import { useState, useEffect, useCallback, useRef } from "react";
import { WifiOff, CloudDownload, Share2, Check, Plus, Download, ChevronDown, Maximize, Minimize, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { toggleMyList, isInMyList } from "@/hooks/useMyList";
import DownloadSourceSheet from "@/components/DownloadSourceSheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { trackMediaView } from "@/lib/analytics";
import { supabase } from "@/integrations/supabase/client";

const SERVER_PREF_KEY = "bb:player:server:v2";
const CUSTOM_SERVER_KEY = "bb:player:custom-domain";
const CONFIGURE_CUSTOM_SERVER = "__configure_custom_server__";
const EMBED_THEME = "9b5cff";

interface Server {
  id: string;
  label: string;
  base: string;
}

const SERVERS: Server[] = [
  { id: "cinesrc", label: "CineSrc", base: "https://cinesrc.st/embed" },
  { id: "nova", label: "Nova", base: "https://moviesapi.to" },
  { id: "dumpo", label: "Dumbo", base: "https://dulo.mov/watch" },
  { id: "smashystreams", label: "Smashy", base: "https://embed.smashystream.com" },
  { id: "vale", label: "Vale", base: "https://vidzen.fun" },
  { id: "vidbolt", label: "VidBolt", base: "https://vidbolt.xyz" },
  { id: "vidcore", label: "Crimson", base: "https://vidcore.io" },
  { id: "vidnest", label: "Helix", base: "https://vidnest.fun" },
  { id: "vidlink", label: "Astra", base: "https://vidlink.pro" },
  { id: "vidsrcme", label: "Ironclad", base: "https://vidsrcme.ru/embed" },
  { id: "filmu", label: "Lumen", base: "https://embed.filmu.in" },
];

/** Providers known to support the ad-protection sandbox. Shown first and marked with a shield. */
export const PROTECTED_IDS = ["cinesrc", "nova", "vale", "dumpo", "smashystreams"];
const PROTECTION_PREF_KEY = "bb:player:protection";
const SERVER_PRIORITY = ["cinesrc", "nova", "dumpo", "smashystreams", "vale"];

const sortServers = (list: Server[]) =>
  [...list].sort((a, b) => {
    const aPriority = SERVER_PRIORITY.indexOf(a.id);
    const bPriority = SERVER_PRIORITY.indexOf(b.id);
    if (aPriority < 0 && bPriority < 0) return 0;
    if (aPriority < 0) return 1;
    if (bPriority < 0) return -1;
    return aPriority - bPriority;
  });

const embedUrlFor = (base: string, type: "movie" | "tv", tmdbId: string, season: number, episode: number) =>
  base.includes("dulo.mov")
    ? type === "tv"
      ? `https://dulo.mov/watch/tv/${tmdbId}/${season}/${episode}`
      : `https://dulo.mov/watch/movie/${tmdbId}`
    : base.includes("smashy")
    ? type === "tv"
      ? `${base}/tv/${tmdbId}?s=${season}&e=${episode}`
      : `${base}/movie/${tmdbId}`
    : type === "tv"
    ? `${base}/tv/${tmdbId}/${season}/${episode}?theme=${EMBED_THEME}`
    : `${base}/movie/${tmdbId}?theme=${EMBED_THEME}`;

const normalizeCustomDomain = (value: string) => {
  const trimmed = value.trim();
  const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("Enter a domain only, such as example.com.");
  }
  return url.origin;
};


interface Props {
  tmdbId: string;
  type?: "movie" | "tv";
  season?: number;
  episode?: number;
  title?: string;
  year?: string;
  poster?: string | null;
  backdrop?: string | null;
  onPrev?: () => void;
  onNext?: () => void;
  nextItem?: { title: string; poster?: string | null; subtitle?: string } | null;
}

const MoviePlayer = ({
  tmdbId,
  type = "movie",
  season = 1,
  episode = 1,
  title,
  year,
  poster,
  backdrop,
}: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const online = useOnlineStatus();
  const [servers, setServers] = useState<Server[]>(SERVERS);
  const [serverVersion, setServerVersion] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [customDomain, setCustomDomain] = useState(() => {
    try {
      return localStorage.getItem(CUSTOM_SERVER_KEY) || "";
    } catch {
      return "";
    }
  });
  const [customDomainInput, setCustomDomainInput] = useState(customDomain);
  const [customServerOpen, setCustomServerOpen] = useState(false);
  const [customDomainError, setCustomDomainError] = useState("");
  useEffect(() => {
    supabase
      .from("player_servers")
      .select("id,label,base")
      .eq("enabled", true)
      .order("sort")
      .then(({ data }) => {
        const configured = (data as Server[] | null)?.filter(
          (s) =>
            s.base &&
            s.id.toLowerCase() !== "bingbloom" &&
            (s.label || "").toLowerCase() !== "bingbloom",
        );
        if (configured?.length) setServers(sortServers(configured));
      });
  }, []);
  const [server, setServer] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(SERVER_PREF_KEY);
      if (saved) return saved;
    } catch {
      /* ignore */
    }
    return "cinesrc";
  });

  const availableServers = customDomain
    ? [...servers.filter((candidate) => candidate.id !== "custom"), { id: "custom", label: "Custom", base: customDomain }]
    : servers.filter((candidate) => candidate.id !== "custom");
  const active = availableServers.find((s) => s.id === server) || availableServers[0];
  const embedUrl =
    active.id === "custom"
      ? type === "tv"
        ? `${active.base}/tv/${tmdbId}/${season}/${episode}?theme=${EMBED_THEME}`
        : `${active.base}/movie/${tmdbId}?theme=${EMBED_THEME}`
      : embedUrlFor(active.base, type, tmdbId, season, episode);
  const activeServerIndex = availableServers.findIndex((s) => s.id === active.id);
  const nextServer = availableServers[(activeServerIndex + 1) % availableServers.length];
  const isProtected = PROTECTED_IDS.includes(active.id);
  const [protection, setProtection] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PROTECTION_PREF_KEY) === "1";
    } catch {
      return false;
    }
  });
  const toggleProtection = () => {
    setProtection((p) => {
      try {
        localStorage.setItem(PROTECTION_PREF_KEY, p ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !p;
    });
  };
  const sandboxOn = protection;
  const iframeKey = `${embedUrl}-${serverVersion}-${sandboxOn ? "s" : "n"}`;

  const pickServer = (id: string) => {
    setServer(id);
    setServerVersion((version) => version + 1);
    try {
      localStorage.setItem(SERVER_PREF_KEY, id);
    } catch {
      /* ignore */
    }
  };

  const handleServerChange = (id: string) => {
    if (id === CONFIGURE_CUSTOM_SERVER) {
      setCustomDomainInput(customDomain);
      setCustomDomainError("");
      setCustomServerOpen(true);
      return;
    }
    pickServer(id);
  };

  const saveCustomServer = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCustomDomainError("");
    try {
      const domain = normalizeCustomDomain(customDomainInput);
      try {
        localStorage.setItem(CUSTOM_SERVER_KEY, domain);
      } catch {
        setCustomDomainError("Couldn't save this domain on your device. Check browser storage and try again.");
        return;
      }
      setCustomDomain(domain);
      setCustomServerOpen(false);
      pickServer("custom");
    } catch {
      setCustomDomainError("Enter a domain only, such as example.com.");
    }
  };

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [iframeKey]);

  useEffect(() => {
    if (!online || loaded || failed) return;
    const timeout = window.setTimeout(() => setFailed(true), 12_000);
    return () => window.clearTimeout(timeout);
  }, [iframeKey, online, loaded, failed]);

  // ---- Fullscreen ----------------------------------------------------------
  const [isFull, setIsFull] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> })
      | null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const orient = (screen as any).orientation;
    try {
      if (document.fullscreenElement) {
        try { orient?.unlock?.(); } catch { /* ignore */ }
        await document.exitFullscreen();
        return;
      }
      if (el?.requestFullscreen) await el.requestFullscreen();
      else if (el?.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      try { await orient?.lock?.("landscape"); } catch { /* not supported */ }
    } catch {
      /* ignore */
    }
  }, []);

  // ---- In-player actions: download, share, watchlist -----------------------
  const listItemId = `${type}-${tmdbId}`;
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [inList, setInList] = useState(() => isInMyList(listItemId));

  useEffect(() => {
    setInList(isInMyList(listItemId));
  }, [listItemId]);

  const shareLink = useCallback(async () => {
    const url =
      type === "tv"
        ? `${window.location.origin}/watch/tv/${tmdbId}/${season}/${episode}`
        : `${window.location.origin}/watch/movie/${tmdbId}`;
    const shareTitle = title || "CloudPie";
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url });
        return;
      }
    } catch {
      /* user cancelled — fall through to copying */
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied — share it to let anyone watch this.");
    } catch {
      toast.error("Couldn't copy the link.");
    }
  }, [type, tmdbId, season, episode, title]);

  const toggleWatchlist = useCallback(() => {
    const added = toggleMyList({
      id: listItemId,
      title: title || "Untitled",
      thumbnail: poster || backdrop || "",
      channel: type === "tv" ? "TV Show" : "Movie",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
    setInList(added);
  }, [listItemId, title, poster, backdrop, type]);

  // Record each movie / episode view exactly once per title change.
  useEffect(() => {
    if (!tmdbId) return;
    trackMediaView({
      type,
      id: String(tmdbId),
      title,
      season: type === "tv" ? season : undefined,
      episode: type === "tv" ? episode : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tmdbId, type, season, episode]);

  if (!online) {
    return (
      <div className="w-full bg-background">
        <div className="relative w-full aspect-video overflow-hidden flex flex-col items-center justify-center gap-3 px-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-foreground/5">
            <WifiOff className="h-6 w-6 text-foreground/70" />
          </div>
          <p className="text-foreground text-sm font-semibold">You're offline</p>
          <p className="text-muted-foreground text-xs max-w-xs leading-relaxed">
            Connect to the internet to stream this title — or download movies while
            online to watch them anytime, even offline.
          </p>
          <Link
            to="/my-downloads"
            className="mt-1 inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[11px] font-semibold text-primary-foreground bg-primary"
          >
            <CloudDownload className="h-3.5 w-3.5" /> Go to Downloads
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-background">
      <div
        ref={containerRef}
        className="relative w-full aspect-video overflow-hidden bb-player-shell bg-black"
      >
        <iframe
          key={iframeKey}
          src={embedUrl}
          title={title ? `Watch ${title}` : "CloudPie player"}
          className="absolute inset-0 w-full h-full border-0 bg-black"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="origin"
          {...(sandboxOn || active.base.includes("dulo.mov")
            ? { sandbox: "allow-scripts allow-same-origin allow-forms allow-presentation allow-storage-access-by-user-activation" }
            : {})}
          onLoad={() => {
            setLoaded(true);
            setFailed(false);
          }}
          onError={() => setFailed(true)}
        />
      </div>

      <Dialog open={failed} onOpenChange={setFailed}>
        <DialogContent
          role="alertdialog"
          className="w-[calc(100%-2rem)] max-w-lg rounded-[26px] border border-blue-400/20 bg-slate-950/95 p-4 text-white shadow-2xl shadow-blue-950/40 sm:p-6"
        >
          <DialogHeader className="text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-300">
              Playback help
            </p>
            <DialogTitle className="text-base font-bold text-white sm:text-lg">
              {title ? `${title} isn't playing` : "This video isn't playing"}
            </DialogTitle>
            <DialogDescription className="mx-auto max-w-sm text-xs leading-relaxed text-slate-300">
              Wait a little longer, or switch to another server and try again.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => pickServer(nextServer.id)}
              className="rounded-2xl border border-blue-300/30 bg-blue-500 px-3 py-3 text-left text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-200"
            >
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-blue-100">
                Recommended
              </span>
              <span className="mt-0.5 block text-xs font-bold">
                Try {nextServer.label}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFailed(false)}
              className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-3 text-left text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            >
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                Continue
              </span>
              <span className="mt-0.5 block text-xs font-bold">Keep waiting</span>
            </button>
          </div>

          <div className="grid max-h-28 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
            {availableServers.map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                aria-pressed={candidate.id === active.id}
                onClick={() => pickServer(candidate.id)}
                className={`rounded-xl border px-3 py-2 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 ${
                  candidate.id === active.id
                    ? "border-blue-400/50 bg-blue-500/15 text-white"
                    : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-blue-300/30 hover:bg-blue-500/10"
                }`}
              >
                <span className="flex items-center gap-1 truncate text-[11px] font-semibold">
                  {PROTECTED_IDS.includes(candidate.id) && (
                    <ShieldCheck aria-label="Ad protection supported" className="h-3 w-3 shrink-0 text-emerald-300" />
                  )}
                  {candidate.label}
                </span>
                <span className="mt-0.5 block text-[9px] text-slate-400">
                  {PROTECTED_IDS.includes(candidate.id)
                    ? "Ad protection supported"
                    : candidate.id === active.id
                      ? "Current server"
                      : "Switch server"}
                </span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Toolbar: server switcher + quick actions */}
      <div className="flex flex-wrap items-center gap-1 px-2 py-2 bg-card border-t border-border/60 sm:flex-nowrap sm:gap-2 sm:px-3">
        <div className="relative shrink-0">
          <label className="sr-only" htmlFor="bb-server-select">
            Server
          </label>
          <select
            id="bb-server-select"
            value={active?.id}
            onChange={(e) => handleServerChange(e.target.value)}
            className="h-8 w-[84px] max-w-[84px] appearance-none rounded-md border border-border/60 bg-foreground/5 pl-1.5 pr-5 text-[10px] font-semibold text-foreground sm:h-9 sm:w-auto sm:max-w-none sm:pl-3 sm:pr-8 sm:text-[12px]"
          >
            {availableServers.map((s) => (
              <option key={s.id} value={s.id} className="bg-background text-foreground">
                {s.label}
                {PROTECTED_IDS.includes(s.id) ? " (Shield supported)" : ""}
              </option>
            ))}
            <option value={CONFIGURE_CUSTOM_SERVER} className="bg-background text-foreground">
              {customDomain ? "Edit custom domain…" : "Add custom domain…"}
            </option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-foreground/70 sm:right-2 sm:h-3.5 sm:w-3.5" />
        </div>
        {isProtected && (
          <span
            role="img"
            aria-label={`${active.label} supports ad protection`}
            title={`${active.label} supports ad protection`}
            className="shrink-0 text-emerald-400"
          >
            <ShieldCheck className="h-4 w-4" />
          </span>
        )}
        <button
          type="button"
          onClick={() => setFailed(true)}
          className="h-8 shrink-0 whitespace-nowrap rounded-full border border-blue-400/30 bg-blue-500/10 px-2 text-[10px] font-semibold text-blue-300 transition hover:bg-blue-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 sm:px-3 sm:text-[11px]"
        >
          Not playing?
        </button>
        <button
          type="button"
          onClick={toggleProtection}
          aria-pressed={protection}
          title="Applies iframe restrictions that may reduce pop-ups; playback can be affected and ads may still appear."
          className={`h-8 shrink-0 whitespace-nowrap rounded-full px-2 sm:px-3 text-[10px] font-semibold transition sm:text-[11px] ${
            protection
              ? "bg-primary text-primary-foreground"
              : "bg-primary/15 text-primary ring-1 ring-primary/50"
          }`}
        >
          {protection ? "Ads off ✓" : "Turn off ads"}
        </button>

        <div className="ml-auto shrink-0 sm:hidden">
          <PlayerIconButton
            label={isFull ? "Exit full screen" : "Full screen"}
            onClick={toggleFullscreen}
          >
            {isFull ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </PlayerIconButton>
        </div>

        <div
          role="group"
          aria-label="Mobile player actions"
          className="flex w-full shrink-0 items-center justify-between gap-1 sm:hidden"
        >
          <PlayerIconButton label="Download" short="Download" mobileText onClick={() => setDownloadOpen(true)}>
            <Download className="h-4 w-4" />
          </PlayerIconButton>
          <PlayerIconButton
            label={inList ? "Remove from watchlist" : "Add to watchlist"}
            short={inList ? "Saved" : "Watchlist"}
            mobileText
            onClick={toggleWatchlist}
          >
            {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </PlayerIconButton>
          <PlayerIconButton label="Share" short="Share" mobileText onClick={shareLink}>
            <Share2 className="h-4 w-4" />
          </PlayerIconButton>
        </div>

        <div className="ml-auto hidden shrink-0 items-center gap-1 sm:flex sm:gap-1.5">
          <PlayerIconButton label="Download" onClick={() => setDownloadOpen(true)}>
            <Download className="h-4 w-4" />
          </PlayerIconButton>
          <PlayerIconButton
            label={isFull ? "Exit full screen" : "Full screen"}
            short={isFull ? "Exit" : "Fullscreen"}
            onClick={toggleFullscreen}
          >
            {isFull ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </PlayerIconButton>
          <PlayerIconButton label="Share" onClick={shareLink}>
            <Share2 className="h-4 w-4" />
          </PlayerIconButton>
          <PlayerIconButton
            label={inList ? "Remove from watchlist" : "Add to watchlist"}
            short={inList ? "Saved" : "Watchlist"}
            onClick={toggleWatchlist}
          >
            {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </PlayerIconButton>
        </div>
      </div>

      <p className="px-3 pb-2 bg-card text-[10.5px] leading-snug text-muted-foreground">
        The toggle applies iframe restrictions across servers; the shield marks providers known to support them. Restrictions may affect playback and cannot guarantee all ads are blocked.
      </p>

      <Dialog
        open={customServerOpen}
        onOpenChange={(open) => {
          setCustomServerOpen(open);
          if (!open) setCustomDomainError("");
        }}
      >
        <DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-2xl border-border/60 bg-background">
          <DialogHeader>
            <DialogTitle>Add a custom server</DialogTitle>
            <DialogDescription>
              Enter the server domain only. CloudPie adds the standard movie or TV embed path and title details.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveCustomServer} className="space-y-3">
            <label htmlFor="bb-custom-server-domain" className="block text-xs font-medium text-foreground">
              Server domain
            </label>
            <input
              id="bb-custom-server-domain"
              type="text"
              inputMode="url"
              autoComplete="url"
              autoFocus
              value={customDomainInput}
              onChange={(event) => {
                setCustomDomainInput(event.target.value);
                setCustomDomainError("");
              }}
              placeholder="example.com"
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              We’ll use <code>/movie/ID</code> or <code>/tv/ID/SEASON/EPISODE</code>. Only add a domain you trust.
            </p>
            {customDomainError && (
              <p role="alert" className="text-xs text-destructive">{customDomainError}</p>
            )}
            <div className="flex justify-end gap-2">
              {customDomain && (
                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.removeItem(CUSTOM_SERVER_KEY);
                    } catch {
                      setCustomDomainError("Couldn't remove the saved domain from this device.");
                      return;
                    }
                    setCustomDomain("");
                    setCustomDomainInput("");
                    setCustomServerOpen(false);
                    if (server === "custom") pickServer("cinesrc");
                  }}
                  className="mr-auto rounded-lg px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
                >
                  Remove
                </button>
              )}
              <button
                type="button"
                onClick={() => setCustomServerOpen(false)}
                className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Save server
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <DownloadSourceSheet
        open={downloadOpen}
        onOpenChange={setDownloadOpen}
        type={type}
        tmdbId={tmdbId}
        title={title || "Untitled"}
        year={year}
        season={type === "tv" ? season : undefined}
        episode={type === "tv" ? episode : undefined}
        itemId={`${type}-${tmdbId}${type === "tv" ? `-s${season}-e${episode}` : ""}`}
        poster={poster}
        backdrop={backdrop}
      />
    </div>
  );
};

export default MoviePlayer;

/** Circular, glassy icon button used in the player toolbar. */
const PlayerIconButton = ({
  label,
  short,
  mobileText = false,
  onClick,
  children,
}: {
  label: string;
  short?: string;
  mobileText?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    onClick={onClick}
    className="group flex shrink-0 flex-row items-center gap-1 text-[10px] font-medium text-muted-foreground transition active:scale-95 sm:w-auto sm:h-9 sm:flex-row sm:gap-1.5 sm:rounded-full sm:bg-secondary sm:px-3 sm:text-[12px] sm:font-semibold sm:text-foreground sm:ring-1 sm:ring-border/60 sm:hover:bg-primary sm:hover:text-primary-foreground sm:hover:ring-primary"
  >
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30 group-active:bg-primary group-active:text-primary-foreground sm:h-auto sm:w-auto sm:rounded-none sm:bg-transparent sm:text-current sm:ring-0">
      {children}
    </span>
    <span className={mobileText ? "inline sm:hidden" : "hidden sm:inline"}>{short ?? label}</span>
  </button>
);
