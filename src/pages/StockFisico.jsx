import { useState, useMemo } from "react";
import { useInventario } from "../hooks/useInventario";
import { compartirPDF, compartirWhatsApp, compartirEmail } from "../utils/exportPDF";
import { exportarExcel } from "../utils/exportExcel";
import ConteoBar from "../components/ConteoBar";
import ProductCard from '../components/ProductCard';
import PaltaCard from '../components/PaltaCard';
import DecomisoPalta from '../components/DecomisoPalta';
import SeccionTitulo from '../components/SeccionTitulo';
import { conTotalesPalta, marcasConocidas, preciosConocidos } from '../utils/palta';
import { useBorrador } from "../hooks/useBorrador";

// ─── Helpers ───────────────────────────────────────────────────────
const fmt = (n) =>
  "$" + Number(n).toLocaleString("es-AR", { minimumFractionDigits: 0 });

// ─── Métricas ───────────────────────────────────────────────────────
function MetricCard({ label, value, accent = false }) {
  return (
    <div className="bg-gray-50 rounded-xl p-4 flex flex-col gap-1">
      <p className="text-[11px] text-gray-400 uppercase tracking-wide font-medium">{label}</p>
      <p className={`text-2xl font-medium ${accent ? "text-emerald-600" : "text-gray-900"}`}>
        {value}
      </p>
    </div>
  );
}

