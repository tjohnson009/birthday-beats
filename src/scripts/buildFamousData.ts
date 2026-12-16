import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { CELEBRITIES } from "../lib/celebrities.ts";
import { FIRST_CHART_DATE, daysInMonth, parseIsoDate } from "../lib/dates.ts";

type Binding = Record<string, { value: string }>;
type Person = { id: string; name: string; description: string; birthday: string; fame: number };
const cutoff = 40;
const limit = 4000;
// the site is about the US charts, and plenty of big American names (NFL quarterbacks, country singers) are covered
// by only 15 to 40 Wikipedias, short of the worldwide cutoff. so every American with at least this many sitelinks
// is kept too, on top of the worldwide top 4,000
const americanCutoff = 15;
const today = new Date().toISOString().slice(0, 10);
const excludes: string[] = JSON.parse(await fs.readFile("data/famous-excludes.json", "utf8"));
const charts: { date: string }[] = JSON.parse(await fs.readFile("data/number-ones.json", "utf8"));
const normalize = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const crime =
    /\b(terrorist|murderer|serial killer|mass shooter|mass killer|criminal|rapist|sex offender|war criminal|gangster|mobster|drug lord|assassin|spree killer|trafficker)\b/i;

async function query(sparql: string): Promise<Binding[]> {
    const cache = path.join(tmpdir(), `birthday-famous-${createHash("sha256").update(sparql).digest("hex")}.json`);
    try {
        if (Date.now() - (await fs.stat(cache)).mtimeMs < 86400000) return JSON.parse(await fs.readFile(cache, "utf8"));
    } catch {}
    const url = new URL("https://query.wikidata.org/sparql");
    url.searchParams.set("query", sparql);
    url.searchParams.set("format", "json");
    for (let attempt = 0; attempt < 4; attempt++) {
        try {
            const response = await fetch(url, {
                headers: {
                    "User-Agent": "BirthdayBeats/1.0 (https://www.birthdaybeats.net; offline famous birthday dataset)",
                    Accept: "application/sparql-results+json",
                },
                signal: AbortSignal.timeout(90000),
            });
            if (!response.ok) throw new Error(`Wikidata HTTP ${response.status}`);
            const rows = (await response.json()).results.bindings;
            await fs.writeFile(cache, JSON.stringify(rows));
            return rows;
        } catch (error) {
            if (attempt === 3) throw error;
            console.warn(`Retry ${attempt + 1}: ${String(error)}`);
            await new Promise((resolve) => setTimeout(resolve, Math.min(60000, 30000 * (attempt + 1))));
        }
    }
    throw new Error("Wikidata query failed");
}

// sitelinks narrow the expensive statements query; ranking below counts only wikipedia links
const candidates = await query(
    `SELECT DISTINCT ?item WHERE { ?item wikibase:sitelinks ?links . hint:Prior hint:rangeSafe true . FILTER(?links >= ${cutoff}) ?item wdt:P31 wd:Q5; wdt:P569 ?dob . FILTER(?dob >= "${FIRST_CHART_DATE}T00:00:00Z"^^xsd:dateTime && ?dob <= "${today}T23:59:59Z"^^xsd:dateTime) }`,
);
console.log(`Candidates with at least ${cutoff} total sitelinks: ${candidates.length}`);
const curated = await query(`SELECT DISTINCT ?item WHERE {
    hint:Query hint:optimizer "None" .
    VALUES ?name { ${CELEBRITIES.flatMap((person) => ["en", "mul"].map((language) => `${JSON.stringify(person.name)}@${language}`)).join(" ")} }
    ?item (rdfs:label|skos:altLabel) ?name; wdt:P31 wd:Q5 .
}`);
// one query per band of sitelinks: a single query for every American times out
const americanBands = [15, 16, 17, 18, 19, 20, 23, 26, 30, 35, 40, 45, 60, 100000];
const americans = new Set<string>();
for (let band = 0; band < americanBands.length - 1; band++) {
    const [low, high] = [americanBands[band], americanBands[band + 1]];
    const rows = await query(
        `SELECT DISTINCT ?item WHERE { ?item wikibase:sitelinks ?links . hint:Prior hint:rangeSafe true . FILTER(?links >= ${low} && ?links < ${high}) ?item wdt:P31 wd:Q5; wdt:P27 wd:Q30; wdt:P569 ?dob . FILTER(?dob >= "${FIRST_CHART_DATE}T00:00:00Z"^^xsd:dateTime && ?dob <= "${today}T23:59:59Z"^^xsd:dateTime) }`,
    );
    for (const row of rows) americans.add(row.item.value);
}
console.log(`Americans with at least ${americanCutoff} sitelinks: ${americans.size}`);
const candidateIds = new Set(candidates.map((row) => row.item.value));
for (const item of americans) {
    if (!candidateIds.has(item)) {
        candidates.push({ item: { value: item } });
        candidateIds.add(item);
    }
}
for (const row of curated) {
    if (!candidateIds.has(row.item.value)) {
        candidates.push(row);
        candidateIds.add(row.item.value);
    }
}

