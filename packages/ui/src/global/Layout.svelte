<script lang="ts">
    /* eslint-disable svelte/no-navigation-without-resolve */
    import { onMount, type Snippet } from "svelte";
    import Dialog from "../Dialog.svelte";
    import Link from "../Link.svelte";

    let { children, channel }: { children: Snippet; channel: "ZakaProfe" | "ZakaTeka" } = $props();

    // nos hacemos los interesantes
    console.log(
        "%cZakaProfe WEB%c versión %c4.x%c - Salvando tus notas",
        "color: white; background: #0099ff; padding: 5px 10px; font-size: 16px; font-weight: bold;",
        "font-size: 15px;",
        "color: black; background: #FFB100; padding: 5px 10px; font-size: 16px; font-weight: bold;",
        "font-size: 15px;"
    );
    console.log(
        [
            "No sé que haces husmeando en la consola, aquí sólo debería entrar yo.",
            "Tu deberías estar suscribiéndose a ZakaProfe: https://www.youtube.com/@ZakaProfe y ZakaTeka: https://www.youtube.com/@ZakaTeka",
        ].join("\n")
    );
    console.info(
        "%cSi por lo que sea sabes bien lo que haces (y sabes usar Svelte (y te gustaría ayudar un poco)), podrías contribuir a esta web, es de código abierto :D %c(en github:ZakaHaceCosas/zakaprofeweb).",
        "font-weight: 700;",
        "color: lightgreen; background-color: black;"
    );

    // esto no es lo mejor, pero no sé svelte, déjame en paz
    let theme: "dark" | "light" = $state("dark");

    function swapTheme(loadTheme: "dark" | "light") {
        const root = document.documentElement;
        if (loadTheme === "dark") {
            root.style.setProperty("--ng1", "#0F0F0F");
            root.style.setProperty("--txt", "#FFFFFF");
            root.style.setProperty("--blk", "#1F1F1F");
            root.style.setProperty("--blk-hov", "#2F2F2F");
            root.style.setProperty("--blkSha", "#000000");
            root.style.setProperty("--grey", "#AAA");
            root.style.setProperty("--fff25", "#FFFFFF25");
            root.style.setProperty("--overlay", "#00000099");
        } else {
            root.style.setProperty("--ng1", "#F0F0F0");
            root.style.setProperty("--txt", "#000000");
            root.style.setProperty("--blk", "#FFFFFF");
            root.style.setProperty("--blk-hov", "#EFEFEF");
            root.style.setProperty("--blkSha", "#00000010");
            root.style.setProperty("--grey", "#777");
            root.style.setProperty("--fff25", "#00000025");
            root.style.setProperty("--overlay", "#000000AA");
        }
        theme = loadTheme;
        document.cookie = `theme=${loadTheme}; path=/; max-age=31536000; SameSite=Lax`;
    }

    onMount(() => {
        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        theme = mq.matches ? "dark" : "light";
        mq.addEventListener("change", (e) => {
            theme = e.matches ? "dark" : "light";
        });
    });

    $effect(() => swapTheme(theme));

    let mobileMenu = $state(false);
</script>

<nav
    class="flex flex-row items-center justify-between border-b-2 border-b-(--fff25) bg-(--blk) p-4 shadow-[0px_0px_15px_10px_var(--blkSha)]"
