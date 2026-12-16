import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { consultarRateLimit } from "@/lib/rateLimit";

/** Forma del medio poblado por findGlobal (depth por defecto) en los campos upload. */
interface MedioPoblado {
  url?: string | null;
  textoAlternativo?: string | null;
  width?: number | null;
  height?: number | null;
}

/**
 * Convierte un campo upload del global al MedioSchema del DTO.
 * Si el medio no vino poblado (id suelto o null), devuelve url vacía, igual que antes con un campo vacío.
 */
function aMedioDto(imagen: unknown): {
  url: string;
  textoAlternativo: string;
  ancho?: number;
  alto?: number;
} {
  const medio = typeof imagen === "object" && imagen !== null ? (imagen as MedioPoblado) : undefined;
  return {
    url: medio?.url ?? "",
    textoAlternativo: medio?.textoAlternativo ?? "",
    ...(medio?.width ? { ancho: medio.width } : {}),
    ...(medio?.height ? { alto: medio.height } : {}),
  };
}

/** Forma del video poblado por findGlobal en los campos upload de la biblioteca de videos. */
interface VideoPoblado {
  url?: string | null;
}

/**
 * Convierte un campo upload de video al VideoSchema del DTO: solo la url.
 * Si el video no vino poblado (id suelto o null), devuelve url vacía, como aMedioDto.
 */
function aVideoDto(video: unknown): { url: string } {
  const poblado = typeof video === "object" && video !== null ? (video as VideoPoblado) : undefined;
  return { url: poblado?.url ?? "" };
}

