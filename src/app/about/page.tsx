import type { Metadata } from "next";
import HeroTitles from "@/components/HeroTitles";
import { display, roboto } from "@/lib/fonts";
import { SITE_URL } from "@/lib/share";
import { getHeroTitles } from "@/lib/showcase";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: "/about" },
    title: "About · Birthday Beats",
    description: "Who made Birthday Beats, and where to see its code.",
};

const linkButton =
    "inline-flex min-h-11 items-center rounded-2xl border border-line bg-surface px-4 py-2 font-medium hover:border-brand-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue";

// who made the site, with the same two links as the footer
export default function About() {
    return (
        // isolate: the title wall's -z-10 stays behind everything in main, but no further back than main
        <main
            className={`${roboto.className} relative isolate flex flex-1 flex-col items-center justify-center px-4 py-12`}
        >
            {/* the home page's drifting #1 titles, in the margins on wide screens */}
            <HeroTitles titles={getHeroTitles(60)} searched={false} />
            <div className="flex w-full max-w-lg flex-col items-center gap-4 text-center">
                <h1 className={`${display.className} text-3xl sm:text-4xl font-extrabold leading-tight text-balance`}>
                    About{" "}
                    <span className="whitespace-nowrap bg-linear-to-r from-brand-blue to-brand-green bg-clip-text text-transparent">
                        Birthday Beats
                    </span>
                </h1>
                <p className="text-muted text-balance">
                    Birthday Beats finds the #1 song in the US from any date since August 1958. Pick a day, like the day
                    you were born, then see and hear that week&apos;s Billboard #1.
                </p>
                <p className="text-muted text-balance">Tim Johnson made it. The code is on GitHub for anyone to see.</p>
                <ul className="mt-2 flex flex-wrap justify-center gap-2">
                    <li>
                        <a
                            href="https://www.linkedin.com/in/timothyjohnson009"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={linkButton}
                        >
                            Tim on LinkedIn
                        </a>
                    </li>
                    <li>
                        <a
                            href="https://github.com/tjohnson009/birthday-beats"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={linkButton}
                        >
                            Code on GitHub
                        </a>
                    </li>
                </ul>
            </div>
        </main>
    );
}
