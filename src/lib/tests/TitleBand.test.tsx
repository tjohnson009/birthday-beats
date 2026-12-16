/**
 * @jest-environment jsdom
 */
import { act, cleanup, render, screen } from "@testing-library/react";
import TitleBand from "@/components/TitleBand";

// below lg, up to three rows of titles in the blank space under the page's content. jsdom does no layout, so each
// test says where the page's main area ends and where its content ends, then lets the ResizeObserver report

const ROWS = [["Hey Jude"], ["Hold On"], ["Vogue"], ["Smooth"], ["Hello"]];

let report: () => void;
class FakeResizeObserver {
    constructor(callback: ResizeObserverCallback) {
        report = () => callback([], this as unknown as ResizeObserver);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
}

beforeEach(() => {
    report = () => {};
    global.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
});

afterEach(cleanup);

const box = (top: number, bottom: number) => () => ({ top, bottom, height: bottom - top }) as DOMRect;

// a page's main area 900px tall, with content ending at contentBottom, the way the home page sits around the band
const renderPage = (contentBottom: number, searched = false) => {
    const view = render(
        <main data-testid="page">
            <div data-testid="content">content</div>
            <TitleBand rows={ROWS} searched={searched} />
        </main>,
    );
    screen.getByTestId("page").getBoundingClientRect = box(0, 900);
    screen.getByTestId("content").getBoundingClientRect = box(100, contentBottom);
    act(() => report());
    return view;
};
const band = () => document.querySelector<HTMLElement>(".title-band");
const rowCount = () => document.querySelectorAll(".title-band > div").length;

test("fills the blank space under the content with up to three rows", () => {
    renderPage(700); // 200px free: room for more than three

    expect(rowCount()).toBe(3);
    expect(band()!.style.top).toBe("708px");
    expect(band()!.style.height).toBe("184px");
    expect(screen.getAllByText("Smooth").length).toBe(2); // each row is printed twice, so it loops without a seam
});

test("shows fewer rows when there's less room, and none when there's no room", () => {
    renderPage(820); // 80px free, 64px after the edges: one 28px row and a 10px gap fit, two don't
    expect(rowCount()).toBe(1);
    cleanup();

    renderPage(880); // 20px free
    expect(rowCount()).toBe(0);
    expect(document.querySelector(".title-band")!.classList.contains("invisible")).toBe(true);
});

test("leaves once a result is on screen", () => {
    const { rerender } = renderPage(700);
    expect(rowCount()).toBe(3);

    rerender(
        <main data-testid="page">
            <div data-testid="content">content</div>
            <TitleBand rows={ROWS} searched />
        </main>,
    );
    expect(document.querySelector(".title-band")).toBeNull();
});

test("is hidden from screen readers and never takes a tap", () => {
    renderPage(700);
    expect(band()!.getAttribute("aria-hidden")).toBe("true");
    expect(band()!.classList.contains("pointer-events-none")).toBe(true);
});
