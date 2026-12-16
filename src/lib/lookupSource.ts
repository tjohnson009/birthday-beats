// where a song lookup came from. the song route saves it with each search, so the stats can tell a date someone
// picked for themselves from a famous birthday, a random date, or a friend's shared link. (chart strip stops send
// source=strip and aren't saved at all.) the saved date is always the one looked up
export const LOOKUP_SOURCES = [
    "go", // Go with a date the person picked (home, or /17 when their 17th birthday is still ahead)
    "go-17th", // Go on /17: the date is the person's 17th birthday, so they were born 17 years before it
    "switch", // the /17 switch between the birthday and the 17th birthday, after a Go
    "retry", // Try again after a failed lookup
    "surprise", // Surprise me, or "Try a random date" after an error
    "today", // the Today pick
    "suggested", // "Try August 4, 1958" after a date before the first chart
    "famous-pick", // a famous birthday pick
    "famous-search", // the famous birthday search
    "shared", // a friend's shared link: the date is a chart week, not anyone's birthday
] as const;

export type LookupSource = (typeof LOOKUP_SOURCES)[number];

// anything else (an old page still open during a deploy, a hand-typed address) is saved without a source
export const parseLookupSource = (value: string | null): LookupSource | null =>
    (LOOKUP_SOURCES as readonly string[]).includes(value ?? "") ? (value as LookupSource) : null;
