"use client";
import { ReactElement, useEffect, useRef, useState } from "react";
import { display } from "@/lib/fonts";

type TitleBandProps = {
    rows: string[][]; // the title wall's rows; the band uses three of them
    searched: boolean;
};

const ROW = 28; // px, the titles' size and line height (text-[28px] leading-[28px] below)
const ROW_GAP = 10; // gap-2.5 below
const MOST_ROWS = 3;
const EDGE = 8; // kept clear above the band (under the page's content) and below it (over the footer)

type Room = { top: number; height: number; rows: number };

// below lg, where the title wall has no margins to fill: up to three rows of the drifting titles in the blank space
// under the page's content, fading out toward it. it only uses space that's already empty, so nothing on the page
// moves, and a short phone with no room gets fewer rows or none. gone once a result is on screen
export default function TitleBand({ rows, searched }: TitleBandProps): ReactElement | null {
    const bandRef = useRef<HTMLDivElement>(null);
    const [room, setRoom] = useState<Room | null>(null);

    // the empty space runs from the lowest bit of content in the page's main area (its other in-flow children) to
    // the bottom of that area. a ResizeObserver reports right away, then again whenever the page or its content
    // changes size (fonts loading, the picks showing up, the window turning)
    useEffect(() => {
        if (searched) return;
        const band = bandRef.current!;
        const page = band.parentElement!;
        const content = () =>
            [...page.children].filter((el) => {
                const style = getComputedStyle(el);
                return el !== band && style.position !== "absolute" && style.position !== "fixed";
            });
        const measure = () => {
            const box = page.getBoundingClientRect();
            const bottoms = content()
                .map((el) => el.getBoundingClientRect())
                .filter((r) => r.height > 0)
                .map((r) => r.bottom);
            const contentBottom = Math.max(box.top, ...bottoms);
            const height = box.bottom - contentBottom - 2 * EDGE;
            const fits = Math.min(MOST_ROWS, Math.floor((height + ROW_GAP) / (ROW + ROW_GAP)));
            const next = fits > 0 ? { top: contentBottom - box.top + EDGE, height, rows: fits } : null;
            setRoom((last) =>
                last && next && last.top === next.top && last.height === next.height && last.rows === next.rows
                    ? last
                    : next,
            );
        };
        const observer = new ResizeObserver(measure);
        observer.observe(page);
        content().forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [searched]);

    if (searched) return null;

    // the wall's bottom two rows, then its first, so the band reads as the wall carrying on below the content
    const bandRows = [3, 4, 0].map((i) => rows[i % rows.length]).slice(0, room?.rows ?? 0);

    return (
        <div
            ref={bandRef}
            aria-hidden="true"
            style={room ? { top: room.top, height: room.height } : undefined}
            className={`${display.className} title-band pointer-events-none absolute inset-x-0 -z-10 flex flex-col justify-center gap-2.5 overflow-hidden lg:hidden ${
                room ? "" : "invisible"
            }`}
        >
            {bandRows.map((row, i) => (
                <div
                    key={i}
                    className={`flex w-max gap-10 whitespace-nowrap text-[28px] leading-[28px] font-extrabold text-foreground/[0.1] dark:text-foreground/[0.07] animate-marquee motion-reduce:animate-none ${
                        i % 2 === 1 ? "[animation-direction:reverse] -translate-x-1/4" : ""
                    }`}
                >
                    {[...row, ...row].map((title, j) => (
                        <span key={j}>{title}</span>
                    ))}
                </div>
            ))}
        </div>
    );
}
