import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabase";

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&display=swap');
  @keyframes slideDown { from{opacity:0;transform:translateY(-30px) scale(0.95)} to{opacity:1;transform:translateY(0) scale(1)} }
  @keyframes fadeIn { from{opacity:0} to{opacity:1} }
  @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.04)} }
  @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
  @keyframes ring { 0%,100%{transform:rotate(0deg)} 10%{transform:rotate(-15deg)} 20%{transform:rotate(15deg)} 30%{transform:rotate(-10deg)} 40%{transform:rotate(10deg)} 50%{transform:rotate(0deg)} }
  .alerta-popup { animation: slideDown 0.5s cubic-bezier(0.34,1.56,0.64,1) both; }
  .accept-btn { transition: transform 0.15s, box-shadow 0.15s; }
  .accept-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px #00CC6650 !important; }
  .reject-btn:hover { opacity: 0.7; }
`;

// Sonido de alerta usando Web Audio API
function playAlertSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.15, 0.3].forEach(t => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.3, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.12);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + 0.12);
    });
  } catch {}
}

export default function MecanicoAlertas({ mecanicoActual }) {
  const [solicitudes, setSolicitudes] = useState([]);
  const [alertaActiva, setAlertaActiva] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [historial, setHistorial] = useState([]);
  const [mostrarPanel, setMostrarPanel] = useState(false);
  const prevCount = useRef(0);

  // Escuchar solicitudes pendientes en tiempo real
  useEffect(() => {
    // Cargar solicitudes existentes
    const cargar = async () => {
      const { data } = await supabase.from("solicitudes")
        .select("*").eq("estado", "pendiente").order("created_at", { ascending: false });
      if (data) setSolicitudes(data);
    };
    cargar();

    // Suscripción en tiempo real
    const ch = supabase.channel("mecanico-alertas")
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "solicitudes"
      }, payload => {
        if (payload.new.estado === "pendiente") {
          setSolicitudes(prev => [payload.new, ...prev]);
          setAlertaActiva(payload.new);
          playAlertSound();
          // Vibración si está disponible
          if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
        }
      })
      .on("postgres_changes", {
        event: "UPDATE", schema: "public", table: "solicitudes"
      }, payload => {
        if (payload.new.estado !== "pendiente") {
          setSolicitudes(prev => prev.filter(s => s.id !== payload.new.id));
          if (alertaActiva?.id === payload.new.id) setAlertaActiva(null);
        }
      })
      .subscribe();

    return () => supabase.removeChannel(ch);
  }, []);

  // Mostrar popup cuando llega nueva solicitud
  useEffect(() => {
    if (solicitudes.length > prevCount.current && solicitudes.length > 0) {
      setAlertaActiva(solicitudes[0]);
    }
    prevCount.current = solicitudes.length;
  }, [solicitudes]);

  const aceptar = async (sol) => {
    setProcesando(true);
    try {
      await supabase.from("solicitudes").update({
        estado: "aceptada",
        mecanico_nombre: mecanicoActual?.nombre || "Mecánico",
        mecanico_especialidad: mecanicoActual?.especialidad || "General",
        mecanico_telefono: mecanicoActual?.telefono || "",
        mecanico_foto: mecanicoActual?.foto || null,
        eta_minutos: "10-15",
      }).eq("id", sol.id);

      setHistorial(prev => [{ ...sol, estado:"aceptada", aceptadoEn: new Date() }, ...prev]);
      setAlertaActiva(null);
    } catch(e) { console.error(e); }
    setProcesando(false);
  };

  const rechazar = async (sol) => {
    await supabase.from("solicitudes").update({ estado:"rechazada" }).eq("id", sol.id);
    setAlertaActiva(null);
    setSolicitudes(prev => prev.filter(s => s.id !== sol.id));
  };

  const S = {
    overlay: { position:"fixed", inset:0, background:"#00000080", zIndex:10000, display:"flex", alignItems:"center", justifyContent:"center", padding:16, animation:"fadeIn 0.3s ease", fontFamily:"'Nunito',sans-serif" },
    popup: { background:"#fff", borderRadius:28, width:"100%", maxWidth:400, overflow:"hidden", boxShadow:"0 30px 80px #0005" },
    badge: (n) => ({ background: n>0?"#FF2222":"#EEE", color: n>0?"#fff":"#AAA", borderRadius:"50%", width:20, height:20, fontSize:11, fontWeight:900, display:"flex", alignItems:"center", justifyContent:"center", position:"absolute", top:-4, right:-4 }),
  };

  return (
    <>
      <style>{css}</style>

      {/* ── BOTÓN FLOTANTE DE ALERTAS ── */}
      <button
        onClick={() => setMostrarPanel(!mostrarPanel)}
        style={{
          position:"fixed", bottom:80, right:16, zIndex:9000,
          width:56, height:56, borderRadius:"50%",
          background: solicitudes.length > 0 ? "linear-gradient(135deg,#FF2222,#FF6644)" : "linear-gradient(135deg,#667EEA,#764BA2)",
          border:"none", cursor:"pointer", boxShadow:"0 4px 20px #0003",
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:24, position:"relative",
          animation: solicitudes.length > 0 ? "pulse 1s infinite" : "none",
        }}
      >
        <span style={{ animation: solicitudes.length > 0 ? "ring 1s infinite" : "none" }}>🔔</span>
        {solicitudes.length > 0 && (
          <div style={{ ...S.badge(solicitudes.length), position:"absolute", top:-4, right:-4 }}>
            {solicitudes.length}
          </div>
        )}
      </button>

      {/* ── PANEL DE SOLICITUDES PENDIENTES ── */}
      {mostrarPanel && (
        <div style={{ position:"fixed", bottom:148, right:16, zIndex:9000, width:300, background:"#fff", borderRadius:20, boxShadow:"0 8px 40px #0003", overflow:"hidden", animation:"slideDown 0.3s ease", fontFamily:"'Nunito',sans-serif" }}>
          <div style={{ background:"linear-gradient(135deg,#667EEA,#764BA2)", padding:"12px 16px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div style={{ color:"#fff", fontWeight:900, fontSize:14 }}>
              🔔 Solicitudes Pendientes
            </div>
            <div style={{ background:"#fff3", borderRadius:20, padding:"2px 8px", color:"#fff", fontSize:12, fontWeight:800 }}>
              {solicitudes.length}
            </div>
          </div>

          {solicitudes.length === 0 ? (
            <div style={{ padding:"24px 16px", textAlign:"center", color:"#AAA", fontSize:13 }}>
              😴 Sin solicitudes por ahora
            </div>
          ) : (
            <div style={{ maxHeight:300, overflowY:"auto" }}>
              {solicitudes.map(sol => (
                <div key={sol.id} style={{ padding:"12px 16px", borderBottom:"1px solid #F0F0F8", cursor:"pointer", display:"flex", gap:10, alignItems:"center" }}
                  onClick={() => { setAlertaActiva(sol); setMostrarPanel(false); }}
                >
                  {sol.cliente_selfie
                    ? <img src={sol.cliente_selfie} alt="" style={{ width:40, height:40, borderRadius:"50%", objectFit:"cover", border:"2px solid #FF4444", flexShrink:0 }} />
                    : <div style={{ width:40, height:40, borderRadius:"50%", background:"#FF4444", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>👤</div>
                  }
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:800, fontSize:13, color:"#1A1A2E" }}>{sol.cliente_nombre}</div>
                    <div style={{ fontSize:11, color:"#888", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{sol.descripcion}</div>
                    <div style={{ fontSize:10, color:"#FF4444", fontWeight:700 }}>🆘 Emergencia</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── POPUP PRINCIPAL DE ALERTA ── */}
      {alertaActiva && (
        <div style={S.overlay} onClick={e => { if(e.target===e.currentTarget) setAlertaActiva(null); }}>
          <div className="alerta-popup" style={S.popup}>

            {/* Header rojo */}
            <div style={{ background:"linear-gradient(135deg,#FF2222,#FF6644)", padding:"20px 20px 16px", textAlign:"center" }}>
              <div style={{ fontSize:40, marginBottom:6, animation:"ring 1s infinite" }}>🆘</div>
              <div style={{ fontSize:20, fontWeight:900, color:"#fff", marginBottom:2 }}>¡Cliente necesita ayuda!</div>
              <div style={{ fontSize:13, color:"#FFD0D0" }}>Solicitud de emergencia cerca de ti</div>
            </div>

            {/* Foto y datos del cliente */}
            <div style={{ padding:"20px", textAlign:"center", borderBottom:"2px solid #F0F0F8" }}>
              {/* FOTO GRANDE DEL CLIENTE */}
              <div style={{ position:"relative", display:"inline-block", marginBottom:14 }}>
                {alertaActiva.cliente_selfie
                  ? <img src={alertaActiva.cliente_selfie} alt="cliente"
                      style={{ width:120, height:120, borderRadius:"50%", objectFit:"cover", border:"4px solid #FF4444", display:"block" }}
                    />
                  : <div style={{ width:120, height:120, borderRadius:"50%", background:"#FF4444", display:"flex", alignItems:"center", justifyContent:"center", fontSize:54 }}>👤</div>
                }
                <div style={{ position:"absolute", bottom:4, right:4, width:28, height:28, borderRadius:"50%", background:"#FF2222", border:"2px solid #fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14 }}>🆘</div>
              </div>

              <div style={{ fontSize:22, fontWeight:900, color:"#1A1A2E", marginBottom:4 }}>
                {alertaActiva.cliente_nombre}
              </div>
              <div style={{ fontSize:14, color:"#667EEA", fontWeight:700, marginBottom:12 }}>
                📞 {alertaActiva.cliente_telefono}
              </div>

              {/* Descripción del problema */}
              {alertaActiva.descripcion && (
                <div style={{ background:"#FFF0F0", border:"2px solid #FFD0D0", borderRadius:14, padding:"10px 14px", fontSize:13, color:"#AA4444", marginBottom:12, textAlign:"left" }}>
                  🔧 <strong>Problema:</strong> {alertaActiva.descripcion}
                </div>
              )}

              {/* Ubicación */}
              <a
                href={`https://www.google.com/maps?q=${alertaActiva.lat},${alertaActiva.lng}`}
                target="_blank" rel="noreferrer"
                style={{ display:"flex", alignItems:"center", gap:8, background:"#EEF0FF", borderRadius:14, padding:"10px 14px", fontSize:13, color:"#667EEA", fontWeight:700, textDecoration:"none", marginBottom:4 }}
              >
                <span style={{fontSize:18}}>📍</span>
                <span>Ver ubicación en Maps</span>
                <span style={{marginLeft:"auto"}}>→</span>
              </a>
            </div>

            {/* Botones */}
            <div style={{ padding:"16px 20px", display:"flex", flexDirection:"column", gap:10 }}>
              <button
                className="accept-btn"
                onClick={() => aceptar(alertaActiva)}
                disabled={procesando}
                style={{ background:"linear-gradient(135deg,#00AA44,#00CC66)", color:"#fff", border:"none", borderRadius:16, padding:"16px 20px", fontSize:17, fontWeight:900, cursor:"pointer", fontFamily:"'Nunito',sans-serif", boxShadow:"0 4px 16px #00CC6640" }}
              >
                {procesando
                  ? <><div style={{ width:20, height:20, border:"3px solid #fff", borderTop:"3px solid transparent", borderRadius:"50%", animation:"spin 1s linear infinite", display:"inline-block", marginRight:8, verticalAlign:"middle" }} />Aceptando...</>
                  : "✅ Aceptar — ¡Voy para allá!"
                }
              </button>

              <button
                className="reject-btn"
                onClick={() => rechazar(alertaActiva)}
                disabled={procesando}
                style={{ background:"#F0F0F8", color:"#888", border:"none", borderRadius:16, padding:"12px 20px", fontSize:14, fontWeight:700, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}
              >
                ✕ No puedo atender ahora
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ── HISTORIAL DE ACEPTADAS ── */}
      {historial.length > 0 && (
        <div style={{ position:"fixed", bottom:148, left:16, zIndex:8000, width:280, background:"#fff", borderRadius:16, boxShadow:"0 4px 20px #0002", overflow:"hidden", fontFamily:"'Nunito',sans-serif" }}>
          <div style={{ background:"linear-gradient(135deg,#00AA44,#00CC66)", padding:"8px 14px", fontSize:13, fontWeight:800, color:"#fff" }}>
            ✅ Servicios aceptados hoy: {historial.length}
          </div>
          {historial.slice(0,2).map((s,i) => (
            <div key={i} style={{ padding:"8px 14px", borderBottom:"1px solid #F0F8F0", display:"flex", gap:8, alignItems:"center" }}>
              {s.cliente_selfie
                ? <img src={s.cliente_selfie} alt="" style={{ width:32, height:32, borderRadius:"50%", objectFit:"cover" }} />
                : <div style={{ width:32, height:32, borderRadius:"50%", background:"#00CC66", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>👤</div>
              }
              <div>
                <div style={{ fontSize:12, fontWeight:800, color:"#1A2E1A" }}>{s.cliente_nombre}</div>
                <div style={{ fontSize:10, color:"#888" }}>{s.aceptadoEn?.toLocaleTimeString("es-MX", {hour:"2-digit",minute:"2-digit"})}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
