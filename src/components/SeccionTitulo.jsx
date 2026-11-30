// src/components/SeccionTitulo.jsx
// Encabezado grande para separar grupos de productos (ej. "Palta").
export default function SeccionTitulo({ emoji, titulo, detalle, destacado = false }) {
  return (
    <div
      className={`flex items-end justify-between gap-3 mt-3 pb-2 border-b-2 ${
        destacado ? "border-emerald-500" : "border-gray-200"
      }`}
    >
      <h2
        className={`flex items-center gap-2 font-bold leading-none ${
          destacado ? "text-[26px] text-emerald-700" : "text-[18px] text-gray-700"
        }`}
      >
        {emoji && <span>{emoji}</span>}
        {titulo}
      </h2>
      {detalle && <span className="text-[12px] text-gray-500 whitespace-nowrap">{detalle}</span>}
    </div>
  );
}
