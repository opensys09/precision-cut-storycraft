import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TimelinePanel } from "@/components/frameforge/timeline-panel";
import { createDemoProject } from "@/lib/frameforge/project";
import { frameToTime, seconds, timeToSeconds } from "@/lib/frameforge/time";

const FPS = { numerator: 60000, denominator: 1001 };
const project = { ...createDemoProject(), duration: seconds(3600), fps: FPS };
const props = {
  project,
  selectedClipId: "city",
  playhead: seconds(0),
  mode: "precision" as const,
  zoom: 8,
  onModeChange: vi.fn(),
  onZoomChange: vi.fn(),
  onSelectClip: vi.fn(),
  onSeek: vi.fn(),
  onSplit: vi.fn(),
  onDeleteSilences: vi.fn(),
};
let viewportWidth = 800;
let gutterWidth = 120;
const resizeCallbacks = new Set<() => void>();

function marks() {
  return screen.queryAllByTestId("timeline-ruler-mark");
}

function indices() {
  return marks().map((mark) => Number(mark.getAttribute("data-mark-index")));
}

function scrollTo(left: number) {
  const scroller = screen.getByTestId("timeline-scroll");
  scroller.scrollLeft = left;
  fireEvent.scroll(scroller);
  return scroller;
}

beforeEach(() => {
  viewportWidth = 800;
  gutterWidth = 120;
  vi.clearAllMocks();
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => viewportWidth);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const scroller = screen.queryByTestId("timeline-scroll");
    const isRuler = this.getAttribute("aria-label") === "Mover playhead";
    const width = this.textContent === "Tracks" ? gutterWidth : viewportWidth;
    const left = isRuler ? gutterWidth - (scroller?.scrollLeft ?? 0) : 0;
    return {
      x: left,
      y: 0,
      left,
      right: left + width,
      top: 0,
      bottom: 32,
      width,
      height: 32,
      toJSON: () => ({}),
    };
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        resizeCallbacks.add(this.callback);
      }
      unobserve() {}
      disconnect() {
        resizeCallbacks.delete(this.callback);
      }
    },
  );
});

afterEach(() => {
  cleanup();
  resizeCallbacks.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("régua virtualizada da timeline", () => {
  it("limita o DOM à janela visível em 1 h a 60000/1001 fps, incluindo o fim", () => {
    render(<TimelinePanel {...props} />);
    expect(marks().length).toBeGreaterThan(0);
    expect(marks().length).toBeLessThan(110);
    expect(indices()[0]).toBe(0);
    const scale = 64 * props.zoom;
    scrollTo(3600 * scale + 120 - viewportWidth);
    expect(marks().length).toBeLessThan(110);
    expect(indices()).toContain(215784);
    expect(Math.max(...indices())).toBe(215784);
    expect(Math.min(...indices())).toBeGreaterThan(215000);
    for (const mark of marks()) {
      const frame = Number(mark.getAttribute("data-mark-index"));
      expect(Number.parseFloat(mark.style.left)).toBeCloseTo((frame * 1001 * scale) / 60000, 7);
    }
  });

  it("virtualiza segundos no modo Normal e em Precision abaixo do zoom 8", () => {
    const { rerender } = render(<TimelinePanel {...props} mode="normal" zoom={1} />);
    scrollTo(600 * 64);
    expect(indices()).toContain(600);
    expect(indices()).not.toContain(0);
    expect(marks().length).toBeLessThan(16);
    expect(screen.getByRole("button", { name: "Mover playhead" })).toHaveTextContent("600s");
    rerender(<TimelinePanel {...props} zoom={4} />);
    expect(indices()).toContain(600);
    expect(marks().length).toBeLessThan(8);
  });

  it("mantém o tempo da borda esquerda no zoom e troca segundos por frames", () => {
    const { rerender } = render(<TimelinePanel {...props} zoom={4} />);
    const scroller = scrollTo(1800 * 256);
    rerender(<TimelinePanel {...props} zoom={8} />);
    expect(scroller.scrollLeft).toBe(1800 * 512);
    expect(indices()).toContain(107892);
    expect(marks().length).toBeLessThan(110);
    rerender(<TimelinePanel {...props} zoom={16} />);
    expect(scroller.scrollLeft).toBe(1800 * 1024);
    expect(indices()).toContain(107892);
    expect(marks().length).toBeLessThan(60);
    rerender(<TimelinePanel {...props} zoom={4} />);
    expect(scroller.scrollLeft).toBe(1800 * 256);
    expect(indices()).toContain(1800);
  });

  it("faz seek no frame racional correto perto do fim, antes e depois do zoom", () => {
    const { rerender } = render(<TimelinePanel {...props} />);
    const target = frameToTime(215780, FPS);
    for (const zoom of [8, 16]) {
      rerender(<TimelinePanel {...props} zoom={zoom} />);
      const scale = 64 * zoom;
      const scroller = scrollTo(3600 * scale + 120 - viewportWidth);
      fireEvent.click(screen.getByRole("button", { name: "Mover playhead" }), {
        clientX: gutterWidth + timeToSeconds(target) * scale - scroller.scrollLeft,
      });
      expect(props.onSeek).toHaveBeenLastCalledWith(target);
    }
  });

  it("recalcula a janela no resize, inclusive com a coluna mobile de 88 px", () => {
    render(<TimelinePanel {...props} />);
    scrollTo(100 * 512);
    const originalCount = marks().length;
    viewportWidth = 390;
    gutterWidth = 88;
    act(() => resizeCallbacks.forEach((callback) => callback()));
    expect(marks().length).toBeLessThan(originalCount);
    expect(indices()).toContain(6000);
    viewportWidth = 1280;
    fireEvent(window, new Event("resize"));
    expect(marks().length).toBeGreaterThan(originalCount);
    expect(marks().length).toBeLessThan(160);
  });

  it("limita a rolagem e as marcas quando o projeto encurta", () => {
    const { rerender } = render(<TimelinePanel {...props} />);
    const scroller = scrollTo(3500 * 512);
    rerender(<TimelinePanel {...props} project={{ ...project, duration: seconds(2) }} />);
    expect(scroller.scrollLeft).toBe(2 * 512 + 120 - viewportWidth);
    expect(Math.max(...indices())).toBe(119);
    expect(indices()).not.toContain(120);
  });

  it("não cria marcas além da duração e limita o seek aos extremos", () => {
    render(<TimelinePanel {...props} project={{ ...project, duration: seconds(0.5) }} />);
    expect(Math.max(...indices())).toBe(29);
    const ruler = screen.getByRole("button", { name: "Mover playhead" });
    fireEvent.click(ruler, { clientX: -100 });
    expect(props.onSeek).toHaveBeenLastCalledWith(seconds(0));
    fireEvent.click(ruler, { clientX: 1000 });
    expect(props.onSeek).toHaveBeenLastCalledWith(seconds(0.5));
  });
});
