import { useRef, useState } from "react";
import { BellRing, Music2, Sparkles } from "lucide-react";

const EFFECTS_PREF_KEY = "bb:christmas-effects";

const snowflakes = Array.from({ length: 56 }, (_, index) => ({
  left: `${(index * 67) % 100}%`,
  size: `${2 + (index % 5)}px`,
  duration: `${8 + (index % 11)}s`,
  delay: `${-((index * 13) % 18)}s`,
  opacity: 0.16 + (index % 5) * 0.035,
}));

// Four-second CC0 excerpt recorded by Mxsmanic: commons.wikimedia.org/wiki/File:2011_Christmas_bells_at_Notre-Dame_de_Paris_(excerpt).wav
const HOLIDAY_BELL_SOUND = "/audio/christmas-bells.wav";

const HolidayTree = ({ className = "" }: { className?: string }) => (
  <svg
    viewBox="0 0 96 128"
    aria-hidden="true"
    className={className}
    fill="none"
  >
    <path d="M48 4 42 17l-13 2 10 9-3 13 12-7 12 7-3-13 10-9-13-2L48 4Z" fill="#F6D365" />
    <path d="m48 18-21 28h12L22 68h14L14 91h21L10 114h76L61 91h21L60 68h14L57 46H48Z" fill="#08783D" stroke="#075B31" strokeWidth="2" strokeLinejoin="round" />
    <path d="M34 49c6 7 19 10 30 9M27 72c11 9 29 13 42 12M20 96c14 10 39 15 56 13" stroke="#E8C968" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M43 113h10v12H43z" fill="#79502E" />
    <circle cx="39" cy="48" r="2.8" fill="#F87171" />
    <circle cx="55" cy="56" r="2.8" fill="#60A5FA" />
    <circle cx="35" cy="71" r="2.8" fill="#FDE047" />
    <circle cx="61" cy="78" r="2.8" fill="#FB7185" />
    <circle cx="28" cy="96" r="2.8" fill="#60A5FA" />
    <circle cx="53" cy="103" r="2.8" fill="#FDE047" />
    <circle cx="72" cy="99" r="2.8" fill="#F87171" />
    <path d="M37 65h10v2l-1.5 2v3h-7v-3L37 67v-2Z" fill="#F6D365" stroke="#8A5A1D" strokeWidth="1" />
    <path d="M58 87h10v2l-1.5 2v3h-7v-3L58 89v-2Z" fill="#F6D365" stroke="#8A5A1D" strokeWidth="1" />
    <circle cx="42" cy="73" r="1.3" fill="#F6D365" />
    <circle cx="63" cy="95" r="1.3" fill="#F6D365" />
  </svg>
);

const HolidayRibbon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 64 54" aria-hidden="true" className={`h-10 w-12 drop-shadow-lg ${className}`}>
    <path d="M31 25C8 3 2 6 5 17c2 8 14 12 26 11M33 25C55 3 62 6 59 17c-2 8-14 12-26 11" fill="#B91C1C" stroke="#F5D778" strokeWidth="2.5" />
    <path d="M29 27 21 51l12-8 11 8-7-24" fill="#991B1B" stroke="#F5D778" strokeWidth="2" strokeLinejoin="round" />
    <circle cx="32" cy="26" r="6" fill="#E8C968" />
  </svg>
);

const ChristmasEffects = () => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(EFFECTS_PREF_KEY) !== "off";
    } catch {
      return true;
    }
  });

  const toggleEffects = () => {
    const next = !enabled;
    setEnabled(next);
    try {
      localStorage.setItem(EFFECTS_PREF_KEY, next ? "on" : "off");
    } catch {
      /* Keep the current preference for this session. */
    }
    if (!next && playing) {
      audioRef.current?.pause();
      setPlaying(false);
    }
  };

  const playChime = async () => {
    setAudioError("");
    const audio = audioRef.current;
    if (!audio) {
      setAudioError("The bell recording is unavailable.");
      return;
    }
    try {
      audio.currentTime = 0;
      await audio.play();
      setPlaying(true);
    } catch (error) {
      setAudioError(error instanceof Error ? error.message : "The bell recording could not be played.");
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src={HOLIDAY_BELL_SOUND}
        preload="none"
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setAudioError("The bell recording could not be loaded.");
        }}
        aria-hidden="true"
      />

      {enabled && (
        <>
          <div aria-hidden="true" className="christmas-light-string">
            {Array.from({ length: 24 }, (_, index) => (
              <span
                key={index}
                className="christmas-light"
                style={{
                  left: `${(index * 47) % 100}%`,
                  animationDelay: `${(index % 7) * -0.31}s`,
                }}
              />
            ))}
          </div>

          <div aria-hidden="true" className="christmas-snow-layer">
            {snowflakes.map((flake, index) => (
              <span
                key={index}
                className="christmas-snowflake"
                style={{
                  left: flake.left,
                  width: flake.size,
                  height: flake.size,
                  animationDuration: flake.duration,
                  animationDelay: flake.delay,
                  opacity: flake.opacity,
                }}
              />
            ))}
          </div>

          <div aria-hidden="true" className="christmas-ribbons">
            <HolidayRibbon className="christmas-ribbon-top-left" />
            <HolidayRibbon className="christmas-ribbon-top-right" />
            <HolidayRibbon className="christmas-ribbon-mid-left" />
            <HolidayRibbon className="christmas-ribbon-mid-right" />
            <HolidayRibbon className="christmas-ribbon-low-left" />
            <HolidayRibbon className="christmas-ribbon-low-right" />
          </div>

          <div aria-hidden="true" className="christmas-tree-decoration">
            <HolidayTree className="holiday-tree-small" />
            <HolidayTree className="holiday-tree-medium" />
            <HolidayTree className="holiday-tree-main" />
            <HolidayTree className="holiday-tree-medium holiday-tree-fourth" />
            <HolidayTree className="holiday-tree-small holiday-tree-third" />
          </div>

          <div aria-hidden="true" className="holiday-characters">
            <span className="holiday-santa">🎅</span>
            <span className="holiday-elf holiday-elf-one">🧝</span>
            <span className="holiday-elf holiday-elf-two">🧝</span>
          </div>

          <div className="christmas-sound-control">
            <button
              type="button"
              onClick={playChime}
              disabled={playing}
              aria-label="Play real Christmas bells"
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-300/25 bg-slate-950/80 px-3 py-2 text-[11px] font-semibold text-blue-100 shadow-lg shadow-black/30 backdrop-blur transition hover:border-blue-300/50 hover:bg-slate-900 disabled:cursor-default disabled:opacity-70"
            >
              <BellRing className="h-3.5 w-3.5 text-blue-300" />
              <Music2 className="h-3 w-3 text-amber-300" />
              {playing ? "Playing…" : "Jingle bells"}
            </button>
            {audioError && (
              <span role="alert" className="mt-1 block max-w-48 rounded-lg bg-slate-950/90 px-2 py-1 text-[10px] text-red-200">
                {audioError}
              </span>
            )}
          </div>
        </>
      )}

      <div className="christmas-effects-notice">
        <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-amber-300" />
        <span>Holiday effects {enabled ? "on" : "off"}</span>
        <button
          type="button"
          onClick={toggleEffects}
          aria-label={enabled ? "Turn off holiday effects" : "Turn on holiday effects"}
          className="rounded-full bg-white/10 px-2 py-1 font-semibold text-white transition hover:bg-white/20"
        >
          {enabled ? "Turn off" : "Turn on"}
        </button>
      </div>
    </>
  );
};

export default ChristmasEffects;
