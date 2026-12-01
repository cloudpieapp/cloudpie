import type { ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import DownloadApkPage from "./DownloadApkPage";

vi.mock("@/components/AppLayout", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/SEO", () => ({ default: () => null }));
vi.mock("@/components/BrandLogo", () => ({ default: () => null }));

describe("DownloadApkPage", () => {
  let originalClipboard: PropertyDescriptor | undefined;

  afterEach(() => {
    if (originalClipboard) {
      Object.defineProperty(navigator, "clipboard", originalClipboard);
    } else {
      Reflect.deleteProperty(navigator, "clipboard");
    }
    originalClipboard = undefined;
  });

  it("unlocks the download after five invite actions, including repeats on one platform", () => {
    render(
      <MemoryRouter>
        <DownloadApkPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Invite friends, unlock your download" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /invite 5 more times to unlock/i })).toBeDisabled();

    const whatsapp = screen.getByRole("link", { name: /invite via whatsapp/i });
    for (let selection = 0; selection < 5; selection += 1) {
      fireEvent.click(whatsapp);
    }

    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "5");
    expect(screen.getByText("5 / 5 invites")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /download cloudpie for android/i }),
    ).toHaveAttribute("href", "https://cloudpie.space/downloads/app-release.apk");

    fireEvent.click(whatsapp);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "5");
  });

  it("lets users edit the invite and uses the edited message for sharing", async () => {
    originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(
      <MemoryRouter>
        <DownloadApkPage />
      </MemoryRouter>,
    );

    const message = screen.getByRole("textbox", { name: "Edit your invite message" });
    expect((message as HTMLTextAreaElement).value).toContain("no redirects or annoying pop-ups");
    fireEvent.change(message, { target: { value: "My edited CloudPie invitation" } });

    const whatsapp = screen.getByRole("link", { name: /invite via whatsapp/i });
    expect(new URL(whatsapp.getAttribute("href")!).searchParams.get("text")).toBe(
      "My edited CloudPie invitation",
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("link", { name: /invite via instagram/i }));
    });

    expect(writeText).toHaveBeenCalledWith("My edited CloudPie invitation");
    expect(
      screen.getByText(/Instagram copies your invite before opening its official site/),
    ).toBeInTheDocument();
  });
});
