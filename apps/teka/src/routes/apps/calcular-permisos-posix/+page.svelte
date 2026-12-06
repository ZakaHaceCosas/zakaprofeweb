<script lang="ts">
    import Core from "@zpw/ui/app/Core.svelte";
    import { replaceState } from "$app/navigation";
    import type { ParameterValueObject } from "@zpw/ui/utils.ts";

    type Clase = [boolean, boolean, boolean];
    interface Usuario {
        nombre: string;
        pertenencia: "u" | "g" | "o";
    }

    interface Clases {
        users: Clase;
        group: Clase;
        other: Clase;
    }

    type Principio =
        | {
              base: ReturnType<typeof formatearPermisos>;
              /**
              Si es `null` el obj un perm simple, si no, esto es la clase de la UMASK.
              */
              acl: null;
          }
        | {
              base: ReturnType<typeof formatearPermisos>;
              /**
              Si es `null` el obj un perm simple, si no, esto es la clase de la UMASK.
              */
              acl: Clase;
              acls: Record<string, { assigned: Clase; effective: Clase }>;
          };

    let res = $state<ReturnType<typeof formatearPermisos> | null>(null);
    let values = $state<Record<`${"users" | "group" | "other"}${"R" | "W" | "X"}`, boolean>>({
        usersR: false,
        usersW: false,
        usersX: false,
        groupR: false,
        groupW: false,
        groupX: false,
        otherR: false,
        otherW: false,
        otherX: false,
    });

    /* function obtenerPermisosEfectivos(principio: Clases, usuario: Usuario, mask?: Clase): Clase {
        const key: keyof Clases =
            usuario.pertenencia == "u" ? "users" : usuario.pertenencia === "g" ? "group" : "other";

        if (mask) console.warn("Ojo que las máscaras aún no las he implementado.");

        return principio[key];
    } */

    function formatearPermisos(principio: Clases): {
        octal: string;
        text: string;
    } {
        let text = "";
        let octal = "";

        for (const v of Object.values(principio)) {
            text += v[0] ? "r" : "-";
            text += v[1] ? "w" : "-";
            text += v[2] ? "x" : "-";

            const rSum = v[0] ? 4 : 0;
            const wSum = v[1] ? 2 : 0;
            const xSum = v[2] ? 1 : 0;

            octal += (rSum + wSum + xSum).toString();
        }

        return { octal, text };
    }

    function method(parameters: ParameterValueObject) {
        const clases: Clases = {
            users: [false, false, false],
            group: [false, false, false],
            other: [false, false, false],
        };

        for (const [k, v] of Object.entries(parameters as typeof values) as [
            keyof typeof values,
            boolean,
        ][]) {
            const permIndex = k.charAt(5) == "R" ? 0 : k.charAt(5) == "W" ? 1 : 2;
            const key = k.slice(0, 5) as keyof Clases;

            clases[key][permIndex] = v;
        }

        const { users, group, other } = clases;

        res = formatearPermisos({
            users,
            group,
            other,
        });
    }
</script>

<Core
    {replaceState}
    channel="teka"
    bind:values
    {method}
    params={[
        [
            {
                label: "Usuario propietario",
                direction: "ver",
            },
            {
                key: "usersR",
                type: "check",
                title: "Escritura (Read)",
                onchange: "calc",
            },
            {
                key: "usersW",
                type: "check",
                title: "Modificación (Write)",
                onchange: "calc",
            },
            {
                key: "usersX",
                type: "check",
                title: "Ejecución y Transversación (eXecute and traverse)",
                onchange: "calc",
            },
        ],
        [
            {
                label: "Grupo propietario",
                direction: "ver",
            },
            {
                key: "groupR",
                type: "check",
                title: "Escritura (Read)",
                onchange: "calc",
            },
            {
                key: "groupW",
                type: "check",
                title: "Modificación (Write)",
                onchange: "calc",
            },
            {
                key: "groupX",
                type: "check",
                title: "Ejecución y Transversación (eXecute and traverse)",
                onchange: "calc",
            },
        ],
        [
            {
                label: "Otros",
                direction: "ver",
            },
            {
                key: "otherR",
                type: "check",
                title: "Escritura (Read)",
                onchange: "calc",
            },
            {
                key: "otherW",
                type: "check",
                title: "Modificación (Write)",
                onchange: "calc",
            },
            {
                key: "otherX",
                type: "check",
                title: "Ejecución y Transversación (eXecute and traverse)",
                onchange: "calc",
            },
        ],
    ]}
    applet="calcular-permisos-posix"
    labels={{
        title: "Calculadora de permisos Linux",
        desc: [
            "Calculadora para permisos básicos siguiendo el modelo estándar POSIX.",
            "Una calculadora que, recibiendo las tres clases de un principio, te muestra los permisos en todas las formas posibles, así como el comando «chmod» correspondiente para su aplicación.",
            "Más adelante se añadirá soporte para Listas de Control de Acceso POSIX, ayudándote a obtener el permiso efectivo de diversos usuarios.",
        ],
        calc: "Calcular",
        calcLite: "Computar los datos proveídos y obtener los permisos efectivos.",
    }}
>
    {#snippet result()}
        {#if res != undefined}
            <h1>Los permisos de este principio son <b>{res.octal}</b>.</h1>
            <p>
                En formato largo, <b>{res.text}</b>.
                <br />Para aplicar estos permisos a un principio, utiliza
                <code><b>chmod {res.octal} &lt;ruta al principio&gt;</b></code>.
            </p>
        {/if}
    {/snippet}
</Core>
