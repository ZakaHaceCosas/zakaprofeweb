import { optimize } from "svgo";
import { exec } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, basename, extname } from "node:path";

console.log(Bun.color("blue", "ansi"), "===> Optimización de imágenes", "\u{1B}[0m");

const EXT_ARRAY = new Set([".png", ".webp"]);

function optimizeImages(dir: string): void {
    const files: [string, string][] = [];

    const directories = readdirSync(dir, { withFileTypes: true });
    for (const dirent of directories) {
        const fullPath = join(dir, dirent.name);
        if (dirent.isDirectory()) {
            optimizeImages(fullPath);
        } else if (dirent.isFile() && EXT_ARRAY.has(extname(dirent.name))) {
            if (dirent.name.endsWith(".webp.webp") || dirent.name.endsWith(".avif.avif")) {
                console.log("Eliminando", join(dir, dirent.name));
                rmSync(join(dir, dirent.name));
            } else if (
                dirent.name.includes("favicon")
                || (dirent.name.startsWith("logo") && dirent.name.endsWith("webp"))
            ) {
                console.log("Omitiendo", dirent.name);
            } else {
                const fileName = basename(dirent.name, ".png");
                const outputAvif = join(
                    dir,
                    fileName.endsWith(".avif") ? fileName : `${fileName}.avif`
                );
                files.push([fullPath, outputAvif]);
            }
        }
    }

    for (const [fullPath, outputAvif] of files) {
        exec(`avifenc ${fullPath} -o ${outputAvif}`, (error, _, stderr) => {
            if (error) {
                console.error(`Error optimizando ${fullPath}:`, stderr);
                return;
            }
            console.log(`Optimizado ${fullPath} -> ${outputAvif}`);
            exec(
                `${process.platform === "win32" ? "powershell Remove-Item" : "rm"} ${fullPath}`,
                (error, _, stderr) => {
                    if (error) {
                        console.error(`Error borrando ${fullPath}:`, stderr);
                        return;
                    }
                    console.log(`Borrado ${fullPath}`);
                }
            );
        });
    }
}

optimizeImages("apps/profe/static");
optimizeImages("apps/teka/static");

for (const v of ["profe", "teka"]) {
    const glob = new Bun.Glob(`apps/${v}/src/routes/apps/**/**.svg`).scanSync();
    for (const s of glob) {
        console.log(`Optimizando SVG ${s}`);
        writeFileSync(
            s,
            optimize(readFileSync(s, { encoding: "utf8" }), {
                plugins: [
                    {
                        name: "preset-default",
                        params: {
                            overrides: {
                                removeComments: false,
                            },
                        },
                    },
                ],
            })
                .data.replace("-->", "\n-->\n")
                .replace("<!--", "<!--\n")
        );
    }
}

console.log(Bun.color("lightgreen", "ansi"), "¡OK! Optimización de imágenes", "\u{1B}[0m");
