import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { leerParametrosDelAlta, type ParametrosDelAlta } from "@axs/cms-client/claves";
import { obtenerPrecios, type OpcionesCliente, type OpcionesDelAlta, type PreciosPublicos } from "@axs/cms-client";
import { ElegirElPlan } from "@/components/alta/ElegirElPlan";
import { NoDisponible } from "@/components/alta/NoDisponible";
import { FormularioDeConsulta } from "@/components/alta/FormularioDeConsulta";
import { Preguntas } from "@/components/alta/Preguntas";
import { SeguirConLaVistaPrevia } from "@/components/alta/SeguirConLaVistaPrevia";
import { NOMBRE_DE_LA_COOKIE_DEL_ALTA } from "@/lib/alta/cookie";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { leerLasOpcionesDelAlta } from "@/lib/alta/opciones";
import { leerElAlta } from "@/lib/alta/vistaViva";
import { opcionesDelCms } from "@/lib/cms";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * `/alta` sola es la puerta de entrada y la única página del alta que se indexa: el layout de `alta/` pone `noindex` al resto. Con el CMS
 * caído (la página dibuja el aviso con un 200) tampoco se indexa. Lee las opciones por la misma lectura que la página: una sola llamada.
 */
export async function generateMetadata(): Promise<Metadata> {
  const disponible = await leerLasOpcionesDelAlta(opcionesDelCms()).then(
    () => true,
    () => false,
  );
  return {
    title: `${TEXTOS_DEL_SITIO.alta.titulo} | ${TEXTOS_DEL_SITIO.marca}`,
    robots: disponible ? { index: true, follow: true } : { index: false, follow: false },
  };
}

/**
 * La clave de la cookie `axs_alta` si todavía vale, o `null`. La cookie es una pista: se confirma con el CMS cada vez (tarea 16). Una clave
 * que el CMS no reconoce (vencida, pagada, descartada o inventada) no ofrece nada. Si el CMS no contesta no se sabe, y se ofrece el enlace:
 * la pantalla de destino dice la verdad, y esconderlo dejaría a la persona sin camino de vuelta por una falla pasajera.
 */
async function claveViva(cms: OpcionesCliente): Promise<string | null> {
  const guardada = (await cookies()).get(NOMBRE_DE_LA_COOKIE_DEL_ALTA)?.value;
  if (guardada === undefined) return null;
  const lectura = await leerElAlta(guardada, cms);
  return lectura.tipo === "noVale" ? null : guardada;
}

type ConsultaDeLaDireccion = Record<string, string | string[] | undefined>;

/** Los parámetros de la dirección como `URLSearchParams`: uno repetido queda repetido, que es como `leerParametrosDelAlta` lo juzga inválido. */
function consultaDe(parametros: ConsultaDeLaDireccion): URLSearchParams {
  const consulta = new URLSearchParams();
  for (const [nombre, valor] of Object.entries(parametros)) {
    for (const uno of Array.isArray(valor) ? valor : valor === undefined ? [] : [valor]) consulta.append(nombre, uno);
  }
  return consulta;
}

/**
 * `GET /alta` (diseño, sección 4). Con un valor inválido en la dirección responde con una redirección 307 a `direccionDelAlta` de lo válido:
 * nunca un 404 ni un 500, un enlace roto no pierde a la persona. Después, según el plan: las preguntas (genérico), el formulario breve (a
 * medida, o genérico con el alta cerrada o al tope) o, sin plan, la elección del plan. Si el CMS no responde, la
 * página dibuja el aviso `NoDisponible` en el servidor (200, sin indexar).
 */
