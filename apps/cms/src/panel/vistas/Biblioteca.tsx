"use client";

import { useBulkUpload, useModal } from "@payloadcms/ui";
import { useRouter } from "next/navigation";
import { formatAdminURL } from "payload/shared";
import React, { useRef, useState } from "react";
import type { ArchivoDeLaBiblioteca } from "../datos/archivosDelEspacio";
import { destinoDeLaSubida, filtrarArchivos, lineaDelArchivo } from "../biblioteca";
import type { FiltroDeLaBiblioteca } from "../biblioteca";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.biblioteca;

const FILTROS: ReadonlyArray<{ valor: FiltroDeLaBiblioteca; etiqueta: string }> = [
  { valor: "todo", etiqueta: TEXTOS.filtroTodo },
  { valor: "fotos", etiqueta: TEXTOS.filtroFotos },
  { valor: "videos", etiqueta: TEXTOS.filtroVideos },
];

interface Props {
  archivos: ArchivoDeLaBiblioteca[];
  /** Si la persona ve el sitio: sin eso no se dice dónde se usa cada archivo. */
  mostrarUsos: boolean;
  puedeSubirFotos: boolean;
  puedeSubirVideos: boolean;
  rutaDelAdmin: string;
  verFotos: boolean;
  verVideos: boolean;
}

/** Qué dice la zona de subida según lo que la persona puede subir. */
function textosDeLaZona(puedeSubirFotos: boolean, puedeSubirVideos: boolean): { titulo: string; descripcion: string; aceptar: string } {
  if (puedeSubirFotos && !puedeSubirVideos) {
    return { titulo: TEXTOS.zonaTituloSoloFotos, descripcion: TEXTOS.zonaDescripcionSoloFotos, aceptar: "image/*" };
  }
  if (puedeSubirVideos && !puedeSubirFotos) {
    return { titulo: TEXTOS.zonaTituloSoloVideos, descripcion: TEXTOS.zonaDescripcionSoloVideos, aceptar: "video/*" };
  }
  return { titulo: TEXTOS.zonaTitulo, descripcion: TEXTOS.zonaDescripcion, aceptar: "image/*,video/*" };
}

/** Qué se dice cuando no hay nada para mostrar con ese filtro. */
function textoDelVacio(filtro: FiltroDeLaBiblioteca, hayArchivos: boolean, puedeSubir: boolean): string {
  if (filtro === "fotos" && hayArchivos) return TEXTOS.sinFotos;
  if (filtro === "videos" && hayArchivos) return TEXTOS.sinVideos;
  return puedeSubir ? TEXTOS.vacio : TEXTOS.vacioSinSubida;
}

/**
 * La biblioteca de fotos y videos: el filtro, la zona para soltar archivos y la grilla. La subida usa el
 * cajón de subida en lote de Payload, uno por biblioteca (`medios` o `videos`): `destinoDeLaSubida` decide
 * a cuál va lo que se suelta, y fotos con videos juntos se rechazan. Al terminar la subida se vuelve a leer
 * la página. Editar o borrar un archivo se hace desde su propia página (el borrado en lote está apagado en
 * el servidor), y un archivo en uso no se borra: el servidor lo dice.
 */
