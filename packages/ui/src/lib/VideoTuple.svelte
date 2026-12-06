<script lang="ts">
    import VideoCard from "./VideoCard.svelte";
    import { type IVideo } from "./utils";
    import { SvelteSet } from "svelte/reactivity";

    let videos = $state<IVideo[]>([]);

    let { list }: { list: IVideo[] } = $props();

    $effect(() => {
        if (list.length < 4) return;
        const indices = new SvelteSet<number>();
        while (indices.size < 4) {
            indices.add(Math.floor(Math.random() * list.length));
        }
        videos = [...indices].map((index) => list[index]);
    });
</script>

<div class="grid w-full grid-cols-1 gap-4 md:grid-cols-4">
    {#each videos as video, index (index)}
        <VideoCard {video} />
    {/each}
</div>
