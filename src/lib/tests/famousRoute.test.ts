/** @jest-environment node */
import { GET } from "../../app/api/famous/route";

it.each(["", "?q=", "?q=t", "?q=%20"])("handles missing or short query %s", async (query) => {
    expect(await GET(new Request(`http://localhost/api/famous${query}`)).json()).toEqual([]);
});
it("returns at most eight public matches", async () => {
    const response = GET(new Request("http://localhost/api/famous?q=ma"));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result).toHaveLength(8);
    for (const person of result) expect(Object.keys(person).sort()).toEqual(["birthday", "description", "name"]);
});
