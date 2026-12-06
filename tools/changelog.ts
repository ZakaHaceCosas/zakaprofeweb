import { version } from "../package.json";
import { $, markdown, file } from "bun";

console.log(Bun.color("blue", "ansi"), "===> Actualización del CHANGELOG markup", "\u{1B}[0m");

await $`bun prettier --w .`;
console.log("Empezando…");

async function main(app: "profe" | "teka"): Promise<[string, string]> {
    const tag = app === "profe" ? "[ZPW/PROFE]" : "[ZPW/TEKA]";
    const excludeTag = app === "profe" ? "[ZPW/TEKA]" : "[ZPW/PROFE]";

    const raw = await file("CHANGELOG.md").text();
    const filtered = raw
        .split("\n")
        .filter((line) => !line.includes(excludeTag))
        .map((line) => line.replaceAll(tag, "").trim())
        .join("\n");

    const markup = markdown
        .html(filtered)
        .replaceAll(
            "<p><strong>Actualizaciones visibles para el usuario</strong></p>",
            "<br/><p><strong>&gt; Actualizaciones visibles para el usuario</strong></p>"
        )
        .replaceAll(
            "<p><strong>Actualizaciones internas (desarrollo)</strong></p>",
            "<br/><p><strong>&gt; Actualizaciones internas (desarrollo)</strong></p><br/>"
        )
        .replaceAll(
            ">Comparación de cambios</a>",
            "class='text-(--accent) underline'>Comparación de cambios</a><br><br>"
        )
        .replaceAll("<h3>", "<br><h3>")
        .replaceAll("</h3>", "</h3><br>")
        .replaceAll("<h2>", "<hr /> <h2>")
        .replace("<h2>", "<h2><span class='bg-(--accent) px-2 text-black!'>")
        .replace(
            "</h2>",
            "</span> <span class='text-sm! font-bold!'>Versión actual / más reciente</span></h2>"
        )
        .replaceAll(/\[([^\]]+)\]/g, "<code class='text-(--accent)!'>[$1]</code>")
        .replace("<hr />", "");

    const localVersionDate = markup
        .split("\n", 3)[2]
        .replaceAll("(--accent)", "")
        .split("(", 2)[1]
        .split(")", 1)[0];

    const codeFile = file(`apps/${app}/src/routes/changelog/+page.svelte`);
    const lines = (await codeFile.text()).split("\n");
    const startIndex = lines.findIndex((s) => s.trimStart().startsWith("<!--#CHG-->"));
    const endIndex = lines.findIndex((s) => s.trimStart().startsWith("<!--CHG#-->"));
    const newLines = [
        ...lines.slice(0, startIndex + 1),
        ...markup.trim().split("\n").slice(2),
        ...lines.slice(endIndex),
    ];
    await codeFile.write(newLines.join("\n"));

    return [localVersionDate, markup];
}

const out = await main("profe");
await main("teka");

const footerFile = file("packages/ui/src/lib/global/Layout.svelte");
const footerLines = (await footerFile.text()).split("\n");
const footerLineStartIndex = footerLines.findIndex((s) =>
    s.trimStart().startsWith('<p class="md:flex-2 md:text-end">')
);
const newFooterLines = [
    ...footerLines.slice(0, footerLineStartIndex),
    `<p class="md:flex-2 md:text-end"><b>ZakaProfe WEB v${version} (${out[0]})</b> · <a href="/changelog" class="underline">¿Qué hay de nuevo en esta versión?</a> · <a href="#top" onclick={() => (document.getElementById("bugs-modal") as HTMLDialogElement).showModal()} class="underline">Reportar un fallo</a></p>`,
    ...footerLines.slice(footerLineStartIndex + 10),
];
await footerFile.write(newFooterLines.join("\n"));

await $`bun prettier --w .`;
console.log(
    Bun.color("lightgreen", "ansi"),
    "¡OK! Actualización del CHANGELOG markup",
    "\u{1B}[0m"
);
