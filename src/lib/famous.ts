export type FamousPerson = { id: string; name: string; birthday: string; description: string; fame: number };
export type FamousMatch = Pick<FamousPerson, "id" | "name" | "birthday" | "description">;

const normalize = (text: string) =>
    text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");

export function searchFamous(people: FamousPerson[], text: string): FamousMatch[] {
    const query = normalize(text);
    if (query.length < 2) return [];
    return people
        .map((person) => ({ person, name: normalize(person.name) }))
        .filter(({ name }) => name.startsWith(query) || name.split(/[\s-]+/).some((word) => word.startsWith(query)))
        .sort(
            (a, b) =>
                b.person.fame - a.person.fame ||
                Number(b.name.startsWith(query)) - Number(a.name.startsWith(query)) ||
                a.name.localeCompare(b.name),
        )
        .slice(0, 8)
        .map(({ person }) => publicFields(person));
}

const publicFields = ({ id, name, birthday, description }: FamousPerson): FamousMatch => ({
    id,
    name,
    birthday,
    description,
});

// one person by Wikidata id ("Q26876"), for a pick made in the header on another page
export const findFamous = (people: FamousPerson[], id: string): FamousMatch | null => {
    const person = people.find((p) => p.id === id);
    return person ? publicFields(person) : null;
};

// a header pick on /17 or About opens the home page with only the person's Wikidata id in the address. the home
// page asks the server for that person, so no address can put any other name on the page
export const famousPickLink = (id: string): string => `/?famous=${id}`;

export const parseFamousPick = (search: string): string | null => {
    const id = new URLSearchParams(search).get("famous") ?? "";
    return /^Q\d+$/.test(id) ? id : null;
};

// on the home page itself, a header pick goes straight to the page as this window event, with the person
export const FAMOUS_PICK_EVENT = "birthday-beats:famous-pick";
