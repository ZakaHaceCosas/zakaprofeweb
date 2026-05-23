<script lang="ts">
    import type { ChangeEventHandler, KeyboardEventHandler } from "svelte/elements";
    import type {
        TargetedEvent,
        TargetedKeyboardEvent,
        ParameterForField,
        ParameterValueObject,
    } from "@zpw/types/types";
    import Select from "../Select.svelte";
    import Input from "../Input.svelte";
    import Textarea from "../Textarea.svelte";
    import Checkbox from "../Checkbox.svelte";

    // eslint-disable-next-line svelte/no-unused-props
    const props: {
        values: ParameterValueObject;
    } & (
        | {
              param: ParameterForField & { type: "select" };
              onchange: ChangeEventHandler<HTMLSelectElement>;
              onkeydown: KeyboardEventHandler<HTMLSelectElement>;
          }
        | {
              param: ParameterForField & { type: Exclude<ParameterForField["type"], "select"> };
              onchange: (e: TargetedEvent) => void;
              onkeydown: (e: TargetedKeyboardEvent) => void;
          }
    ) = $props();
</script>

{#if props.param.type == "select"}
    {@const { param, onchange, onkeydown, values } = props as Extract<
        typeof props,
        { param: { type: "select" } }
    >}
    <Select
        id={param.id}
        {onchange}
        {onkeydown}
        tail={param.tail}
        title={param.title}
        options={param.options!}
        bind:value={values[param.key] as string}
        required={param.req == undefined ? true : param.req}
    />
{:else}
    {@const { param, onchange, onkeydown, values } = props as Extract<
        typeof props,
        { param: { type: Exclude<ParameterForField["type"], "select"> } }
    >}
    {#if param.type == "textarea"}
        <Textarea
            title={param.title}
            required={param.req == undefined ? true : param.req}
            id={param.id}
            bind:value={values[param.key] as string}
        />
    {:else if param.type == "check"}
        <Checkbox
            id={param.id}
            bind:checked={values[param.key] as boolean}
            {onkeydown}
            {onchange}
            tail={param.tail}>{param.title}</Checkbox
        >
    {:else if param.type == "text" || param.type == "number"}
        <Input
            type={param.type}
            id={param.id}
            bind:value={values[param.key] as string}
            {onkeydown}
            title={param.title}
            required={param.req == undefined ? true : param.req}
            tail={param.tail}
        />
    {/if}
{/if}
