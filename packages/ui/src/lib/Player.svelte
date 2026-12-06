<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import Button from "./Button.svelte";
    import type { IVideo, PlayerStep } from "./utils";
    import Input from "./Input.svelte";
    import { normalize, validateAgainst } from "@zhc.js/string-utils";

    let {
        video,
        intro,
    }: {
        video: IVideo;
        intro: number;
    } = $props();

    // svelte-ignore state_referenced_locally
    const steps = video.player!;

    type Phase =
        | { name: "watching"; stepIdx: number }
        | { name: "activity"; stepIdx: number }
        | { name: "viewing_result"; stepIdx: number; hideAt: number; hidden: boolean }
        | { name: "done"; stepIdx: typeof Infinity };

    let phase = $state<Phase>({ name: "watching", stepIdx: 0 });
    let nextStepIndex = $state(0);
    let canSkipIntro = $state(true);
    let isJumpWarning = $state(false);
    let jumpWarningTimer: ReturnType<typeof setTimeout> | null = null;

    const responses = $state<string[]>(new Array(steps.length).fill(""));

    let container: HTMLDivElement;
    let player: YT.Player;
    let interval: ReturnType<typeof setInterval>;
    let lastTime = $state(0);

    const currentStep = $derived(
        phase.name === "activity" || phase.name === "viewing_result" ? steps[phase.stepIdx] : null
    );

    onMount(() => {
        if (globalThis.YT?.Player) {
            initPlayer();
        } else {
            globalThis.onYouTubeIframeAPIReady = initPlayer;
            const tag = document.createElement("script");
            tag.src = "https://www.youtube.com/iframe_api";
            document.head.append(tag);
        }
    });

    onDestroy(() => {
        clearInterval(interval);
        player?.destroy();
    });

    function initPlayer() {
        player = new YT.Player(container, {
            videoId: video.id,
            height: 620,
            events: {
                onReady: onPlayerReady,
                onStateChange: onPlayerStateChange,
            },
        });
    }

    function onPlayerReady() {
        lastTime = 0;
        interval = setInterval(tick, 1000);
    }

    function tick() {
        if (phase.name !== "watching" && phase.name !== "viewing_result") return;

        const time = player.getCurrentTime();
        // más de 3s de diferencia es seguramente salto manual
        if (time - lastTime > 3) {
            triggerJumpWarning();
            player.seekTo(lastTime, true);
            return; // no actualizar lastTime, esperar al siguiente tick
        }

        lastTime = time;

        if (phase.name === "viewing_result") {
            if (time >= phase.hideAt) {
                player.pauseVideo();
                phase = { ...phase, hidden: true };
            }
            return;
        }

        if (canSkipIntro && time >= intro) {
            canSkipIntro = false;
        }

        if (nextStepIndex < steps.length) {
            const next = steps[nextStepIndex];
            if (time >= next.timestamp) {
                player.pauseVideo();
                phase = { name: "activity", stepIdx: nextStepIndex };
                return;
            }
        }
    }

    function onPlayerStateChange(e: YT.OnStateChangeEvent) {
        if (e.data !== YT.PlayerState.PLAYING || phase.name !== "activity") {
            return;
        }

        player.pauseVideo();
        player.seekTo(lastTime, true);
    }

    let inputVerificationState = $state<null | boolean>(null);

    function verifyStep(phase: PlayerStep, index: number) {
        if (phase.type != "input") throw new Error("asignación ilegal tío");
        inputVerificationState = validateAgainst(
            normalize(responses[index]),
            phase.answers.map((v) => normalize(v))
        );
        return;
    }

    function completeStep() {
        if (phase.name !== "activity") return;

        const index = phase.stepIdx;
        const action = steps[index];

        nextStepIndex = index + 1;

        if (action.type === "freestanding") {
            phase = {
                name: "viewing_result",
                stepIdx: index,
                hideAt: action.hideAt,
                hidden: false,
            };
        } else {
            phase =
                nextStepIndex >= steps.length
                    ? { name: "done", stepIdx: Infinity }
                    : { name: "watching", stepIdx: nextStepIndex };
        }
        player.playVideo();
        lastTime = player.getCurrentTime();
    }

    function skipIntro() {
        lastTime = intro;
        player.seekTo(intro, true);
        canSkipIntro = false;
    }

    function triggerJumpWarning() {
        isJumpWarning = true;
        if (jumpWarningTimer) clearTimeout(jumpWarningTimer);
        jumpWarningTimer = setTimeout(() => {
            isJumpWarning = false;
            jumpWarningTimer = null;
        }, 8000);
    }
</script>

