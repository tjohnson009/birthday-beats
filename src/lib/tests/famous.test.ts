import { readFileSync } from "node:fs";
import { searchFamous, type FamousPerson } from "../famous";
import people from "../../../data/famous.json";
import { CELEBRITIES } from "../celebrities";
import { FIRST_CHART_DATE, parseIsoDate, daysInMonth } from "../dates";
import { getNumberOneSongForDate } from "../billboard";

const person = (name: string, fame: number): FamousPerson => ({
    id: name,
    name,
    fame,
    birthday: "1980-01-01",
    description: "performer",
});
const sample = [
    person("Taylor Swift", 100),
    person("Taylor Lautner", 50),
    person("Beyoncé", 200),
    person("Alex Taylor", 300),
];

describe("famous name matching", () => {
    it.each([
        ["tay", ["Alex Taylor", "Taylor Swift", "Taylor Lautner"]],
        ["SWI", ["Taylor Swift"]],
        ["taylor s", ["Taylor Swift"]],
        ["beyo", ["Beyoncé"]],
        ["  TAYLOR   S ", ["Taylor Swift"]],
        ["t", []],
        [" ", []],
        ["", []],
        ["aylor", []],
    ])("matches %s", (query, names) => {
        expect(searchFamous(sample, query).map((person) => person.name)).toEqual(names);
    });
    it("ranks a more famous later-word match before a full-name match", () => {
        const matches = searchFamous([person("Jordan Henderson", 75), person("Michael Jordan", 116)], "jordan");
        expect(matches.map((person) => person.name)).toEqual(["Michael Jordan", "Jordan Henderson"]);
    });
    it("breaks fame ties with a full-name prefix match", () => {
        const matches = searchFamous([person("Alex Taylor", 100), person("Taylor Swift", 100)], "tay");
        expect(matches.map((person) => person.name)).toEqual(["Taylor Swift", "Alex Taylor"]);
    });
    it("caps results at eight and exposes only the public fields", () => {
        const result = searchFamous(
            Array.from({ length: 12 }, (_, i) => person(`Taylor ${i}`, i)),
            "tay",
        );
        expect(result).toHaveLength(8);
        expect(result[0]).toEqual({ name: "Taylor 11", birthday: "1980-01-01", description: "performer" });
    });
});

it("bundles valid, unique birthdays with a chart and all curated picks", () => {
    expect(readFileSync("data/famous.json").byteLength).toBeLessThan(1000000);
    expect(people.length).toBeGreaterThanOrEqual(3000);
    expect(people.length).toBeLessThanOrEqual(8000);
    expect(new Set(people.map((person) => person.id)).size).toBe(people.length);
    for (const person of people) {
        expect(person.birthday).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        const { year, month, day } = parseIsoDate(person.birthday);
        expect(month).toBeGreaterThanOrEqual(1);
        expect(month).toBeLessThanOrEqual(12);
        expect(day).toBeGreaterThanOrEqual(1);
        expect(day).toBeLessThanOrEqual(daysInMonth(year, month));
        expect(person.birthday >= FIRST_CHART_DATE).toBe(true);
        expect(person.birthday <= new Date().toISOString().slice(0, 10)).toBe(true);
        expect(getNumberOneSongForDate(person.birthday)).toBeTruthy();
    }
    for (const pick of CELEBRITIES) expect(people).toEqual(expect.arrayContaining([expect.objectContaining(pick)]));
});
