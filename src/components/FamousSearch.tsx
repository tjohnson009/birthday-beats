"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Celebrity } from "@/lib/celebrities";
import type { FamousMatch } from "@/lib/famous";
import { formatShortDate } from "@/lib/dates";

export default function FamousSearch({ onPick }: { onPick: (person: Celebrity) => void }) {
    const id = useId();
    const [query, setQuery] = useState("");
    const [matches, setMatches] = useState<FamousMatch[]>([]);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
    const version = useRef(0);
    const list = useRef<HTMLUListElement>(null);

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
        onPick({ name: person.name, birthday: person.birthday });
    };
    const expanded = open && query.trim().length >= 2;

    return (
        <div
            // z-20: the open list has to sit over the date picker below it, or a tap on a name lands on the picker
            className="relative z-20 w-full min-w-0 max-w-lg px-4"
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
                type="text"
                role="combobox"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={expanded}
                aria-controls={`${id}-list`}
                aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined}
                placeholder="Search a celebrity's Birthday Beat"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(event) => {
                    version.current++;
                    setQuery(event.target.value);
                    setMatches([]);
                    setActive(-1);
                    setStatus(event.target.value.trim().length >= 2 ? "loading" : "idle");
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
                // under 360px the hint drops to 15px to fit on one line. typed text stays 16px so iPhones don't zoom
                className="min-h-12 w-full min-w-0 rounded-2xl border border-line bg-surface px-3 py-3 text-base max-[359px]:placeholder:text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            />
            {expanded && (
                <div className="absolute top-full right-4 left-4 mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-lg">
                    <ul
                        id={`${id}-list`}
                        role="listbox"
                        aria-label="Famous birthdays"
                        ref={list}
                        className="max-h-80 overflow-y-auto"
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
