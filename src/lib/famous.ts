export type FamousPerson = { id: string; name: string; birthday: string; description: string; fame: number };
export type FamousMatch = Pick<FamousPerson, "name" | "birthday" | "description">;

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
        .map(({ person: { name, birthday, description } }) => ({ name, birthday, description }));
}
