import { ReactElement, useSyncExternalStore } from "react";
import { CELEBRITIES, type Celebrity } from "@/lib/celebrities";
import { FIRST_CHART_DATE, formatShortDate, randomIsoDateBetween } from "@/lib/dates";
import { pickRandom } from "@/lib/random";
import type { LookupSource } from "@/lib/lookupSource";

type QuickPicksProps = {
    today: string;
    onPick: (date: string, source: Extract<LookupSource, "surprise" | "today">) => void;
    onPickCelebrity: (celebrity: Celebrity) => void;
};

const CELEBRITY_PICKS = 2;
const noPicks: Celebrity[] = [];

// picked once per page load, in the browser only, so each refresh shows different people
// and the server render (which has none) never disagrees with it during hydration
const browserPicks = typeof window === "undefined" ? noPicks : pickRandom(CELEBRITIES, CELEBRITY_PICKS);

const subscribe = () => () => {};

export default function QuickPicks({ today, onPick, onPickCelebrity }: QuickPicksProps): ReactElement {
    const celebrities = useSyncExternalStore(
        subscribe,
        () => browserPicks,
        () => noPicks,
    );

    const picks = [
        { label: "Surprise me", pick: () => onPick(randomIsoDateBetween(FIRST_CHART_DATE, today), "surprise") },
        { label: "Today", pick: () => onPick(today, "today") },
        ...celebrities.map((celebrity) => ({
            label: `${celebrity.name} · ${formatShortDate(celebrity.birthday)}`,
            pick: () => onPickCelebrity(celebrity),
        })),
    ];

    return (
        <ul className="flex flex-wrap justify-center gap-2" aria-label="Try a date or a famous birthday">
            {picks.map((pick) => (
                <li key={pick.label} className="max-w-full">
                    <button
                        type="button"
                        disabled={today === ""}
                        onClick={pick.pick}
                        className="max-w-full rounded-2xl border border-line bg-surface/70 px-3 py-1.5 text-sm text-balance text-muted hover:border-brand-blue hover:text-foreground hover:cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:opacity-50 disabled:hover:cursor-default"
                    >
                        {pick.label}
                    </button>
                </li>
            ))}
        </ul>
    );
}
