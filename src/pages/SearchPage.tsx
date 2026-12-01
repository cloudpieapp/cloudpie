import cloudPieLogo from "@/assets/cloudpie-logo.png.asset.json";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, ArrowLeft, Loader2, Flame, Star, Play } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import AppLayout from "@/components/AppLayout";
import SEO from "@/components/SEO";

import InlineAdRow from "@/components/InlineAdRow";
import BannerAd468 from "@/components/BannerAd468";
import { BRAND_PROVIDER_MAP } from "@/components/StreamingBrandsRow";

import {
  searchMovies,
  searchTv,
  searchMulti,
  discoverMovies,
  discoverTv,
  GENRES,
  img,
  tmdb,
  type TmdbItem,
  type DiscoverParams,
} from "@/lib/tmdb";
import { trackSearch } from "@/lib/analytics";

type ResultItem = TmdbItem & { _type: "movie" | "tv"; _bucket: FilterKey };
type FilterKey = "all" | "movies" | "series" | "anime" | "animation";

const FILTERS: { label: string; value: FilterKey }[] = [
  { label: "All", value: "all" },
  { label: "Movies", value: "movies" },
  { label: "Series", value: "series" },
  { label: "Anime", value: "anime" },
  { label: "Animation", value: "animation" },
];

const isAnime = (item: TmdbItem) =>
  item.genre_ids?.includes(GENRES.animation) && (item as any).original_language === "ja";
const isAnimation = (item: TmdbItem) =>
  item.genre_ids?.includes(GENRES.animation) && !isAnime(item);

const normalizeSearchText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const titleMatchScore = (item: TmdbItem, query: string) => {
  const title = normalizeSearchText(item.title);
  const normalizedQuery = normalizeSearchText(query);
  if (!title || !normalizedQuery) return 0;
  if (title === normalizedQuery) return 100;
  if (title.startsWith(normalizedQuery)) return 80;
  if (title.includes(normalizedQuery)) return 70;

  const terms = normalizedQuery.split(/\s+/);
  const matchedTerms = terms.filter((term) => title.includes(term)).length;
  return (matchedTerms / terms.length) * 60;
};

const SponsoredLabel = () => (
  <p className="text-[9px] uppercase tracking-[0.18em] text-white/45 font-semibold mb-1.5">
    Sponsored · Featured placements
  </p>
);

const SkeletonRow = () => (
  <div
    className="w-full flex items-center gap-3 p-2 rounded-xl animate-pulse"
    style={{ background: "#141414", border: "1px solid rgba(255,255,255,0.06)" }}
  >
    <div className="w-[58px] h-[82px] rounded-lg bg-white/5 flex-shrink-0" />
    <div className="flex-1 space-y-2">
      <div className="h-3 w-3/4 rounded bg-white/10" />
      <div className="h-2.5 w-1/3 rounded bg-white/10" />
      <div className="h-2.5 w-1/4 rounded bg-white/10" />
    </div>
  </div>
);

const BrandedLoadingState = ({ label = "Loading…" }: { label?: string }) => (
  <div className="space-y-2 pb-4">
    <div className="flex flex-col items-center justify-center gap-2 py-4">
      <img src={cloudPieLogo.url} alt="CloudPie" className="h-12 w-12 animate-pulse rounded-xl" />
      <p className="text-[11px] uppercase tracking-[0.25em] text-white/50 font-semibold">{label}</p>
    </div>
    {Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}
  </div>
);


const useDebounced = <T,>(value: T, delay = 250) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
};

/**
 * Look up the top matching person by name and merge their movie/tv credits.
 * Returns empty lists when the query doesn't match a real person so short or
 * generic queries don't derail regular title search.
 */