// ─── Pantalla compartir ─────────────────────────────────────────────
function Compartir({ productos }) {
  const empresa = "JUALMAL";

  const botones = [
    {
      icon: "📄",
      label: "Generar y compartir PDF",
      desc: "Abre el menú nativo del celular (WhatsApp, Drive, email...)",
      onClick: () => compartirPDF(productos, empresa),
    },
    {
      icon: "📊",
      label: "Exportar a Excel",
      desc: "Descarga un archivo .xlsx con todo el inventario",
      onClick: () => exportarExcel(productos, "stock_fisico", [
        { header: "Producto", key: "nombre" },
        { header: "Categoría", key: "categoria" },
        { header: "Cantidad", key: "cantidad" },
        { header: "Unidad", key: "unidad" },
        { header: "Precio costo", key: "precio" },
        { header: "Subtotal", value: (p) => (p.cantidad || 0) * (p.precio || 0) },
        {
          header: "Detalle por marca",
          value: (p) => (p.marcas || []).map((m) => `${m.marca || "Sin marca"}: ${m.kg} ${p.unidad || "kg"}`).join(" | "),
        },
      ]),
    },
    {
      icon: "💬",
      label: "Enviar resumen por WhatsApp",
      desc: "Texto con todos los productos y el total",
      onClick: () => compartirWhatsApp(productos, empresa),
    },
    {
      icon: "📧",
      label: "Enviar por email",
      desc: "Abre tu app de email con el resumen listo",
      onClick: () => compartirEmail(productos, empresa),
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] text-gray-400">
        Generá el PDF y compartilo por WhatsApp, email, o cualquier app instalada en el celular.
      </p>
      {botones.map((btn) => (
        <button
          key={btn.label}
          onClick={btn.onClick}
          className="flex items-center gap-3 w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-left hover:border-gray-300 active:scale-[0.99] transition-all"
        >
          <span className="text-2xl">{btn.icon}</span>
          <div>
            <p className="text-[14px] font-medium text-gray-900">{btn.label}</p>
            <p className="text-[12px] text-gray-400">{btn.desc}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

// ─── App principal ──────────────────────────────────────────────────
const fmtKgTotal = (lista) =>
  lista.reduce((a, p) => a + (Number(p.cantidad) || 0), 0)
    .toLocaleString("es-AR", { maximumFractionDigits: 2 });

export default function App() {
  const { productos: productosBase, loading, guardarCambios } = useInventario();
  // Las ediciones quedan en el celular hasta tocar "Guardar stock"
  const { productos: productosEditados, cambios, pendientes, editar, descartar, guardar } = useBorrador("fisico", productosBase);
  // Palta: la cantidad y el precio de cada calibre salen de la suma de sus marcas
  const productos = useMemo(() => productosEditados.map(conTotalesPalta), [productosEditados]);
  const sugerenciasMarcas = useMemo(() => marcasConocidas(productosBase), [productosBase]);
  const preciosMarcas = useMemo(() => preciosConocidos(productosBase), [productosBase]);
  const [tab, setTab] = useState("inventario");
  const [busqueda, setBusqueda] = useState("");
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400 text-sm">Cargando inventario...</p>
      </div>
    );
  }

  // Filtrar por nombre o categoría
  const productosFiltrados = productos
    .filter((p) =>
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.categoria || "").toLowerCase().includes(busqueda.toLowerCase())
    )
    .sort((a, b) => {
      const catA = (a.categoria || "Sin categoría").toLowerCase();
      const catB = (b.categoria || "Sin categoría").toLowerCase();
      if (catA !== catB) return catA.localeCompare(catB);
      return a.nombre.localeCompare(b.nombre);
    });
  // Palta (calibres por marca) va primero, en su propia sección
  const paltasFiltradas = productosFiltrados.filter((p) => p.por_marca);
  const otrosFiltrados = productosFiltrados.filter((p) => !p.por_marca);

  const valorTotal = productos.reduce((a, p) => a + (p.cantidad || 0) * (p.precio || 0), 0);
  const tabs = ["inventario", "compartir"];

  return (
    <div className="min-h-screen bg-white max-w-sm mx-auto flex flex-col">
      {/* Header sticky */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 pt-4 pb-3">
        <div className="flex items-center gap-2 mb-0.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-700">
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
            <path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>
          </svg>
          <h1 className="text-[18px] font-medium text-gray-900">Control de stock diario Jualmal</h1>
        </div>
        <p className="text-xs text-gray-400 mb-3">JUALMAL</p>

        {/* Tabs */}
        <div className="flex gap-2">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-full text-[13px] border transition-all capitalize ${
                tab === t
                  ? "bg-gray-900 text-white border-gray-900"
                  : "border-gray-200 text-gray-500 hover:border-gray-300"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Buscador */}
        {tab === "inventario" && (
          <div className="relative mt-3">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              width="15" height="15" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.3-4.3"/>
            </svg>
            <input
              type="text"
              placeholder="Buscar por nombre o categoría..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full border border-gray-200 rounded-lg pl-9 pr-8 py-2 text-[14px] text-gray-900 focus:outline-none focus:border-gray-400 transition-colors"
            />
            {busqueda && (
              <button
                onClick={() => setBusqueda("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none"
              >
                ×
              </button>
            )}
          </div>
        )}
      </div>

      {/* Contenido */}
      <div className="flex-1 px-4 py-4 flex flex-col gap-3 pb-28">
        {tab === "inventario" && (
          <>
            {/* ─── Decomiso de palta (arriba de todo) ─── */}
            <DecomisoPalta />

            <div className="grid grid-cols-2 gap-3">
              <MetricCard label="Productos" value={productos.length} />
              <MetricCard label="Valor total" value={fmt(valorTotal)} accent />
            </div>

            <ConteoBar
              tipo="fisico"
              pendientes={pendientes}
              onGuardar={() => guardar(guardarCambios)}
              onDescartar={descartar}
            />

            {busqueda && (
              <p className="text-[12px] text-gray-400">
                {productosFiltrados.length === 0
                  ? `Sin resultados para "${busqueda}"`
                  : `${productosFiltrados.length} resultado${productosFiltrados.length !== 1 ? "s" : ""} para "${busqueda}"`}
              </p>
            )}

            {productosFiltrados.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <p className="text-4xl mb-2">{busqueda ? "🔍" : "📦"}</p>
                <p className="text-sm">
                  {busqueda
                    ? `No encontramos "${busqueda}"`
                    : "Sin productos aún."}
                </p>
              </div>
            ) : (
              <>
                {/* ─── Palta: primero y separada del resto ─── */}
                {paltasFiltradas.length > 0 && (
                  <>
                    <SeccionTitulo
                      emoji="🥑"
                      titulo="Palta"
                      detalle={`${fmtKgTotal(paltasFiltradas)} kg en total`}
                      destacado
                    />
                    {paltasFiltradas.map((p) => (
                      <PaltaCard
                        key={p.id}
                        producto={p}
                        onUpdate={editar}
                        modificado={!!cambios[p.id]}
                        sugerencias={sugerenciasMarcas}
                        precios={preciosMarcas}
                      />
                    ))}
                  </>
                )}

                {/* ─── Resto de los productos ─── */}
                {otrosFiltrados.length > 0 && (
                  <>
                    {paltasFiltradas.length > 0 && (
                      <SeccionTitulo
                        titulo="Otros productos"
                        detalle={`${otrosFiltrados.length} producto${otrosFiltrados.length !== 1 ? "s" : ""}`}
                      />
                    )}
                    {otrosFiltrados.map((p) => (
                      <ProductCard
                        key={p.id}
                        producto={p}
                        onUpdate={editar}
                        modificado={!!cambios[p.id]}
                      />
                    ))}
                  </>
                )}
              </>
            )}

          </>
        )}

        {tab === "compartir" && <Compartir productos={productos} />}
      </div>
    </div>
  );
}