<div class="flex h-full w-full flex-col gap-2">
    {#if isJumpWarning}
        <div class="flex flex-col items-start gap-3 border-2 border-(--fff25) bg-(--blk) p-4">
            <p>
                Adelantar el video puede causar fallos en el gestor de actividades. Abstente de
                hacerlo.
            </p>
        </div>
    {/if}
    <div class="flex flex-row gap-4">
        <p class="text-red-400">
            <b
                >DEMO TÉCNICA - ESTO NO ESTÁ TERMINADO, ESPERE ERRORES Y FUNCIONES INCOMPLETAS O
                DIRECTAMENTE AUSENTES.</b
            >
        </p>
        <b>·</b>
        <button
            class="cursor-pointer text-emerald-300"
            onclick={() => {
                lastTime = steps[nextStepIndex].timestamp - 2;
                setTimeout(() => {
                    player.seekTo(steps[nextStepIndex].timestamp - 2, true);
                }, 50);
            }}>SALTAR ACTIVIDAD</button
        >
    </div>
    <div class="flex max-h-2/4 flex-row gap-4">
        <div
            class="aspect-video border-2 border-(--fff25)"
            style="flex: 3"
            bind:this={container}
        ></div>
        <div
            class="flex flex-1 flex-col items-start gap-3 border-2 border-(--fff25) bg-(--blk) p-4"
        >
            {#if phase.name === "activity" && currentStep}
                <p class="text-sm opacity-50">
                    {{
                        check: "Anotación",
                        choose: "Elige la opción correcta",
                        freestanding: "Respuesta libre",
                        input: "Comprueba tus conocimientos",
                        tof: "¿Verdadero o Falso?",
                    }[currentStep.type]}
                </p>
                <div class="flex h-full w-full flex-col justify-center">
                    <h2>{currentStep.title}</h2>
                    <h3>{currentStep.desc}</h3>
                    <br />
                    {#if currentStep.type === "freestanding"}
                        <Input
                            type="text"
                            title="Escribe aquí una respuesta"
                            id={`${phase.stepIdx}-freestanding-input`}
                            bind:value={responses[phase.stepIdx]}
                            required
                        />
                    {:else if currentStep.type === "choose"}
                        <div class="grid grid-cols-2 grid-rows-2 gap-2">
                            {#each currentStep.options as opt, index (index)}
                                <Button
                                    title={`Elegir la opción «${opt.label}»`}
                                    onclick={() => {
                                        responses[phase.stepIdx] = opt.correct + opt.explanation;
                                    }}
                                >
                                    {opt.label}
                                </Button>
                            {/each}
                        </div>
                        {#if responses[phase.stepIdx]}
                            <br />
                            <p
                                class={responses[phase.stepIdx].startsWith("true")
                                    ? "text-(--accent)"
                                    : "text-red-500"}
                            >
                                <b
                                    >{responses[phase.stepIdx].startsWith("true")
                                        ? "Correcto :]"
                                        : "Incorrecto :["}</b
                                >
                                {responses[phase.stepIdx].replace("true", "").replace("false", "")}
                            </p>
                        {/if}
                    {:else if currentStep.type === "tof"}
                        <div class="grid grid-cols-2 grid-rows-1 gap-2">
                            <Button
                                title="Marcar que el enunciado es verdadero"
                                onclick={() => {
                                    responses[phase.stepIdx] = "1";
                                }}
                            >
                                Verdadero
                            </Button>
                            <Button
                                title="Marcar que el enunciado es false"
                                onclick={() => {
                                    responses[phase.stepIdx] = "0";
                                }}
                            >
                                Falso
                            </Button>
                        </div>
                        {#if responses[phase.stepIdx]}
                            <br />
                            <p
                                class={(responses[phase.stepIdx] == "1") == currentStep.answer
                                    ? "text-(--accent)"
                                    : "text-red-500"}
                            >
                                <b
                                    >{(responses[phase.stepIdx] == "1") == currentStep.answer
                                        ? "Correcto :]"
                                        : "Incorrecto :["}</b
                                >
                            </p>
                        {/if}
                    {:else if currentStep.type == "input"}
                        <Input
                            type="text"
                            title="Escribe aquí una respuesta"
                            id={`${phase.stepIdx}-fixed-input`}
                            bind:value={responses[phase.stepIdx]}
                            required
                        />
                        {#if inputVerificationState != undefined}
                            <br />
                            <p class={inputVerificationState ? "text-(--accent)" : "text-red-500"}>
                                <b>{inputVerificationState ? "Correcto :]" : "Incorrecto :["}</b
                                >{" "}
                                {#if !inputVerificationState}Las respuestas correctas son {currentStep.answers
                                        .map((v) => `«${v}»`)
                                        .join(", ")}{/if}
                            </p>
                        {/if}
                    {:else}
                        <p class="text-sm opacity-50">
                            Esto solo es una anotación. Lee lo que dice, reténlo y continúa.
                        </p>
                    {/if}
                </div>
                {#if currentStep.type === "freestanding" || currentStep.type === "check" || (currentStep.type === "choose" && responses[phase.stepIdx].startsWith("true")) || (currentStep.type == "tof" && responses[phase.stepIdx] && (responses[phase.stepIdx] == "1") == currentStep.answer) || inputVerificationState != undefined}
                    <Button
                        title="Siguiente paso"
                        onclick={() => {
                            completeStep();
                            inputVerificationState = null;
                        }}>¡Sigamos!</Button
                    >
                {:else if currentStep.type == "input"}
                    <Button
                        title="Siguiente paso"
                        onclick={() => {
                            verifyStep(currentStep, phase.stepIdx);
                        }}>Verificar</Button
                    >
                {/if}
            {:else if phase.name === "viewing_result" && currentStep}
                {#if currentStep.type === "freestanding"}
                    <div class="h-full w-full">
                        <h2>¡Veamos si lo tienes bien!</h2>
                        <h3>
                            Has respondido <span class="text-(--accent)"
                                >{responses[phase.stepIdx]}</span
                            >
                        </h3>
                        <p>Atiende al vídeo. ¡A ver si has acertado!</p>
                        {#if phase.hidden}
                            <br />
                            <p>
                                <b
                                    >Revisa si lo que respondiste coincide con lo que explica el
                                    video.</b
                                >
                                Si sí, ¡genial! Si no, actualiza tus apuntes. Dale a continuar cuando
                                estés.
                            </p>
                        {/if}
                    </div>
                    {#if phase.hidden}
                        <Button
                            title="Continuar"
                            onclick={() => {
                                phase = {
                                    name: "watching",
                                    stepIdx: phase.stepIdx + 1,
                                };
                                player.playVideo();
                            }}>Comprendido</Button
                        >
                    {/if}
                {/if}
            {:else if phase.name === "watching"}
                <div class="flex h-full w-full flex-col justify-center">
                    {#if nextStepIndex === 0}
                        <h2>¡Empecemos!</h2>
                        <br />
                        <p>
                            Vamos con <b>{video.title}</b>, de parte de {video.subject}. Tardaremos {video.duration}.
                        </p>
                        <br />
                        {#if canSkipIntro}
                            <h3>Dale al video para empezar.</h3>
                            <br />
                            <p>
                                <b>Si ya has visto el video previamente</b> (o, en general, si ya te
                                haces a la idea de lo que trata el tema),
                                <b>usa el botón de abajo para omitir la introducción.</b> Unos 30 segundos
                                más o menos que te ahorrarás con eso.
                            </p>
                        {/if}
                    {:else}
                        <h2>Sigamos</h2>
                        <p>Continúa viendo el video. ¡Presta atención a todo!</p>
                    {/if}
                </div>
                {#if canSkipIntro}
                    <Button title="Saltar intro" onclick={skipIntro}
                        >Omitir introducción al tema</Button
                    >
                {/if}
            {:else if phase.name === "done"}
                <div class="flex h-full w-full flex-col justify-center">
                    <h2>¡Acabaste toda la práctica!</h2>
                    <p>
                        ¡Enhorabuena! <b>Ya no hay más ejercicios prácticos.</b> Sigue viendo el vídeo
                        hasta el final por si hay algún apunte más que te pueda servir y listo. ¡Buena
                        práctica, colega!
                    </p>
                </div>
            {/if}
        </div>
    </div>
    <div class="flex flex-row items-center justify-center gap-2">
        <p class="whitespace-nowrap opacity-50">{Math.trunc(lastTime)}</p>
        {#each steps.slice(phase.stepIdx, phase.stepIdx + 5) as step, index (index)}
            <hr />
            <p class="text-center whitespace-nowrap text-(--accent)">
                <b>{step.timestamp}"</b>{step.type == "freestanding" ? ` - ${step.hideAt}"` : ""}
                ·
                {{
                    check: "Nota",
                    choose: "Elige",
                    freestanding: "Comprobar",
                    input: "Pregunta",
                    tof: "V o F",
                }[step.type]}
                {#if phase.stepIdx + 5 < steps.length && index === 4}
                    <span class="opacity-50">(y aún queda…)</span>
                {/if}
            </p>
        {/each}
    </div>
</div>