>
    <a href="/">
        <img
            class="pointer-events-none! h-12 object-scale-down"
            src="/logo_horizon.avif"
            alt="Logotipo de {channel}"
        />
    </a>
    <button
        class="text-var(--txt) flex cursor-pointer flex-row items-center justify-center gap-1.25 bg-transparent p-2.5 no-underline hover:bg-(--fff25) md:hidden"
        onclick={() => {
            mobileMenu = !mobileMenu;
        }}
    >
        {mobileMenu ? "✕" : "☰"}
    </button>
    <div class="hidden w-full flex-row items-center justify-end gap-2.5 md:flex">
        <a
            aria-label="Ir al inicio"
            href="/"
            class="text-var(--txt) flex cursor-pointer flex-row items-center justify-center gap-1.25 bg-transparent p-2.5 no-underline hover:bg-(--fff25)"
        >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30" width="25px" height="25px">
                <path
                    d="M 15 2 A 1 1 0 0 0 14.300781 2.2851562 L 3.3925781 11.207031 A 1 1 0 0 0 3.3554688 11.236328 L 3.3183594 11.267578 L 3.3183594 11.269531 A 1 1 0 0 0 3 12 A 1 1 0 0 0 4 13 L 5 13 L 5 24 C 5 25.105 5.895 26 7 26 L 23 26 C 24.105 26 25 25.105 25 24 L 25 13 L 26 13 A 1 1 0 0 0 27 12 A 1 1 0 0 0 26.681641 11.267578 L 26.666016 11.255859 A 1 1 0 0 0 26.597656 11.199219 L 25 9.8925781 L 25 6 C 25 5.448 24.552 5 24 5 L 23 5 C 22.448 5 22 5.448 22 6 L 22 7.4394531 L 15.677734 2.2675781 A 1 1 0 0 0 15 2 z M 18 15 L 22 15 L 22 23 L 18 23 L 18 15 z"
                    fill="currentColor"
                />
            </svg>
            <p class="hidden md:block">Inicio</p>
        </a>
        <a
            aria-label="Ir al buscador"
            href="/search"
            class="text-var(--txt) flex cursor-pointer flex-row items-center justify-center gap-1.25 bg-transparent p-2.5 no-underline hover:bg-(--fff25)"
        >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30" width="25px" height="25px">
                <path
                    d="M 13 3 C 7.4889971 3 3 7.4889971 3 13 C 3 18.511003 7.4889971 23 13 23 C 15.396508 23 17.597385 22.148986 19.322266 20.736328 L 25.292969 26.707031 A 1.0001 1.0001 0 1 0 26.707031 25.292969 L 20.736328 19.322266 C 22.148986 17.597385 23 15.396508 23 13 C 23 7.4889971 18.511003 3 13 3 z M 13 5 C 17.430123 5 21 8.5698774 21 13 C 21 17.430123 17.430123 21 13 21 C 8.5698774 21 5 17.430123 5 13 C 5 8.5698774 8.5698774 5 13 5 z"
                    fill="currentColor"
                />
            </svg>
            <p class="hidden md:block">Buscador</p>
        </a>
        <a
            aria-label="Ir a applets"
            href="/apps"
            class="text-var(--txt) flex cursor-pointer flex-row items-center justify-center gap-1.25 bg-transparent p-2.5 no-underline hover:bg-(--fff25)"
        >
            <svg width="25px" height="25px" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg">
                <path d="M0 6.10352e-05H20V20.0001H0V6.10352e-05Z" fill="currentColor" />
                <path d="M24 10L34 0L44 10L34 20L24 10Z" fill="currentColor" />
                <path d="M0 24.0001H20V44.0001H0V24.0001Z" fill="currentColor" />
                <path d="M24 24.0001H44V44.0001H24V24.0001Z" fill="currentColor" />
            </svg>
            <p class="hidden md:block">Applets</p>
        </a>
    </div>
</nav>

