/**
 * @jest-environment jsdom
 */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { usePathname, useRouter } from "next/navigation";
import HeaderSearch from "@/components/HeaderSearch";
import { FAMOUS_PICK_EVENT } from "@/lib/famous";

// the famous birthday search in the header: a search bar from 768px, and on phones a magnifying glass that opens
// it in a panel. jsdom applies no CSS, so both are always "on screen" here. the path and router are faked

jest.mock("next/navigation", () => ({ usePathname: jest.fn(), useRouter: jest.fn() }));

const push = jest.fn();
const pat = { id: "Q1", name: "Pat Example", birthday: "1985-07-15", description: "American performer" };
const answer = (body: unknown) => ({ ok: true, json: async () => body });

// every famous birthday the page was handed, the way BirthdayBeats hears about a pick on the home page
let picked: unknown[];
const onPick = (e: Event) => picked.push((e as CustomEvent).detail);

const renderOn = (path: string) => {
    jest.mocked(usePathname).mockReturnValue(path);
    jest.mocked(useRouter).mockReturnValue({ push } as unknown as ReturnType<typeof useRouter>);
    render(<HeaderSearch />);
};
const bar = () => screen.getAllByRole("combobox", { name: "Search famous birthdays" })[0];
const glass = () => screen.getByRole("button", { name: "Search famous birthdays" });
const panel = () => document.getElementById(glass().getAttribute("aria-controls")!)!;

beforeEach(() => {
    picked = [];
    push.mockClear();
    window.addEventListener(FAMOUS_PICK_EVENT, onPick);
    global.fetch = jest.fn(async () => answer([pat])) as unknown as typeof fetch;
});

afterEach(() => {
    cleanup();
    window.removeEventListener(FAMOUS_PICK_EVENT, onPick);
});

describe("the search box", () => {
    it("shows suggestions and picks with the keyboard, handing the person to the home page", async () => {
        renderOn("/");
        fireEvent.change(bar(), { target: { value: "pat" } });
        expect(await screen.findByRole("option", { name: /Pat Example/ })).toBeTruthy();
        expect(screen.getByText("American performer")).toBeTruthy();
        fireEvent.keyDown(bar(), { key: "ArrowDown" });
        expect(bar().getAttribute("aria-activedescendant")).toBe(
            screen.getByRole("option", { name: /Pat Example/ }).id,
        );
        fireEvent.keyDown(bar(), { key: "Enter" });

        expect(picked).toEqual([pat]);
        expect(push).not.toHaveBeenCalled();
        expect((bar() as HTMLInputElement).value).toBe("");
        expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("closes on Escape and blur, reopens and picks by click", async () => {
        renderOn("/");
        fireEvent.change(bar(), { target: { value: "pat" } });
        await screen.findByRole("option", { name: /Pat Example/ });
        fireEvent.keyDown(bar(), { key: "Escape" });
        expect(screen.queryByRole("listbox")).toBeNull();
        fireEvent.keyDown(bar(), { key: "ArrowUp" });
        expect(screen.getByRole("option", { name: /Pat Example/ }).getAttribute("aria-selected")).toBe("true");
        fireEvent.blur(bar());
        expect(screen.queryByRole("listbox")).toBeNull();
        fireEvent.focus(bar());
        fireEvent.click(screen.getByRole("option", { name: /Pat Example/ }));
        expect(picked).toEqual([pat]);
    });

    it("waits for two characters and reports a failed search", async () => {
        renderOn("/");
        fireEvent.change(bar(), { target: { value: "p" } });
        await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
        expect(global.fetch).not.toHaveBeenCalled();
        global.fetch = jest.fn(async () => ({ ok: false })) as unknown as typeof fetch;
        fireEvent.change(bar(), { target: { value: "pat" } });
        expect(await screen.findByText("Search is unavailable. Please try again.")).toBeTruthy();
        expect(screen.queryByText(/No one found/)).toBeNull();
    });

    it("ignores stale answers and explains empty results", async () => {
        let release: (value: unknown) => void = () => {};
        global.fetch = jest.fn(async (url: RequestInfo | URL) =>
            String(url).includes("q=pat") ? new Promise((resolve) => (release = resolve)) : answer([]),
        ) as unknown as typeof fetch;
        renderOn("/");
        fireEvent.change(bar(), { target: { value: "pat" } });
        await waitFor(() => expect(global.fetch).toHaveBeenCalledWith("/api/famous?q=pat", expect.anything()));
        fireEvent.change(bar(), { target: { value: "zz" } });
        expect(await screen.findByText(/No one found/)).toBeTruthy();
        await act(async () => release(answer([pat])));
        expect(screen.queryByRole("option", { name: /Pat Example/ })).toBeNull();
    });

    it.each(["/17", "/about"])("on %s, a pick opens the home page with only the person's Wikidata id", async (path) => {
        renderOn(path);
        fireEvent.change(bar(), { target: { value: "pat" } });
        fireEvent.click(await screen.findByRole("option", { name: /Pat Example/ }));

        expect(push).toHaveBeenCalledWith("/?famous=Q1");
        expect(picked).toEqual([]);
    });
});

describe("the magnifying glass on phones", () => {
    it("opens a panel with the cursor already in the box, and becomes the close button", () => {
        renderOn("/");
        expect(glass().getAttribute("aria-expanded")).toBe("false");
        expect(panel().hidden).toBe(true);

        fireEvent.click(glass());

        expect(glass().getAttribute("aria-expanded")).toBe("true");
        expect(panel().hidden).toBe(false);
        expect(document.activeElement).toBe(within(panel()).getByRole("combobox"));

        fireEvent.click(glass());
        expect(panel().hidden).toBe(true);
    });

    it("closes on Escape and puts focus back on the magnifying glass", () => {
        renderOn("/");
        fireEvent.click(glass());
        fireEvent.keyDown(document, { key: "Escape" });

        expect(panel().hidden).toBe(true);
        expect(document.activeElement).toBe(glass());
    });

    it("closes on a tap outside it, but not on a tap inside", () => {
        renderOn("/");
        fireEvent.click(glass());
        fireEvent.pointerDown(within(panel()).getByRole("combobox"));
        expect(panel().hidden).toBe(false);

        fireEvent.pointerDown(document.body);
        expect(panel().hidden).toBe(true);
    });

    it("closes once someone is picked, and starts empty the next time", async () => {
        renderOn("/");
        fireEvent.click(glass());
        const box = within(panel()).getByRole("combobox");
        fireEvent.change(box, { target: { value: "pat" } });
        fireEvent.click(await within(panel()).findByRole("option", { name: /Pat Example/ }));

        expect(picked).toEqual([pat]);
        expect(panel().hidden).toBe(true);
        fireEvent.click(glass());
        expect((within(panel()).getByRole("combobox") as HTMLInputElement).value).toBe("");
    });
});
