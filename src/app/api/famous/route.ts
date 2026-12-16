import people from "../../../../data/famous.json";
import { searchFamous } from "@/lib/famous";

export function GET(request: Request) {
    return Response.json(searchFamous(people, new URL(request.url).searchParams.get("q") ?? ""));
}
