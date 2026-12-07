"use client";

import Link from "next/link";
import { ReactElement, useEffect, useId, useRef, useState } from "react";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue";
const item = `flex min-h-11 items-center gap-1.5 rounded-xl px-3 hover:bg-line/60 ${focusRing}`;

// the header's menu button, with About and the code on GitHub. a client component so the header can stay a server one
export default function SiteMenu(): ReactElement {
    const [open, setOpen] = useState(false);
    const menuId = useId();
    const menuRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    // while it's open, Escape closes it (focus goes back to the button), and so does a tap anywhere outside it.
    // pointerdown, not click: an iPhone sends no click for a tap on plain text
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            setOpen(false);
            buttonRef.current?.focus();
        };
        const onPointerDown = (e: PointerEvent) => {
            if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("pointerdown", onPointerDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("pointerdown", onPointerDown);
        };
    }, [open]);

    const close = () => setOpen(false);

    // the button is a 44px tap target. the negative margins keep the header the same height and line the icon up
    // with the header's edge. under 360px the header's padding is smaller, so it pulls in 2px less to keep the
    // focus ring on screen
    return (
        <div
            ref={menuRef}
            className="relative -my-1.5 -mr-2.5 max-[359px]:-mr-2"
            // tabbing out of the menu closes it. focus that goes nowhere (a tap on plain text) is left to the tap check
            onBlur={(e) => {
                if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close();
            }}
        >
            <button
                ref={buttonRef}
                type="button"
                aria-label="Menu"
                aria-expanded={open}
                aria-controls={menuId}
                onClick={() => setOpen((wasOpen) => !wasOpen)}
                className={`flex size-11 items-center justify-center rounded-full text-muted hover:cursor-pointer hover:bg-line/60 hover:text-foreground aria-expanded:bg-line/60 aria-expanded:text-foreground ${focusRing}`}
            >
                <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.25}
                    strokeLinecap="round"
                >
                    <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
                </svg>
            </button>
            {/* always in the page, so aria-controls points at something. hidden hides it from screen readers too.
                right-2.5 undoes the button's negative margin, so the list's edge lines up with the icon's */}
            <ul
                id={menuId}
                hidden={!open}
                className="absolute top-full right-2.5 max-[359px]:right-2 z-20 mt-3 flex w-44 flex-col gap-0.5 rounded-2xl border border-line bg-surface p-1.5 text-base text-foreground shadow-lg"
            >
                <li>
                    <Link href="/about" onClick={close} className={item}>
                        About
                    </Link>
                </li>
                <li>
                    <a
                        href="https://github.com/tjohnson009/birthday-beats"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={close}
                        className={item}
                    >
                        GitHub
                        {/* it opens in a new tab, unlike About */}
                        <span aria-hidden="true" className="text-muted">
                            ↗
                        </span>
                    </a>
                </li>
            </ul>
        </div>
    );
}
