/** @jest-environment node */
import { NextRequest } from "next/server";
import { GET } from "@/app/api/song/route";
import { logSearch } from "../events";

// the event log and the Spotify cache are stand-ins, so nothing here reaches the database, Redis, or Spotify
jest.mock("../events", () => ({ logSearch: jest.fn() }));
jest.mock("../songCache", () => ({ getSongDetails: jest.fn(async () => ({ song: null, status: "not-found" })) }));

const lookUp = (query: string) => GET(new NextRequest(`http://localhost/api/song?${query}`));

describe("the song route's saved lookups", () => {
    beforeEach(() => jest.clearAllMocks());

    it("saves where the lookup came from", async () => {
        expect((await lookUp("date=1985-07-15&source=famous-search")).status).toBe(200);
        expect(logSearch).toHaveBeenCalledWith("1985-07-15", true, "famous-search");
    });

    it("saves a lookup with no known source without one", async () => {
        await lookUp("date=1985-07-15");
        await lookUp("date=1985-07-15&source=something-else");
        expect(logSearch).toHaveBeenNthCalledWith(1, "1985-07-15", true, null);
        expect(logSearch).toHaveBeenNthCalledWith(2, "1985-07-15", true, null);
    });

    it("saves a date with no chart as not found, with its source", async () => {
        expect((await lookUp("date=1950-01-01&source=go")).status).toBe(404);
        expect(logSearch).toHaveBeenCalledWith("1950-01-01", false, "go");
    });

    it("saves nothing for chart strip stops", async () => {
        await lookUp("date=1985-07-15&source=strip&mode=peek");
        expect(logSearch).not.toHaveBeenCalled();
    });
});
