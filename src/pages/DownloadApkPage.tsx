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
  `Hey! 👋 I've been using CloudPie for a while to watch movies, series, anime, and live TV, and thought I'd share it with you 😊 ` +
  `You can also download titles for offline viewing. Official Link: ${SHARE_URL}`;

const platforms = [
  {
    name: "WhatsApp",
    href: `https://wa.me/?text=${encodeURIComponent(SHARE_MESSAGE)}`,
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/",
  },
  {
    name: "Facebook",
    href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}`,
  },
  {
    name: "X",
    href: `https://x.com/intent/post?text=${encodeURIComponent(SHARE_MESSAGE)}`,
  },
  {
    name: "Threads",
    href: `https://www.threads.net/intent/post?text=${encodeURIComponent(SHARE_MESSAGE)}`,
  },
  {
    name: "Telegram",
    href: `https://t.me/share/url?url=${encodeURIComponent(SHARE_URL)}&text=${encodeURIComponent(SHARE_MESSAGE)}`,
  },
  {
    name: "Discord",
    href: "https://discord.com/app",
  },
];

const REQUIRED_PLATFORMS = 5;

const DownloadApkPage = () => {
  const [platformSelections, setPlatformSelections] = useState<Record<string, number>>({});
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const selectionCount = Object.values(platformSelections).reduce(
    (total, count) => total + count,
    0,
  );
  const progress = Math.min(selectionCount, REQUIRED_PLATFORMS);
  const canDownload = progress >= REQUIRED_PLATFORMS;

  const handleCopy = async () => {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(SHARE_MESSAGE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError("Copy isn't available here. Select the message above and copy it manually.");
    }
  };

  const handlePlatformSelect = (name: string) => {
    setPlatformSelections((current) => {
      const currentTotal = Object.values(current).reduce((total, count) => total + count, 0);
      if (currentTotal >= REQUIRED_PLATFORMS) return current;
      return { ...current, [name]: (current[name] || 0) + 1 };
    });
  };

  return (
    <AppLayout>
      <SEO
        title="Get the CloudPie App"
        description="Share CloudPie with friends and download the Android app."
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
              Share CloudPie
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
              Help us grow by sharing CloudPie with five people or groups. Complete
              five platform selections to unlock your free Android app download.
            </p>
          </div>

          <div className="mt-6 rounded-2xl border border-border/60 bg-background/80 p-4">
            <label
              htmlFor="cloudpie-share-message"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Message to share
            </label>
            <textarea
              id="cloudpie-share-message"
              readOnly
              value={SHARE_MESSAGE}
              rows={4}
              className="w-full resize-none rounded-xl border border-border/60 bg-card p-3 text-sm leading-6 text-foreground"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="mt-3 inline-flex items-center gap-2 rounded-xl border border-border/60 px-4 py-2 text-sm font-medium text-foreground transition hover:border-primary/50 hover:bg-primary/5"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy message"}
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
                Choose platforms
              </h2>
              <span className="text-xs font-medium text-muted-foreground">
                {progress} / {REQUIRED_PLATFORMS} selections
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Platform selections"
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
              {platforms.map(({ name, href }) => {
                const count = platformSelections[name] || 0;
                return (
                  <a
                    key={name}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handlePlatformSelect(name)}
                    className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-border/50 bg-gradient-to-br from-card/90 to-secondary/60 px-4 py-3 text-left text-sm font-semibold text-foreground shadow-sm shadow-black/10 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/10"
                  >
                    <span className="min-w-0 flex-1">{name}</span>
                    {count ? (
                      <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary">
                        Selected ×{count}
                      </span>
                    ) : (
                      <span className="shrink-0 text-[10px] font-medium text-muted-foreground">
                        Open
                      </span>
                    )}
                  </a>
                );
              })}
            </div>

            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Instagram and Discord open their official sites; paste the copied
              message there. You can select the same platform more than once.
              Progress counts platform selections, not confirmed messages sent.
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
                Choose {REQUIRED_PLATFORMS - progress} more{" "}
                {REQUIRED_PLATFORMS - progress === 1 ? "selection" : "selections"}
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
