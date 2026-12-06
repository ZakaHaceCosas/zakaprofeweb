import { normalize } from "@zhc.js/string-utils";
import {
    ISCourse_ZP,
    ISSubject_ZP,
    ISSubject_ZT,
    type IVideo,
    ZP_COURSES,
    ZP_SUBJECTS,
    type ZPCourse,
    type ZPSubject,
    ZT_SUBJECTS,
    type ZTCourse,
    type ZTSubject,
} from "../packages/ui/src/lib/utils";
import { PlayerData } from "./activities";

console.log(
    Bun.color("blue", "ansi"),
    "===> Actualización del repositorio de vídeos",
    Bun.color("white", "ansi")
);

const API_KEY = process.env.YOUTUBE;
const BASE = "https://www.googleapis.com/youtube/v3";
interface apiContent {
    nextPageToken: string | null;
    items: { contentDetails: { videoId: string } }[];
}

function parserDuraciónISO(iso: string): string {
    const match = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso);

    return `${Number(match?.[1] ?? 0)
        .toString()
        .padStart(2, "0")}:${Number(match?.[2] ?? 0)
        .toString()
        .padStart(2, "0")}:${Number(match?.[3] ?? 0)
        .toString()
        .padStart(2, "0")}`;
}

interface Video {
    kind: "youtube#video";
    etag: string;
    id: string;
    snippet: {
        publishedAt: Date;
        channelId: string;
        title: string;
        description: string;
        thumbnails: Record<"maxres" | "standard", { url: string; width: number; height: number }>;
        channelTitle: "ZakaProfe" | "ZakaTeka";
        tags: string[];
    };
    contentDetails: {
        duration: string;
    };
    statistics: {
        viewCount: string;
        likeCount: string;
        favoriteCount: string;
        commentCount: string;
    };
}

/**
 * puta API de YT que no me da la lista de playlists al obtener un video...
 */
async function playlists(channelId: string): Promise<Record<string, string[]>> {
    const file = Bun.file("playlists.zakache");
    if (await file.exists()) {
        const out = await file.text();
        const parsed = JSON.parse(out) as Record<string, string[]>;
        return parsed;
    }

    const map = new Map<string, string[]>();

    // fetch helper
    async function get<T>(
        url: string,
        parameters: Record<string, string | null | undefined>
    ): Promise<T> {
        const u = new URL(url);
        for (const [k, v] of Object.entries(parameters)) {
            if (v) u.searchParams.set(k, v);
        }
        const res = await fetch(u.href);
        return res.json() as T;
    }

    let nextPageToken: null | string = null;
    const playlists = [];
    do {
        const data: {
            items: { snippet: { title: string }; id: string }[];
            nextPageToken: string | null;
        } = await get(`${BASE}/playlists`, {
            part: "snippet",
            channelId,
            maxResults: "50",
            pageToken: nextPageToken,
            key: API_KEY,
        });
        playlists.push(...data.items);
        nextPageToken = data.nextPageToken;
    } while (nextPageToken);

    for (const pl of playlists) {
        const title: string = pl.snippet.title;
        const key = title.includes("Temporada")
            ? title.replace("ZakaProfe / Temporada ", "S")
            : title;
        const playlistId = pl.id;

        nextPageToken = null;
        const videos = [];

        do {
            const data: apiContent = await get(`${BASE}/playlistItems`, {
                part: "contentDetails",
                playlistId,
                maxResults: "50",
                pageToken: nextPageToken,
                key: API_KEY,
            });

            videos.push(...data.items.map((index) => index.contentDetails.videoId));
            nextPageToken = data.nextPageToken;
        } while (nextPageToken);

        map.set(key, videos);
    }

    const output = Object.fromEntries(map);
    await file.write(JSON.stringify(output));
    return output;
}