export default async function PaginaDelAlta({ searchParams }: { searchParams: Promise<ConsultaDeLaDireccion> }) {
  // Primero la dirección: leer `searchParams` es lo que hace dinámica a la página. Sin eso Next la intentaría armar al construir, sin CMS.
  const direccion = consultaDe(await searchParams);
  const cms = opcionesDelCms();
  const claveDeLaVistaPrevia = await claveViva(cms);
  // Sin el CMS no se sabe qué rubros hay, si hay lugar ni qué cuestan los planes: el aviso se dibuja acá, en el servidor (se ve sin
  // JavaScript y dentro del marco), con un 200. `error.tsx` queda para lo que no se esperaba.
  const noDisponible = (
    <EsqueletoDelAlta encabezado={{ titulo: TEXTOS_DEL_SITIO.alta.titulo, bajada: TEXTOS_DEL_SITIO.alta.bajada }} clave={claveDeLaVistaPrevia}>
      <NoDisponible direccion={direccion.size === 0 ? "/alta" : `/alta?${direccion.toString()}`} />
    </EsqueletoDelAlta>
  );

  let opciones: OpcionesDelAlta;
  try {
    opciones = await leerLasOpcionesDelAlta(cms);
  } catch {
    return noDisponible;
  }
  const { parametros, habiaInvalidos } = leerParametrosDelAlta(
    direccion,
    opciones.rubros.map(({ clave }) => clave),
  );
  if (habiaInvalidos) redirect(direccionDelAlta(parametros));

  let vista: Vista;
  try {
    vista = await vistaDe(parametros, opciones, cms);
  } catch {
    return noDisponible;
  }
  const planDeLaConsulta = vista.tipo === "consulta" ? vista.plan : null;
  const encabezado =
    planDeLaConsulta === null
      ? { titulo: TEXTOS_DEL_SITIO.alta.titulo, bajada: TEXTOS_DEL_SITIO.alta.bajada }
      : { titulo: TEXTOS_DEL_SITIO.alta.consulta.titulo[planDeLaConsulta], bajada: TEXTOS_DEL_SITIO.alta.consulta.bajada[planDeLaConsulta] };

  return (
    <EsqueletoDelAlta encabezado={encabezado} clave={claveDeLaVistaPrevia}>
      {dibujar(vista, parametros, opciones)}
    </EsqueletoDelAlta>
  );
}

/** El título y la bajada a la izquierda y, en la tarjeta de la derecha, lo que corresponda; arriba de ella, el aviso de la vista previa a medias. */
function EsqueletoDelAlta({ encabezado, clave, children }: { encabezado: { titulo: string; bajada: string }; clave: string | null; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[87.5rem] px-[clamp(20px,5vw,56px)] pb-20 pt-6 lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-x-[clamp(48px,8vw,120px)]">
      <header className="mb-10 lg:mb-0 lg:pt-3">
        <h1 className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(2.25rem,6vw,3.5rem)] font-semibold leading-[1.05] tracking-tight text-[var(--texto)]">
          {encabezado.titulo}
        </h1>
        <p className="m-0 mt-4 max-w-[34ch] text-lg leading-relaxed text-[var(--texto-secundario)]">{encabezado.bajada}</p>
      </header>
      <div className="min-w-0">
        {clave === null ? null : <SeguirConLaVistaPrevia clave={clave} />}
        <div className="rounded-[var(--radio-lg)] border border-[var(--borde)] bg-[var(--superficie)] p-[clamp(20px,4vw,40px)] shadow-[var(--sombra-formulario)]">
          {children}
        </div>
      </div>
    </div>
  );
}

/** Qué se muestra: el formulario breve (el del a medida, o el del genérico con el alta cerrada), las preguntas o la elección del plan. */
type Vista = { tipo: "consulta"; plan: "aMedida" | "generico" } | { tipo: "preguntas" } | { tipo: "planes"; planes: PreciosPublicos["planes"] };

async function vistaDe(parametros: ParametrosDelAlta, opciones: OpcionesDelAlta, cms: OpcionesCliente): Promise<Vista> {
  if (parametros.plan === "aMedida") return { tipo: "consulta", plan: "aMedida" };
  if (parametros.plan === "generico") return opciones.altaSolaAbierta ? { tipo: "preguntas" } : { tipo: "consulta", plan: "generico" };
  return { tipo: "planes", planes: (await obtenerPrecios(cms)).planes };
}

function dibujar(vista: Vista, parametros: ParametrosDelAlta, opciones: OpcionesDelAlta) {
  switch (vista.tipo) {
    case "consulta":
      return (
        <FormularioDeConsulta
          plan={vista.plan}
          conEncabezado={false}
          aviso={vista.plan === "generico" ? TEXTOS_DEL_SITIO.alta.consulta.sinLugar : undefined}
        />
      );
    case "preguntas":
      return <Preguntas opciones={opciones} parametros={parametros} />;
    case "planes":
      return <ElegirElPlan planes={vista.planes} parametros={parametros} />;
  }
}
