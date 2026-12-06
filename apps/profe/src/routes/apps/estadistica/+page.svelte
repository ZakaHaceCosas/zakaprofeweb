<script lang="ts">
    import Chart from "chart.js/auto";
    import { average, isEven, sumArray } from "@zhc.js/number-utils";
    import { validate } from "@zhc.js/string-utils";
    import { IsParameterATuple, type ParameterValueObject } from "@zpw/ui/utils.ts";
    import Core from "@zpw/ui/app/Core.svelte";
    import Table from "@zpw/ui/Table.svelte";
    import { num } from "@zpw/ui/utils.ts";
    import { replaceState } from "$app/navigation";

    interface EntradaTablaFrecuencias {
        xi: number;
        fi: number;
        Fi: number;
        hi: number;
        Hi: number;
        per: number;
        perAc: number;
        xiFi: number;
        xi2Fi: number;
    }

    interface EstudioUnidimensional {
        N: number;
        moda: number;
        median: number;
        rango: number;
        avg: number;
        dm: number;
        varianza: number;
        dt: number;
        cv: number;
    }

    interface EstudioCompleto {
        tabla: EntradaTablaFrecuencias[];
        estudio: EstudioUnidimensional;
    }

    let res = $state<
        | { level: "uni"; x: EstudioCompleto }
        | { level: "bi"; x: EstudioCompleto; y: EstudioCompleto }
        | null
    >(null);
    let values = $state<{
        level: "uni" | "bi";
        data: [string, string][];
        dataBi: [string, string][];
    }>({
        level: "uni",
        data: [["", ""]],
        dataBi: [["", ""]],
    });

    function estudiarVariableUnidimensional(datos: [number, number][]): EstudioCompleto {
        const tabla: EntradaTablaFrecuencias[] = [];
        const fi = datos.map((v) => v[1]);
        const N = sumArray(fi);
        const sumXiFi = datos.reduce((accumulator, [x, f]) => accumulator + x * f, 0);
        const avg = sumXiFi / N;
        let accumulatorFi = 0;
        let accumulatorHi = 0;
        let accumulatorPer = 0;
        for (const dato of datos) {
            accumulatorFi += dato[1];
            accumulatorHi += dato[1] / N;
            accumulatorPer += (dato[1] / N) * 100;
            const hi = dato[1] / N;
            const per = (dato[1] / N) * 100;
            tabla.push({
                xi: dato[0],
                fi: dato[1],
                Fi: accumulatorFi,
                hi,
                Hi: accumulatorHi,
                per,
                perAc: accumulatorPer,
                xiFi: dato[0] * dato[1],
                xi2Fi: Math.pow(dato[0], 2) * dato[1],
            });
        }

        const { sumDM, sumVar } = datos.reduce(
            (accumulator, [x, f]) => ({
                sumDM: accumulator.sumDM + Math.abs(x - avg) * f,
                sumVar: accumulator.sumVar + Math.pow(x - avg, 2) * f,
            }),
            { sumDM: 0, sumVar: 0 }
        );
        const moda = [...datos].sort((a, b) => b[1] - a[1])[0][0];
        const median = (() => {
            if (isEven(N)) {
                const n = N / 2;
                const index = tabla.findIndex((v) => v.Fi >= n);
                return tabla[index].Fi === n
                    ? average([tabla[index].xi, tabla[index + 1].xi])
                    : tabla[index].xi;
            }
            return tabla.find((v) => v.Fi >= (N + 1) / 2)!.xi;
        })();
        const rango = tabla.at(-1)!.xi - tabla.at(0)!.xi;
        const dm = sumDM / N;
        const varianza = sumVar / N;
        const dt = Math.sqrt(varianza);
        const cv = dt / avg;

        return { estudio: { N, avg, moda, median, rango, dm, varianza, dt, cv }, tabla };
    }

    function method(parameters: ParameterValueObject) {
        const { level, data, dataBi } = parameters;
        if (!IsParameterATuple(data) || !IsParameterATuple(dataBi))
            throw "Error interno (asignación ilegal), reporta esto por favor.";
        const datos: [number, number][] = data.map((v) => [num(v[0]), num(v[1])]);
        if (level == "uni") {
            res = { level: "uni", x: estudiarVariableUnidimensional(datos) };
            return;
        }
        if (data.length != dataBi.length)
            throw "¿Por qué no diste la misma cantidad de datos para cada tabla marginal? Hazlo.";
        if (
            data.some((v) => !validate(v[0]) || !validate(v[1]))
            || dataBi.some((v) => !validate(v[0]) || !validate(v[1]))
        )
            throw "Hay datos vacíos en alguna de las tablas marginales. No hagas eso.";
        const datosBi: [number, number][] = dataBi.map((v) => [num(v[0]), num(v[1])]);
        res = {
            level: "bi",
            x: estudiarVariableUnidimensional(datos),
            y: estudiarVariableUnidimensional(datosBi),
        };
    }

    let chart: HTMLCanvasElement | undefined = $state();

    $effect(() => {
        if (!chart || !res) return;
        console.log("chart element:", chart);
        const context = chart.getContext("2d");
        console.log("ctx:", context);

        new Chart(context!, {
            type: "bar",
            options: {
                font: {
                    family: "Roboto",
                },
            },
            data: {
                labels: res.x.tabla.map((row) => `xi ${row.xi}`),
                datasets: [
                    {
                        label: "Valor de fi",
                        data: res.x.tabla.map((row) => row.fi),
                    },
                ],
            },
        });
    });