{#if mobileMenu}
    <div class="flex flex-col bg-(--blk) p-8">
        <h2>Navegación</h2>
        {#each [{ url: "/", title: "Inicio" }, { url: "/apps", title: `Applets de ${channel}` }, { url: "/search", title: "Buscador de videos" }] as const as link, i (i)}
            <br />
            <a href={link.url} class="hover:text-gray-400" onclick={() => (mobileMenu = false)}>
                {link.title}
            </a>
        {/each}
    </div>
{/if}

<main class="flex flex-1 flex-col items-start justify-start p-8">
    {@render children?.()}
</main>

<Dialog id="bugs-modal" title="¿Algo no funciona bien aquí?" buttonLabel="Cerrar">
    <p>Si algo no funciona, informa de ello por algún medio, por favor:</p>
    <br />
    <div class="flex flex-col gap-4">
        <Link
            href="https://instagram.com/zhc.{channel}/"
            title="Enviar un mensaje de Instagram a {channel}."
            tail="w-full justify-start! flex flex-1 flex-row items-center gap-2"
        >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24px" height="24px">
                <path
                    d="M 8 3 C 5.243 3 3 5.243 3 8 L 3 16 C 3 18.757 5.243 21 8 21 L 16 21 C 18.757 21 21 18.757 21 16 L 21 8 C 21 5.243 18.757 3 16 3 L 8 3 z M 8 5 L 16 5 C 17.654 5 19 6.346 19 8 L 19 16 C 19 17.654 17.654 19 16 19 L 8 19 C 6.346 19 5 17.654 5 16 L 5 8 C 5 6.346 6.346 5 8 5 z M 17 6 A 1 1 0 0 0 16 7 A 1 1 0 0 0 17 8 A 1 1 0 0 0 18 7 A 1 1 0 0 0 17 6 z M 12 7 C 9.243 7 7 9.243 7 12 C 7 14.757 9.243 17 12 17 C 14.757 17 17 14.757 17 12 C 17 9.243 14.757 7 12 7 z M 12 9 C 13.654 9 15 10.346 15 12 C 15 13.654 13.654 15 12 15 C 10.346 15 9 13.654 9 12 C 9 10.346 10.346 9 12 9 z"
                    fill="currentColor"
                />
            </svg>
            <i>zhc.zakaprofe</i> en Instagram &gt;
        </Link><Link
            href="mailto:zakaprofe ARROBA proton.me"
            title="Enviar un correo electrónico a {channel}."
            tail="w-full justify-start! flex flex-1 flex-row items-center gap-2"
        >
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24px"
                height="24px"
                version="1.1"
                viewBox="0 0 512 512"
                fill="currentColor"
            >
                <path
                    d="M510.678,112.275c-2.308-11.626-7.463-22.265-14.662-31.054c-1.518-1.915-3.104-3.63-4.823-5.345   c-12.755-12.818-30.657-20.814-50.214-20.814H71.021c-19.557,0-37.395,7.996-50.21,20.814c-1.715,1.715-3.301,3.43-4.823,5.345   C8.785,90.009,3.63,100.649,1.386,112.275C0.464,116.762,0,121.399,0,126.087V385.92c0,9.968,2.114,19.55,5.884,28.203   c3.497,8.26,8.653,15.734,14.926,22.001c1.59,1.586,3.169,3.044,4.892,4.494c12.286,10.175,28.145,16.32,45.319,16.32h369.958   c17.18,0,33.108-6.145,45.323-16.384c1.718-1.386,3.305-2.844,4.891-4.43c6.27-6.267,11.425-13.741,14.994-22.001v-0.064   c3.769-8.653,5.812-18.171,5.812-28.138V126.087C512,121.399,511.543,116.762,510.678,112.275z M46.509,101.571   c6.345-6.338,14.866-10.175,24.512-10.175h369.958c9.646,0,18.242,3.837,24.512,10.175c1.122,1.129,2.179,2.387,3.112,3.637   L274.696,274.203c-5.348,4.687-11.954,7.002-18.696,7.002c-6.674,0-13.276-2.315-18.695-7.002L43.472,105.136   C44.33,103.886,45.387,102.7,46.509,101.571z M36.334,385.92V142.735L176.658,265.15L36.405,387.435   C36.334,386.971,36.334,386.449,36.334,385.92z M440.979,420.597H71.021c-6.281,0-12.158-1.651-17.174-4.552l147.978-128.959   l13.815,12.018c11.561,10.046,26.028,15.134,40.36,15.134c14.406,0,28.872-5.088,40.432-15.134l13.808-12.018l147.92,128.959   C453.137,418.946,447.26,420.597,440.979,420.597z M475.666,385.92c0,0.529,0,1.051-0.068,1.515L335.346,265.221L475.666,142.8   V385.92z"
                />
            </svg> <i>zakaprofe ARROBA proton.me</i>Correo-e &gt;
        </Link>
        <p class="text-sm opacity-50">
            Si mandas un correo, cambia obviamente «ARROBA» por el signo «@».
        </p>
    </div>
</Dialog>

<footer
    class="flex flex-col items-center justify-between gap-4 border-t-2 border-t-(--fff25) bg-(--blk) p-4 text-sm font-medium text-(--grey) shadow-[0px_0px_-15px_10px_var(--blkSha)] md:flex-row md:gap-0"
>
    <p class="md:flex-3">
        &copy; <b>{channel} 2023-2026.</b><br />Todos los elementos de marca y otros diseños de «{channel}»
        y derivados son propiedad intelectual.<br />Todos los derechos reservados. Prohibida la
        reutilización, modificación o redistribución de todos los materiales asociados sin
        autorización expresa.
    </p>
    <p class="md:flex-2 md:text-end">
        <b>ZakaProfe WEB v4.1.0 (23/05/2026)</b> ·
        <a href="/changelog" class="underline">¿Qué hay de nuevo en esta versión?</a>
        ·
        <a
            href="#top"
            onclick={() => (document.getElementById("bugs-modal") as HTMLDialogElement).showModal()}
            class="underline">Reportar un fallo</a
        >
    </p>
</footer>
