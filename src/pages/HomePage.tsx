import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import AppLayout from "@/components/AppLayout";
import SEO from "@/components/SEO";
import TmdbHero from "@/components/TmdbHero";
import TmdbRow from "@/components/TmdbRow";
import TmdbContinueRow from "@/components/TmdbContinueRow";
import CategoryChips from "@/components/CategoryChips";
import InlineAdRow from "@/components/InlineAdRow";
import StreamingBrandsRow from "@/components/StreamingBrandsRow";
import BannerAd468 from "@/components/BannerAd468";
import { useMyList } from "@/hooks/useMyList";
import {
  useTrendingMovies,
  useTrendingTv,
  useTopRatedMovies,
  useMovieRecommendations,
  useUpcomingMovies,
  useNowPlayingMovies,
  usePopularMovies,
  useMoviesByGenre,
  usePopularTv,
  useTopRatedTv,
  useAiringTodayTv,
  useOnAirTv,
  useAnimationMovies,
  useAnimationTv,
  useDocumentaryMovies,
  useDocumentaryTv,
} from "@/hooks/useTmdb";
import {
  GENRES,
  movieRecommendations,
  movieSimilar,
  searchMovies,
  tvRecommendations,
  tvSimilar,
} from "@/lib/tmdb";

const HomePage = () => {
  const trendingMovies = useTrendingMovies();
  const trendingTv = useTrendingTv();
  const topRated = useTopRatedMovies();
  const heroItem = trendingMovies.data?.[0];
  const moviesYouMightLove = useMovieRecommendations(
    heroItem?.id ? String(heroItem.id) : undefined,
  );
  const christmasSpecials = useQuery({
    queryKey: ["home", "christmas-specials"],
    queryFn: () => searchMovies("Christmas special"),
    staleTime: 1000 * 60 * 60,
  });
  const christmasMovies = useQuery({
    queryKey: ["home", "christmas-movies"],
    queryFn: () => searchMovies("Christmas"),
    staleTime: 1000 * 60 * 60,
  });
  const upcoming = useUpcomingMovies();
  const nowPlaying = useNowPlayingMovies();
  const popular = usePopularMovies();
  const popularTv = usePopularTv();
  const topRatedTv = useTopRatedTv();
  const airingToday = useAiringTodayTv();
  const onAir = useOnAirTv();
  const animationMovies = useAnimationMovies();
  const animationTv = useAnimationTv();
  const docMovies = useDocumentaryMovies();
  const docTv = useDocumentaryTv();
  const action = useMoviesByGenre(GENRES.action);
  const drama = useMoviesByGenre(GENRES.drama);
  const comedy = useMoviesByGenre(GENRES.comedy);
  const horror = useMoviesByGenre(GENRES.horror);
  const scifi = useMoviesByGenre(GENRES.scifi);
  const romance = useMoviesByGenre(GENRES.romance);
  const thriller = useMoviesByGenre(GENRES.thriller);
  const myList = useMyList();
  const tasteSeed = useMemo(() => {
    for (const item of myList) {
      const match = /^(movie|tv)[/:-](\d+)$/i.exec(item.id);
      if (match) return { type: match[1].toLowerCase() as "movie" | "tv", id: match[2] };
    }
    return null;
  }, [myList]);
  const tasteRecommendations = useQuery({
    queryKey: ["home", "taste-recommendations", tasteSeed?.type, tasteSeed?.id],
    enabled: !!tasteSeed,
    staleTime: 1000 * 60 * 30,
    queryFn: async () => {
      if (!tasteSeed) return { recommendations: [], similar: [] };
      const fetchRecommendations = tasteSeed.type === "tv" ? tvRecommendations : movieRecommendations;
      const fetchSimilar = tasteSeed.type === "tv" ? tvSimilar : movieSimilar;
      const [recommendations, similar] = await Promise.all([
        fetchRecommendations(tasteSeed.id),
        fetchSimilar(tasteSeed.id),
      ]);
      return { recommendations, similar };
    },
  });
  const madeForYouItems = tasteSeed
    ? tasteRecommendations.data?.recommendations
    : moviesYouMightLove.data;
  const madeForYouLoading = tasteSeed
    ? tasteRecommendations.isLoading
    : moviesYouMightLove.isLoading;

  return (
    <AppLayout>
      <SEO
        title="CloudPie – Stream Movies, TV, Live & Music Free"
        description="Stream trending movies, TV shows, anime, music and live TV channels free on CloudPie. No subscription, no sign-up."
        jsonLd={{
          "@graph": [
            { "@type": "WebSite", name: "CloudPie", url: "https://bingbloom.lovable.app",
              potentialAction: { "@type": "SearchAction", target: "https://bingbloom.lovable.app/search?q={search_term_string}", "query-input": "required name=search_term_string" } },
            { "@type": "Organization", name: "CloudPie", url: "https://bingbloom.lovable.app", logo: "https://bingbloom.lovable.app/icon-512.png" },
            { "@type": "SoftwareApplication", name: "CloudPie", operatingSystem: "Android", applicationCategory: "MultimediaApplication",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              aggregateRating: { "@type": "AggregateRating", ratingValue: "4.7", ratingCount: "152000" },
              downloadUrl: "https://bingbloom.lovable.app/install" },
          ],
        }}
      />

      <div className="px-3 pt-2 pb-1">
        <BannerAd468 />
      </div>

      <TmdbHero item={heroItem} type="movie" isLoading={trendingMovies.isLoading} />

      <CategoryChips />

      {/* Ad #1 */}
      <InlineAdRow count={4} />

      <TmdbContinueRow />

      <TmdbRow
        title="Christmas Specials"
        items={christmasSpecials.data}
        isLoading={christmasSpecials.isLoading}
        type="movie"
        holiday
      />

      {/* Native ad after the Christmas specials row */}
      <InlineAdRow count={4} />

      <TmdbRow
        title="Christmas Movies"
        items={christmasMovies.data}
        isLoading={christmasMovies.isLoading}
        type="movie"
        holiday
      />
      <TmdbRow
        title="Made for You"
        items={madeForYouItems}
        isLoading={madeForYouLoading}
        type={tasteSeed?.type || "movie"}
      />
      {tasteSeed && (
        <TmdbRow
          title="More Like What You Like"
          items={tasteRecommendations.data?.similar}
          isLoading={tasteRecommendations.isLoading}
          type={tasteSeed.type}
        />
      )}
      <TmdbRow title="CloudPie Specials" items={topRated.data} isLoading={topRated.isLoading} type="movie" ranked />
      <TmdbRow
        title="Coming Soon"
        items={upcoming.data}
        isLoading={upcoming.isLoading}
        type="movie"
      />

      <TmdbRow title="Popular Movies" items={popular.data} isLoading={popular.isLoading} type="movie" viewAll="/movies" />
      <TmdbRow title="Trending Movies" items={trendingMovies.data} isLoading={trendingMovies.isLoading} type="movie" viewAll="/movies" ranked />

      {/* Ad #2 */}
      <InlineAdRow count={4} />

      <TmdbRow title="Trending TV Shows" items={trendingTv.data} isLoading={trendingTv.isLoading} type="tv" viewAll="/tv" ranked />
      <StreamingBrandsRow />
      <TmdbRow title="Now Playing" items={nowPlaying.data} isLoading={nowPlaying.isLoading} type="movie" />
      <TmdbRow title="Popular TV Shows" items={popularTv.data} isLoading={popularTv.isLoading} type="tv" />

      {/* Ad #3 */}
      <InlineAdRow count={4} />

      <TmdbRow title="Top Rated TV" items={topRatedTv.data} isLoading={topRatedTv.isLoading} type="tv" />
      <TmdbRow title="Airing Today" items={airingToday.data} isLoading={airingToday.isLoading} type="tv" />
      <TmdbRow title="On the Air" items={onAir.data} isLoading={onAir.isLoading} type="tv" />
      <TmdbRow title="Action & Adventure" items={action.data} isLoading={action.isLoading} type="movie" />
      <TmdbRow title="Drama" items={drama.data} isLoading={drama.isLoading} type="movie" />
      <TmdbRow title="Comedy" items={comedy.data} isLoading={comedy.isLoading} type="movie" />

      {/* Ad #4 */}
      <InlineAdRow count={4} />

      <TmdbRow title="Horror" items={horror.data} isLoading={horror.isLoading} type="movie" />
      <TmdbRow title="Sci-Fi" items={scifi.data} isLoading={scifi.isLoading} type="movie" />
      <TmdbRow title="Romance" items={romance.data} isLoading={romance.isLoading} type="movie" />
      <TmdbRow title="Thriller" items={thriller.data} isLoading={thriller.isLoading} type="movie" />
      <TmdbRow title="Animated Movies" items={animationMovies.data} isLoading={animationMovies.isLoading} type="movie" viewAll="/animation" />
      <TmdbRow title="Animated Series" items={animationTv.data} isLoading={animationTv.isLoading} type="tv" />
      <TmdbRow title="Documentaries" items={docMovies.data} isLoading={docMovies.isLoading} type="movie" viewAll="/documentary" />
      <TmdbRow title="Documentary Series" items={docTv.data} isLoading={docTv.isLoading} type="tv" />
    </AppLayout>
  );
};

export default HomePage;
