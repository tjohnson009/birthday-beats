/**
 * @jest-environment jsdom
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { NextRouter } from "next/router";
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime";
import SiteMenu from "@/components/SiteMenu";

// the header's menu: a button that opens About and the GitHub link, and every way it closes again

afterEach(cleanup);

const menuButton = () => screen.getByRole("button", { name: "Menu" });
const link = (name: string) => screen.getByRole("link", { name });
const isOpen = () => menuButton().getAttribute("aria-expanded") === "true";

const openMenu = () => {
    render(
        <>
            <p>Somewhere else on the page</p>
            <button type="button">Another button</button>
            <SiteMenu />
        </>,
    );
    fireEvent.click(menuButton());
};

test("the menu starts closed, with its links out of sight", () => {
    render(<SiteMenu />);

    expect(isOpen()).toBe(false);
    expect(screen.queryByRole("link", { name: "About" })).toBeNull();
    expect(screen.queryByRole("link", { name: "GitHub" })).toBeNull();
});

test("the button points at the list it opens", () => {
    render(<SiteMenu />);
    const listId = menuButton().getAttribute("aria-controls");

    expect(listId).toBeTruthy();
    expect(document.getElementById(listId!)?.tagName).toBe("UL");
});

test("tapping the button opens the menu, and tapping it again closes it", () => {
    render(<SiteMenu />);

    fireEvent.click(menuButton());
    expect(isOpen()).toBe(true);
    expect(link("About")).toBeTruthy();
    expect(link("GitHub")).toBeTruthy();

    fireEvent.click(menuButton());
    expect(isOpen()).toBe(false);
    expect(screen.queryByRole("link", { name: "About" })).toBeNull();
});

test("About goes to the about page", () => {
    openMenu();

    expect(link("About").getAttribute("href")).toBe("/about");
    expect(link("About").hasAttribute("target")).toBe(false);
});

test("GitHub opens the code in a new tab", () => {
    openMenu();

    expect(link("GitHub").getAttribute("href")).toBe("https://github.com/tjohnson009/birthday-beats");
    expect(link("GitHub").getAttribute("target")).toBe("_blank");
    expect(link("GitHub").getAttribute("rel")).toBe("noopener noreferrer");
});

test("Escape closes the menu and puts focus back on the button", () => {
    openMenu();
    link("GitHub").focus();

    fireEvent.keyDown(document.activeElement!, { key: "Escape" });

    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(menuButton());
});

test("other keys leave the menu open", () => {
    openMenu();

    fireEvent.keyDown(document.body, { key: "Enter" });

    expect(isOpen()).toBe(true);
});

test("a tap outside the menu closes it", () => {
    openMenu();

    fireEvent.pointerDown(screen.getByText("Somewhere else on the page"));

    expect(isOpen()).toBe(false);
});

test("a tap inside the open menu leaves it open", () => {
    openMenu();

    fireEvent.pointerDown(link("About"));

    expect(isOpen()).toBe(true);
});

test("tabbing out of the menu closes it", () => {
    openMenu();
    link("GitHub").focus();

    // a plain focus() isn't one of Testing Library's events, so act() lets the update land
    act(() => screen.getByRole("button", { name: "Another button" }).focus());

    expect(isOpen()).toBe(false);
});

test("picking GitHub closes the menu", () => {
    openMenu();
    // jsdom can't open a new tab and says so on the console
    const quiet = jest.spyOn(console, "error").mockImplementation(() => {});

    fireEvent.click(link("GitHub"));

    expect(isOpen()).toBe(false);
    quiet.mockRestore();
});

// under Jest, next/link is the pages-router build, so that's the router faked here (as in Header.test.tsx)
test("picking About goes to the about page and closes the menu", () => {
    const push = jest.fn(async () => true);
    const fakeRouter = {
        push,
        replace: jest.fn(async () => true),
        prefetch: jest.fn(async () => {}),
        pathname: "/",
        asPath: "/",
        query: {},
        isFallback: false,
        isReady: true,
        events: { on: jest.fn(), off: jest.fn(), emit: jest.fn() },
    };
    render(
        <RouterContext.Provider value={fakeRouter as unknown as NextRouter}>
            <SiteMenu />
        </RouterContext.Provider>,
    );
    fireEvent.click(menuButton());

    fireEvent.click(link("About"));

    expect(push).toHaveBeenCalledWith("/about", expect.anything());
    expect(isOpen()).toBe(false);
});
