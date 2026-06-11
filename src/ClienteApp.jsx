import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabase";

export default function ClienteApp({ profile, onSalir }) {
  const [tab, setTab] = useState("inicio");
  const [ubicacion, setUbicacion] = useState(null);
  const [buscandoUbicacion, setBuscandoUbicacion] = useState(false);
  const [emergenciaActiva, setEmergenciaActiva] = useState(false);
  const [enviandoEmergencia, setEnviandoEmergencia] = useState(false);
  const [descripcion, setDescripcion] = useState("");
  const [solicitudId, setSolicitudId] = useState(null);
  const [mecanicoAceptó, setMecanicoAceptó] = useState(null);

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Exo+2:wght@300;400;600;700;800&display=swap');
    @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
    @keyframes pulse { 0%,100% { box-shadow: 0 0 0 0 #FF444440; } 50% { box-shadow: 0 0 0 24px #FF444400; } }
    @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
    .action-card:hover { transform: translateY(-3px); border-color: #4488FF !important; }
    .action-card { transition: all 0.2s; cursor: pointer; }
    .sos-btn:active { transform: scale(0.96); }
  `;

  const obtenerUbicacion = () => {
    setBuscandoUbicacion(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setUbicacion({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setBuscandoUbicacion(false); },
      () => { setBuscandoUbicacion(false); alert("No se pudo obtener tu ubicación. Activa el GPS."); },
      { enableHighAccuracy: true }
    );
  };

  useEffect(() => { obtenerUbicacion(); }, []);

  // Escuchar si mecánico acepta
  useEffect(() => {
    if (!solicitudId) return;
    const channel = supabase
      .channel("sol-" + solicitudId)
      .on("postgres_changes", {
        event: "UPDATE", schema: "public", table: "solicitudes",
        filter: `id=eq.${solicitudId}`,
      }, (payload) => {
        if (payload.new.estado === "aceptada") {
          setMecanicoAceptó(payload.new);
          setEmergenciaActiva(false);
          try { new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg").play(); } catch {}
        }
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [solicitudId]);

  const enviarEmergencia = async () => {
    if (!ubicacion) { obtenerUbicacion(); return; }
    setEnviandoEmergencia(true);
    try {
      const { data, error } = await supabase.from("solicitudes").insert({
        cliente_nombre: profile?.nombre || "Cliente",
        cliente_telefono: profile?.telefono || "",
        cliente_selfie: profile?.selfie || "",
        lat: ubicacion.lat, lng: ubicacion.lng,
        descripcion: descripcion || "Necesito ayuda con mi vehículo",
        estado: "pendiente",
      }).select().single();
      if (!error && data) { setSolicitudId(data.id); setEmergenciaActiva(true); }
    } catch(e) { console.error(e); }
    setEnviandoEmergencia(false);
  };

  const cancelarEmergencia = async () => {
    if (solicitudId) await supabase.from("solicitudes").update({ estado:"cancelada" }).eq("id", solicitudId);
    setEmergenciaActiva(false); setSolicitudId(null); setMecanicoAceptó(null);
  };

  const S = {
    app: { minHeight:"100vh", background:"#070A12", color:"#D0D8F0", fontFamily:"'Exo 2',sans-serif", display:"flex", flexDirection:"column" },
    header: { background:"linear-gradient(135deg,#070A12,#0D1525)", borderBottom:"1px solid #1E2A3E", padding:"0 20px", position:"sticky", top:0, zIndex:100 },
    headerInner: { maxWidth:600, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between", height:60 },
    main: { flex:1, maxWidth:600, margin:"0 auto", width:"100%", padding:"20px 16px" },
    card: { background:"#0A1020", border:"1px solid #1E2A3E", borderRadius:16, padding:20, marginBottom:16 },
    nav: { background:"#080C18", borderTop:"1px solid #1E2A3E", padding:"8px 20px", position:"sticky", bottom:0 },
    navInner: { maxWidth:600, margin:"0 auto", display:"flex", justifyContent:"space-around" },
    navBtn: (a) => ({ background:a?"#1A2A3A":"none", border:"none", color:a?"#4488FF":"#445566", borderRadius:10, padding:"8px 16px", cursor:"pointer", fontSize:12, fontFamily:"inherit", fontWeight:a?700:400, display:"flex", flexDirection:"column", alignItems:"center", gap:3 }),
    btn: { background:"linear-gradient(135deg,#1A4A99,#4488FF)", color:"#fff", border:"none", borderRadius:12, padding:"12px 20px", fontSize:14, fontWeight:700, cursor:"pointer", fontFamily:"inherit", width:"100%" },
    lbl: { fontSize:11, color:"#446688", letterSpacing:1, textTransform:"uppercase", marginBottom:6 },
    input: { background:"#080C14", border:"1px solid #1E2A3E", color:"#D0D8F0", borderRadius:10, padding:"10px 14px", fontSize:13, width:"100%", outline:"none", fontFamily:"inherit", boxSizing:"border-box" },
  };

  return (
    <div style={S.app}>
      <style>{css}</style>

      {/* HEADER */}
      <header style={S.header}>
        <div style={S.headerInner}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            {profile?.selfie && <img src={profile.selfie} alt="perfil" style={{ width:36, height:36, borderRadius:"50%", objectFit:"cover", border:"2px solid #4488FF" }} />}
            <div>
              <div style={{ fontWeight:700, fontSize:14 }}>{profile?.nombre}</div>
              <div style={{ fontSize:11, color:"#4488FF" }}>Modo Cliente</div>
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            {ubicacion && <span style={{ fontSize:11, color:"#00CC66" }}>📍 GPS</span>}
            <button onClick={onSalir} style={{ background:"#1A2A3A", border:"1px solid #2A3A4A", color:"#446688", borderRadius:8, padding:"5px 12px", cursor:"pointer", fontSize:12, fontFamily:"inherit" }}>← Salir</button>
          </div>
        </div>
      </header>

      <main style={S.main}>

        {/* ══ INICIO ══ */}
        {tab==="inicio" && (
          <>
            <div style={{ ...S.card, textAlign:"center", animation:"fadeUp 0.5s ease" }}>
              <div style={{ fontSize:36, marginBottom:6 }}>👋</div>
              <div style={{ fontSize:18, fontWeight:700, marginBottom:4 }}>Hola, {profile?.nombre?.split(" ")[0]}</div>
              <div style={{ fontSize:13, color:"#446688" }}>¿Qué necesitas hoy?</div>
            </div>

            {/* Acciones rápidas */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
              {[
                { icon:"📅", title:"Agendar Cita", sub:"Reserva en taller", action:()=>setTab("cita") },
                { icon:"🗺️", title:"Talleres Cercanos", sub:"Ver en el mapa", action:()=>setTab("mapa") },
                { icon:"📋", title:"Mis Servicios", sub:"Historial", action:()=>setTab("historial") },
                { icon:"👤", title:"Mi Perfil", sub:"Ver mis datos", action:()=>setTab("perfil") },
              ].map(item=>(
                <div key={item.title} className="action-card" onClick={item.action}
                  style={{ background:"#0A1020", border:"1px solid #1E2A3E", borderRadius:14, padding:"18px 14px", textAlign:"center" }}
                >
                  <div style={{ fontSize:30, marginBottom:6 }}>{item.icon}</div>
                  <div style={{ fontWeight:700, fontSize:13, marginBottom:3 }}>{item.title}</div>
                  <div style={{ fontSize:11, color:"#446688" }}>{item.sub}</div>
                </div>
              ))}
            </div>

            {/* BOTÓN SOS */}
            {!emergenciaActiva && !mecanicoAceptó && (
              <div style={{ ...S.card, border:"1px solid #FF222230", background:"#120A0A", textAlign:"center" }}>
                <div style={{ fontSize:13, color:"#FF6644", marginBottom:14, lineHeight:1.6 }}>
                  🆘 <strong>¿Tu vehículo se averió?</strong><br/>
                  Presiona el botón y un mecánico cercano llegará a ayudarte
                </div>
                <div style={{ marginBottom:16 }}>
                  <div style={S.lbl}>Describe el problema (opcional)</div>
                  <input style={S.input} placeholder="Ej: Llanta ponchada, no enciende..." value={descripcion} onChange={e=>setDescripcion(e.target.value)} />
                </div>
                {!ubicacion && <div style={{ fontSize:12, color:"#FF4444", marginBottom:10 }}>⚠️ Activa tu GPS para usar esta función</div>}
                <button
                  className="sos-btn"
                  onClick={enviarEmergencia}
                  disabled={enviandoEmergencia||!ubicacion}
                  style={{ width:150, height:150, borderRadius:"50%", background:ubicacion?"linear-gradient(135deg,#AA0000,#FF2222)":"#2A1A1A", border:"4px solid #FF222260", color:"#fff", cursor:ubicacion?"pointer":"not-allowed", margin:"0 auto 8px", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", animation:ubicacion?"pulse 2s infinite":"none", fontFamily:"inherit" }}
                >
                  {enviandoEmergencia
                    ? <div style={{width:36,height:36,border:"3px solid #fff",borderTop:"3px solid transparent",borderRadius:"50%",animation:"spin 1s linear infinite"}} />
                    : <span style={{fontSize:44}}>🆘</span>
                  }
                  <span style={{ fontSize:11, fontWeight:700, marginTop:4 }}>{enviandoEmergencia?"Enviando...":"EMERGENCIA"}</span>
                </button>
              </div>
            )}

            {/* EMERGENCIA ACTIVA */}
            {emergenciaActiva && !mecanicoAceptó && (
              <div style={{ ...S.card, border:"1px solid #FF440050", background:"#120A0A", textAlign:"center" }}>
                <div style={{ fontSize:36, marginBottom:10, animation:"blink 1s infinite" }}>🆘</div>
                <div style={{ fontWeight:800, fontSize:16, color:"#FF4444", marginBottom:6 }}>BUSCANDO MECÁNICO</div>
                <div style={{ fontSize:12, color:"#664444", marginBottom:16 }}>📍 Ubicación enviada · Esperando respuesta...</div>
                <div style={{ width:44, height:44, border:"3px solid #FF4444", borderTop:"3px solid transparent", borderRadius:"50%", animation:"spin 1s linear infinite", margin:"0 auto 16px" }} />
                <button onClick={cancelarEmergencia} style={{ background:"#1A1010", border:"1px solid #442222", color:"#884444", borderRadius:10, padding:"8px 20px", cursor:"pointer", fontSize:12, fontFamily:"inherit" }}>
                  Cancelar solicitud
                </button>
              </div>
            )}

            {/* MECÁNICO ACEPTÓ */}
            {mecanicoAceptó && (
              <div style={{ ...S.card, border:"1px solid #00CC6650", background:"#0A1A0A", textAlign:"center", animation:"fadeUp 0.5s ease" }}>
                <div style={{ fontSize:48, marginBottom:10 }}>✅</div>
                <div style={{ fontWeight:800, fontSize:18, color:"#00CC66", marginBottom:6 }}>¡Mecánico en camino!</div>
                <div style={{ fontSize:13, color:"#446644", marginBottom:16 }}>Un mecánico aceptó tu solicitud · Quédate en tu ubicación</div>
                <button onClick={()=>{ setMecanicoAceptó(null); setSolicitudId(null); }} style={{ ...S.btn, background:"linear-gradient(135deg,#0A3A0A,#00CC66)" }}>
                  ✅ Entendido
                </button>
              </div>
            )}
          </>
        )}

        {/* ══ PERFIL ══ */}
        {tab==="perfil" && (
          <div style={{ animation:"fadeUp 0.4s ease" }}>
            <div style={{ ...S.card, textAlign:"center" }}>
              {profile?.selfie && <img src={profile.selfie} alt="perfil" style={{ width:100, height:100, borderRadius:"50%", objectFit:"cover", border:"3px solid #4488FF", marginBottom:16 }} />}
              <div style={{ fontSize:20, fontWeight:700, marginBottom:4 }}>{profile?.nombre}</div>
              <div style={{ fontSize:14, color:"#4488FF", marginBottom:16 }}>{profile?.telefono}</div>
              <div style={{ background:"#080C18", border:"1px solid #1E2A3E", borderRadius:10, padding:"10px 14px", fontSize:12, color:"#446688", marginBottom:16 }}>
                📸 Tu foto es usada únicamente para identificación ante el mecánico
              </div>
              <button onClick={onSalir} style={{ ...S.btn, background:"linear-gradient(135deg,#1A1A2A,#2A2A3A)", color:"#666" }}>
                Cambiar modo
              </button>
            </div>
          </div>
        )}

        {/* ══ PRÓXIMAMENTE ══ */}
        {(tab==="cita"||tab==="mapa"||tab==="historial") && (
          <div style={{ ...S.card, textAlign:"center", animation:"fadeUp 0.4s ease" }}>
            <div style={{ fontSize:48, marginBottom:12 }}>{tab==="cita"?"📅":tab==="mapa"?"🗺️":"📋"}</div>
            <div style={{ fontWeight:700, fontSize:16, marginBottom:8 }}>
              {tab==="cita"?"Agendar Cita":tab==="mapa"?"Talleres Cercanos":"Mis Servicios"}
            </div>
            <div style={{ fontSize:13, color:"#446688", marginBottom:20 }}>Esta función estará disponible muy pronto</div>
            <button onClick={()=>setTab("inicio")} style={S.btn}>← Regresar</button>
          </div>
        )}

      </main>

      {/* NAV INFERIOR */}
      <nav style={S.nav}>
        <div style={S.navInner}>
          {[
            {key:"inicio",icon:"🏠",label:"Inicio"},
            {key:"cita",icon:"📅",label:"Cita"},
            {key:"mapa",icon:"🗺️",label:"Mapa"},
            {key:"historial",icon:"📋",label:"Historial"},
            {key:"perfil",icon:"👤",label:"Perfil"},
          ].map(item=>(
            <button key={item.key} style={S.navBtn(tab===item.key)} onClick={()=>setTab(item.key)}>
              <span style={{fontSize:20}}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
