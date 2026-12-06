<script lang="ts">
    import { isValidIP } from "@zhc.js/string-utils";
    import { onMount } from "svelte";
    import Button from "@zpw/ui/Button.svelte";
    import Input from "@zpw/ui/Input.svelte";
    import Table from "@zpw/ui/Table.svelte";

    let ipAddress = $state("");
    let value:
        | null
        | {
              target: number;
              ipAddress: string;
              mask: string;
              cidr: string;
              networkAddress: string;
              broadcastAddress: string;
              usable: [string, string];
              usableHosts: [number, string];
          }[] = $state(null);
    let ranges: string[] = $state([""]);

    onMount(() => {
        if (!location.search) return;

        const parameters = new URLSearchParams(location.search);
        const indexRanges = parameters.get("ranges") ?? "";
        if (indexRanges !== "") {
            ranges = [];
            for (const v of indexRanges.split(",")) ranges = [...ranges, v];
        }
        const ip = parameters.get("ip") ?? "";
        ipAddress = decodeURIComponent(ip);

        if (ip !== "" && ranges.length > 0) calculateVLSM();
    });

    function handleInputChange(index: number, value: string) {
        if (!ranges[index]) return;
        ranges[index] = value;
        ranges = [...ranges];
    }

    function addRange() {
        ranges = [...ranges, ""];
        prepare();
    }

    function deleteRange(index: number) {
        if (!ranges[index] && ranges[index] !== "") return;
        ranges.splice(index, 1);
        ranges = [...ranges];
        prepare();
    }

    function nextIpFromBroadcast(broadcast: string[]): string {
        const ip = broadcast.map(Number);
        for (let index = 3; index >= 0; index--) {
            ip[index]++;
            if (ip[index] <= 255) break;
            ip[index] = 0;
        }
        return ip.join(".");
    }

    function prepare() {
        if (!ipAddress || !ranges[0]) throw "Faltan una IP y al menos un rango válidos.";
        if (!isValidIP(ipAddress)) throw "La IP no está bien escrita o no es válida.";
        history.replaceState(
            null,
            "",
            `?ip=${encodeURIComponent(ipAddress)}&ranges=${ranges.join(",")}`
        );
        return true;
    }

    function calculateVLSM() {
        try {
            prepare();

            let originalIpAddress = ipAddress;
            value = [];

            for (const [index, range] of ranges
                .map((r) => Number(r) + 2)
                .sort((a, b) => b - a)
                .entries()) {
                if (Number.isNaN(range) || range < 2) throw `El rango ${index} es inválido.`;

                let pow = 0;
                while (Math.pow(2, pow) < range) pow++;

                const newCidr = 32 - pow;
                const maskBin = "1".repeat(newCidr) + "0".repeat(32 - newCidr);
                const maskArray = [];
                for (let index_ = 0; index_ < 32; index_ += 8) {
                    maskArray.push(maskBin.slice(index_, index_ + 8));
                }
                const mask = maskArray.map((n) => Number("0b" + n).toString(10));

                const binIp = ipAddress
                    .split(".")
                    .map((n) => Number(n).toString(2).padStart(8, "0"));

                const networkBits = binIp.join("").slice(0, newCidr) + "0".repeat(32 - newCidr);
                const networkAddress: string[] = [];
                for (let index = 0; index < 32; index += 8) {
                    networkAddress.push(
                        Number("0b" + networkBits.slice(index, index + 8)).toString(10)
                    );
                }
                const broadcastBits = binIp.join("").slice(0, newCidr) + "1".repeat(32 - newCidr);
                const broadcastAddress: string[] = [];
                for (let index = 0; index < 32; index += 8) {
                    broadcastAddress.push(
                        Number("0b" + broadcastBits.slice(index, index + 8)).toString(10)
                    );
                }

                value.push({
                    target: range - 2,
                    ipAddress: networkAddress.join("."),
                    cidr: newCidr.toString(),
                    networkAddress: networkAddress.join("."),
                    broadcastAddress: broadcastAddress.join("."),
                    usableHosts: [Math.pow(2, 32 - newCidr) - 2, `2^${32 - newCidr}`],
                    usable: [
                        `${networkAddress.slice(0, 3).join(".")}.${Number(networkAddress[3]) + 1}`,
                        `${broadcastAddress.slice(0, 3).join(".")}.${Number(broadcastAddress[3]) - 1}`,
                    ],
                    mask: mask.join("."),
                });

                ipAddress = nextIpFromBroadcast(broadcastAddress);
            }

            ipAddress = originalIpAddress;
        } catch (error) {
            alert(error);
        }
    }

    function share() {
        navigator.clipboard.writeText(
            `https://profe.zhc.es/apps/calcular-vlsm?ip=${encodeURIComponent(ipAddress)}&ranges=${ranges.join(",")}`
        );
    }