const people: Person[] = [];
const merged = new Set<string>();
const disputed: string[] = [];
const excluded: { id: string; name: string; reason: string }[] = [];
for (let offset = 0; offset < candidates.length; offset += 300) {
    const ids = candidates.slice(offset, offset + 300).map((row) => `wd:${row.item.value.split("/").at(-1)}`);
    const detailsQuery = (selected: string[], language: string) => `SELECT ?item ?name ?description
        (GROUP_CONCAT(DISTINCT STR(?dob); separator="|") AS ?birthdays)
        (GROUP_CONCAT(DISTINCT ?alias; separator="|") AS ?aliases)
        (GROUP_CONCAT(DISTINCT ?occupationLabel; separator="|") AS ?occupations) WHERE {
        hint:Query hint:optimizer "None" .
        VALUES ?item { ${selected.join(" ")} }
        ?item rdfs:label ?name . FILTER(LANG(?name) = "${language}")
        ?item p:P569/psv:P569 ?birth . ?birth wikibase:timePrecision 11; wikibase:timeValue ?dob .
        OPTIONAL { ?item schema:description ?description . FILTER(LANG(?description) = "en") }
        OPTIONAL { ?item skos:altLabel ?alias . FILTER(LANG(?alias) = "en") }
        OPTIONAL { ?item wdt:P106 ?occupation . ?occupation rdfs:label ?occupationLabel . FILTER(LANG(?occupationLabel) = "en") }

    } GROUP BY ?item ?name ?description`;
    const rows = await query(detailsQuery(ids, "en"));
    // shared names can have only a multilingual label, even on english-language items
    const found = new Set(rows.map((row) => `wd:${row.item.value.split("/").at(-1)}`));
    const withoutEnglish = ids.filter((id) => !found.has(id));
    if (withoutEnglish.length) rows.push(...(await query(detailsQuery(withoutEnglish, "mul"))));
    const fameRows = await query(`SELECT ?item (COUNT(DISTINCT ?article) AS ?fame) WHERE {
        hint:Query hint:optimizer "None" .
        VALUES ?item { ${ids.join(" ")} }
        ?article schema:about ?item; schema:isPartOf ?wiki . FILTER(STRENDS(STR(?wiki), ".wikipedia.org/"))
    } GROUP BY ?item`);
    const fame = new Map(fameRows.map((row) => [row.item.value, Number(row.fame.value)]));
    for (const row of rows) {
        const id = row.item.value.split("/").at(-1)!;
        const names = [row.name.value, ...(row.aliases?.value ?? "").split("|")].map(normalize);
        const birthdays = [...new Set(row.birthdays.value.split("|").map((date) => date.slice(0, 10)))];
        const pick = CELEBRITIES.find(
            (person) =>
                names.some(
                    (name) => name === normalize(person.name) || name.startsWith(`${normalize(person.name)} `),
                ) && birthdays.includes(person.birthday),
        );
        const name = pick?.name ?? row.name.value;
        const description = row.description?.value ?? "";
        const reason = excludes.includes(id)
            ? "manual exclude"
            : crime.test(`${description}|${row.occupations?.value}`)
              ? `${description}; ${row.occupations?.value}`
              : "";
        if (reason) {
            excluded.push({ id, name, reason });
            console.log(`Excluded ${id} ${name}: ${reason}`);
            continue;
        }
        if (birthdays.length !== 1 && !pick) {
            disputed.push(`${id} ${name}`);
            continue;
        }
        const birthday = pick?.birthday ?? birthdays[0];
        const { year, month, day } = parseIsoDate(birthday);
        if (
            birthday < FIRST_CHART_DATE ||
            birthday > today ||
            month < 1 ||
            month > 12 ||
            day < 1 ||
            day > daysInMonth(year, month) ||
            !charts.some((chart) => chart.date <= birthday)
        )
            continue;
        if (pick) merged.add(pick.name);
        people.push({ id, name, description, birthday, fame: fame.get(row.item.value) ?? 0 });
    }
    console.log(`Read ${Math.min(offset + 300, candidates.length)}/${candidates.length}`);
}
// a missing curated match must be resolved explicitly, never silently assigned the wrong entity
const missing = CELEBRITIES.filter((person) => !merged.has(person.name));
if (missing.length) throw new Error(`Curated people not resolved: ${missing.map((person) => person.name).join(", ")}`);
people.sort((a, b) => b.fame - a.fame || a.name.localeCompare(b.name));
const kept = people.filter(
    (person, rank) => rank < limit || americans.has(`http://www.wikidata.org/entity/${person.id}`),
);
for (const pick of CELEBRITIES) {
    const person = people.find((person) => person.name === pick.name && person.birthday === pick.birthday)!;
    if (!kept.some((entry) => entry.id === person.id)) kept.push(person);
}
if (kept.length < 3000) throw new Error("Too few eligible people; review the query before publishing");
kept.sort((a, b) => b.fame - a.fame || a.name.localeCompare(b.name));
// one person per line: about half the size of indented JSON, and a rebuild still diffs person by person
const output = `[\n${kept.map((person) => JSON.stringify(person)).join(",\n")}\n]\n`;
if (Buffer.byteLength(output) > 3000000) throw new Error("Dataset exceeds 3 MB");
await fs.writeFile("data/famous.json", output);
const report = {
    generated: today,
    candidateSitelinksCutoff: cutoff,
    rankedWikipediaSitelinksCutoff: people[Math.min(limit, people.length) - 1].fame,
    wikipediaSitelinksCutoff: Math.min(...kept.map((person) => person.fame)),
    kept: kept.length,
    keptBeyondTheWorldwideTop: kept.filter((person) => !people.slice(0, limit).includes(person)).length,
    disputed,
    excluded,
    handPickedMerged: merged.size,
};
console.log(JSON.stringify(report, null, 2));
