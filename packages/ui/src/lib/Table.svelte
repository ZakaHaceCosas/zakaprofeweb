<script lang="ts">
    const {
        data,
        keys,
    }: {
        data: (string | number)[][];
        keys: string[];
    } = $props();
</script>

<table class="w-full table-fixed">
    <thead>
        <tr class="w-full border-2 border-(--fff25)">
            {#each keys as key, index (index)}
                <th class="bg-(--blk) p-4 text-left font-semibold">{key}</th>
            {/each}
        </tr>
    </thead>
    <tbody>
        {#each data as value, index (index)}
            <tr class="border-2 border-(--fff25)">
                {#each value as value_, index_ (index_)}
                    {#if index_ == 0}<td class="w-1/2 p-4 text-left">{value_}</td>{:else}
                        <td class="w-1/2 p-4 text-left font-mono! text-(--accent)"
                            >{typeof value_ === "number" && !Number.isInteger(value_)
                                ? value_.toFixed(2)
                                : value_}</td
                        >{/if}
                {/each}
            </tr>{/each}
    </tbody>
</table>
