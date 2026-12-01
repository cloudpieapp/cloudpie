import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ChristmasEffects from "./ChristmasEffects";

describe("ChristmasEffects", () => {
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
});
