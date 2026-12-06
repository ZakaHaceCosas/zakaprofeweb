<script lang="ts">
    import { evaluate } from "mathjs";
    import Core from "@zpw/ui/app/Core.svelte";
    import type { ParameterValueObject } from "@zpw/ui/utils.ts";
    import { validateAgainst } from "@zhc.js/string-utils";
    import { replaceState } from "$app/navigation";

    let result = $state<string | null>(null);
    let values = $state<{
        expr: string;
        nVal: string;
        iVal: string;
        op: string;
    }>({
        expr: "",
        nVal: "",
        iVal: "",
        op: "",
    });

    function method(parameters: ParameterValueObject) {
        const { op, nVal, iVal, expr } = parameters;
        if (!op) throw "No se especificó un tipo de operador (sumatorio o productorio).";
        if (!validateAgainst(op, ["∑", "∏"]))
            throw "El operador especificado no es válido. Posiblemente un error de la página.";
        if (!iVal) throw "No se dió un valor de «i».";
        if (!nVal) throw "No se dió un valor de «n».";
        if (!expr || typeof expr != "string") throw "No se dió una expresión válida.";
        const expression = (v: number) => evaluate(expr.replace("i", v.toString()));
        const n = Number(nVal);
        const index = Number(iVal);
        let accumulator = op == "∑" ? 0 : 1;
        for (let index2 = index; index2 <= n; index2++) {
            if (op == "∑") accumulator += expression(index2);
            else accumulator *= expression(index2);
        }
        result = accumulator.toString();
    }
</script>

<Core
    channel="profe"
    bind:values
    {replaceState}
    {method}
    params={[
        [
            {
                direction: "hor",
            },
            {
                key: "op",
                type: "select",
                title: "Elige un acumulador…",
                onchange: "calc-no-throw",
                options: [
                    { value: "∑", label: "Sumatorio (∑)" },
                    { value: "∏", label: "Productorio (∏)" },
                ],
            },
            {
                key: "nVal",
                type: "text",
                title: "Parámetro de arriba (n)",
                req: true,
                tail: "w-full! flex-1 sm:flex-3",
            },
            {
                key: "iVal",
                type: "text",
                title: "Parámetro de abajo (i)",
                req: true,
                tail: "w-full! flex-1 sm:flex-3",
            },
            {
                key: "expr",
                type: "text",
                title: "Expresión, o f(i)",
                req: true,
                tail: "w-full! flex-1 sm:flex-3",
            },
        ],
    ]}
    applet="acumuladores"
    labels={{
        title: "Calculadora de acumulación",
        desc: [
            "Una calculadora que trabaja con operadores de acumulación matemática (sumatorio y productorio).",
        ],
        calc: `Calcular ${values.op == "∑" ? "sumatorio" : "productorio"}`,
        calcLite: "Calcula el operador deseado y muestra el resultado.",
    }}
>
    {#snippet result()}
        {#if res != undefined}
            <div
                class="mx-auto flex flex-row items-center justify-center gap-4 font-serif text-5xl text-(--accent)"
            >
                <div class="flex flex-col items-center justify-center">
                    <p class="text-xl">{values.nVal}</p>
                    <p>{values.op}</p>
                    <p class="text-xl">{values.iVal}</p>
                </div>
                <p class="text-left"><i>{values.expr}</i>=<b>{res}</b></p>
                <div></div>
            </div>
        {/if}
    {/snippet}
</Core>
