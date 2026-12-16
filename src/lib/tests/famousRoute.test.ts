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
    for (const person of result) expect(Object.keys(person).sort()).toEqual(["birthday", "description", "id", "name"]);
});
it("looks up one person by Wikidata id, for a header pick from another page", async () => {
    const answer = await GET(new Request("http://localhost/api/famous?famous=Q26876")).json();
    expect(answer).toMatchObject({ id: "Q26876", name: "Taylor Swift", birthday: "1989-12-13" });
});
it.each(["?famous=Q0", "?famous=", "?famous=Taylor%20Swift"])("answers null for %s", async (query) => {
    expect(await GET(new Request(`http://localhost/api/famous${query}`)).json()).toBeNull();
});
