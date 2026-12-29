import { useId, type HTMLInputAutoCompleteAttribute, type ReactNode } from "react";
import { MensajeDeError } from "@/components/alta/MensajeDeError";
import { CLASE_DE_LA_ETIQUETA, CLASE_DEL_CAMPO } from "@/components/alta/estilos";

/**
 * Un campo de texto del alta: su etiqueta visible, el campo, una ayuda opcional y el error, que se lee en voz alta (`aria-live`) y marca el
 * campo (`aria-invalid`). El error se limpia al escribir, no en cada tecla: lo hace quien lo guarda (la validación es al mandar).
 */
export function Campo({
  nombre,
  etiqueta,
  valor,
  alCambiar,
  error,
  autoComplete,
  ejemplo,
  tipo = "text",
  modoDeEntrada,
  multilinea = false,
  largoMaximo,
  ayuda,
  accion,
  soloLectura = false,
}: {
  nombre: string;
  etiqueta: string;
  valor: string;
  alCambiar: (valor: string) => void;
  error: string | null;
  autoComplete?: HTMLInputAutoCompleteAttribute;
  ejemplo?: string;
  tipo?: "text" | "email" | "tel";
  modoDeEntrada?: "text" | "email" | "tel";
  multilinea?: boolean;
  /** El largo que acepta el CMS: el campo no deja escribir más. */
  largoMaximo?: number;
  ayuda?: string;
  /** Un botón junto al campo (por ejemplo «Uso mi nombre»). */
  accion?: ReactNode;
  /** Se ve y se lee, pero no se escribe: lo que la persona está confirmando. */
  soloLectura?: boolean;
}) {
  const id = useId();
  const idDelError = `${id}-error`;
  const idDeLaAyuda = `${id}-ayuda`;
  const propiedades = {
    id,
    name: nombre,
    value: valor,
    placeholder: ejemplo,
    autoComplete,
    maxLength: largoMaximo,
    readOnly: soloLectura,
    "aria-invalid": error === null ? undefined : (true as const),
    "aria-describedby": ayuda === undefined ? idDelError : `${idDeLaAyuda} ${idDelError}`,
    className: CLASE_DEL_CAMPO,
  };
  return (
    <div className="mb-1">
      <label htmlFor={id} className={CLASE_DE_LA_ETIQUETA}>
        {etiqueta}
      </label>
      {ayuda === undefined ? null : (
        <p id={idDeLaAyuda} className="m-0 mb-2 text-sm text-[var(--texto-secundario)]">
          {ayuda}
        </p>
      )}
      {multilinea ? (
        <textarea {...propiedades} rows={4} onChange={(evento) => alCambiar(evento.target.value)} />
      ) : (
        <input
          {...propiedades}
          type={tipo}
          inputMode={modoDeEntrada}
          autoCapitalize={tipo === "email" ? "none" : undefined}
          autoCorrect={tipo === "email" ? "off" : undefined}
          spellCheck={tipo === "email" ? false : undefined}
          onChange={(evento) => alCambiar(evento.target.value)}
        />
      )}
      <MensajeDeError id={idDelError} mensaje={error} />
      {accion}
    </div>
  );
}
