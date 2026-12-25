import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PATTERNS } from "../game/patterns";
import { GameOfLife } from "./GameOfLife";

describe("GameOfLife integration", () => {
  it("handles toolbar actions: Start/Pause, Step, Clear, Random, and Reset View", async () => {
    const user = userEvent.setup();
    render(<GameOfLife defaultLocale="en" />);

    const startButton = screen.getByRole("button", { name: "Start" });
    const stepButton = screen.getByRole("button", { name: "Step" });
    const clearButton = screen.getByRole("button", { name: "Clear" });
    const randomButton = screen.getByRole("button", { name: "Random" });
    const resetViewButton = screen.getByRole("button", { name: "Reset View" });
    const statusRegion = screen.getByRole("status");

    // Initial state: Glider (5 cells), generation 0
    expect(screen.getByText(/Gen:/)).toHaveTextContent("Gen:0");
    expect(screen.getByText(/Cells:/)).toHaveTextContent("Cells:5");

    // Step advances generation by 1
    await user.click(stepButton);
    expect(screen.getByText(/Gen:/)).toHaveTextContent("Gen:1");
    expect(statusRegion).toHaveTextContent("Advanced one generation.");

    // Start disables Step and toggles button label to Pause
    await user.click(startButton);
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(stepButton).toBeDisabled();
    expect(statusRegion).toHaveTextContent("Simulation started.");

    // Clear pauses simulation, clears cells, resets generation, and disables Step
    await user.click(clearButton);
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
    expect(stepButton).toBeDisabled();
    expect(screen.getByText(/Gen:/)).toHaveTextContent("Gen:0");
    expect(screen.getByText(/Cells:/)).toHaveTextContent("Cells:0");
    expect(statusRegion).toHaveTextContent("Grid cleared.");

    // Random populates cells and announces action
    await user.click(randomButton);
    expect(statusRegion).toHaveTextContent("Random pattern generated.");
    expect(stepButton).toBeEnabled();

    // Reset View announces centered view
    await user.click(resetViewButton);
    expect(statusRegion).toHaveTextContent("View centered.");
  });

  it("allows selecting and inserting a pattern", async () => {
    const user = userEvent.setup();
    render(<GameOfLife defaultLocale="en" />);

    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByText(/Cells:/)).toHaveTextContent("Cells:0");

    const select = screen.getByRole("combobox", { name: "Select pattern" });
    await user.selectOptions(select, "pulsar");
    await user.click(screen.getByRole("button", { name: "Insert" }));

    expect(screen.getByText(/Cells:/)).toHaveTextContent(
      `Cells:${PATTERNS.pulsar.cells.length}`,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Pattern inserted: Pulsar.",
    );
  });

  it("supports keyboard shortcuts (Space, N, R, C) in global mode", () => {
    render(<GameOfLife defaultLocale="en" keyboardShortcuts="global" />);

    // N steps forward when paused
    fireEvent.keyDown(window, { key: "n" });
    expect(screen.getByText(/Gen:/)).toHaveTextContent("Gen:1");

    // Space starts simulation; N must not step while running
    fireEvent.keyDown(window, { code: "Space", key: " " });
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "N" });
    expect(screen.getByText(/Gen:/)).toHaveTextContent("Gen:1");

    // Space pauses simulation again
    fireEvent.keyDown(window, { code: "Space", key: " " });
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();

    // C clears grid and resets generation
    fireEvent.keyDown(window, { key: "c" });
    expect(screen.getByText(/Gen:/)).toHaveTextContent("Gen:0");
    expect(screen.getByText(/Cells:/)).toHaveTextContent("Cells:0");

    // R randomizes grid
    fireEvent.keyDown(window, { key: "r" });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Random pattern generated.",
    );
  });

  it("only handles shortcuts when focused in default embed mode", () => {
    render(
      <div>
        <button type="button">Outside Host Button</button>
        <GameOfLife defaultLocale="en" />
      </div>,
    );

    const outsideButton = screen.getByRole("button", {
      name: "Outside Host Button",
    });
    outsideButton.focus();

    // Shortcuts must not hijack keys while focus is outside the component
    fireEvent.keyDown(window, { key: "n" });
    expect(screen.getByText(/Gen:/)).toHaveTextContent("Gen:0");

    // Focusing inside the component enables shortcuts
    const canvas = screen.getByLabelText(
      "Interactive Conway's Game of Life grid",
      {
        selector: "canvas",
      },
    );
    canvas.focus();

    fireEvent.keyDown(window, { key: "n" });
    expect(screen.getByText(/Gen:/)).toHaveTextContent("Gen:1");
  });

  it("switches language via the language switcher and notifies onLocaleChange", async () => {
    const user = userEvent.setup();
    const onLocaleChange = vi.fn<(locale: "de" | "en") => void>();
    render(<GameOfLife defaultLocale="de" onLocaleChange={onLocaleChange} />);

    expect(
      screen.getByRole("button", { name: "Ein Schritt" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "DE" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "EN" }));

    expect(onLocaleChange).toHaveBeenCalledWith("en");
    expect(screen.getByRole("button", { name: "Step" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "EN" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("disables Start/Step and ignores Space/N when the grid is empty", async () => {
    const user = userEvent.setup();
    render(<GameOfLife defaultLocale="en" keyboardShortcuts="global" />);

    const clearButton = screen.getByRole("button", { name: "Clear" });
    const stepButton = screen.getByRole("button", { name: "Step" });
    const statusRegion = screen.getByRole("status");

    await user.click(clearButton);

    const startButton = screen.getByRole("button", { name: "Start" });
    expect(startButton).toBeDisabled();
    expect(stepButton).toBeDisabled();
    expect(statusRegion).toHaveTextContent("Grid cleared.");

    // Space and N must not start/step an empty grid or overwrite status announcement
    fireEvent.keyDown(window, { code: "Space", key: " " });
    fireEvent.keyDown(window, { key: "n" });
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
    expect(stepButton).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Pause" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Gen:/)).toHaveTextContent("Gen:0");
    expect(statusRegion).toHaveTextContent("Grid cleared.");

    // Inserting a pattern re-enables Start and Step
    await user.click(screen.getByRole("button", { name: "Insert" }));
    expect(screen.getByRole("button", { name: "Start" })).toBeEnabled();
    expect(stepButton).toBeEnabled();
  });

  it("applies --gol-* CSS theme tokens and theme prop overrides to the canvas", () => {
    const fillStyles: string[] = [];
    let strokeStyle = "";

    const mockContext = {
      fillStyle: "",
      get strokeStyle() {
        return strokeStyle;
      },
      set strokeStyle(value: string) {
        strokeStyle = value;
      },
      lineWidth: 0,
      setTransform: vi.fn<() => void>(),
      clearRect: vi.fn<() => void>(),
      fillRect: vi.fn<() => void>(() => {
        fillStyles.push(mockContext.fillStyle);
      }),
      beginPath: vi.fn<() => void>(),
      moveTo: vi.fn<() => void>(),
      lineTo: vi.fn<() => void>(),
      stroke: vi.fn<() => void>(),
    };

    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(mockContext as unknown as CanvasRenderingContext2D);

    const styleEl = document.createElement("style");
    styleEl.textContent = `
      .my-gol-theme canvas {
        --gol-canvas-bg: #111827;
        --gol-canvas-grid: #334155;
        --gol-accent: #38bdf8;
      }
    `;
    document.head.appendChild(styleEl);

    try {
      const { rerender } = render(
        <GameOfLife defaultLocale="en" className="my-gol-theme" />,
      );

      expect(fillStyles).toContain("#111827");
      expect(strokeStyle).toBe("#334155");
      expect(fillStyles).toContain("#38bdf8");

      fillStyles.length = 0;

      rerender(
        <GameOfLife
          defaultLocale="en"
          className="my-gol-theme"
          theme={{ aliveCell: "#f97316", background: "#09090b" }}
        />,
      );

      expect(fillStyles).toContain("#09090b");
      expect(strokeStyle).toBe("#334155");
      expect(fillStyles).toContain("#f97316");
    } finally {
      styleEl.remove();
      getContextSpy.mockRestore();
    }
  });
});