async function hola(channelId: string): Promise<Video[]> {
    const channelRes = await fetch(
        `${BASE}/channels?part=contentDetails&id=${channelId}&key=${API_KEY}`
    );
    const channelData = await channelRes.json();
    const uploadsId = channelData.items[0].contentDetails.relatedPlaylists.uploads;

    const videos: Video[] = [];
    let nextPageToken: string | null = "";

    while (nextPageToken != null) {
        const playlistRes = await fetch(
            `${BASE}/playlistItems?part=contentDetails&playlistId=${uploadsId}&maxResults=50&pageToken=${nextPageToken || ""}&key=${API_KEY}`
        );
        const playlistData: apiContent = await playlistRes.json();
        const ids = playlistData.items.map((item) => item.contentDetails.videoId);

        const videosRes = await fetch(
            `${BASE}/videos?part=snippet,statistics,contentDetails&id=${ids.join(",")}&key=${API_KEY}`
        );
        const videosData = await videosRes.json();

        videos.push(...videosData.items);

        nextPageToken = playlistData.nextPageToken;
    }

    return videos;
}

const ZPTemporadas = await playlists("UC-MFtBk1HQB0qyrQ5NgYGrA");
const ZakaProfe = await hola("UC-MFtBk1HQB0qyrQ5NgYGrA");
const ZakaTeka = await hola("UCU-pq21TjveQWm4DgEyFSiw");
type ICachedVideo = IVideo & {
    cachedAt?: Date;
};
export const ZPCacheFile = Bun.file("zakaprofe.zakache");
const ZTCacheFile = Bun.file("zakateka.zakache");
let cacheZPVDs: ICachedVideo[] = (await ZPCacheFile.exists())
        ? await JSON.parse(await ZPCacheFile.text())
        : [],
    cacheZTVDs: ICachedVideo[] = (await ZTCacheFile.exists())
        ? await JSON.parse(await ZTCacheFile.text())
        : [];
function shouldInvalidateCache(v: ICachedVideo): boolean {
    const today = new Date();
    return v.cachedAt && today.valueOf() - v.cachedAt.valueOf() > 1.296e9
        ? true
        : JSON.stringify(v.player) != JSON.stringify(PlayerData.get(v.id));
}
function cacheVDtoIVideo(v: ICachedVideo): IVideo {
    delete v.cachedAt;
    return v;
}
const zpSubjectKeys: Record<ZPSubject, string> = {
    "Biología y Geología": "bio",
    "Ciencias Sociales": "cis",
    "Matemáticas": "mate",
    "Lengua Castellana": "esp",
    "Inglés": "eng",
    "Física y Química": "fyq",
};
const zpLevelKeys: Record<ZPCourse, string> = {
    "3ro ESO": "3eso",
    "4to ESO": "4eso",
    "1ro bach": "1bach",
};
const ztSubjectKeys: Record<ZTSubject, string> = {
    "Desarrollo web": "dev_web",
    "Sistemas Operativos": "dev_oses",
    "Programación": "dev",
};
const ztLevelKeys: Record<ZTCourse, string> = {
    "(SMR | DAM | DAW | ASIR)": "smr", // SMR pq es lo que estudio yo, lo que tiñe mis enseñanzas
};

