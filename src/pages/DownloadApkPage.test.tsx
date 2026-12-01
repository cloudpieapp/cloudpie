import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import DownloadApkPage from "./DownloadApkPage";

vi.mock("@/components/AppLayout", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/SEO", () => ({ default: () => null }));
vi.mock("@/components/BrandLogo", () => ({ default: () => null }));

describe("DownloadApkPage", () => {
  it("unlocks the download after five selections, including repeats on one platform", () => {
    render(
      <MemoryRouter>
        <DownloadApkPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: /choose 5 more selections/i })).toBeDisabled();

    const whatsapp = screen.getByRole("link", { name: /whatsapp/i });
    for (let selection = 0; selection < 5; selection += 1) {
      fireEvent.click(whatsapp);
    }

    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "5");
    expect(
      screen.getByRole("link", { name: /download cloudpie for android/i }),
    ).toHaveAttribute("href", "https://cloudpie.space/downloads/app-release.apk");

    fireEvent.click(whatsapp);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "5");
  });
});