</script>

<Core
    {replaceState}
    channel="profe"
    bind:values
    {method}
    params={[
        {
            key: "level",
            type: "select",
            title: "Elige un tipo de estudio...",
            options: [
                { value: "uni", label: "Unidimensional" },
                { value: "bi", label: "Bidimensional" },
            ],
        },
        {
            key: "data",
            type: "number",
            title: "Añade los datos unidimensionales (xi y fi) aquí",
            list: {
                pairs: true,
                title: ["xi", "fi"],
            },
        },
        {
            key: "dataBi",
            type: "number",
            title: "Añade los datos bidimensionales (xi y fi de Y) aquí",
            list: {
                pairs: true,
                title: ["xi", "fi"],
            },
            depends: [
                {
                    type: "is",
                    dependency: "level",
                    value: "bi",
                },
            ],
        },
    ]}
    applet="estadistica"
    labels={{
        title: "Calculadora para estadística",
        desc: [
            "Calculadora completa para estudios estadísticos unidimensionales o bidimensionales.",
            "Una calculadora que, recibiendo datos de un estudio estadístico, genera todas las tablas, parámetros y gráficas que pudieras necesitar.",
            "Aún está en progreso - funciona perfectamente, pero la generación de gráficos solo se usa en estudios unidimensionales y solo genera un gráfico. Iré añadiendo más.",
        ],
        calc: "Analizar",
        calcLite: "Computar los datos proveídos y hacer todo el trabajo.",
    }}