/**
 * GET /api/sitios/sabrina
 * Lee el Global sitio-sabrina vía la Local API de Payload y devuelve el DTO
 * con la forma exacta de SitioSabrinaSchema (validado en el borde por cms-client).
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  // ── Rate limit por IP ──────────────────────────────────────────────────────
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "desconocido";

  const { permitido, restantes, reiniciaEn } = consultarRateLimit(ip);

  if (!permitido) {
    const retryAfterSecs = Math.ceil((reiniciaEn - Date.now()) / 1000);
    return NextResponse.json(
      { error: "Demasiadas solicitudes" },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSecs),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  // Para requests permitidas, exponemos cuántas quedan (útil para debug/monitoreo)
  const rateLimitHeaders = {
    "X-RateLimit-Remaining": String(restantes),
  };

  try {
    const payload = await getPayload({ config: configPromise });

    const global = await payload.findGlobal({ slug: "sitio-sabrina" });

    if (!global) {
      return NextResponse.json(
        { error: "Sitio no encontrado" },
        { status: 404 }
      );
    }

    const config = global.config as {
      nombre?: string;
      acento?: string;
      acentoSuave?: string;
      whatsapp?: string;
      instagram?: string;
      tiktok?: string;
    } | null | undefined;

    if (!config?.nombre || !config.acento || !config.acentoSuave || !config.whatsapp) {
      return NextResponse.json(
        { error: "Contenido del sitio incompleto" },
        { status: 422 }
      );
    }

    // ── Mapear el global a la forma exacta de SitioSabrinaSchema ─────────────

    const hero = global.hero as {
      ctaPrimario?: string;
      ctaSecundario?: string;
      escenas?: Array<{
        etiqueta?: string;
        titulo?: string;
        copete?: string;
        imagen?: unknown;
      }>;
    } | null | undefined;

    if (!hero?.escenas || hero.escenas.length < 1) {
      return NextResponse.json(
        { error: "Contenido del sitio incompleto" },
        { status: 422 }
      );
    }

    const sobreMi = global.sobreMi as {
      copete?: string;
      titulo?: string;
      parrafos?: Array<{ texto?: string }>;
      imagen?: unknown;
    } | null | undefined;

    const proposito = global.proposito as {
      icono?: string;
      texto?: string;
    } | null | undefined;

    const pilaresGroup = global.pilares as {
      titulo?: string;
      copete?: string;
      pilares?: Array<{
        icono?: string;
        titulo?: string;
        descripcion?: string;
        nota?: string;
        variante?: "grande" | "compacto" | "banda";
      }>;
    } | null | undefined;

    const reelsGroup = global.reels as {
      titulo?: string | null;
      copete?: string | null;
      reels?: Array<{
        titulo?: string | null;
        descripcion?: string | null;
        video?: unknown;
        imagen?: unknown;
        enlace?: string | null;
      }> | null;
    } | null | undefined;

    const pack = global.pack as {
      etiqueta?: string;
      titulo?: string;
      descripcion?: string;
      incluye?: Array<{ item?: string }>;
      cita?: string;
      imagen?: unknown;
    } | null | undefined;

    const comoTrabajo = global.comoTrabajo as {
      copete?: string;
      titulo?: string;
      pasos?: Array<{ numero?: string; titulo?: string; descripcion?: string }>;
    } | null | undefined;

    const experienciasGroup = global.experiencias as {
      titulo?: string;
      copete?: string;
      experiencias?: Array<{
        titulo?: string;
        descripcion?: string;
        imagen?: unknown;
      }>;
      tambienOrganizo?: Array<{ icono?: string; texto?: string }>;
    } | null | undefined;

    const testimoniosGroup = global.testimonios as {
      titulo?: string;
      testimonios?: Array<{
        cita?: string;
        nombre?: string;
        rol?: string;
        destacado?: boolean;
      }>;
    } | null | undefined;

    const marcasGroup = global.marcas as {
      copete?: string;
      marcas?: Array<{ nombre?: string }>;
    } | null | undefined;

    const faqGroup = global.faq as {
      titulo?: string;
      items?: Array<{ pregunta?: string; respuesta?: string }>;
    } | null | undefined;

    const contacto = global.contacto as {
      titulo?: string;
      descripcion?: string;
    } | null | undefined;

    const redesGroup = global.redes as {
      nombre?: string;
      descripcion?: string;
      redes?: Array<{ icono?: string; etiqueta?: string; url?: string }>;
      ubicacion?: string;
      nota?: string;
    } | null | undefined;

    const dto = {
      config: {
        nombre: config.nombre,
        acento: config.acento,
        acentoSuave: config.acentoSuave,
        whatsapp: config.whatsapp,
        ...(config.instagram ? { instagram: config.instagram } : {}),
        ...(config.tiktok ? { tiktok: config.tiktok } : {}),
      },
      hero: {
        ctaPrimario: hero?.ctaPrimario ?? "",
        ctaSecundario: hero?.ctaSecundario ?? "",
        escenas: (hero?.escenas ?? []).map((e) => ({
          etiqueta: e.etiqueta ?? "",
          titulo: e.titulo ?? "",
          copete: e.copete ?? "",
          imagen: aMedioDto(e.imagen),
        })),
      },
      sobreMi: {
        copete: sobreMi?.copete ?? "",
        titulo: sobreMi?.titulo ?? "",
        parrafos: (sobreMi?.parrafos ?? []).map((p) => p.texto ?? ""),
        imagen: aMedioDto(sobreMi?.imagen),
      },
      proposito: {
        icono: proposito?.icono ?? "",
        texto: proposito?.texto ?? "",
      },
      pilares: {
        titulo: pilaresGroup?.titulo ?? "",
        copete: pilaresGroup?.copete ?? "",
        pilares: (pilaresGroup?.pilares ?? []).map((p) => ({
          icono: p.icono ?? "",
          titulo: p.titulo ?? "",
          descripcion: p.descripcion ?? "",
          // Payload guarda campos opcionales no seteados como null en JSON.
          // Zod espera string | undefined, no null, para z.string().optional().
          ...(p.nota != null ? { nota: p.nota } : {}),
          variante: p.variante ?? "compacto",
        })),
      },
      // Una base que tenía contenido antes de la sección la trae vacía (null): se entrega como
      // texto vacío y lista vacía, que el sitio entiende como "sin reels".
      reels: {
        titulo: reelsGroup?.titulo ?? "",
        copete: reelsGroup?.copete ?? "",
        reels: (reelsGroup?.reels ?? []).map((r) => ({
          titulo: r.titulo ?? "",
          descripcion: r.descripcion ?? "",
          video: aVideoDto(r.video),
          imagen: aMedioDto(r.imagen),
          enlace: r.enlace ?? "",
        })),
      },
      pack: {
        etiqueta: pack?.etiqueta ?? "",
        titulo: pack?.titulo ?? "",
        descripcion: pack?.descripcion ?? "",
        incluye: (pack?.incluye ?? []).map((i) => i.item ?? ""),
        cita: pack?.cita ?? "",
        imagen: aMedioDto(pack?.imagen),
      },
      comoTrabajo: {
        copete: comoTrabajo?.copete ?? "",
        titulo: comoTrabajo?.titulo ?? "",
        pasos: (comoTrabajo?.pasos ?? []).map((p) => ({
          numero: p.numero ?? "",
          titulo: p.titulo ?? "",
          descripcion: p.descripcion ?? "",
        })),
      },
      experiencias: {
        titulo: experienciasGroup?.titulo ?? "",
        copete: experienciasGroup?.copete ?? "",
        experiencias: (experienciasGroup?.experiencias ?? []).map((e) => ({
          titulo: e.titulo ?? "",
          descripcion: e.descripcion ?? "",
          imagen: aMedioDto(e.imagen),
        })),
        tambienOrganizo: (experienciasGroup?.tambienOrganizo ?? []).map((t) => ({
          icono: t.icono ?? "",
          texto: t.texto ?? "",
        })),
      },
      testimonios: {
        titulo: testimoniosGroup?.titulo ?? "",
        testimonios: (testimoniosGroup?.testimonios ?? []).map((t) => ({
          cita: t.cita ?? "",
          nombre: t.nombre ?? "",
          rol: t.rol ?? "",
          destacado: t.destacado ?? false,
        })),
      },
      marcas: {
        copete: marcasGroup?.copete ?? "",
        marcas: (marcasGroup?.marcas ?? []).map((m) => m.nombre ?? ""),
      },
      faq: {
        titulo: faqGroup?.titulo ?? "",
        items: (faqGroup?.items ?? []).map((i) => ({
          pregunta: i.pregunta ?? "",
          respuesta: i.respuesta ?? "",
        })),
      },
      contacto: {
        titulo: contacto?.titulo ?? "",
        descripcion: contacto?.descripcion ?? "",
      },
      redes: {
        nombre: redesGroup?.nombre ?? "",
        descripcion: redesGroup?.descripcion ?? "",
        redes: (redesGroup?.redes ?? []).map((r) => ({
          icono: r.icono ?? "",
          etiqueta: r.etiqueta ?? "",
          url: r.url ?? "",
        })),
        ubicacion: redesGroup?.ubicacion ?? "",
        nota: redesGroup?.nota ?? "",
      },
    };

    return NextResponse.json(dto, { headers: rateLimitHeaders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error interno del servidor";
    console.error("[GET /api/sitios/sabrina]", message);
    return NextResponse.json(
      { error: "No se pudo obtener el sitio" },
      { status: 500 }
    );
  }
}
