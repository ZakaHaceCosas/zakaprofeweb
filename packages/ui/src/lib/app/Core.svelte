<script lang="ts">
    import type {
        InputParameters,
        OutputParameters,
        Parameter,
        ParameterForField,
        ParameterGroupConfig,
        ParameterValueObject,
    } from "../utils";
    import Button from "../Button.svelte";
    import { onMount, type Snippet } from "svelte";
    import FieldRenderer from "./FieldRenderer.svelte";
    import { toKebabCase, splitCamelOrPascalCase } from "@zhc.js/string-utils";
    import { tick } from "svelte";

    let isLoading = $state(true);

    let {
        values = $bindable({}),
        params: _parameters,
        method,
        labels,
        applet,
        channel,
        result,
        replaceState,
    }: {
        values: ParameterValueObject;
        applet: string;
        params: InputParameters;
        method: (parameters: ParameterValueObject) => void;
        labels: {
            title: string;
            desc: string[];
            calc: string;
            calcLite: string;
        };
        channel: "profe" | "teka";
        result: Snippet;
        /**
        importa esto de `$app/navigation` y pásaselo a `Core`, le hace falta para aplicar URLParams sin que SvelteKit le pegue
        */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        replaceState: (url: string, state: any) => void;
    } = $props();

    const parameterCallback = (v: Parameter): ParameterForField | null => {
        const finalParameter = { ...v, id: toKebabCase(splitCamelOrPascalCase(v.key).join(" ")) };
        if (!v.depends) return finalParameter;
        const dependencies = v.depends.map((d) => {
            if (d.type == "is-truthy" || d.type == "is-falsy") {
                return !!values[d.dependency];
            }
            if (d.type == "is") {
                return values[d.dependency] == d.value;
            }
            if (d.type == "is-not") {
                return values[d.dependency] != d.value;
            }
        });
        return dependencies.every(Boolean) ? finalParameter : null;
    };
    const parameters = $derived(
        _parameters
            .map((v: Parameter | [ParameterGroupConfig, Parameter, ...Parameter[]]) => {
                if (Array.isArray(v)) {
                    const _fields = v.slice(1) as Parameter[];
                    return {
                        config: v[0],
                        fields: _fields.map(parameterCallback).filter((p) => p != undefined),
                    };
                }
                return parameterCallback(v);
            })
            .filter((p) => p != undefined && (!("fields" in p) || p.fields.length > 0))
    ) as OutputParameters;

    onMount(async () => {
        if (!location.search) {
            isLoading = false;
            return;
        }

        const URLParameters = new URLSearchParams(location.search);
        const flatParameters = _parameters.flat().filter((v) => !("direction" in v)) as Parameter[];
        const updates: ParameterValueObject = {};
        flatParameters.forEach((p: Parameter) => {
            const value = URLParameters.get(p.key);
            if (!value || value.trim() === "") return;
            updates[p.key] = p.list || p.type == "check" ? JSON.parse(atob(value)) : value;
        });
        values = { ...values, ...updates };

        if (
            (_parameters.flat().filter((v) => !("direction" in v)) as Parameter[])
                .filter((v: Parameter) => v.req)
                .every((v: Parameter) => values[v.key] !== undefined)
        ) {
            await calculate();
        }

        isLoading = false;
    });

    export async function calculate(willThrow = true): Promise<void> {
        try {
            method(values);
            // esto está pq el `.depends` de los params jode un poco la gestión de estado
            // no sé explicarlo muy bien pero en resumen hay una especie de race-condition entre
            // - cargar default state del usuario de `<Core />` (actualiza el estado)
            // - cargar de la URL (actualiza el estado)
            // - leer condiciones para las dependencias (depende del estado)
            // - leer valores para la nueva URL (depende del estado)
            // todo pasa a la vez, por eso esta cosa que nos fuerza a usar async
            // también es por este problema que uso un objeto de updates en vez de mutar
            // `values` directamente, hacer eso (en un bucle, como hacía antes) son
            // VARIAS mutaciones y eso lo hace mucho peor, mejor aplicar de una vez
            // y ya.
            await tick();
            replaceState(genURL(false), {});
        } catch (error) {
            if (throws) alert(error);
        }
    }

    let sharePopover = $state<undefined | 0 | string>(undefined);

    function genURL(isAbsolute = true): string {
        return `${isAbsolute ? `https://${channel}.zhc.es/apps/` : ""}${applet}?${Object.entries(values)
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            .filter(([_, v]) => v !== undefined && v !== "")
            .map(
                ([k, v]) =>
                    `${k}=${encodeURIComponent(typeof v === "string" ? v : btoa(JSON.stringify(v)))}`
            )
            .join("&")}`;
    }

    async function share(): Promise<void> {
        const url = genURL();
        try {
            await navigator.clipboard.writeText(url);
            sharePopover = 0;
            setTimeout(() => {
                sharePopover = undefined;
            }, 5000);
        } catch (error) {
            console.log(error);
            sharePopover = url;
            setTimeout(() => {
                sharePopover = undefined;
            }, 15_000);
        }
    }
</script>

<svelte:head>
    <title>{labels.title}</title>
    <meta name="title" content={labels.title} />
    <meta name="description" content={labels.desc[0]} />
</svelte:head>

{#if isLoading}
    <h1>Cargando applet «{labels.title}»</h1>
{:else}
    <h1>{labels.title}</h1>
    <br />
    <p>
        {#each labels.desc as d, index (index)}{d}<br /><br />{/each}
    </p>
    {#each parameters as parameter, index (index)}
        {#if "fields" in parameter}
            <div
                class="flex w-full {parameter.config.direction == 'hor'
                    ? 'flex-row'
                    : 'flex-col'} gap-2"
            >
                <p class="flex-1"><b>{parameter.config.label}</b></p>

                {#each parameter.fields as p, index (index)}
                    <FieldRenderer
                        parameterList={parameter.fields}
                        parameter={p}
                        config={parameter.config}
                        {values}
                        {index}
                        {calculate}
                    />
                {/each}
            </div>
            <br />
        {:else}
            <FieldRenderer {parameter} {values} {calculate} />
            <br />
        {/if}
    {/each}
    <div style="display: flex; flex-direction: row; gap: 10px; width: 100%;">
        <Button
            onclick={async () => {
                await calculate();
            }}
            title={labels.calcLite}><b>&starf;</b> {labels.calc}</Button
        >
        <Button
            onclick={async () => {
                await share();
            }}
            title="Generar un enlace para compartir el resultado."
        >
            <b>&nearr;</b> Compartir
        </Button>
    </div>
    <br />
    {@render result()}
    {#if sharePopover != undefined}
        <div class="absolute right-8 border-2 border-(--fff25) bg-(--blk) p-4">
            {#if sharePopover == 0}¡Enlace copiado al portapapeles!{:else}Enlace generado, aunque tu
                navegador no nos deja copiarlo a tu portapapeles por alguna razón. Copia el enlace
                tú mismo:<br />{sharePopover}.{/if}
        </div>
    {/if}
{/if}
