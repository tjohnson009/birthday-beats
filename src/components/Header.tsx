import { display, roboto } from "@/lib/fonts";
import { ReactElement } from "react";
import LogoMark from "@/components/LogoMark";
import NavLink from "@/components/NavLink";
import SiteMenu from "@/components/SiteMenu";
import HeaderSearch from "@/components/HeaderSearch";

export default function Header(): ReactElement {
    return (
        <header
            className={`${roboto.className} site-header relative flex justify-between items-center px-4 max-[359px]:px-3 sm:px-6 py-3 w-full border-b border-line`}
        >
            <div className="logo">
                {/* a plain link on purpose: next/link to the page you're already on keeps the search result on screen,
                    while a full load always lands on the fresh home page */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a
                    href="/"
                    className={`${display.className} flex items-center gap-2 text-lg max-[359px]:text-base font-extrabold`}
                >
                    <LogoMark className="h-8 w-8" />
                    Birthday Beats
                </a>
            </div>
            {/* under 360px wide, smaller logo text, a smaller link, and less header padding keep the logo, the search,
                the link and the menu button on one line */}
            <nav className="nav-menu flex items-center gap-4 max-[359px]:gap-3 max-[359px]:text-sm">
                <HeaderSearch />
                {/* under 390px the search's magnifying glass needs the room, so the link shows only "2027". screen
                    readers still hear "Your 2027" */}
                <NavLink href="/17">
                    <span className="max-[390px]:sr-only">Your </span>2027
                </NavLink>
                <SiteMenu />
            </nav>
        </header>
    );
}