</script>

<svelte:head>
    <title>Calculadora de VLSM</title>
    <meta
        name="description"
        content="Calcula por tí todas las divisiones VLSM a partir de una dirección IP y diferentes cantidades de dispositivos por división."
    />
</svelte:head>

<h1>Calculadora de VLSM</h1>
<br />
<p>
    Escribe una IP e introduce cuántos dispositivos deberían caber en cada rango, y dale a calcular.
    Usará VLSM para dividir la red por tí. No introduzcas el CIDR en la IP que proveas.<br /><br />
</p>
<Input
    type="text"
    id="ip"
    bind:value={ipAddress}
    oninput={(e) => (ipAddress = e.currentTarget.value)}
    onkeydown={(e) => {
        if (e.key !== "Enter") return;
        document.querySelector("#rng-inp-0")?.focus();
    }}
    title="Introduce una IPv4, como 192.168.0.1"
    required
    tail="w-full!"
/>
<br />
{#each ranges as range, index (index)}
    <div class="mb-3 flex w-full flex-row items-center gap-3">
        <code class="font-mono!">#{index}</code>

        <Input
            id={`rng-inp-${index}`}
            type="number"
            bind:value={ranges[index]}
            oninput={(e) => {
                handleInputChange(index, e.currentTarget.value);
            }}
            onkeydown={(e) => {
                if (e.key !== "Enter") return;
                if (e.shiftKey) calculateVLSM();
                else {
                    if (index + 1 == ranges.length) addRange();
                    setTimeout(() => {
                        document.getElementById(`rng-inp-${index + 1}`)?.focus();
                    }, 100);
                }
            }}
            title="Introduce un número de dispositivos para este rango"
            required
            tail="w-full! flex-1 md:flex-6"
        />

        <Button
            title="Eliminar este rango."
            tail="flex-1!"
            onclick={() => {
                deleteRange(index);
            }}>Eliminar</Button
        >
    </div>
{/each}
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
    <Button onclick={addRange} title="Agregar un nuevo rango a la lista."
        ><b>+</b> Agregar Rango</Button
    >
    <Button onclick={calculateVLSM} title="Calcular el VLSM."><b>&starf;</b> Calcular VLSM</Button>
    <Button
        onclick={share}
        popovertarget="share-popover"
        title="Generar un enlace para compartir el resultado."
        ><b>&nearr;</b> Compartir
    </Button>
</div>
<div id="share-popover" class="absolute mx-auto mt-[80vh] border-2 border-(--fff25) p-4" popover>
    ¡Enlace copiado al portapapeles!
</div>

{#if value !== null}
    <br />
    {#each value as range, index (index)}
        <h2 class="font-mono!">
            Rango {index}
            <span class="text-lg opacity-70">{range.target} dispositivos</span>
        </h2>
        <br />
        <Table
            keys={["Propiedad", "Valor"]}
            data={[
                ["Dirección de red", range.networkAddress],
                ["Dirección de broadcast", range.broadcastAddress],
                ["Máscara de red", range.mask],
                ["Rango utilizable", `${range.usable[0]} — ${range.usable[1]}`],
                ["Número de hosts útiles", `${range.usableHosts[0]} (${range.usableHosts[1]} - 2)`],
                [
                    "Número de hosts en total",
                    `${range.usableHosts[0] + 2} (${range.usableHosts[1]})`,
                ],
            ]}
        />
        <br />
    {/each}
{/if}
