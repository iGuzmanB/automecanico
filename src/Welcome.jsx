import { useState, useRef, useEffect } from "react";

// ─── WELCOME SCREEN — AutoMech Pro ───────────────────────────────────────────
// Solo aparece una vez. Guarda el modo en localStorage.
// Modos: "taller" | "cliente"

const STORAGE_KEY = "automech_mode";
const STORAGE_PROFILE = "automech_client_profile";

export default function Welcome({ onEnter }) {
  const [step, setStep] = useState("splash"); // splash | select | register | done
  const [mode, setMode] = useState(null);
  const [animOut, setAnimOut] = useState(false);

  // Cliente registro
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [selfie, setSelfie] = useState(null);
  const [selfieError, setSelfieError] = useState("");
  const [aceptaAviso, setAceptaAviso] = useState(false);
  const selfieRef = useRef(null);
  const camaraRef = useRef(null);

  // Splash animado → select
  useEffect(() => {
    if (step === "splash") {
      const t = setTimeout(() => setStep("select"), 2800);
      return () => clearTimeout(t);
    }
  }, [step]);

  const elegirModo = (m) => {
    setMode(m);
    if (m === "taller") {
      localStorage.setItem(STORAGE_KEY, "taller");
      setAnimOut(true);
      setTimeout(() => onEnter("taller"), 600);
    } else {
      setStep("register");
    }
  };

  const handleSelfie = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setSelfie(ev.target.result);
    reader.readAsDataURL(file);
    setSelfieError("");
  };

  const registrar = () => {
    if (!nombre.trim()) return;
    if (!telefono.trim() || telefono.length < 10) return;
    if (!selfie) { setSelfieError("La foto es requerida para tu seguridad"); return; }
    if (!aceptaAviso) return;
    const profile = { nombre, telefono, selfie, fecha: new Date().toISOString() };
    localStorage.setItem(STORAGE_KEY, "cliente");
    localStorage.setItem(STORAGE_PROFILE, JSON.stringify(profile));
    setStep("done");
    setTimeout(() => onEnter("cliente", profile), 1200);
  };

  // ── ESTILOS ──
  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Exo+2:wght@300;400;600&display=swap');
    @keyframes fadeUp { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:translateY(0); } }
    @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
    @keyframes pulse { 0%,100% { box-shadow: 0 0 0 0 #00B86B40; } 50% { box-shadow: 0 0 0 20px #00B86B00; } }
    @keyframes gridMove { from { background-position: 0 0; } to { background-position: 60px 60px; } }
    @keyframes scanline { 0% { top: -10%; } 100% { top: 110%; } }
    @keyframes logoGlow { 0%,100% { text-shadow: 0 0 20px #00B86B80, 0 0 40px #00B86B40; } 50% { text-shadow: 0 0 40px #26D07CCC, 0 0 80px #00B86B60; } }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes slideOut { to { opacity:0; transform:scale(1.05); } }
    .automech-welcome { animation: fadeIn 0.5s ease; }
    .automech-welcome.out { animation: slideOut 0.6s ease forwards; }
    .splash-logo { animation: logoGlow 2s ease-in-out infinite; }
    .card-taller { animation: fadeUp 0.6s ease 0.2s both; }
    .card-cliente { animation: fadeUp 0.6s ease 0.4s both; }
    .register-form { animation: fadeUp 0.5s ease both; }
    .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 30px #00B86B50; }
    .btn-primary { transition: all 0.2s ease; }
    .mode-card:hover { transform: translateY(-6px); border-color: #00B86B !important; box-shadow: 0 20px 60px #00B86B30 !important; }
    .mode-card { transition: all 0.3s ease; cursor: pointer; }
    .selfie-box:hover { border-color: #00B86B !important; }
    .selfie-box { transition: border-color 0.2s; }
  `;

  const bg = {
    position: "fixed", inset: 0, zIndex: 9999,
    background: "#070709",
    fontFamily: "'Exo 2', sans-serif",
    overflow: "hidden",
  };

  const grid = {
    position: "absolute", inset: 0,
    backgroundImage: "linear-gradient(#00B86B08 1px, transparent 1px), linear-gradient(90deg, #00B86B08 1px, transparent 1px)",
    backgroundSize: "60px 60px",
    animation: "gridMove 8s linear infinite",
  };

  const scanline = {
    position: "absolute", left: 0, right: 0, height: "2px",
    background: "linear-gradient(90deg, transparent, #00B86B30, transparent)",
    animation: "scanline 4s linear infinite",
    pointerEvents: "none",
  };

  const glow1 = { position:"absolute", top:"-20%", left:"-10%", width:"50%", height:"50%", background:"radial-gradient(circle, #00B86B15 0%, transparent 70%)", pointerEvents:"none" };
  const glow2 = { position:"absolute", bottom:"-20%", right:"-10%", width:"50%", height:"50%", background:"radial-gradient(circle, #26D07C10 0%, transparent 70%)", pointerEvents:"none" };

  // ── SPLASH ──
  if (step === "splash") return (
    <div style={bg} className={`automech-welcome${animOut?" out":""}`}>
      <style>{css}</style>
      <div style={grid} />
      <div style={scanline} />
      <div style={glow1} /><div style={glow2} />
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:24 }}>
        <div style={{ position:"relative" }}>
          <div style={{ width:100, height:100, border:"2px solid #00B86B50", borderTop:"2px solid #00B86B", borderRadius:"50%", animation:"spin 1.5s linear infinite", marginBottom:-100 }} />
          <div style={{ width:100, height:100, display:"flex", alignItems:"center", justifyContent:"center", fontSize:44 }}>🔧</div>
        </div>
        <div style={{ marginTop:16 }}>
          <div className="splash-logo" style={{ fontFamily:"'Orbitron', sans-serif", fontSize:"clamp(28px,6vw,48px)", fontWeight:900, color:"#26D07C", letterSpacing:4, textAlign:"center" }}>
            AUTOMECH
          </div>
          <div style={{ fontFamily:"'Orbitron', sans-serif", fontSize:"clamp(14px,3vw,20px)", fontWeight:400, color:"#00B86B80", letterSpacing:8, textAlign:"center", marginTop:4 }}>
            PRO
          </div>
        </div>
        <div style={{ color:"#333", fontSize:12, letterSpacing:3, textTransform:"uppercase", marginTop:8 }}>
          Iniciando sistema...
        </div>
      </div>
    </div>
  );

  // ── SELECCIÓN DE MODO ──
  if (step === "select") return (
    <div style={bg} className={`automech-welcome${animOut?" out":""}`}>
      <style>{css}</style>
      <div style={grid} />
      <div style={scanline} />
      <div style={glow1} /><div style={glow2} />
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"20px", gap:0 }}>

        {/* Logo pequeño */}
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:"clamp(20px,4vw,32px)", fontWeight:900, color:"#26D07C", letterSpacing:3, animation:"logoGlow 3s ease-in-out infinite" }}>
            AUTOMECH PRO
          </div>
          <div style={{ color:"#444", fontSize:12, letterSpacing:4, marginTop:6, textTransform:"uppercase" }}>
            Selecciona tu perfil
          </div>
        </div>

        {/* Tarjetas */}
        <div style={{ display:"flex", gap:20, flexWrap:"wrap", justifyContent:"center", maxWidth:700, width:"100%" }}>

          {/* TALLER */}
          <div className="mode-card card-taller" onClick={()=>elegirModo("taller")}
            style={{ flex:"1 1 280px", maxWidth:320, background:"linear-gradient(135deg,#0D0D0F,#141420)", border:"1px solid #2A2A3E", borderRadius:20, padding:"36px 28px", textAlign:"center", position:"relative", overflow:"hidden" }}
          >
            <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:"linear-gradient(90deg,transparent,#00B86B,transparent)" }} />
            <div style={{ fontSize:56, marginBottom:16 }}>🔧</div>
            <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:18, fontWeight:700, color:"#26D07C", letterSpacing:2, marginBottom:10 }}>TALLER</div>
            <div style={{ color:"#555", fontSize:13, lineHeight:1.7, marginBottom:24 }}>
              Gestiona órdenes de servicio, diagnósticos, inventario y clientes de tu taller
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:24 }}>
              {["Órdenes PROFECO","Diagnóstico IA","Gestión de mecánicos","Presupuestos y facturas"].map(f=>(
                <div key={f} style={{ fontSize:12, color:"#666", display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ color:"#00B86B" }}>›</span> {f}
                </div>
              ))}
            </div>
            <div className="btn-primary" style={{ background:"linear-gradient(135deg,#00B86B,#26D07C)", color:"#fff", borderRadius:10, padding:"12px 0", fontWeight:700, fontSize:14, letterSpacing:1, animation:"pulse 2s infinite" }}>
              ENTRAR COMO TALLER
            </div>
          </div>

          {/* CLIENTE */}
          <div className="mode-card card-cliente" onClick={()=>elegirModo("cliente")}
            style={{ flex:"1 1 280px", maxWidth:320, background:"linear-gradient(135deg,#0D0D12,#0A1020)", border:"1px solid #1E2A3E", borderRadius:20, padding:"36px 28px", textAlign:"center", position:"relative", overflow:"hidden" }}
          >
            <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:"linear-gradient(90deg,transparent,#4488FF,transparent)" }} />
            <div style={{ fontSize:56, marginBottom:16 }}>🚗</div>
            <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:18, fontWeight:700, color:"#4488FF", letterSpacing:2, marginBottom:10 }}>CLIENTE</div>
            <div style={{ color:"#555", fontSize:13, lineHeight:1.7, marginBottom:24 }}>
              Agenda citas en talleres cercanos y solicita ayuda de emergencia si tu vehículo se avería
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:24 }}>
              {["Agendar cita en taller","Talleres cercanos en el mapa","🆘 Alerta de emergencia","Mecánico llega a tu ubicación"].map(f=>(
                <div key={f} style={{ fontSize:12, color:"#666", display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ color:"#4488FF" }}>›</span> {f}
                </div>
              ))}
            </div>
            <div className="btn-primary" style={{ background:"linear-gradient(135deg,#1A4A99,#4488FF)", color:"#fff", borderRadius:10, padding:"12px 0", fontWeight:700, fontSize:14, letterSpacing:1 }}>
              ENTRAR COMO CLIENTE
            </div>
          </div>
        </div>

        <div style={{ color:"#222", fontSize:11, marginTop:32, letterSpacing:2, textTransform:"uppercase" }}>
          Esta selección solo aparece una vez
        </div>
      </div>
    </div>
  );

  // ── REGISTRO CLIENTE ──
  if (step === "register") return (
    <div style={bg} className="automech-welcome">
      <style>{css}</style>
      <div style={grid} />
      <div style={glow1} /><div style={glow2} />
      <div style={{ position:"absolute", inset:0, overflowY:"auto", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
        <div className="register-form" style={{ width:"100%", maxWidth:440, background:"linear-gradient(135deg,#0D0D12,#0A1020)", border:"1px solid #1E2A3E", borderRadius:20, padding:"32px 28px", position:"relative" }}>
          <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:"linear-gradient(90deg,transparent,#4488FF,transparent)", borderRadius:"20px 20px 0 0" }} />

          {/* Header */}
          <div style={{ textAlign:"center", marginBottom:28 }}>
            <div style={{ fontSize:40, marginBottom:8 }}>🚗</div>
            <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:18, fontWeight:700, color:"#4488FF", letterSpacing:2, marginBottom:6 }}>REGISTRO DE CLIENTE</div>
            <div style={{ color:"#445", fontSize:12, lineHeight:1.6 }}>Solo necesitamos tu nombre, teléfono y una foto para identificarte</div>
          </div>

          {/* Nombre */}
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:11, color:"#446688", letterSpacing:1, textTransform:"uppercase", marginBottom:6 }}>Nombre completo</div>
            <input
              style={{ width:"100%", background:"#080C14", border:"1px solid #1E2A3E", color:"#D0D8F0", borderRadius:10, padding:"11px 14px", fontSize:14, outline:"none", fontFamily:"inherit", boxSizing:"border-box" }}
              placeholder="Ej: María García López"
              value={nombre}
              onChange={e=>setNombre(e.target.value)}
            />
          </div>

          {/* Teléfono */}
          <div style={{ marginBottom:20 }}>
            <div style={{ fontSize:11, color:"#446688", letterSpacing:1, textTransform:"uppercase", marginBottom:6 }}>Número de teléfono</div>
            <input
              style={{ width:"100%", background:"#080C14", border:"1px solid #1E2A3E", color:"#D0D8F0", borderRadius:10, padding:"11px 14px", fontSize:14, outline:"none", fontFamily:"inherit", boxSizing:"border-box" }}
              placeholder="+52 55 1234 5678"
              value={telefono}
              onChange={e=>setTelefono(e.target.value)}
              type="tel"
            />
          </div>

          {/* Aviso de privacidad */}
          <div style={{ background:"#0A1525", border:"1px solid #1E3050", borderRadius:10, padding:"12px 14px", marginBottom:20, fontSize:12, color:"#4466AA", lineHeight:1.6 }}>
            📸 <strong style={{color:"#6699CC"}}>¿Por qué pedimos tu foto?</strong><br/>
            Tu selfie es únicamente para que el mecánico sepa con quién dirigirse al momento de la cita o emergencia. No se comparte con terceros ni se usa con fines publicitarios.
          </div>

          {/* Selfie */}
          <div style={{ marginBottom:20 }}>
            <div style={{ fontSize:11, color:"#446688", letterSpacing:1, textTransform:"uppercase", marginBottom:8 }}>Tu foto (selfie)</div>

            {selfie ? (
              <div style={{ position:"relative", textAlign:"center" }}>
                <img src={selfie} alt="selfie" style={{ width:120, height:120, borderRadius:"50%", objectFit:"cover", border:"3px solid #4488FF", display:"block", margin:"0 auto 10px" }} />
                <button onClick={()=>setSelfie(null)} style={{ background:"#1A2A3A", border:"1px solid #2A3A4A", color:"#88AACC", borderRadius:8, padding:"5px 14px", fontSize:12, cursor:"pointer" }}>
                  Cambiar foto
                </button>
              </div>
            ) : (
              <div style={{ display:"flex", gap:10 }}>
                {/* Cámara */}
                <div className="selfie-box" onClick={()=>camaraRef.current?.click()}
                  style={{ flex:1, background:"#080C14", border:"2px dashed #1E3050", borderRadius:12, padding:"20px 10px", textAlign:"center", cursor:"pointer" }}
                >
                  <div style={{ fontSize:28, marginBottom:6 }}>📷</div>
                  <div style={{ fontSize:12, color:"#446688" }}>Tomar selfie</div>
                  <input ref={camaraRef} type="file" accept="image/*" capture="user" style={{display:"none"}} onChange={handleSelfie} />
                </div>
                {/* Galería */}
                <div className="selfie-box" onClick={()=>selfieRef.current?.click()}
                  style={{ flex:1, background:"#080C14", border:"2px dashed #1E3050", borderRadius:12, padding:"20px 10px", textAlign:"center", cursor:"pointer" }}
                >
                  <div style={{ fontSize:28, marginBottom:6 }}>🖼️</div>
                  <div style={{ fontSize:12, color:"#446688" }}>Desde galería</div>
                  <input ref={selfieRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleSelfie} />
                </div>
              </div>
            )}
            {selfieError && <div style={{ color:"#FF4444", fontSize:12, marginTop:6 }}>{selfieError}</div>}
          </div>

          {/* Acepta aviso */}
          <div style={{ display:"flex", gap:10, alignItems:"flex-start", marginBottom:24, cursor:"pointer" }} onClick={()=>setAceptaAviso(!aceptaAviso)}>
            <div style={{ width:20, height:20, borderRadius:5, border:`2px solid ${aceptaAviso?"#4488FF":"#1E3050"}`, background:aceptaAviso?"#4488FF":"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:1, transition:"all 0.2s" }}>
              {aceptaAviso && <span style={{color:"#fff", fontSize:13, fontWeight:700}}>✓</span>}
            </div>
            <div style={{ fontSize:12, color:"#446688", lineHeight:1.6 }}>
              Acepto que mi foto sea utilizada únicamente para identificación ante el mecánico y entiendo el aviso de privacidad
            </div>
          </div>

          {/* Botón registrar */}
          <button
            className="btn-primary"
            onClick={registrar}
            disabled={!nombre||!telefono||!selfie||!aceptaAviso}
            style={{ width:"100%", background: (nombre&&telefono&&selfie&&aceptaAviso)?"linear-gradient(135deg,#1A4A99,#4488FF)":"#1A1A2A", color:(nombre&&telefono&&selfie&&aceptaAviso)?"#fff":"#333", border:"none", borderRadius:12, padding:"14px 0", fontSize:15, fontWeight:700, letterSpacing:1, cursor:(nombre&&telefono&&selfie&&aceptaAviso)?"pointer":"not-allowed", fontFamily:"inherit" }}
          >
            ✅ REGISTRARME Y ENTRAR
          </button>

          <button onClick={()=>setStep("select")} style={{ width:"100%", background:"none", border:"none", color:"#333", fontSize:12, marginTop:12, cursor:"pointer", fontFamily:"inherit" }}>
            ← Volver
          </button>
        </div>
      </div>
    </div>
  );

  // ── DONE ──
  if (step === "done") return (
    <div style={bg} className="automech-welcome">
      <style>{css}</style>
      <div style={grid} />
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:16 }}>
        <div style={{ fontSize:60 }}>✅</div>
        <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:20, color:"#4488FF", letterSpacing:2 }}>¡BIENVENIDO!</div>
        <div style={{ color:"#446688", fontSize:13 }}>Entrando a la app...</div>
      </div>
    </div>
  );

  return null;
}
