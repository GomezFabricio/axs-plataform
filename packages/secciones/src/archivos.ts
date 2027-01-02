/**
 * ¿Hay un archivo? El CMS trata como ausente a un archivo que es de otro cliente o que ya no existe, y lo manda
 * con la `url` vacía. Un componente que dependa de un archivo ausente se saca antes que dibujar una caja en blanco.
 */
export function hayArchivo(archivo: { url: string }): boolean {
  return archivo.url.trim() !== "";
}
