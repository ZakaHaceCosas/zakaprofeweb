console.log(
    Bun.color("blue", "ansi"),
    "===> Generador de exportador de barril @zpw/ui",
    "\u{1B}[0m"
);

/**
 * Regenera el barrel (index.ts) de la librería de componentes compartidos.
 *
 * Uso:
 *   bun run gen:ui                              # por defecto: packages/ui/src/lib
 *   bun run scripts/gen-ui-index.ts ruta/a/lib  # ruta alternativa
 *
 * Reglas de nombrado:
 *   - src/lib/Foo.svelte             -> export { default as Foo } from './Foo.svelte';
 *   - src/lib/components/Foo.svelte  -> export { default as ComponentsFoo } from './components/Foo.svelte';
 *   - src/lib/utils/format.ts        -> export * from './utils/format.js';
 *     (si además tiene `export default`, se reexporta como UtilsFormat)
 *
 * Se ignoran: index.ts, *.d.ts, *.test.*, *.spec.* y todo archivo o carpeta
 * que empiece por "_" (útil para marcar cosas privadas del paquete).
 *
 * Si dos archivos producen el mismo nombre exportado, el script falla en vez
 * de generar un index.ts roto en silencio.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";

const libDir = process.argv[2] ?? join("packages", "ui", "src", "lib");
const indexFile = join(libDir, "index.ts");

const IGNORED = /^(_|\.)/;

function walk(dir: string, acc: string[] = []): string[] {
    const entries = readdirSync(dir).toSorted();
    for (const entry of entries) {
        if (IGNORED.test(entry)) continue;
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) walk(full, acc);
        else acc.push(full);
    }
    return acc;
}

function isIgnoredFile(file: string): boolean {
    const base = file.split(sep).pop() ?? file;
    return (
        base === "index.ts" || base.endsWith(".d.ts") || /\.(test|spec)\.[cm]?[jt]sx?$/.test(base)
    );
}

function pascalize(relNoExt: string): string {
    return relNoExt
        .split(sep)
        .flatMap((seg) => seg.split(/[^\p{L}\p{N}]+/u))
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join("");
}

interface Entry {
    name: string;
    line: string;
}

const entries: Entry[] = [];
const claimed = new Map<string, string>(); // nombre exportado -> archivo

function claim(name: string, specifier: string): void {
    const prev = claimed.get(name);
    if (prev) {
        throw new Error(
            `Colisión de nombre exportado "${name}":\n  ${prev}\n  ${specifier}\n`
                + `Renombra uno de los archivos o muévelo de carpeta.`
        );
    }
    claimed.set(name, specifier);
}

const files = walk(libDir).filter((f) => !isIgnoredFile(f));

for (const file of files) {
    const rel = relative(libDir, file);
    const specifier = "./" + rel.split(sep).join("/");
    const ext = extname(file);
    const name = pascalize(rel.slice(0, rel.length - ext.length));

    if (ext === ".svelte") {
        claim(name, specifier);
        entries.push({
            name,
            line: `export { default as ${name} } from '${specifier}';`,
        });
    } else if (ext === ".ts" || ext === ".js") {
        // Los .ts se importan con extensión .js (convención TS/ESM; Vite y
        // svelte-package resuelven .js -> .ts correctamente).
        const out = specifier.replace(/\.ts$/, ".js");
        entries.push({ name, line: `export * from '${out}';` });

        // Si el módulo tiene export default, reexportarlo también con nombre.
        if (/\bexport\s+default\b/.test(readFileSync(file, "utf8"))) {
            claim(name, specifier);
            entries.push({
                name,
                line: `export { default as ${name} } from '${out}';`,
            });
        }
    }
}

entries.sort((a, b) => a.name.localeCompare(b.name));

const content =
    "// CODEGEN por tools/ui-barrel-exports.ts. No editar a mano.\n"
    + "// Regenerar con: bun ui:barrel\n"
    + "\n"
    + entries.map((e) => e.line).join("\n")
    + "\n";

writeFileSync(indexFile, content);

await Bun.$`bun run format`;

console.log(`index.ts actualizado: ${entries.length} export(s) desde ${libDir}`);

for (const key of entries) {
    console.log(`  ${key.name}`);
}

console.log(Bun.color("green", "ansi"), "¡OK! Generador de tipos para @zpw/ui", "\u{1B}[0m");