export function Biblioteca({
  archivos,
  mostrarUsos,
  puedeSubirFotos,
  puedeSubirVideos,
  rutaDelAdmin,
  verFotos,
  verVideos,
}: Props): React.ReactElement {
  const router = useRouter();
  const { openModal } = useModal();
  const { drawerSlug, setCollectionSlug, setInitialFiles, setOnSuccess } = useBulkUpload();
  const selectorDeArchivos = useRef<HTMLInputElement>(null);
  const [filtro, setFiltro] = useState<FiltroDeLaBiblioteca>("todo");
  const [encima, setEncima] = useState(false);
  const [rechazo, setRechazo] = useState<string | null>(null);

  const puedeSubir = puedeSubirFotos || puedeSubirVideos;
  const zona = textosDeLaZona(puedeSubirFotos, puedeSubirVideos);
  const visibles = filtrarArchivos(archivos, filtro);

  function subir(elegidos: FileList | null): void {
    const lote = Array.from(elegidos ?? []);
    if (lote.length === 0) return;
    const destino = destinoDeLaSubida(lote.map((archivo) => archivo.type));
    if (destino === "mezcla") return setRechazo(TEXTOS.mezcla);
    if (destino === "ninguno") return setRechazo(TEXTOS.ningunaFotoNiVideo);
    if (destino === "medios" && !puedeSubirFotos) return setRechazo(TEXTOS.sinPermisoParaFotos);
    if (destino === "videos" && !puedeSubirVideos) return setRechazo(TEXTOS.sinPermisoParaVideos);

    setRechazo(null);
    const transferencia = new DataTransfer();
    for (const archivo of lote) transferencia.items.add(archivo);
    setCollectionSlug(destino);
    setInitialFiles(transferencia.files);
    setOnSuccess(() => router.refresh());
    openModal(drawerSlug);
  }

  return (
    <>
      <header className="axs-encabezado">
        <h1 className="axs-encabezado__titulo" tabIndex={-1}>
          {TEXTOS.titulo}
        </h1>
        <p className="axs-encabezado__descripcion">{mostrarUsos ? TEXTOS.descripcion : TEXTOS.descripcionSinUsos}</p>
      </header>

      {verFotos && verVideos ? (
        <div className="axs-filtros" role="radiogroup" aria-label={TEXTOS.filtroEtiqueta}>
          {FILTROS.map(({ valor, etiqueta }) => (
            <label key={valor} className="axs-filtro">
              <input
                type="radio"
                name="filtro-de-la-biblioteca"
                value={valor}
                checked={filtro === valor}
                onChange={() => setFiltro(valor)}
              />
              <span>{etiqueta}</span>
            </label>
          ))}
        </div>
      ) : null}

      {puedeSubir ? (
        <section
          className={`axs-soltar${encima ? " axs-soltar--encima" : ""}`}
          onDragOver={(evento) => {
            evento.preventDefault();
            setEncima(true);
          }}
          onDragLeave={() => setEncima(false)}
          onDrop={(evento) => {
            evento.preventDefault();
            setEncima(false);
            subir(evento.dataTransfer.files);
          }}
        >
          <i className="ph ph-upload-simple axs-soltar__icono" aria-hidden="true" />
          <h2 className="axs-soltar__titulo">{zona.titulo}</h2>
          <p className="axs-soltar__descripcion">{zona.descripcion}</p>
          <button type="button" className="axs-boton axs-boton--secundario" onClick={() => selectorDeArchivos.current?.click()}>
            {TEXTOS.elegirArchivos}
          </button>
          <input
            ref={selectorDeArchivos}
            type="file"
            multiple
            accept={zona.aceptar}
            hidden
            onChange={(evento) => {
              subir(evento.target.files);
              // Para poder elegir otra vez el mismo archivo si se rechazó.
              evento.target.value = "";
            }}
          />
          {rechazo ? (
            <p className="axs-campo__error" role="alert">
              {rechazo}
            </p>
          ) : null}
        </section>
      ) : null}

      {visibles.length === 0 ? (
        <p className="axs-biblioteca__vacio">{textoDelVacio(filtro, archivos.length > 0, puedeSubir)}</p>
      ) : (
        <ul className="axs-grilla" aria-label={TEXTOS.listaEtiqueta}>
          {visibles.map((archivo) => (
            <li key={`${archivo.coleccion}:${archivo.id}`} className="axs-archivo">
              <a
                className="axs-archivo__enlace"
                href={formatAdminURL({ adminRoute: rutaDelAdmin, path: `/collections/${archivo.coleccion}/${archivo.id}` })}
              >
                {archivo.coleccion === "medios" ? (
                  // La foto la sirve la API del CMS tal como se subió: el optimizador de `next/image` no
                  // aporta nada acá, y pediría registrar el origen de cada despliegue.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="axs-archivo__medio" src={archivo.url} alt="" loading="lazy" decoding="async" />
                ) : archivo.miniatura ? (
                  // El cuadro que tomó el navegador al subir el video (tarea 18b): ya viene validado como JPEG.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="axs-archivo__medio axs-archivo__medio--cuadro" src={archivo.miniatura} alt="" loading="lazy" decoding="async" />
                ) : (
                  // Un video sin miniatura no carga nada en la grilla: un `<video>` pide sus metadatos al abrir
                  // la página (no tiene `loading="lazy"`) y en Safari puede quedar en blanco. La ficha es
                  // neutra, con su ícono; el nombre va abajo. Para verlo, se abre su página.
                  <span className="axs-archivo__medio axs-archivo__medio--video" aria-hidden="true">
                    <i className="ph ph-play-circle" />
                  </span>
                )}
                {archivo.esIlustrativa ? <span className="axs-archivo__marca">{TEXTOS.ilustrativa}</span> : null}
                <span className="axs-archivo__titulo">{archivo.titulo}</span>
                <span className="axs-archivo__detalle">{lineaDelArchivo(archivo, mostrarUsos)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
