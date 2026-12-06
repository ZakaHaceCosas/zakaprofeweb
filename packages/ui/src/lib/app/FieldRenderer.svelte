<script lang="ts">
    import type { ParameterForField, ParameterGroupConfig, ParameterValueObject } from "../utils";
    import Field from "./Field.svelte";
    import Button from "../Button.svelte";
    import Input from "../Input.svelte";

    const {
        parameter,
        parameterList,
        calculate,
        values,
        config,
        index,
    }: {
        parameterList?: ParameterForField[];
        parameter: ParameterForField;
        calculate: (willThrow: boolean) => Promise<void>;
        values: ParameterValueObject;
        config?: ParameterGroupConfig;
        index?: number;
    } = $props();

    const onchange = $derived(
        parameter.onchange == "none"
            ? () => {}
            : async () => {
                  await calculate(parameter.onchange == "calc");
              }
    );
    const onkeydown = $derived(
        parameterList && index
            ? async (e: KeyboardEvent) => {
                  if (parameter.onenter == "none" || e.key !== "Enter") return;
                  if (e.shiftKey) await calculate(parameter.onchange == "calc");
                  else {
                      document.getElementById(parameterList[index + 1].id)?.focus();
                  }
              }
            : () => {}
    );

    let list: string[] | [string, string][] | null = $derived(
        parameter.list
        ? (parameter.list.pairs
                ? ((values[parameter.key] as [string, string][]) ?? [["", ""]])
                : ((values[parameter.key] as string[]) ?? [""]))
            : null
    );

    $effect(() => {
        if (list !== null) {
            values[parameter.key] = list;
        }
    });

    function handleInputChange(specificIndex: number, value: string, field?: number) {
        if (!list) return;
        const newList = [...list] as [string, string][];
        if (field === undefined) {
            newList[specificIndex] = value;
        } else {
            newList[specificIndex] =
                field === 0
                    ? [value, (list[specificIndex] as [string, string])[1]]
                    : [(list[specificIndex] as [string, string])[0], value];
        }
        list = newList;
    }

    function addField() {
        if (!list) return;
        list = [...list, parameter.list?.pairs ? ["", ""] : ""] as string[];
    }

    function deleteField(index: number) {
        if (!list?.[index]) return;
        list.splice(index, 1);
        list = [...list] as string[];
    }
</script>

{#if !parameter.list}
    <!-- eslint-disable-next-line @typescript-eslint/no-explicit-any -->
    <Field param={parameter as any} {onchange} {onkeydown} {values} />
{:else if parameter.list.pairs}
    <p class="opacity-75"><b>{parameter.title}</b></p>
    <div class="flex w-full gap-2 {config?.direction == 'hor' ? 'flex-row' : 'flex-col'}">
        {#each list as li, index (index)}
            <div class="mb-3 flex w-full flex-col items-center gap-3 md:flex-row">
                <code class="font-mono!">#{index}</code>

                <Input
                    type="text"
                    value={li[0]}
                    oninput={(e) => {
                        handleInputChange(index, e.currentTarget.value, 0);
                    }}
                    title={parameter.list.title[0]}
                    required
                    id={`${parameter.id}_i${index}_v0`}
                    tail="w-full! flex-1 md:flex-3"
                    onkeydown={async (e) => {
                        if (e.key !== "Enter") return;
                        if (e.shiftKey) await calculate(parameter.onchange == "calc");
                        else {
                            setTimeout(() => {
                                document.getElementById(`${parameter.id}_i${index.toString()}_v1`)?.focus();
                            }, 100);
                        }
                    }}
                />
                <Input
                    tail="w-full flex-1"
                    type="text"
                    value={li[1]}
                    id={`${parameter.id}_i${index}_v1`}
                    oninput={(e) => {
                        handleInputChange(index, e.currentTarget.value, 1);
                    }}
                    title={parameter.list.title[1]}
                    required
                    onkeydown={async (e) => {
                        if (e.key !== "Enter") return;
                        if (e.shiftKey) await calculate(parameter.onchange == "calc");
                        else {
                            if (index + 1 == list!.length) addField();
                            setTimeout(() => {
                                document.getElementById(`${parameter.id}_i${index + 1}_v0`)?.focus();
                            }, 100);
                        }
                    }}
                />

                <Button
                    title="Eliminar pareja de datos {index + 1}"
                    tail="md:w-inherit! w-auto!"
                    onclick={() => {
                        deleteField(index);
                    }}><p class="whitespace-nowrap"><code><b>X</b></code> Eliminar</p></Button
                >
                {#if index == 0}
                    <Button
                        title="Añadir pareja de datos"
                        tail="md:w-inherit! w-auto!"
                        onclick={() => {
                            addField();
                        }}><p class="whitespace-nowrap"><code><b>+</b></code> Añadir</p></Button
                    >
                {/if}
            </div>
        {/each}
    </div>
{:else}
    <h1>TODO</h1>
{/if}
