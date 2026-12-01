import { act, fireEvent, render, screen, within } from "@testing-library/react";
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

  it("groups phone actions in download, watchlist, and share order", () => {
    render(
      <MemoryRouter>
        <MoviePlayer tmdbId="123" title="Sample movie" />
      </MemoryRouter>,
    );

    const actions = within(screen.getByRole("group", { name: "Mobile player actions" }));
    expect(actions.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual([
      "Download",
      "Add to watchlist",
      "Share",
    ]);
  });

  it("applies the ad protection sandbox to servers without a shield badge", () => {
    render(
      <MemoryRouter>
        <MoviePlayer tmdbId="123" title="Sample movie" />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Server" }), {
      target: { value: "vidbolt" },
    });

    expect(screen.getByRole("button", { name: "Turn off ads" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "VidBolt supports ad protection" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Turn off ads" }));

    expect(screen.getByTitle("Watch Sample movie")).toHaveAttribute(
      "sandbox",
      "allow-scripts allow-same-origin allow-forms allow-presentation allow-storage-access-by-user-activation",
    );
  });

  it("adds a custom server from a domain and builds the movie embed URL", () => {
    render(
      <MemoryRouter>
        <MoviePlayer tmdbId="123" title="Sample movie" />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Server" }), {
      target: { value: "__configure_custom_server__" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Server domain" }), {
      target: { value: "example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save server" }));

    expect(screen.getByRole("combobox", { name: "Server" })).toHaveValue("custom");
    expect(screen.getByTitle("Watch Sample movie")).toHaveAttribute(
      "src",
      "https://example.com/movie/123?theme=9b5cff",
    );
    expect(localStorage.getItem("bb:player:custom-domain")).toBe("https://example.com");
  });

  it("builds the TV embed path from a custom domain and episode details", () => {
    render(
      <MemoryRouter>
        <MoviePlayer tmdbId="456" type="tv" season={2} episode={3} title="Sample series" />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Server" }), {
      target: { value: "__configure_custom_server__" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Server domain" }), {
      target: { value: "https://example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save server" }));

    expect(screen.getByTitle("Watch Sample series")).toHaveAttribute(
      "src",
      "https://example.com/tv/456/2/3?theme=9b5cff",
    );
  });

  it("rejects custom server URLs that contain a path", () => {
    render(
      <MemoryRouter>
        <MoviePlayer tmdbId="123" title="Sample movie" />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Server" }), {
      target: { value: "__configure_custom_server__" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Server domain" }), {
      target: { value: "example.com/embed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save server" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Enter a domain only");
    expect(localStorage.getItem("bb:player:custom-domain")).toBeNull();
  });
});
