"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeFaq } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Icono } from "../../basicos/Icono";
import { useSeMueve } from "../../movimiento/seMueve";

export function Acordeon({ seccion }: PropiedadesDeSeccion<SeccionDeFaq>) {
  const [abierta, setAbierta] = useState(-1);

  return (
    <section
      id={anclaDe(seccion.tipo)}
      style={{
        fontFamily: "var(--fuente-texto)",
        position: "relative",
        padding: "clamp(80px,12vw,150px) clamp(20px,5vw,64px)",
        background: "var(--fondo)",
      }}
    >
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        <h2
          style={{
            fontFamily: "var(--fuente-titulos)",
            fontWeight: 500,
            fontSize: "clamp(30px,4.8vw,56px)",
            lineHeight: 1.04,
            letterSpacing: "-.01em",
            margin: "0 0 clamp(36px,5vw,52px)",
            color: "var(--texto)",
          }}
        >
          {seccion.titulo}
        </h2>

        <div>
          {seccion.items.map((item, i) => {
            const esta = abierta === i;
            return (
              <div key={i} style={{ borderTop: "1px solid var(--borde-tenue)" }}>
                <button
                  onClick={() => setAbierta(esta ? -1 : i)}
                  aria-expanded={esta}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 20,
                    background: "none",
                    border: "none",
                    padding: "clamp(22px,2.6vw,28px) 0",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span
                    style={{ fontFamily: "var(--fuente-titulos)", fontWeight: 500, fontSize: "clamp(20px,2.4vw,27px)", color: "var(--texto)", lineHeight: 1.2 }}
                  >
                    {item.pregunta}
                  </span>
                  <Icono nombre={esta ? "minus" : "plus"} size={24} style={{ flex: "0 0 auto" }} />
                </button>

                <AnimatePresence initial={false}>
                  {esta && (
                    <RespuestaDelAcordeon key="resp" texto={item.respuesta} />
                  )}
                </AnimatePresence>
              </div>
            );
          })}
          <div style={{ borderTop: "1px solid var(--borde-tenue)" }} />
        </div>
      </div>
    </section>
  );
}

/**
 * La respuesta abierta de una pregunta: entra y sale con alto y opacidad, salvo que no se mueva nada (el estilo
 * sin-animacion o un dispositivo que pidio menos movimiento): ahi aparece ya abierta y se va sin animar.
 */
export function RespuestaDelAcordeon({ texto }: { texto: string }) {
  const seMueve = useSeMueve();

  return (
    <motion.div
      initial={seMueve ? { height: 0, opacity: 0 } : false}
      animate={{ height: "auto", opacity: 1 }}
      exit={seMueve ? { height: 0, opacity: 0 } : undefined}
      transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
      style={{ overflow: "hidden" }}
    >
      <div style={{ padding: "0 0 clamp(24px,3vw,30px)", maxWidth: 640 }}>
        <p style={{ margin: 0, fontSize: "clamp(15px,1.5vw,17px)", lineHeight: 1.75, color: "var(--texto-secundario)" }}>
          {texto}
        </p>
      </div>
    </motion.div>
  );
}
