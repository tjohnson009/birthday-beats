"use client";

import { usePathname, useRouter } from "next/navigation";
import { ReactElement, useEffect, useId, useRef, useState } from "react";
import FamousSearch from "@/components/FamousSearch";
import { FAMOUS_PICK_EVENT, famousPickLink, type FamousMatch } from "@/lib/famous";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue";

// the famous birthday search in the header, on every page. from 768px it's a search bar; on phones, a magnifying
// glass that opens the bar in a panel under the header. a pick on the home page shows there right away; on /17 or
// About it opens the home page with that person
export default function HeaderSearch(): ReactElement {
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const panelRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const pathname = usePathname();
    const router = useRouter();

    // while the panel is open, Escape closes it (focus goes back to the button), and so does a tap outside it.
    // pointerdown, not click: an iPhone sends no click for a tap on plain text
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            setOpen(false);
            buttonRef.current?.focus();
        };
        const onPointerDown = (e: PointerEvent) => {
            const target = e.target as Node;
            if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
        };
        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("pointerdown", onPointerDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("pointerdown", onPointerDown);
        };
    }, [open]);

    const pick = (person: FamousMatch) => {
        setOpen(false);
        if (pathname === "/") window.dispatchEvent(new CustomEvent(FAMOUS_PICK_EVENT, { detail: person }));
        else router.push(famousPickLink(person.id));
    };

    return (
        <>
            <div className="hidden w-72 md:block lg:w-80">
                <FamousSearch onPick={pick} />
            </div>
            {/* a 44px tap target, like the menu button, and an X while the panel is open */}
            <button
                ref={buttonRef}
                type="button"
                aria-label="Search famous birthdays"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((wasOpen) => !wasOpen)}
                className={`-my-1.5 flex size-11 items-center justify-center rounded-full text-muted hover:cursor-pointer hover:bg-line/60 hover:text-foreground aria-expanded:bg-line/60 aria-expanded:text-foreground md:hidden ${focusRing}`}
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
                    {open ? (
                        <path d="M6 6l12 12M18 6L6 18" />
                    ) : (
                        <>
                            <circle cx="10.5" cy="10.5" r="6.5" />
                            <path d="M15.5 15.5 20 20" />
                        </>
                    )}
                </svg>
            </button>
            {/* always in the page, so aria-controls points at something. the search inside comes and goes with it, so
                each opening starts empty and puts the cursor in the box */}
            <div
                ref={panelRef}
                id={panelId}
                hidden={!open}
                className="absolute top-full right-0 left-0 z-30 border-b border-line bg-background px-4 py-3 shadow-lg md:hidden"
            >
                {open && <FamousSearch onPick={pick} autoFocus />}
            </div>
        </>
    );
}
