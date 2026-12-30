import Link from "next/link";

/**
 * El enlace de texto de la vidriera (la maqueta aprobada, D63): el acento como texto, subrayado suave y una flecha de Phosphor que se corre
 * 3 px al pasar el puntero; con menos movimiento (o el estilo `sin-animacion`) no se mueve. 44 px de alto para el dedo. El texto es del
 * CMS. `prefetch={false}` para lo que lleva a otro layout raíz, como el alta.
 */
export function EnlaceConFlecha({ texto, href, prefetch }: { texto: string; href: string; prefetch?: false }) {
  return (
    <Link href={href} prefetch={prefetch} className="group inline-flex min-h-11 items-center gap-2 font-semibold text-[var(--acento-texto)] no-underline">
      <span className="underline decoration-[color-mix(in_srgb,var(--acento-texto)_40%,transparent)] decoration-1 underline-offset-[5px] group-hover:decoration-current">
        {texto}
      </span>
      <i
        aria-hidden="true"
        className="ph-light ph-arrow-right text-[1.05em] motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out motion-safe:group-hover:translate-x-[3px]"
      />
    </Link>
  );
}