>
    {#snippet result()}
        {#if res != undefined}
            {#if res.level == "uni"}
                <h2>Tabla de frecuencias</h2>
                <br />
                <Table
                    keys={["xi", "fi", "Fi", "hi", "Hi", "%", "% acc", "xi * fi", "xi² * fi"]}
                    data={Object.values(
                        res.x.tabla
                            .map((v) => [
                                v.xi,
                                v.fi,
                                v.Fi,
                                v.hi,
                                v.Hi,
                                v.per,
                                v.perAc,
                                v.xiFi,
                                v.xi2Fi,
                            ])
                            .sort((a, b) => a[0] - b[0])
                    )}
                />
                <br />
                <h2>Parámetros de centralización y de dispersión</h2>
                <br />
                <Table
                    keys={["Parámetro", "Valor calculado"]}
                    data={Object.entries(res.x.estudio).map((v) => [
                        (
                            {
                                avg: "Media aritmética",
                                moda: "Moda (valor de xi)",
                                N: "Total de elementos (N)",
                                dm: "Desviación Media",
                                dt: "Desviación Típica",
                                varianza: "Varianza",
                                rango: "Rango",
                                cv: "Coeficiente de Variación",
                                median: "Mediana",
                            } satisfies Record<keyof EstudioUnidimensional, string>
                        )[v[0] as keyof EstudioUnidimensional],
                        v[1],
                    ])}
                />
                <br />
                <h2>Gráfico de barras</h2>
                <br />
                <canvas bind:this={chart}></canvas>
            {:else}
                <h2>Tablas de frecuencias marginales</h2>
                <br />
                <div class="flex flex-row gap-2">
                    <div>
                        <h3>X</h3>
                        <Table
                            keys={[
                                "xi",
                                "fi",
                                "Fi",
                                "hi",
                                "Hi",
                                "%",
                                "% acc",
                                "xi * fi",
                                "xi² * fi",
                            ]}
                            data={Object.values(
                                res.x.tabla
                                    .map((v) => [
                                        v.xi,
                                        v.fi,
                                        v.Fi,
                                        v.hi,
                                        v.Hi,
                                        v.per,
                                        v.perAc,
                                        v.xiFi,
                                        v.xi2Fi,
                                    ])
                                    .sort((a, b) => a[0] - b[0])
                            )}
                        />
                    </div>
                    <div>
                        <h3>Y</h3>
                        <Table
                            keys={[
                                "xi",
                                "fi",
                                "Fi",
                                "hi",
                                "Hi",
                                "%",
                                "% acc",
                                "xi * fi",
                                "xi² * fi",
                            ]}
                            data={Object.values(
                                res.y.tabla
                                    .map((v) => [
                                        v.xi,
                                        v.fi,
                                        v.Fi,
                                        v.hi,
                                        v.Hi,
                                        v.per,
                                        v.perAc,
                                        v.xiFi,
                                        v.xi2Fi,
                                    ])
                                    .sort((a, b) => a[0] - b[0])
                            )}
                        />
                    </div>
                </div>
                <br />
                <h2>Parámetros de centralización y de dispersión individuales</h2>
                <br />
                <div class="flex flex-row gap-2">
                    <div>
                        <h3>X</h3>
                        <Table
                            keys={["Parámetro", "Valor calculado"]}
                            data={Object.entries(res.x.estudio).map((v) => [
                                (
                                    {
                                        avg: "Media aritmética",
                                        moda: "Moda (valor de xi)",
                                        N: "Total de elementos (N)",
                                        dm: "Desviación Media",
                                        dt: "Desviación Típica",
                                        varianza: "Varianza",
                                        rango: "Rango",
                                        cv: "Coeficiente de Variación",
                                        median: "Mediana",
                                    } satisfies Record<keyof EstudioUnidimensional, string>
                                )[v[0] as keyof EstudioUnidimensional],
                                v[1],
                            ])}
                        />
                    </div>
                    <div>
                        <h3>Y</h3>
                        <Table
                            keys={["Parámetro", "Valor calculado"]}
                            data={Object.entries(res.y.estudio).map((v) => [
                                (
                                    {
                                        avg: "Media aritmética",
                                        moda: "Moda (valor de xi)",
                                        N: "Total de elementos (N)",
                                        dm: "Desviación Media",
                                        dt: "Desviación Típica",
                                        varianza: "Varianza",
                                        rango: "Rango",
                                        cv: "Coeficiente de Variación",
                                        median: "Mediana",
                                    } satisfies Record<keyof EstudioUnidimensional, string>
                                )[v[0] as keyof EstudioUnidimensional],
                                v[1],
                            ])}
                        />
                    </div>
                </div>
            {/if}
        {/if}
    {/snippet}
</Core>
