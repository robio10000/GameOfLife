import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App standalone shell", () => {
  it("updates document.documentElement.lang and document.title when switching language", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(document.documentElement.lang).toBe("de");
    expect(document.title).toContain("Unendliches Spielfeld");
    expect(
      screen.getByRole("button", { name: "Impressum" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "EN" }));

    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toContain("Infinite Grid");
    expect(screen.getByRole("button", { name: "Imprint" })).toBeInTheDocument();
  });

  it("toggles imprint and privacy policy notices in the standalone footer", async () => {
    const user = userEvent.setup();
    render(<App />);

    const imprintButton = screen.getByRole("button", { name: "Impressum" });
    const privacyButton = screen.getByRole("button", {
      name: "Datenschutz (DSGVO)",
    });

    expect(imprintButton).toHaveAttribute("aria-expanded", "false");
    expect(privacyButton).toHaveAttribute("aria-expanded", "false");

    await user.click(imprintButton);
    expect(imprintButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/§ 5 DDG/)).toBeInTheDocument();

    await user.click(privacyButton);
    expect(imprintButton).toHaveAttribute("aria-expanded", "false");
    expect(privacyButton).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText(/vollständig lokal im Browser/),
    ).toBeInTheDocument();

    await user.click(privacyButton);
    expect(privacyButton).toHaveAttribute("aria-expanded", "false");
  });
});
