"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FamousMatch } from "@/lib/famous";
import { formatShortDate } from "@/lib/dates";

// the list is at most 320px tall, and shorter when a phone keyboard leaves less room under the box
const LIST_HEIGHT = 320;
const SHORTEST_LIST = 96;
const LIST_GAP = 8;
const SCREEN_EDGE = 8; // kept clear between the list and the edge of the screen

type FamousSearchProps = {
    onPick: (person: FamousMatch) => void;
    autoFocus?: boolean; // the phone panel opens straight into typing
};

// the famous birthday search box and its list, in the header (HeaderSearch)
export default function FamousSearch({ onPick, autoFocus = false }: FamousSearchProps) {
    const id = useId();
    const [query, setQuery] = useState("");
    const [matches, setMatches] = useState<FamousMatch[]>([]);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
    const version = useRef(0);
    const list = useRef<HTMLUListElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [listHeight, setListHeight] = useState(LIST_HEIGHT);
    const expanded = open && query.trim().length >= 2;

    useEffect(() => {
        if (query.trim().length < 2) return;
        const current = version.current;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const response = await fetch(`/api/famous?q=${encodeURIComponent(query.trim())}`, {
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error("Search failed");
                const results: FamousMatch[] = await response.json();
                if (current !== version.current || controller.signal.aborted) return;
                setMatches(results);
                setStatus("ready");
            } catch {
                if (current !== version.current || controller.signal.aborted) return;
                setStatus("error");
            }
        }, 250);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    // the room under the box, from the visual viewport, which leaves out a phone keyboard
    const placeList = () => {
        const box = input.current?.getBoundingClientRect();
        if (!box) return;
        const screenBottom =
            (window.visualViewport?.offsetTop ?? 0) + (window.visualViewport?.height ?? window.innerHeight);
        setListHeight(
            Math.max(SHORTEST_LIST, Math.min(LIST_HEIGHT, screenBottom - box.bottom - LIST_GAP - SCREEN_EDGE)),
        );
    };

    // the keyboard opening (or the page scrolling) changes the room while the list is open
    useEffect(() => {
        if (!expanded) return;
        const viewport = window.visualViewport;
        viewport?.addEventListener("resize", placeList);
        viewport?.addEventListener("scroll", placeList);
        window.addEventListener("scroll", placeList, { passive: true });
        return () => {
            viewport?.removeEventListener("resize", placeList);
            viewport?.removeEventListener("scroll", placeList);
            window.removeEventListener("scroll", placeList);
        };
    }, [expanded]);

    useEffect(() => {
        list.current?.children[active]?.scrollIntoView?.({ block: "nearest" });
    }, [active]);

    const pick = (person: FamousMatch) => {
        version.current++;
        setQuery("");
        setMatches([]);
        setActive(-1);
        setOpen(false);
        setStatus("idle");
        onPick(person);
    };

    return (
        <div
            // z-30: the open list has to sit over the page under the header, or a tap on a name lands there
            className="relative z-30 w-full min-w-0"
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    setOpen(false);
                    setActive(-1);
                }
            }}
        >
            <label className="sr-only" htmlFor={id}>
                Search famous birthdays
            </label>
            <input
                id={id}
                ref={input}
                autoFocus={autoFocus}
                type="text"
                role="combobox"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={expanded}
                aria-controls={`${id}-list`}
                aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined}
                placeholder="Search a celebrity's Birthday Beat"
                value={query}
                onFocus={() => {
                    placeList();
                    setOpen(true);
                }}
                onChange={(event) => {
                    version.current++;
                    setQuery(event.target.value);
                    setMatches([]);
                    setActive(-1);
                    setStatus(event.target.value.trim().length >= 2 ? "loading" : "idle");
                    placeList();
                    setOpen(true);
                }}
                onKeyDown={(event) => {
                    if (event.key === "Escape") {
                        setOpen(false);
                        setActive(-1);
                    }
                    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                        event.preventDefault();
                        setOpen(true);
                        if (matches.length)
                            setActive((index) =>
                                event.key === "ArrowDown"
                                    ? (index + 1) % matches.length
                                    : index <= 0
                                      ? matches.length - 1
                                      : index - 1,
                            );
                    }
                    if (event.key === "Enter" && expanded && active >= 0) {
                        event.preventDefault();
                        pick(matches[active]);
                    }
                }}
                className="min-h-10 w-full min-w-0 rounded-2xl border border-line bg-surface px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            />
            {expanded && (
                <div className="absolute top-full right-0 left-0 mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-lg">
                    <ul
                        id={`${id}-list`}
                        role="listbox"
                        aria-label="Famous birthdays"
                        ref={list}
                        style={{ maxHeight: listHeight }}
                        className="overflow-y-auto"
                    >
                        {matches.map((person, index) => (
                            <li
                                key={`${person.name}-${person.birthday}`}
                                id={`${id}-option-${index}`}
                                role="option"
                                aria-selected={index === active}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => pick(person)}
                                className={`min-h-11 cursor-pointer break-words px-4 py-3 text-left hover:bg-brand-blue/10 ${index === active ? "bg-brand-blue/10" : ""}`}
                            >
                                <span className="flex items-baseline justify-between gap-3">
                                    <span className="font-medium">{person.name}</span>
                                    <span className="shrink-0 text-sm text-muted">
                                        {formatShortDate(person.birthday)}
                                    </span>
                                </span>
                                <span className="block text-sm text-muted">{person.description}</span>
                            </li>
                        ))}
                    </ul>
                    <p role="status" className={matches.length ? "sr-only" : "p-4 text-sm text-muted"}>
                        {status === "loading"
                            ? "Searching…"
                            : status === "error"
                              ? "Search is unavailable. Please try again."
                              : status === "ready" && !matches.length
                                ? "No one found. The charts start Aug 4, 1958, so people born before then aren't here."
                                : `${matches.length} results available.`}
                    </p>
                </div>
            )}
        </div>
    );
}
