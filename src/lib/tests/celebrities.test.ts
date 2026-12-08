import { CELEBRITIES, birthdayBeatOf } from "../celebrities";
import { getNumberOneSongForDate } from "../billboard";
import { FIRST_CHART_DATE, daysInMonth, parseIsoDate } from "../dates";

describe("CELEBRITIES", () => {
    it("names each person once, with enough people for the two picks", () => {
        expect(CELEBRITIES.length).toBeGreaterThan(2);
        expect(new Set(CELEBRITIES.map((c) => c.name)).size).toBe(CELEBRITIES.length);
    });

    it("only holds real birthdays on or after the first Hot 100, so each one has a #1", () => {
        CELEBRITIES.forEach(({ birthday }) => {
            expect(birthday).toMatch(/^\d{4}-\d{2}-\d{2}$/);
            const { year, month, day } = parseIsoDate(birthday);
            expect(month).toBeGreaterThanOrEqual(1);
            expect(month).toBeLessThanOrEqual(12);
            expect(day).toBeLessThanOrEqual(daysInMonth(year, month));
            expect(birthday >= FIRST_CHART_DATE).toBe(true);
            expect(getNumberOneSongForDate(birthday)).not.toBeNull();
        });
    });

    it("keeps names short enough for a button", () => {
        CELEBRITIES.forEach(({ name }) => {
            expect(name.trim()).toBe(name);
            expect(name.length).toBeGreaterThan(0);
            expect(name.length).toBeLessThanOrEqual(20);
        });
    });
});

describe("birthdayBeatOf", () => {
    it("adds 's, or only an apostrophe after a name ending in s", () => {
        expect(birthdayBeatOf("Beyoncé")).toBe("Beyoncé's Birthday Beat");
        expect(birthdayBeatOf("Harry Styles")).toBe("Harry Styles' Birthday Beat");
    });
});
