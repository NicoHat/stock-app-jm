import * as XLSX from "xlsx";

// "2026-11-28" → número de fecha de Excel (días desde 30/12/1899).
// Se calcula en UTC para que la zona horaria no corra el día.
function aFechaExcel(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(texto || ""));
  if (!m) return texto;
  const dias = (Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000;
  return dias;
}

/**
 * Exporta un listado de productos a un archivo .xlsx y dispara la descarga.
 *
 * @param {Array} productos - lista de productos
 * @param {string} nombreArchivo - nombre del archivo, sin extensión
 * @param {Array} columnas - [{ header: "Nombre columna", key: "campo" }]
 *   o [{ header: "Nombre columna", value: (producto) => ... }] para valores calculados.
 *   Con `fecha: true`, un valor "AAAA-MM-DD" se guarda como fecha real de Excel
 *   con formato dd/mm/aaaa (se puede ordenar y filtrar como fecha).
 * @param {Object} [opciones] - { sufijo: texto que reemplaza la fecha de hoy en el nombre }
 */
export function exportarExcel(productos, nombreArchivo, columnas, opciones = {}) {
  const filas = productos.map((p) => {
    const fila = {};
    columnas.forEach((col) => {
      const valor = col.value ? col.value(p) : p[col.key];
      fila[col.header] = col.fecha ? aFechaExcel(valor) : valor;
    });
    return fila;
  });

  const hoja = XLSX.utils.json_to_sheet(filas, { header: columnas.map((c) => c.header) });

  // Formato dd/mm/aaaa en las columnas de fecha
  columnas.forEach((col, c) => {
    if (!col.fecha) return;
    for (let r = 1; r <= filas.length; r++) {
      const celda = hoja[XLSX.utils.encode_cell({ r, c })];
      if (celda && celda.t === "n") celda.z = "dd/mm/yyyy";
    }
  });

  // Ancho de columnas según el contenido
  hoja["!cols"] = columnas.map((col) => {
    const largo = Math.max(
      col.header.length,
      ...filas.map((f) => (col.fecha ? 10 : String(f[col.header] ?? "").length))
    );
    return { wch: Math.min(Math.max(largo + 2, 8), 60) };
  });

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "Stock");

  const sufijo = opciones.sufijo || new Date().toISOString().slice(0, 10);
  XLSX.writeFile(libro, `${nombreArchivo}_${sufijo}.xlsx`);
}
