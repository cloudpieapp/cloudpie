import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import MetadataBackdrop from "./MetadataBackdrop";

describe("MetadataBackdrop", () => {
  it("uses the TMDB backdrop image instead of embedding a video", () => {
    const { container } = render(<MetadataBackdrop fallbackPath="/sample-backdrop.jpg" />);

    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "https://image.tmdb.org/t/p/original/sample-backdrop.jpg",
    );
    expect(document.querySelector("iframe")).not.toBeInTheDocument();
  });
});
