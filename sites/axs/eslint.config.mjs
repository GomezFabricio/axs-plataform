import coreWebVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  { ignores: [".next/**", "node_modules/**"] },
  ...coreWebVitals,
  {
    // La marca de la cabecera del marco (del 6) lleva al inicio con un <a>: la cabecera se dibuja en los dos layouts raíz, y desde el
    // alta ir al inicio de la vidriera es una carga completa igual (D34). Desde que la vidriera tiene su página `/` (tarea 8), la regla
    // de Next lo marca; la cabecera del 6 no se toca (D90).
    files: ["components/CabeceraDeAxs.tsx"],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
];

export default eslintConfig;
