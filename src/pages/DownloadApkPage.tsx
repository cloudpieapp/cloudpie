import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Smartphone,
} from "lucide-react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import BrandLogo from "@/components/BrandLogo";
import SEO from "@/components/SEO";

const SHARE_URL = "https://cloudpie.space";
const SHARE_MESSAGE =
  `Hey! 👋 I've been using this site for a while to watch and download movies free and I thought I'd share it with you today, it's called Cloudpie and you can watch movies, series, anime and even live TV there and download to watch offline too with no redirects or annoying pop-ups, thought you might enjoy it too 😊 here is the link\n` +
  `Official Link: ${SHARE_URL}/`;

const platforms = [
  { name: "WhatsApp" },
  { name: "Instagram" },
  { name: "Facebook" },
  { name: "X" },
  { name: "Threads" },
  { name: "Telegram" },
  { name: "Discord" },
];

const REQUIRED_PLATFORMS = 5;

const platformHrefFor = (name: string, message: string) => {
  const encodedMessage = encodeURIComponent(message);
  const encodedUrl = encodeURIComponent(SHARE_URL);
  switch (name) {
    case "WhatsApp":
      return `https://wa.me/?text=${encodedMessage}`;
    case "Instagram":
      return "https://www.instagram.com/";
    case "Facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedMessage}`;
    case "X":
      return `https://x.com/intent/post?text=${encodedMessage}`;
    case "Threads":
      return `https://www.threads.net/intent/post?text=${encodedMessage}`;
    case "Telegram":
      return `https://t.me/share/url?url=${encodedUrl}&text=${encodedMessage}`;
    case "Discord":
      return "https://discord.com/app";
    default:
      return SHARE_URL;
  }
};

const DownloadApkPage = () => {
  const [platformSelections, setPlatformSelections] = useState<Record<string, number>>({});
  const [inviteMessage, setInviteMessage] = useState(SHARE_MESSAGE);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const selectionCount = Object.values(platformSelections).reduce(
    (total, count) => total + count,
    0,
  );
  const progress = Math.min(selectionCount, REQUIRED_PLATFORMS);
  const canDownload = progress >= REQUIRED_PLATFORMS;
  const remainingInvites = REQUIRED_PLATFORMS - progress;

  const copyInviteMessage = async () => {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(inviteMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError("Copy isn't available here. Select the message above and copy it manually.");
    }
  };

  const handleCopy = () => {
    void copyInviteMessage();
  };

  const handlePlatformSelect = (name: string) => {
    setPlatformSelections((current) => {
      const currentTotal = Object.values(current).reduce((total, count) => total + count, 0);
      if (currentTotal >= REQUIRED_PLATFORMS) return current;
      return { ...current, [name]: (current[name] || 0) + 1 };
    });
  };

  const handleInviteClick = (name: string) => {
    handlePlatformSelect(name);
    if (name === "Instagram") void copyInviteMessage();
  };

  return (
    <AppLayout>
      <SEO
        title="Get the CloudPie App"
        description="Invite friends to CloudPie and unlock the Android app download."
      />

      <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4 py-10 sm:px-6">
        <section className="rounded-[28px] border border-border/60 bg-card/90 p-5 shadow-2xl shadow-black/30 sm:p-8">
          <div className="mb-5 flex justify-center">
            <BrandLogo
              size={64}
              withWordmark={false}
              className="rounded-2xl bg-primary/10 p-3"
            />
          </div>

          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Invite friends, unlock your download
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
              Help CloudPie grow by inviting five people or groups. Choose where to
              send your invite five times to unlock your free Android app download.
            </p>
          </div>

          <div className="mt-6 rounded-2xl border border-border/60 bg-background/80 p-4">
            <label
              htmlFor="cloudpie-share-message"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Edit your invite message
            </label>
            <textarea
              id="cloudpie-share-message"
              value={inviteMessage}
              onChange={(event) => setInviteMessage(event.target.value)}
              rows={6}
              maxLength={1000}
              className="w-full resize-none rounded-xl border border-border/60 bg-card p-3 text-sm leading-6 text-foreground"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="mt-3 inline-flex items-center gap-2 rounded-xl border border-border/60 px-4 py-2 text-sm font-medium text-foreground transition hover:border-primary/50 hover:bg-primary/5"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Invite copied" : "Copy invite"}
            </button>
            {copyError && (
              <p role="alert" className="mt-2 text-xs text-destructive">
                {copyError}
              </p>
            )}
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-foreground">
                Choose where to invite
              </h2>
              <span className="text-xs font-medium text-muted-foreground">
                {progress} / {REQUIRED_PLATFORMS} invites
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Invite actions"
              aria-valuemin={0}
              aria-valuemax={REQUIRED_PLATFORMS}
              aria-valuenow={progress}
              className="mb-4 h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{
                  width: `${(progress / REQUIRED_PLATFORMS) * 100}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {platforms.map(({ name }) => {
                const count = platformSelections[name] || 0;
                return (
                  <a
                    key={name}
                    href={platformHrefFor(name, inviteMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleInviteClick(name)}
                    className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-border/50 bg-gradient-to-br from-card/90 to-secondary/60 px-4 py-3 text-left text-sm font-semibold text-foreground shadow-sm shadow-black/10 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/10"
                  >
                    <span className="min-w-0 flex-1">Invite via {name}</span>
                    {count ? (
                      <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary">
                        Started ×{count}
                      </span>
                    ) : (
                      <span className="shrink-0 text-[10px] font-medium text-muted-foreground">
                        Invite
                      </span>
                    )}
                  </a>
                );
              })}
            </div>

            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Instagram copies your invite before opening its official site, so you
              can paste it into a message. Discord opens its official site; paste
              your copied invite there. You can use the same platform more than
              once. Progress counts invite actions, not messages confirmed sent.
            </p>
          </div>

          <div className="mt-6">
            {canDownload ? (
              <a
                href={`${SHARE_URL}/downloads/app-release.apk`}
                download="CloudPie.apk"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
              >
                <Download className="h-4 w-4" />
                Download CloudPie for Android
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl bg-muted px-5 py-3.5 text-sm font-semibold text-muted-foreground"
              >
                <Download className="h-4 w-4" />
                {remainingInvites === 1
                  ? "Invite once more to unlock"
                  : `Invite ${remainingInvites} more times to unlock`}
              </button>
            )}
            <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <Smartphone className="h-3.5 w-3.5" />
              Android APK · You can also install from your browser downloads
            </p>
          </div>

          <div className="mt-6 flex items-center justify-center">
            <Link
              to="/home"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to CloudPie
            </Link>
          </div>
        </section>
      </main>
    </AppLayout>
  );
};

export default DownloadApkPage;
