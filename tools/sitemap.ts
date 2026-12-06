import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

console.log(Bun.color("blue", "ansi"), "===> Sitemap.XML", Bun.color("white", "ansi"));

const domains: Record<string, string> = {
    profe: "https://profe.zhc.es",
    teka: "https://teka.zhc.es",
};

async function main(app: "profe" | "teka"): Promise<void> {
    const _pages: string[] = ["/", "/search", "/changelog", "/bugs", "/apps"];
    const base = domains[app];
    const glob = new Bun.Glob(`apps/${app}/src/routes/apps/**/+page.svelte`);
    for await (const file of glob.scan(".")) {
        const a = file
            .replaceAll("\\", "/")
            .split("/apps/", 2)[1]
            .trim()
            .replace("/+page.svelte", "");
        if (a == "+page.svelte") continue;
        _pages.push("/apps/" + a);
    }

    console.log(_pages.join("\n- "));

    const PAGES: [string, string][] = _pages.map((p) => {
        const command = `git log -1 --format=%cs -- src/routes${p === "/" ? "" : p}/+page.svelte`;
        const out = execSync(command);
        console.log(command);
        return [p, out.toString("utf8")];
    });

    const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map(
    (page) => `    <url>
        <loc>${base}${page[0]}</loc>
        <lastmod>${page[1].trim()}</lastmod>
    </url>`
).join("\n")}
</urlset>
`;

    writeFileSync(`apps/${app}/static/sitemap.xml`, body);
}

await main("profe");
await main("teka");

console.log(Bun.color("lightgreen", "ansi"), "¡OK! Sitemap.XML", "\u{1B}[0m");
