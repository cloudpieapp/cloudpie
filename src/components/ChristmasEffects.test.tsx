import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ChristmasEffects from "./ChristmasEffects";

describe("ChristmasEffects", () => {
  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("plays the chime only after the user activates it", async () => {
    const play = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => play());

    render(<ChristmasEffects />);
    expect(play).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Play real Christmas bells" }));
    });

    expect(play).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Play real Christmas bells" })).toHaveTextContent(
      "Playing",
    );
  });

  it("lets users turn holiday effects off and back on", () => {
    render(<ChristmasEffects />);
    expect(document.querySelector(".christmas-snow-layer")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Turn off holiday effects" }));

    expect(document.querySelector(".christmas-snow-layer")).not.toBeInTheDocument();
    expect(localStorage.getItem("bb:christmas-effects")).toBe("off");
    fireEvent.click(screen.getByRole("button", { name: "Turn on holiday effects" }));

    expect(document.querySelector(".christmas-snow-layer")).toBeInTheDocument();
    expect(localStorage.getItem("bb:christmas-effects")).toBe("on");
  });
});
