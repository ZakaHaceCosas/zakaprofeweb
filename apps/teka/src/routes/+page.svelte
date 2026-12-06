<script lang="ts">
    import { ZTVDs } from "#lib/db.ts";
    import Home from "@zpw/ui/global/Home.svelte";
    // todo: mejorar las desc
</script>

<Home
    channel="ZakaTeka"
    metaDesc="Bienvenidos a ZakaTeka."
    bioLine="Bienvenido a ZakaTeka, aquí enseño programación e informática"
    slogan="Teknología que entiendes"
    slogans={["Teknología que entiendes", "Teknología que entiendes", "Teknología que entiendes"]}
    list={ZTVDs}
/>
