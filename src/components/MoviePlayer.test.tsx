import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MoviePlayer from "./MoviePlayer";

vi.mock("@/hooks/useOnlineStatus", () => ({ useOnlineStatus: () => true }));
vi.mock("@/lib/analytics", () => ({ trackMediaView: vi.fn() }));
vi.mock("@/components/DownloadSourceSheet", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => Promise.resolve({ data: null }),
        }),
      }),
    }),
  },
}));

describe("MoviePlayer", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => vi.useRealTimers());

  it("shows a focused fallback after 12 seconds and remounts on the next server", () => {
    render(
      <MemoryRouter>
        <MoviePlayer tmdbId="123" title="Sample movie" />
      </MemoryRouter>,
    );

    act(() => {
      vi.advanceTimersByTime(12_000);
    });

    const fallback = screen.getByRole("alertdialog");
    expect(fallback).toHaveTextContent("Sample movie isn't playing");
    expect(fallback.closest(".bb-player-shell")).toBeNull();
    const tryNext = screen.getByRole("button", { name: /Try Nova/ });
    expect(tryNext).toHaveFocus();

    fireEvent.click(tryNext);

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByTitle("Watch Sample movie")).toHaveAttribute(
      "src",
      expect.stringContaining("moviesapi.to"),
    );
  });

  it("opens playback help from the Not playing control", () => {
    render(
      <MemoryRouter>
        <MoviePlayer tmdbId="123" title="Sample movie" />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Not playing?" }));

    expect(screen.getByRole("alertdialog")).toHaveTextContent("Sample movie isn't playing");
    expect(screen.getByRole("button", { name: /Try Nova/ })).toBeInTheDocument();
  });
});