for (const vid of ZakaProfe) {
    const previous = cacheZPVDs.find((v) => v.id == vid.id);
    if (previous && !shouldInvalidateCache(previous)) continue;
    const [titleDirty, subjectAndLevelDirty] = vid.snippet.title.split("/", 2);
    const title = titleDirty
        .slice(
            1,
            (titleDirty.slice(1).includes('"')
                ? titleDirty.slice(1).indexOf('"')
                : titleDirty.slice(1).indexOf("»")) + 1
        )
        .trim();
    const numberI = subjectAndLevelDirty
        .split("")
        .findIndex((l) => l !== "" && l !== " " && !Number.isNaN(Number(l)));
    const [subject, level] = [
        subjectAndLevelDirty.slice(0, numberI).trim(),
        subjectAndLevelDirty.slice(numberI).trim(),
    ];

    const season = Number(
        Object.entries(ZPTemporadas)
            .map(([k, v]) => {
                if (!k.startsWith("S")) return null;
                return v.includes(vid.id) ? k.slice(1) : null;
            })
            .find((index) => index !== null)
    );

    if (!ISCourse_ZP(level) || !ISSubject_ZP(subject))
        throw new Error(
            `VD FAILED (Subject/Course constraint UNMET) GOT ${vid.snippet.title} (AS ${subject}) WHICH IS ABSENT IN ${ZP_SUBJECTS.join(",")} OR ${ZP_COURSES.join(",")}`
        );

    const subjectKey = zpSubjectKeys[subject];
    const levelKey = zpLevelKeys[level];
    const thumbnail = `t/${subjectKey}/${levelKey}/${normalize(title).replaceAll(" ", "_").replaceAll(/[,()]/g, "")}.avif`;

    if (!(await Bun.file("apps/profe/static/" + thumbnail).exists())) {
        const res = await fetch(vid.snippet.thumbnails.maxres.url);
        await Bun.file(`apps/profe/static/${thumbnail.replace(".avif", ".png")}`).write(
            await res.arrayBuffer()
        );
    }

    cacheZPVDs = cacheZPVDs.filter((v) => v.id != vid.id);
    cacheZPVDs.push({
        title,
        subject,
        duration: parserDuraciónISO(vid.contentDetails.duration),
        level,
        id: vid.id,
        season,
        thumbnail,
        likes: Number(vid.statistics.likeCount),
        seen: Number(vid.statistics.viewCount),
        player: PlayerData.get(vid.id) ?? null,
        cachedAt: new Date(),
    });
}

await ZPCacheFile.write(JSON.stringify(cacheZPVDs));

for (const vid of ZakaTeka) {
    const previous = cacheZTVDs.find((v) => v.id == vid.id);
    if (previous && !shouldInvalidateCache(previous)) continue;
    const [title, _subject] = vid.snippet.title.split("/", 2);
    const subject = _subject.trim();

    if (!ISSubject_ZT(subject))
        throw new Error(
            `VD FAILED (Subject/Course constraint UNMET) GOT ${vid.snippet.title} (AS ${subject}) WHICH IS ABSENT IN ${ZT_SUBJECTS.join(",")}`
        );

    const subjectKey = ztSubjectKeys[subject];
    const levelKey = ztLevelKeys["(SMR | DAM | DAW | ASIR)"];

    const thumbnail = `t/${subjectKey}/${levelKey}/${normalize(title).replaceAll(" ", "_").replaceAll(/[,()]/g, "")}.avif`;

    if (!(await Bun.file("apps/teka/static/" + thumbnail).exists())) {
        const res = await fetch(vid.snippet.thumbnails.maxres.url);
        await Bun.file(`apps/teka/static/${thumbnail.replace(".avif", ".png")}`).write(
            await res.arrayBuffer()
        );
    }

    cacheZTVDs = cacheZTVDs.filter((v) => v.id != vid.id);
    cacheZTVDs.push({
        title,
        subject: subject.trim(),
        level: "(SMR | DAM | DAW | ASIR)",
        id: vid.id,
        duration: parserDuraciónISO(vid.contentDetails.duration),
        season: 4,
        thumbnail,
        likes: Number(vid.statistics.likeCount),
        seen: Number(vid.statistics.viewCount),
        player: PlayerData.get(vid.id) ?? null,
        cachedAt: new Date(),
    });
}

await ZTCacheFile.write(JSON.stringify(cacheZTVDs));
await Promise.all(
    ["profe", "teka"].map(async (chn) => {
        const file = Bun.file(`apps/${chn}/src/lib/db.ts`);
        await file.write(
            `import { type IVideo } from "@zpw/core"; export const ${chn == "profe" ? "ZPVDs" : "ZTVDs"}: IVideo[] = ${JSON.stringify((chn == "profe" ? cacheZPVDs : cacheZTVDs).map((v) => cacheVDtoIVideo(v)))};`
        );
    })
);

console.log(
    Bun.color("lightgreen", "ansi"),
    "¡OK! Actualización del repositorio de vídeos",
    "\u{1B}[0m"
);
