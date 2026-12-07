import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { parseShareLook, shareImagePath, type ShareKind } from "@/lib/share";
import { shareCard } from "@/lib/shareCard";
import { STORY_CARDS } from "./cards";

// a story-size image of someone's song, made from the chart file only (no Spotify, no album art)
const SIZE = { width: 1080, height: 1920 };

const font = (file: string) => readFile(join(process.cwd(), "src/assets/fonts", file));

// a week, year, kind, style, and color always draw the same image, so browsers and the CDN can keep it
const CACHE_HEADERS = { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800" };

// next/og only draws PNGs, and the busier styles come out over a megabyte. a JPEG is a fraction of that (Vercel
// counts the bytes sent), and Instagram turns Story pictures into JPEGs anyway. 4:4:4 keeps small colored text
// from bleeding at its edges
const asJpeg = async (png: Response) => {
    const jpeg = await sharp(await png.arrayBuffer())
        .jpeg({ quality: 85, chromaSubsampling: "4:4:4", mozjpeg: true })
        .toBuffer();
    return new Response(jpeg, { headers: { ...CACHE_HEADERS, "Content-Type": "image/jpeg" } });
};

export async function GET(request: NextRequest) {
    const params = request.nextUrl.searchParams;
    const [week, year, kind, style, color] = ["week", "year", "kind", "style", "color"].map(
        (name) => params.get(name) ?? "",
    );
    const card = shareCard(week, year, kind);
    // the style and color picked in the share sheet
    const look = parseShareLook(style, color);

    // only the exact address the site builds gets drawn: extra or reordered params would each skip the CDN
    // cache and cost a fresh render
    const canonical =
        request.nextUrl.pathname + request.nextUrl.search ===
        shareImagePath(week, year, kind as ShareKind, look ?? undefined);
    if (!card || !look || !canonical) {
        return NextResponse.json({ message: "Missing or invalid week, year, kind, style, or color." }, { status: 400 });
    }

    const { default: design } = await STORY_CARDS[look.style]();
    const fonts = await Promise.all(
        design.fonts.map(async ({ name, file, weight }) => ({
            name,
            data: await font(file),
            weight,
            style: "normal" as const,
        })),
    );
    return asJpeg(new ImageResponse(design.draw(card, look.color), { ...SIZE, fonts }));
}