async function fetchPersonFilmography(query: string): Promise<{ movies: TmdbItem[]; tv: TmdbItem[] }> {
  try {
    const q = query.trim();
    if (q.length < 3 || !/\s|^[A-Z]/.test(q)) return { movies: [], tv: [] };
    const searchRes: any = await tmdb(`/search/person`, { query: q, include_adult: "false" });
    const person = (searchRes?.results || []).find((p: any) => (p.known_for_department || "").toLowerCase() === "acting")
      || searchRes?.results?.[0];
    if (!person?.id) return { movies: [], tv: [] };
    const credits: any = await tmdb(`/person/${person.id}/combined_credits`);
    const cast = credits?.cast || [];
    const movies = cast
      .filter((c: any) => c.media_type === "movie")
      .sort((a: any, b: any) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 24)
      .map((c: any) => ({ ...c, media_type: "movie" } as TmdbItem));
    const tv = cast
      .filter((c: any) => c.media_type === "tv")
      .sort((a: any, b: any) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 24)
      .map((c: any) => ({ ...c, title: c.name, media_type: "tv" } as TmdbItem));
    return { movies, tv };
  } catch {
    return { movies: [], tv: [] };
  }
}

const ResultRow = ({ item, onClick }: { item: ResultItem; onClick: () => void }) => {
  const title = (item as any).title || (item as any).name || "Untitled";
  const date = (item as any).release_date || (item as any).first_air_date || "";
  const poster = item.poster_path || item.backdrop_path;
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-2 rounded-xl text-left hover:bg-white/5 transition-colors"
      style={{ background: "#141414", border: "1px solid rgba(255,255,255,0.06)" }}
    >
      <div className="relative w-[58px] h-[82px] rounded-lg overflow-hidden bg-black flex-shrink-0">
        {poster ? (
          <img src={img(poster, "w200")} alt={title} loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full grid place-items-center text-white/25 text-[9px]">No art</div>
        )}
        <span className="absolute bottom-1 right-1 grid place-items-center w-5 h-5 rounded-full bg-[#7517FF]">
          <Play className="w-2.5 h-2.5 text-white fill-white" />
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="text-[13px] font-bold text-white truncate">{title}</h3>
        <p className="text-[10.5px] text-white/55 mt-0.5">
          {item._type === "tv" ? "Series" : "Movie"}{date ? ` · ${date.slice(0, 4)}` : ""}
        </p>
        {!!item.vote_average && (
          <p className="text-[10.5px] text-amber-400 mt-0.5 flex items-center gap-1">
            <Star className="w-3 h-3 fill-amber-400" /> {item.vote_average.toFixed(1)}
          </p>
        )}
        {item.overview && (
          <p className="text-[10px] text-white/40 mt-1 line-clamp-2">{item.overview}</p>
        )}
      </div>
    </button>
  );
};

const ExploreCard = ({ item, onClick }: { item: ResultItem; onClick: () => void }) => {
  const title = (item as any).title || (item as any).name || "Untitled";
  const date = (item as any).release_date || (item as any).first_air_date || "";
  const poster = item.poster_path || item.backdrop_path;
  return (
    <button
      onClick={onClick}
      className="text-left rounded-xl overflow-hidden hover:scale-[1.02] transition-transform"
      style={{ background: "#141414", border: "1px solid rgba(255,255,255,0.06)" }}
    >
      <div className="relative w-full aspect-[3/4] bg-black">
        {poster ? (
          <img src={img(poster, "w300")} alt={title} loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full grid place-items-center text-white/25 text-[9px]">No art</div>
        )}
        <span className="absolute bottom-1 right-1 grid place-items-center w-5 h-5 rounded-full bg-[#7517FF]">
          <Play className="w-2.5 h-2.5 text-white fill-white" />
        </span>
        {!!item.vote_average && (
          <span className="absolute top-1 left-1 flex items-center gap-0.5 px-1 py-0.5 rounded bg-black/70 text-[9px] font-semibold text-amber-400">
            <Star className="w-2.5 h-2.5 fill-amber-400" /> {item.vote_average.toFixed(1)}
          </span>
        )}
      </div>
      <div className="p-1">
        <h3 className="text-[10px] font-bold text-white line-clamp-1 leading-tight">{title}</h3>
        <p className="text-[8.5px] text-white/55 mt-0.5 line-clamp-1">
          {item._type === "tv" ? "Series" : "Movie"}{date ? ` · ${date.slice(0, 4)}` : ""}
        </p>
      </div>
    </button>
  );
};

const SearchPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const providerSlug = searchParams.get("provider") || "";
  const provider = providerSlug ? BRAND_PROVIDER_MAP[providerSlug] : undefined;
  const [query, setQuery] = useState(initialQ);
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [suggestOpen, setSuggestOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const debouncedQuery = useDebounced(query, 220);

  // Live suggestions (YouTube-style) while typing
  const { data: liveSuggest = [] } = useQuery({
    queryKey: ["search-live", debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery.trim()) return [];
      const res = await searchMulti(debouncedQuery.trim());
      return res
        .filter((r: any) => r.media_type === "movie" || r.media_type === "tv")
        .slice(0, 6);
    },
    enabled: debouncedQuery.trim().length > 1,
    staleTime: 1000 * 60,
  });

  const { data: results = [], isFetching } = useQuery<ResultItem[]>({
    queryKey: ["mixed-search", searchQuery, providerSlug],
    queryFn: async () => {
      // Explore cards (Netflix, Prime, Disney+, DreamWorks, IMAX, …) filter the
      // TMDB catalogue by watch provider or, for studios, by company id.
      const discoverArgs: DiscoverParams = provider
        ? provider.providerId
          ? { with_watch_providers: provider.providerId, watch_region: "US" }
          : provider.companyId
            ? { with_companies: provider.companyId }
            : {}
        : {};
      // When searching by text, also look up people so that queries like
      // "Tom Hanks" or "Zendaya" return that actor's filmography.
      const q = searchQuery.trim();
      const [movies, tv, personFilmography] = await Promise.all([
        q ? searchMovies(searchQuery) : discoverMovies(discoverArgs),
        q ? searchTv(searchQuery) : discoverTv(discoverArgs),
        q ? fetchPersonFilmography(q) : Promise.resolve<{ movies: TmdbItem[]; tv: TmdbItem[] }>({ movies: [], tv: [] }),
      ]);
      // Merge person credits into their respective buckets, deduped by id.
      const seen = new Set<string>();
      const dedup = (list: TmdbItem[], t: "movie" | "tv") =>
        list.filter((x) => {
          const k = `${t}-${x.id}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      const mergedMovies = dedup([...movies, ...personFilmography.movies], "movie");
      const mergedTv = dedup([...tv, ...personFilmography.tv], "tv");
      const decorated: ResultItem[] = [
        ...mergedMovies.map((m) => {
          let bucket: FilterKey = "movies";
          if (isAnime(m)) bucket = "anime";
          else if (isAnimation(m)) bucket = "animation";
          return { ...m, _type: "movie" as const, _bucket: bucket };
        }),
        ...mergedTv.map((t) => {
          let bucket: FilterKey = "series";
          if (isAnime(t)) bucket = "anime";
          else if (isAnimation(t)) bucket = "animation";
          return { ...t, _type: "tv" as const, _bucket: bucket };
        }),
      ];
      return decorated.sort((a, b) => {
        const relevance = titleMatchScore(b, searchQuery) - titleMatchScore(a, searchQuery);
        return relevance || (b.vote_average || 0) - (a.vote_average || 0);
      });
    },
    staleTime: 1000 * 60 * 10,
  });

  // Related fallback when a query yields no exact hits — searches with the
  // first meaningful token so users still see relevant results.
  const { data: related = [] } = useQuery<ResultItem[]>({
    queryKey: ["related-search", searchQuery],
    enabled: !!searchQuery.trim() && results.length === 0 && !isFetching,
    queryFn: async () => {
      const token = searchQuery.trim().split(/\s+/).filter((t) => t.length > 2)[0] || searchQuery.trim();
      const multi = await searchMulti(token);
      return multi
        .filter((r: any) => r.media_type === "movie" || r.media_type === "tv")
        .slice(0, 12)
        .map((r: any) => ({ ...r, _type: r.media_type, _bucket: "all" as FilterKey }));
    },
    staleTime: 1000 * 60 * 10,
  });

  // Top searches / trending suggestions for empty state
  const { data: trending = [] } = useQuery({
    queryKey: ["search-trending"],
    queryFn: async () => {
      const [m, t] = await Promise.all([discoverMovies({}), discoverTv({})]);
      return [
        ...m.slice(0, 8).map((x) => ({ ...x, _type: "movie" as const })),
        ...t.slice(0, 8).map((x) => ({ ...x, _type: "tv" as const })),
      ];
    },
    staleTime: 1000 * 60 * 30,
  });

  const filtered = useMemo(
    () => results.filter((r) => (filter === "all" ? true : r._bucket === filter)),
    [results, filter],
  );

  const handleSearch = (q: string) => {
    trackSearch(q);
    setSearchQuery(q.trim());
    setSearchParams(q.trim() ? { q: q.trim() } : {});
    setSuggestOpen(false);
  };

  const openItem = (item: ResultItem) =>
    navigate(item._type === "tv" ? `/tv/${item.id}` : `/movie/${item.id}`);

  const pickSuggestion = (item: any) => {
    const t = item.media_type === "tv" ? "tv" : "movie";
    navigate(t === "tv" ? `/tv/${item.id}` : `/movie/${item.id}`);
    setSuggestOpen(false);
  };

  // Close suggestions on outside click
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setSuggestOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const showExplore = !searchQuery;
  const isTyping = query.trim().length > 1 && query.trim() !== searchQuery.trim();
  const headerTitle = provider ? `${provider.label} picks` : "Trending now";

  return (
    <AppLayout>
      <SEO
        title={searchQuery ? `${searchQuery} – Search – CloudPie` : "Explore – CloudPie"}
        description={searchQuery ? `Search results for "${searchQuery}" on CloudPie.` : "Explore movies, TV series, anime and animation on CloudPie."}
      />
      <div className="px-[4%] pt-6 bg-background">
        <div className="-mx-2 mb-3">
          <BannerAd468 />
        </div>
        {/* Search bar */}
        <div ref={wrapRef} className="relative flex items-center gap-2 mb-4">
          <button onClick={() => navigate(-1)} className="p-1.5 rounded-sm hover:bg-secondary">
            <ArrowLeft className="w-4 h-4 text-foreground" />
          </button>
          <div className="flex-1 flex items-center gap-2 rounded-sm border border-border bg-secondary px-3 py-2">
            <Search className="w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setSuggestOpen(true); }}
              onFocus={() => setSuggestOpen(true)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch(query)}
              placeholder="Search movies, shows, genres..."
              className="flex-1 bg-transparent text-foreground text-xs placeholder:text-muted-foreground outline-none"
            />
            {query && (
              <button onClick={() => { setQuery(""); handleSearch(""); }} className="text-[10px] text-white/50 hover:text-white">
                clear
              </button>
            )}
          </div>

          {/* YouTube-style live suggestions */}
          {suggestOpen && liveSuggest.length > 0 && (
            <div
              className="absolute left-9 right-0 top-full mt-1.5 z-50 rounded-xl overflow-hidden shadow-2xl"
              style={{ background: "#141414", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              {liveSuggest.map((s: any) => {
                const t = s.media_type === "tv" ? "tv" : "movie";
                const title = s.title || s.name || "Untitled";
                const date = s.release_date || s.first_air_date || "";
                return (
                  <button
                    key={`${t}-${s.id}`}
                    onClick={() => pickSuggestion(s)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 text-left hover:bg-white/5 border-b border-white/5 last:border-b-0"
                  >
                    <div className="w-9 h-12 rounded overflow-hidden bg-black/50 flex-shrink-0">
                      {s.poster_path && <img src={img(s.poster_path, "w200")} alt="" className="w-full h-full object-cover" loading="lazy" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11.5px] font-semibold text-white truncate">{title}</p>
                      <p className="text-[10px] text-white/50">
                        {t === "tv" ? "Series" : "Movie"}{date ? ` · ${date.slice(0, 4)}` : ""}
                      </p>
                    </div>
                    <Search className="w-3 h-3 text-white/40" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {isTyping ? (
          <section aria-label="Search suggestions" className="pb-6">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Suggestions as you type
            </h2>
            {liveSuggest.length ? (
              <div className="space-y-2">
                {liveSuggest.map((item) => (
                  <ResultRow
                    key={`typing-${item.media_type}-${item.id}`}
                    item={{
                      ...item,
                      _type: item.media_type === "tv" ? "tv" : "movie",
                      _bucket: "all",
                    }}
                    onClick={() => pickSuggestion(item)}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Looking for close matches…
              </p>
            )}
            <button
              type="button"
              onClick={() => handleSearch(query)}
              className="mt-4 rounded-xl border border-border/60 px-4 py-2 text-xs font-semibold text-primary hover:bg-primary/5"
            >
              See all results for “{query.trim()}”
            </button>
          </section>
        ) : showExplore ? (
          <>
            <div className="flex items-center gap-1.5 mb-3">
              <Flame className="w-4 h-4 fill-primary text-primary" />
              <h2 className="font-display text-2xl text-foreground">{headerTitle}</h2>
            </div>
            {isFetching && results.length === 0 ? (
              <BrandedLoadingState label="Loading trending" />
            ) : (
              <>
                <div className="grid grid-cols-4 gap-1.5 pb-4">
                  {(results as ResultItem[]).slice(0, 24).map((m, i) => (
                    <div key={`sg-${m._type}-${m.id}`} className="contents">
                      <ExploreCard item={m} onClick={() => openItem(m)} />
                      {(i === 7 || i === 15 || i === 23) && (
                        <div className="col-span-4 -mx-5 my-1">
                          <SponsoredLabel />
                          <InlineAdRow count={4} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <>
            {/* Type filter chips */}
            <div className="flex gap-2 mb-3 overflow-x-auto scrollbar-hide">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFilter(f.value)}
                   className={`px-3 py-1 rounded-sm border text-[10px] uppercase tracking-[0.08em] font-medium whitespace-nowrap transition-all ${filter === f.value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-muted-foreground"}`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {isFetching ? (
              <BrandedLoadingState label="Searching" />
            ) : filtered.length === 0 ? (
              <div className="py-8 flex flex-col items-center text-center">
                <img src={cloudPieLogo.url} alt="" className="h-14 w-14 mb-3 rounded-xl opacity-90" />
                <p className="text-sm font-semibold text-white">No exact matches</p>
                <p className="text-xs text-white/55 mt-1 mb-5">
                  {related.length > 0 ? `Showing related results for "${searchQuery}"` : `Nothing matches "${searchQuery}". Here's what's trending.`}
                </p>
                {(related.length > 0 ? related : trending).length > 0 && (
                  <div className="text-left w-full">
                    <h3 className="text-[11px] font-semibold text-white/80 mb-2">
                      {related.length > 0 ? "Related results" : "You might like"}
                    </h3>
                    <div className="space-y-2">
                      {((related.length > 0 ? related : trending) as any[]).slice(0, 12).map((m: any) => (
                        <ResultRow
                          key={`sgg-${m._type}-${m.id}`}
                          item={{ ...m, _bucket: "all" }}
                          onClick={() => navigate(m._type === "tv" ? `/tv/${m.id}` : `/movie/${m.id}`)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <p className="text-[10px] text-white/50 mb-2">
                  {filtered.length} result{filtered.length === 1 ? "" : "s"} for "{searchQuery}"
                </p>
                <div className="grid grid-cols-4 gap-1.5 pb-4">
                  {filtered.map((item, i) => (
                    <div key={`${item._type}-${item.id}`} className="contents">
                      <ExploreCard item={item} onClick={() => openItem(item)} />
                      {(i + 1) % 8 === 0 && i < filtered.length - 1 && (
                        <div className="col-span-4 -mx-5 my-1">
                          <SponsoredLabel />
                          <InlineAdRow count={4} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default SearchPage;
