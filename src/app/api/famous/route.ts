import people from "../../../../data/famous.json";
import { findFamous, parseFamousPick, searchFamous } from "@/lib/famous";

// ?q=tay searches names. ?famous=Q26876 looks up one person (a header pick from another page), or null
export function GET(request: Request) {
    const { search, searchParams } = new URL(request.url);
    const id = parseFamousPick(search);
    if (id || searchParams.has("famous")) return Response.json(id && findFamous(people, id));
    return Response.json(searchFamous(people, searchParams.get("q") ?? ""));
}
