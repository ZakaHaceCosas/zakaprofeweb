// parece ser que los genios detrás de Bun, con su gran ingenio y financiados por la IA de programación más lista del mundo
// llevan años sin pensar en cómo manejar dependencias en monorepos en general
// parezco low level ahora, tengo que programar mis propias herramientas para que no duela usar las herramientas de mi stack

console.log(Bun.color("blue", "ansi"), "===> Actualización de dependencias globales", "\u{1B}[0m");

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

interface Workspace {
    name: string;
    dir: string;
}

function findWorkspaces(): Workspace[] {
    const out: Workspace[] = [];
    for (const root of ["apps", "packages"]) {
        if (!existsSync(root)) continue;
        for (const entry of readdirSync(root).sort()) {
            const dir = join(root, entry);
            const pkgPath = join(dir, "package.json");
            if (!existsSync(pkgPath)) continue;
            const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
            out.push({ name: pkg.name ?? entry, dir });
        }
    }
    return out;
}

function resolveTargets(target: string, workspaces: Workspace[]): Workspace[] {
    if (target === ".") {
        return workspaces.filter((w) => w.dir.replaceAll("\\", "/").startsWith("apps/"));
    }
    return workspaces.filter((w) => {
        const dir = w.dir.replaceAll("\\", "/");
        return (
            w.name === target
            || dir === target
            || w.name.split("/").pop() === target
            || dir.split("/").pop() === target
            || dir === `apps/${target}`
            || dir === `packages/${target}`
        );
    });
}

// ---- parseo de args -------------------------------------------------------
const flags: string[] = [];
const positional: string[] = [];
for (const a of process.argv.slice(2)) {
    if (a.startsWith("-")) flags.push(a);
    else positional.push(a);
}

const [target, ...deps] = positional;

if (!target || deps.length === 0) {
    console.error("Uso: bun run add <workspace|'.'> <deps…> [-d|--dev|--peer|--optional]");
    console.error("Ej:  bun run add app-a zod clsx");
    console.error("Ej:  bun run add '.' date-fns");
    process.exit(1);
}

const workspaces = findWorkspaces();
const targets = resolveTargets(target, workspaces);

if (targets.length === 0) {
    console.error(`No se encontró ningún workspace para "${target}". Disponibles:`);
    for (const w of workspaces) console.error(`  ${w.dir.padEnd(24)} ${w.name}`);
    process.exit(1);
}

// ---- instalación ----------------------------------------------------------
const failed: string[] = [];

for (const ws of targets) {
    console.log(`\n> bun add ${flags.join(" ")} ${deps.join(" ")}   [${ws.dir}]`);
    const proc = Bun.spawn(["bun", "add", ...flags, ...deps], {
        cwd: ws.dir,
        stdio: ["inherit", "inherit", "inherit"],
    });
    const code = await proc.exited;
    if (code !== 0) failed.push(ws.dir);
}

console.log("\n----------------------------------------");
if (failed.length > 0) {
    console.error(`Falló en: ${failed.join(", ")}`);
    process.exit(1);
}

await Bun.$`bun run format`;

console.log(
    Bun.color("green", "ansi"),
    `¡OK! ${deps.join(", ")} en ${targets.length} workspace(s): ${targets.map((w) => w.dir).join(", ")}`,
    "\u{1B}[0m"
);
