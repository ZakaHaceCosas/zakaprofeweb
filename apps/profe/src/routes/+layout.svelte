<script lang="ts">
    import Layout from "@zpw/ui/global/Layout.svelte";
    import "../../../../packages/ui/app.css";

    let { children } = $props();
</script>

<svelte:head>
    <style>
        :root {
            --accent: var(--ZakaProfe);
        }
    </style>
</svelte:head>

<Layout channel="ZakaProfe">{@render children?.()}</Layout>
