<script lang="ts">
    import type { TargetedEvent, TargetedKeyboardEvent } from "@zpw/types/types";
    import type { Snippet } from "svelte";

    let {
        checked = $bindable(),
        onchange,
        onkeydown,
        id,
        children,
        tail,
    }: {
        checked: boolean;
        onchange: (e: TargetedEvent) => void;
        onkeydown: (e: TargetedKeyboardEvent) => void;
        id: string;
        children: Snippet;
        tail?: string;
    } = $props();

    const className = $derived("flex flex-row gap-2 " + tail);
</script>

<div class={className}>
    <input type="checkbox" name={id} {id} bind:checked {onchange} {onkeydown} />
    <label class="whitespace-nowrap" for={id}>{@render children?.()}</label>
</div>
