<script lang="ts">
    import { onMount } from "svelte";
    import Button from "@zpw/ui/Button.svelte";
    import Input from "@zpw/ui/Input.svelte";

    interface Nota {
        nota: string;
        pondering: string;
    }

    let notas: Nota[] = $state([{ nota: "", pondering: "" }]);
    let average: number | null = $state(null);

    onMount(() => {
        if (!location.search) return;

        const parameters = new URLSearchParams(location.search);
        let isModified = false;
        for (const value of parameters.values()) {
            const [nota, ponder] = value.split(",").map((index) => Number.parseFloat(index));

            if (Number.isNaN(nota) || Number.isNaN(ponder)) continue;

            if (!isModified) {
                isModified = true;
                notas = [];
            }
            notas.push({ nota: nota.toString(), pondering: ponder.toString() });
            notas = [...notas];
        }
    });

    function handleInputChange(index: number, field: keyof Nota, value: string) {
        if (!notas[index]) return;
        notas[index][field] = value;
        notas = [...notas];
    }

    function addNota() {
        notas = [...notas, { nota: "", pondering: "" }];
    }

    function deleteNota(index: number) {
        if (!notas[index]) return;
        notas.splice(index, 1);
        notas = [...notas];
    }

    // todas 100 o todas iguales
    const isPonderingOne = $derived(
        (notas.every((n) => Number.parseFloat(n.pondering) === 100)
            || notas.every(
                (n) => Number.parseFloat(n.pondering) === Number.parseFloat(notas[0].pondering)
            ))
            && notas.length > 1
    );

    function calculateAverage() {
        if (notas.every((n) => Number.parseFloat(n.pondering) === 100)) {
            average = notas.reduce((a, n) => a + Number.parseFloat(n.nota), 0) / notas.length;
            return;
        }

        let sumaNotas = 0;
        let sumaPonderaciones = 0;

        for (const n of notas) {
            if (!(
                !Number.isNaN(Number.parseFloat(n.nota))
                && !Number.isNaN(Number.parseFloat(n.pondering))
                && Number.parseFloat(n.pondering) >= 0
            )) {
                continue;
            }

            const weight = Number.parseFloat(n.pondering) / 100;
            sumaNotas += Number.parseFloat(n.nota) * weight;
            sumaPonderaciones += weight;
        }

        // sumar floats es una mierda
        if (Math.abs(sumaPonderaciones - 1) > 0.001) {
            average = null;
            return;
        }

        average = sumaNotas;
    }

    function share() {
        navigator.clipboard.writeText(
            `https://profe.zhc.es/apps/calculadora-notas?${notas.map((v, index) => `${index + 1}=${v.nota},${v.pondering}`).join("&")}`
        );
    }
</script>

<svelte:head>
    <title>Calculadora de notas</title>
    <meta
        name="description"
        content="Una calculadora de notas medias, tanto aritméticas (simples) como ponderadas (con peso)."
    />
</svelte:head>

<h1>Calculadora de notas medias (aritmética y ponderada)</h1>
<br />
<p>
    Dale un valor de entre 0 y 100 a cada ponderación y pon la nota que quieras. Luego dale a
    «Calcular Promedio» y obtendrás tu media.
    <br /><br />
    Por ponerte un ejemplo de cómo se hace: en exámenes, si dos exámenes valían un 40% de la nota final
    y un tercero valía un 20%, pondrías como ponderaciones 40, 40, y 20, y te calculará la media.
    <br /><br />
    Las ponderaciones deberían sumar 100, a menos que pongas «100» a <i>todas</i>, caso en que se
    calcula una media aritmética (es un atajo para asumir que todas las notas valen lo mismo).<br
    /><br />
</p>
{#each notas as nota, index (index)}
    <div class="mb-3 flex w-full flex-col items-center gap-3 md:flex-row">
        <code class="font-mono!">#{index}</code>

        <Input
            type="number"
            bind:value={nota.nota}
            oninput={(e) => {
                handleInputChange(index, "nota", e.currentTarget.value);
            }}
            title="Introduce aquí la nota"
            required
            id={"nota_" + index}
            tail="w-full! flex-1 md:flex-3"
            onkeydown={(e) => {
                if (e.key !== "Enter") return;
                if (e.shiftKey) calculateAverage();
                else {
                    setTimeout(() => {
                        document.getElementById(`ponder_${index}`)?.focus();
                    }, 100);
                }
            }}
        />

        <Input
            tail="w-full flex-1"
            style="background-color: {nota.pondering !== ''
            && (Number.parseFloat(nota.pondering) <= 0 || Number.parseFloat(nota.pondering) > 100)
                ? '#FFc832'
                : ''};"
            type="number"
            id={"ponder_" + index}
            bind:value={nota.pondering}
            oninput={(e) => {
                handleInputChange(index, "pondering", e.currentTarget.value);
            }}
            title="Ponderación (0 - 100)"
            required
            onkeydown={(e) => {
                if (e.key !== "Enter") return;
                if (e.shiftKey) calculateAverage();
                else {
                    if (index + 1 == notas.length) addNota();
                    setTimeout(() => {
                        document.getElementById(`nota_${index + 1}`)?.focus();
                    }, 100);
                }
            }}
        />

        <Button
            title="Eliminar esta nota"
            tail="md:w-inherit! w-auto!"
            onclick={() => {
                deleteNota(index);
            }}>Eliminar</Button
        >
    </div>
{/each}
<br />
<code class="text-sm opacity-50"
    ><kbd class="bg-gray-600 px-1.5 py-1">ENTER</kbd> para pasar a la siguiente entrada (añadirá
    otro rango si hace falta) ·
    <kbd class="bg-gray-600 px-1.5 py-1">SHIFT</kbd>
    +
    <kbd class="bg-gray-600 px-1.5 py-1">ENTER</kbd> para calcular</code
>
<br />
<br />
<div style="display: flex; flex-direction: row; gap: 10px; width: 100%;">
    <Button onclick={addNota} title="Añadir una nota más con la que mediar."
        ><b>+</b> Agregar Nota</Button
    >
    <Button onclick={calculateAverage} title="Calcular la media de las notas que has introducido."
        ><b>&starf;</b> Calcular Promedio</Button
    >
    <Button
        onclick={share}
        popovertarget="share-popover"
        title="Generar un enlace para compartir el resultado."><b>&nearr;</b> Compartir</Button
    >
</div>
<div id="share-popover" class="absolute mx-auto mt-[80vh] border-2 border-(--fff25) p-4" popover>
    ¡Enlace copiado al portapapeles! Incluye todas las notas que tengas escritas aquí.
</div>

{#if isPonderingOne}
    <br />
    <p>Media aritmética. Todas las notas valen por igual.</p>
{/if}

{#if !isPonderingOne && notas.filter((n) => !Number.isNaN(Number.parseFloat(n.pondering))).length > 0 && notas
        .filter((n) => !Number.isNaN(Number.parseFloat(n.pondering)))
        .reduce((a, b) => a + Number.parseFloat(b.pondering), 0) !== 100}
    <br />
    <p>¡Ojo! El valor podría no ser lógico, mira que las ponderaciones sumen 100 (no lo hacen).</p>
{/if}

{#if average !== null}
    <br />
    <h3 id="result" class="flex flex-row items-center gap-2">
        La media sería de
        <span
            style={`font-size: xx-large; font-weight: 700; color: ${average < 5 ? "#ff3232" : "var(--accent)"};`}
        >
            {average.toFixed(2)}
        </span>
    </h3>
    {#if average < 5}
        <p>(nada que no se pueda remontar)</p>
    {/if}
{/if}
