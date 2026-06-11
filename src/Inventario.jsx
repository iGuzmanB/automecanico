import { useState, useMemo } from "react";

const STORAGE_KEY = "automech_inventario";

function getInventario() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}
function saveInventario(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&display=swap');
  @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
  @keyframes slideIn { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:translateX(0)} }
  .row-inv:hover { background: #14141E !important; }
  .row-inv { transition: background 0.15s; }
  .btn-accion:hover { opacity: 0.85; transform: scale(0.97); }
  .btn-accion { transition: all 0.15s; }
  .campo-inv:focus { border-color: #00B86B !important; outline: none; }
`;

const CATEGORIAS = ["Motor","Frenos","Suspensión","Eléctrico","Transmisión","Carrocería","Filtros","Aceites","Otro"];

export default function Inventario({ mecanicos = [] }) {
  const [items, setItems] = useState(getInventario);
  const [tab, setTab] = useState("lista"); // lista | entrada | salida | alertas
  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("Todos");

  // Formulario entrada
  const [fNombre, setFNombre] = useState("");
  const [fCategoria, setFCategoria] = useState("Motor");
  const [fMarca, setFMarca] = useState("");
  const [fCantidad, setFCantidad] = useState("");
  const [fPrecio, setFPrecio] = useState("");
  const [fMinimo, setFMinimo] = useState("5");
  const [fNotas, setFNotas] = useState("");

  // Formulario salida
  const [sProducto, setSProducto] = useState("");
  const [sCantidad, setSCantidad] = useState("");
  const [sVendedor, setSVendedor] = useState("");
  const [sMotivo, setSMotivo] = useState("Servicio en orden");

  const [mensaje, setMensaje] = useState(null);

  const mostrarMensaje = (txt, tipo = "ok") => {
    setMensaje({ txt, tipo });
    setTimeout(() => setMensaje(null), 3000);
  };

  // Alertas — productos con stock <= mínimo
  const alertas = useMemo(() => items.filter(i => i.stock <= (i.minimo || 5)), [items]);

  // Lista filtrada
  const listaFiltrada = useMemo(() => {
    return items
      .filter(i => filtroCategoria === "Todos" || i.categoria === filtroCategoria)
      .filter(i => i.nombre.toLowerCase().includes(busqueda.toLowerCase()) || (i.marca||"").toLowerCase().includes(busqueda.toLowerCase()));
  }, [items, busqueda, filtroCategoria]);

  const agregarProducto = () => {
    if (!fNombre.trim() || !fCantidad || parseInt(fCantidad) <= 0) {
      mostrarMensaje("⚠️ Nombre y cantidad son requeridos", "error"); return;
    }
    const nuevo = {
      id: Date.now(),
      nombre: fNombre.trim(),
      categoria: fCategoria,
      marca: fMarca.trim(),
      stock: parseInt(fCantidad),
      precio: parseFloat(fPrecio) || 0,
      minimo: parseInt(fMinimo) || 5,
      notas: fNotas.trim(),
      movimientos: [{
        tipo: "entrada",
        cantidad: parseInt(fCantidad),
        fecha: new Date().toISOString(),
        quien: "Registro inicial",
        motivo: "Entrada inicial de inventario",
      }],
      creadoEn: new Date().toISOString(),
    };
    const nuevo_items = [nuevo, ...items];
    setItems(nuevo_items);
    saveInventario(nuevo_items);
    setFNombre(""); setFMarca(""); setFCantidad(""); setFPrecio(""); setFNotas(""); setFMinimo("5");
    mostrarMensaje("✅ Producto agregado al inventario");
    setTab("lista");
  };

  const registrarSalida = () => {
    if (!sProducto || !sCantidad || !sVendedor.trim()) {
      mostrarMensaje("⚠️ Completa todos los campos", "error"); return;
    }
    const idx = items.findIndex(i => i.id === parseInt(sProducto));
    if (idx === -1) return;
    const item = items[idx];
    if (item.stock < parseInt(sCantidad)) {
      mostrarMensaje(`⚠️ Solo hay ${item.stock} piezas disponibles`, "error"); return;
    }
    const nuevoStock = item.stock - parseInt(sCantidad);
    const updItems = items.map((i, ix) => ix === idx ? {
      ...i,
      stock: nuevoStock,
      movimientos: [...(i.movimientos || []), {
        tipo: "salida",
        cantidad: parseInt(sCantidad),
        fecha: new Date().toISOString(),
        quien: sVendedor.trim(),
        motivo: sMotivo,
      }]
    } : i);
    setItems(updItems);
    saveInventario(updItems);
    setSProducto(""); setSCantidad(""); setSVendedor(""); setSMotivo("Servicio en orden");
    if (nuevoStock <= (item.minimo || 5)) {
      mostrarMensaje(`⚠️ ¡Alerta! ${item.nombre} tiene solo ${nuevoStock} piezas — Necesita resurtido`, "warn");
    } else {
      mostrarMensaje("✅ Salida registrada correctamente");
    }
    setTab("lista");
  };

  const eliminarProducto = (id) => {
    if (!confirm("¿Eliminar este producto del inventario?")) return;
    const f = items.filter(i => i.id !== id);
    setItems(f); saveInventario(f);
  };

  const colorStock = (stock, minimo) => {
    if (stock <= 0) return { color:"#FF2222", bg:"#FF000015", label:"Sin stock" };
    if (stock <= (minimo || 5)) return { color:"#FF9900", bg:"#FF990015", label:"Bajo" };
    return { color:"#00CC66", bg:"#00CC6615", label:"OK" };
  };

  const S = {
    wrap: { background:"#0D0D0F", minHeight:"100vh", fontFamily:"'Nunito',sans-serif", color:"#F0F0F0" },
    header: { background:"#111116", borderBottom:"1px solid #1E1E2E", padding:"14px 20px" },
    main: { maxWidth:900, margin:"0 auto", padding:"20px 16px" },
    card: { background:"#111116", border:"1px solid #1E1E2E", borderRadius:16, padding:20, marginBottom:16 },
    tab: (a) => ({ background:a?"#00B86B":"transparent", color:a?"#fff":"#666", border:"none", borderRadius:10, padding:"8px 16px", fontSize:13, fontWeight:a?800:600, cursor:"pointer", fontFamily:"inherit", transition:"all 0.2s" }),
    input: { width:"100%", background:"#0A0A0F", border:"2px solid #1E1E2E", color:"#F0F0F0", borderRadius:10, padding:"10px 13px", fontSize:13, fontFamily:"inherit", boxSizing:"border-box" },
    select: { width:"100%", background:"#0A0A0F", border:"2px solid #1E1E2E", color:"#F0F0F0", borderRadius:10, padding:"10px 13px", fontSize:13, fontFamily:"inherit", cursor:"pointer" },
    lbl: { fontSize:11, color:"#26D07C", fontWeight:800, textTransform:"uppercase", letterSpacing:0.8, marginBottom:5, display:"block" },
    btn: { background:"linear-gradient(135deg,#00B86B,#26D07C)", color:"#fff", border:"none", borderRadius:10, padding:"11px 18px", fontSize:14, fontWeight:800, cursor:"pointer", fontFamily:"inherit" },
    btnSec: { background:"#1E1E2E", color:"#888", border:"1px solid #2A2A3E", borderRadius:10, padding:"11px 18px", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"inherit" },
    grid2: { display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:12, marginBottom:14 },
  };

  return (
    <div style={S.wrap}>
      <style>{css}</style>

      {/* HEADER */}
      <div style={S.header}>
        <div style={{ maxWidth:900, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:10 }}>
          <div>
            <div style={{ fontSize:18, fontWeight:900 }}>📦 Inventario de Refacciones</div>
            <div style={{ fontSize:12, color:"#555" }}>{items.length} productos · {alertas.length > 0 ? <span style={{ color:"#FF9900" }}>⚠️ {alertas.length} en alerta</span> : <span style={{ color:"#00CC66" }}>✅ Todo en orden</span>}</div>
          </div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            {["lista","entrada","salida","alertas"].map(t => (
              <button key={t} style={S.tab(tab===t)} onClick={() => setTab(t)}>
                {t==="lista"?"📋 Lista":t==="entrada"?"➕ Entrada":t==="salida"?"➖ Salida":"🔔 Alertas"}
                {t==="alertas" && alertas.length > 0 && (
                  <span style={{ background:"#FF9900", color:"#fff", borderRadius:"50%", width:18, height:18, fontSize:11, fontWeight:900, display:"inline-flex", alignItems:"center", justifyContent:"center", marginLeft:6 }}>{alertas.length}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MENSAJE */}
      {mensaje && (
        <div style={{ position:"fixed", top:16, left:"50%", transform:"translateX(-50%)", zIndex:9999, background: mensaje.tipo==="error"?"#2A0A0A":mensaje.tipo==="warn"?"#2A1A00":"#0A2A0A", border:`1px solid ${mensaje.tipo==="error"?"#FF4444":mensaje.tipo==="warn"?"#FF9900":"#00CC66"}`, borderRadius:14, padding:"12px 20px", color: mensaje.tipo==="error"?"#FF4444":mensaje.tipo==="warn"?"#FF9900":"#00CC66", fontWeight:800, fontSize:14, boxShadow:"0 8px 30px #0005", animation:"slideIn 0.3s ease", maxWidth:380, textAlign:"center" }}>
          {mensaje.txt}
        </div>
      )}

      <div style={S.main}>

        {/* ══ LISTA ══ */}
        {tab === "lista" && (
          <div style={{ animation:"fadeUp 0.4s ease" }}>
            {/* Búsqueda y filtros */}
            <div style={{ ...S.card, padding:"14px 16px" }}>
              <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                <input className="campo-inv" style={{...S.input, flex:1, minWidth:180}} placeholder="🔍 Buscar producto o marca..." value={busqueda} onChange={e=>setBusqueda(e.target.value)} />
                <select className="campo-inv" style={{...S.select, width:"auto"}} value={filtroCategoria} onChange={e=>setFiltroCategoria(e.target.value)}>
                  <option value="Todos">Todas las categorías</option>
                  {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>

            {listaFiltrada.length === 0 ? (
              <div style={{ ...S.card, textAlign:"center", padding:"40px 20px", color:"#333" }}>
                <div style={{ fontSize:48, marginBottom:12 }}>📦</div>
                <div style={{ fontSize:16, fontWeight:800, marginBottom:8 }}>Sin productos en inventario</div>
                <div style={{ fontSize:13, marginBottom:16 }}>Agrega tu primera refacción</div>
                <button style={S.btn} onClick={() => setTab("entrada")}>➕ Agregar Producto</button>
              </div>
            ) : (
              <div style={S.card}>
                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                  <thead>
                    <tr>
                      {["Producto","Categoría","Marca","Stock","Precio","Estado",""].map(h => (
                        <th key={h} style={{ textAlign:"left", padding:"8px 10px", color:"#555", fontSize:11, textTransform:"uppercase", letterSpacing:0.5, borderBottom:"1px solid #1E1E2E" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {listaFiltrada.map(item => {
                      const cs = colorStock(item.stock, item.minimo);
                      return (
                        <tr key={item.id} className="row-inv" style={{ background:"transparent" }}>
                          <td style={{ padding:"10px", borderBottom:"1px solid #141420" }}>
                            <div style={{ fontWeight:800, color:"#E0E0E0" }}>{item.nombre}</div>
                            {item.notas && <div style={{ fontSize:11, color:"#555" }}>{item.notas}</div>}
                          </td>
                          <td style={{ padding:"10px", borderBottom:"1px solid #141420" }}>
                            <span style={{ background:"#1A1A2E", borderRadius:6, padding:"2px 8px", fontSize:11, color:"#888" }}>{item.categoria}</span>
                          </td>
                          <td style={{ padding:"10px", borderBottom:"1px solid #141420", color:"#888", fontSize:12 }}>{item.marca || "—"}</td>
                          <td style={{ padding:"10px", borderBottom:"1px solid #141420" }}>
                            <span style={{ fontWeight:900, fontSize:16, color: cs.color }}>{item.stock}</span>
                            <span style={{ fontSize:10, color:"#444", marginLeft:4 }}>pzas</span>
                          </td>
                          <td style={{ padding:"10px", borderBottom:"1px solid #141420", color:"#FF9900", fontWeight:700 }}>
                            {item.precio ? `$${item.precio.toFixed(2)}` : "—"}
                          </td>
                          <td style={{ padding:"10px", borderBottom:"1px solid #141420" }}>
                            <span style={{ background:cs.bg, color:cs.color, borderRadius:8, padding:"3px 10px", fontSize:11, fontWeight:800 }}>
                              {item.stock <= 0 ? "⛔ Sin stock" : item.stock <= (item.minimo||5) ? "⚠️ Bajo" : "✅ OK"}
                            </span>
                          </td>
                          <td style={{ padding:"10px", borderBottom:"1px solid #141420" }}>
                            <button className="btn-accion" onClick={() => eliminarProducto(item.id)}
                              style={{ background:"none", border:"none", color:"#333", cursor:"pointer", fontSize:16, padding:"2px 6px" }}>✕</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ══ ENTRADA ══ */}
        {tab === "entrada" && (
          <div style={{ ...S.card, animation:"fadeUp 0.4s ease" }}>
            <div style={{ fontSize:18, fontWeight:900, marginBottom:4 }}>➕ Registrar Entrada</div>
            <div style={{ fontSize:13, color:"#555", marginBottom:20 }}>Agrega una nueva refacción o aumenta el stock</div>

            <div style={S.grid2}>
              <div style={{ gridColumn:"span 2" }}>
                <span style={S.lbl}>Nombre del Producto *</span>
                <input className="campo-inv" style={S.input} placeholder="Ej: Filtro de aceite Bosch" value={fNombre} onChange={e=>setFNombre(e.target.value)} />
              </div>
              <div>
                <span style={S.lbl}>Categoría</span>
                <select className="campo-inv" style={S.select} value={fCategoria} onChange={e=>setFCategoria(e.target.value)}>
                  {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <span style={S.lbl}>Marca</span>
                <input className="campo-inv" style={S.input} placeholder="Ej: Bosch, Mann, NGK..." value={fMarca} onChange={e=>setFMarca(e.target.value)} />
              </div>
              <div>
                <span style={S.lbl}>Cantidad *</span>
                <input className="campo-inv" style={S.input} type="number" min="1" placeholder="Ej: 10" value={fCantidad} onChange={e=>setFCantidad(e.target.value)} />
              </div>
              <div>
                <span style={S.lbl}>Precio Unitario (MXN)</span>
                <input className="campo-inv" style={S.input} type="number" min="0" placeholder="Ej: 150.00" value={fPrecio} onChange={e=>setFPrecio(e.target.value)} />
              </div>
              <div>
                <span style={S.lbl}>Mínimo para alerta</span>
                <input className="campo-inv" style={S.input} type="number" min="1" placeholder="5" value={fMinimo} onChange={e=>setFMinimo(e.target.value)} />
              </div>
              <div style={{ gridColumn:"span 2" }}>
                <span style={S.lbl}>Notas (opcional)</span>
                <input className="campo-inv" style={S.input} placeholder="Ej: Para motor 1.6L, compatible con..." value={fNotas} onChange={e=>setFNotas(e.target.value)} />
              </div>
            </div>

            <div style={{ background:"#0A1A0A", border:"1px solid #1A3A1A", borderRadius:12, padding:"10px 14px", marginBottom:16, fontSize:12, color:"#446644" }}>
              🔔 Se enviará una alerta cuando el stock baje de <strong style={{color:"#FF9900"}}>{fMinimo || 5} piezas</strong>
            </div>

            <div style={{ display:"flex", gap:10 }}>
              <button style={S.btn} onClick={agregarProducto}>✅ Registrar Entrada</button>
              <button style={S.btnSec} onClick={() => setTab("lista")}>Cancelar</button>
            </div>
          </div>
        )}

        {/* ══ SALIDA ══ */}
        {tab === "salida" && (
          <div style={{ ...S.card, animation:"fadeUp 0.4s ease" }}>
            <div style={{ fontSize:18, fontWeight:900, marginBottom:4 }}>➖ Registrar Salida</div>
            <div style={{ fontSize:13, color:"#555", marginBottom:20 }}>Registra cuando se usa o vende una refacción</div>

            <div style={S.grid2}>
              <div style={{ gridColumn:"span 2" }}>
                <span style={S.lbl}>Producto *</span>
                <select className="campo-inv" style={S.select} value={sProducto} onChange={e=>setSProducto(e.target.value)}>
                  <option value="">— Seleccionar producto —</option>
                  {items.filter(i=>i.stock>0).map(i => (
                    <option key={i.id} value={i.id}>{i.nombre} {i.marca?`(${i.marca})`:""} — Stock: {i.stock} pzas</option>
                  ))}
                </select>
              </div>
              <div>
                <span style={S.lbl}>Cantidad *</span>
                <input className="campo-inv" style={S.input} type="number" min="1" placeholder="1" value={sCantidad} onChange={e=>setSCantidad(e.target.value)} />
              </div>
              <div>
                <span style={S.lbl}>Mecánico / Vendedor *</span>
                <select className="campo-inv" style={S.select} value={sVendedor} onChange={e=>setSVendedor(e.target.value)}>
                  <option value="">— Seleccionar —</option>
                  {mecanicos.map(m => <option key={m.id} value={m.nombre}>{m.nombre}</option>)}
                  <option value="Propietario">Propietario</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
              <div style={{ gridColumn:"span 2" }}>
                <span style={S.lbl}>Motivo</span>
                <select className="campo-inv" style={S.select} value={sMotivo} onChange={e=>setSMotivo(e.target.value)}>
                  <option>Servicio en orden</option>
                  <option>Venta directa</option>
                  <option>Garantía</option>
                  <option>Merma / Daño</option>
                  <option>Otro</option>
                </select>
              </div>
            </div>

            {/* Preview del producto seleccionado */}
            {sProducto && (() => {
              const item = items.find(i => i.id === parseInt(sProducto));
              if (!item) return null;
              const cs = colorStock(item.stock, item.minimo);
              const restante = item.stock - (parseInt(sCantidad) || 0);
              return (
                <div style={{ background:"#0A0F1A", border:"1px solid #1E2030", borderRadius:12, padding:"12px 16px", marginBottom:16 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <span style={{ fontWeight:800, color:"#D0D0D0" }}>{item.nombre}</span>
                    <span style={{ background:cs.bg, color:cs.color, borderRadius:8, padding:"2px 10px", fontSize:12, fontWeight:800 }}>
                      Stock actual: {item.stock}
                    </span>
                  </div>
                  {sCantidad && (
                    <div style={{ marginTop:8, fontSize:13 }}>
                      Stock después de la salida: <strong style={{ color: restante<=0?"#FF2222":restante<=(item.minimo||5)?"#FF9900":"#00CC66" }}>{restante} pzas</strong>
                      {restante <= (item.minimo||5) && restante > 0 && <span style={{ color:"#FF9900", marginLeft:8, fontSize:12 }}>⚠️ Quedará en alerta de resurtido</span>}
                      {restante <= 0 && <span style={{ color:"#FF2222", marginLeft:8, fontSize:12 }}>⛔ Se agotará el stock</span>}
                    </div>
                  )}
                </div>
              );
            })()}

            <div style={{ display:"flex", gap:10 }}>
              <button style={S.btn} onClick={registrarSalida}>✅ Registrar Salida</button>
              <button style={S.btnSec} onClick={() => setTab("lista")}>Cancelar</button>
            </div>
          </div>
        )}

        {/* ══ ALERTAS ══ */}
        {tab === "alertas" && (
          <div style={{ animation:"fadeUp 0.4s ease" }}>
            {alertas.length === 0 ? (
              <div style={{ ...S.card, textAlign:"center", padding:"40px 20px" }}>
                <div style={{ fontSize:48, marginBottom:12 }}>✅</div>
                <div style={{ fontSize:18, fontWeight:900, color:"#00CC66", marginBottom:8 }}>¡Todo en orden!</div>
                <div style={{ fontSize:13, color:"#446644" }}>Todos los productos tienen stock suficiente</div>
              </div>
            ) : (
              <>
                <div style={{ ...S.card, background:"#1A0A00", border:"1px solid #FF990030", padding:"14px 16px", marginBottom:12 }}>
                  <div style={{ fontSize:15, fontWeight:900, color:"#FF9900" }}>
                    ⚠️ {alertas.length} producto{alertas.length>1?"s":""} {alertas.length>1?"necesitan":"necesita"} resurtido
                  </div>
                  <div style={{ fontSize:12, color:"#886644", marginTop:4 }}>
                    Estos productos tienen 5 o menos piezas en stock
                  </div>
                </div>
                {alertas.map(item => {
                  const cs = colorStock(item.stock, item.minimo);
                  return (
                    <div key={item.id} style={{ ...S.card, border:`1px solid ${cs.color}30`, background:"#0D0A08" }}>
                      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:10 }}>
                        <div>
                          <div style={{ fontWeight:900, fontSize:15, color:"#E0D0C0", marginBottom:2 }}>{item.nombre}</div>
                          <div style={{ fontSize:12, color:"#886644" }}>{item.categoria} {item.marca?`· ${item.marca}`:""}</div>
                        </div>
                        <div style={{ textAlign:"right" }}>
                          <div style={{ fontSize:28, fontWeight:900, color: cs.color }}>{item.stock}</div>
                          <div style={{ fontSize:11, color:"#666" }}>piezas restantes</div>
                        </div>
                      </div>
                      <div style={{ marginTop:10, background:"#1A1208", borderRadius:10, padding:"8px 12px", fontSize:12, color:"#886633", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                        <span>Mínimo configurado: <strong>{item.minimo || 5} pzas</strong></span>
                        <button style={{ background:"linear-gradient(135deg,#00B86B,#26D07C)", color:"#fff", border:"none", borderRadius:8, padding:"5px 14px", fontSize:12, fontWeight:800, cursor:"pointer", fontFamily:"inherit" }}
                          onClick={() => setTab("entrada")}>
                          + Resurtir
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
