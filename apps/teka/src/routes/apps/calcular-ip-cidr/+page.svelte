<script lang="ts">
    import Core from "@zpw/ui/app/Core.svelte";
    import type { ParameterValueObject } from "@zpw/ui/utils.ts";
    import { countOccurrences, isValidIP, validateAgainst } from "@zhc.js/string-utils";
    import Table from "@zpw/ui/Table.svelte";
    import { isBetween } from "@zhc.js/number-utils";
    import { replaceState } from "$app/navigation";

    let res = $state<{
        binIp: string;
        mask: string;
        wildcard: string;
        critical: [string, number, number, number, string] | null;
        netBits: number;
        hostBits: number;
        networkAddress: string;
        gatewayAddress: string;
        broadcastAddress: string;
        usable: [string, string];
        usableHosts: [number, string];
    } | null>(null);
    let values = $state<{
        ip: string;
    }>({
        ip: "",
    });

    function method(parameters: ParameterValueObject) {
        const { ip: ipAddress } = parameters;
        if (!ipAddress || typeof ipAddress != "string") throw "La IP no es válida.";
        const [ip, _cidr] = ipAddress.split("/", 2);

        if (!ip || !_cidr || !isValidIP(ip))
            throw "La IP con CIDR no está bien escrita o no es válida.";
        const cidr = Number(_cidr);
        if (Number.isNaN(cidr))
            throw "El CIDR no parece un número (se te habrá colado alguna letra o algo que sobra).";
        if (!isBetween(cidr, 0, 32)) throw "El CIDR debería estar entre 0 y 32.";

        const maskBin = "1".repeat(cidr) + "0".repeat(32 - cidr);
        const maskArray = [];
        for (let index = 0; index < 32; index += 8) {
            maskArray.push(maskBin.slice(index, index + 8));
        }
        const mask = maskArray.map((n) => Number("0b" + n).toString(10));
        const wildcard = [255, 255, 255, 255].map((n, index) => n - Number(mask[index]));
        const criticalIndex = mask.findIndex((n) => !validateAgainst(n, ["255", "0"]));
        const critical: [string, number, number, number, string] | null =
            criticalIndex === -1
                ? null
                : [
                      mask[criticalIndex],
                      criticalIndex + 1,
                      countOccurrences(Number(mask[criticalIndex]).toString(2), "1"),
                      wildcard[criticalIndex],
                      Number(mask[criticalIndex]).toString(2),
                  ];

        const binIp = ip.split(".").map((n) => Number(n).toString(2).padStart(8, "0"));
        const networkAddressBits = binIp.join("").slice(0, cidr) + "0".repeat(32 - cidr);
        const networkAddress = [];
        for (let index = 0; index < 32; index += 8) {
            networkAddress.push(
                Number("0b" + networkAddressBits.slice(index, index + 8)).toString(10)
            );
        }
        const broadcastAddressBits = binIp.join("").slice(0, cidr) + "1".repeat(32 - cidr);
        const broadcastAddress: string[] = [];
        for (let index = 0; index < 32; index += 8) {
            broadcastAddress.push(
                Number("0b" + broadcastAddressBits.slice(index, index + 8)).toString(10)
            );
        }

        const usableMax: string[] = [...broadcastAddress];
        usableMax[3] = (Number(usableMax[3]) - 1).toString(10);
        const usableMin: string[] = [...networkAddress];
        usableMin[3] = (Number(usableMin[3]) + 1).toString(10);

        const usableHosts = Math.pow(2, 32 - cidr) - 2;

        res = {
            binIp: binIp.join(" - "),
            mask: mask.join("."),
            wildcard: wildcard.join("."),
            critical,
            netBits: cidr,
            hostBits: 32 - cidr,
            networkAddress: networkAddress.join("."),
            broadcastAddress: broadcastAddress.join("."),
            usable: [usableMin.join("."), usableMax.join(".")],
            gatewayAddress: usableMin.join("."),
            usableHosts: [usableHosts, `2^${32 - cidr}`],
        };
    }
</script>

<Core
    {replaceState}
    channel="teka"
    bind:values
    {method}
    params={[
        {
            key: "ip",
            type: "text",
            title: "Introduce una IP con el CIDR, como 192.168.0.1/28",
            onchange: "calc-no-throw",
        },
    ]}
    applet="calcular-ip-cidr"
    labels={{
        title: "Calculadora de acumulación",
        desc: [
            "Una calculadora que recibe una IP con máscara CIDR y te da todo lo que podrías querer saber de esa IP (máscara, dirección de red, dirección de host, etc…) en un santiamén.",
        ],
        calc: `Calcular IP`,
        calcLite: "Calcula todo lo relativo a la IP.",
    }}
>
    {#snippet result()}
        {#if res != undefined}
            <Table
                keys={["Propiedad", "Valor"]}
                data={[
                    ["Dirección de red", res.networkAddress],
                    ["Dirección de broadcast", res.broadcastAddress],
                    ["Dirección de gateway", res.gatewayAddress],
                    ["IP en formato binario", res.binIp],
                    ["Máscara de red", res.mask],
                    ["Wildcard", res.wildcard],
                    ["Rango utilizable", `${res.usable[0]} — ${res.usable[1]}`],
                    ["Número de hosts útiles", `${res.usableHosts[0]} (${res.usableHosts[1]} - 2)`],
                    [
                        "Número de hosts en total",
                        `${res.usableHosts[0] + 2} (${res.usableHosts[1]})`,
                    ],
                    [
                        "Octeto crítico",
                        res.critical
                            ? `${res.critical[0]} (posición ${res.critical[1]} en la IP, ${res.critical[2]} bits críticos [${res.critical[4]}] y núm. base ${res.critical[3]})`
                            : "No hay",
                    ],
                    ["Bits de red", res.netBits],
                    ["Bits de host", res.hostBits],
                ]}
            />
        {/if}
    {/snippet}
</Core>
