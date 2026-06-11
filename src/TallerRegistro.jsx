import { useState, useRef } from "react";

const STORAGE_KEY = "automech_taller_perfil";

export function getTallerPerfil() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
}

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&display=swap');
  @keyframes fadeUp { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
  @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
  .campo:focus { border-color: #00B86B !important; }
  .upload-box:hover { border-color: #00B86B !important; background: #FFF8F0 !important; }
  .upload-box { transition: all 0.2s; cursor: pointer; }
  .btn-save:hover { transform: translateY(-2px); box-shadow: 0 8px 24px #00B86B40 !important; }
  .btn-save { transition: all 0.2s; }
`;

export default function TallerRegistro({ onGuardado }) {
  const perfil = getTallerPerfil();
  const [nombre, setNombre] = useState(perfil?.nombre || "");
  const [propietario, setPropietario] = useState(perfil?.propietario || "");
  const [telefono, setTelefono] = useState(perfil?.telefono || "");
  const [direccion, setDireccion] = useState(perfil?.direccion || "");
  const [logo, setLogo] = useState(perfil?.logo || null);
  const [obteniendo, setObteniendo] = useState(false);
  const [coords, setCoords] = useState(perfil?.coords || null);
  const [guardando, setGuardando] = useState(false);
  const [errores, setErrores] = useState({});
  const logoRef = useRef(null);
  const camRef = useRef(null);

  const handleLogo = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setLogo(ev.target.result);
    reader.readAsDataURL(file);
  };

  const obtenerUbicacion = () => {
    setObteniendo(true);
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setCoords({ lat, lng });
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
          const data = await res.json();
          setDireccion(data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        } catch { setDireccion(`${lat.toFixed(5)}, ${lng.toFixed(5)}`); }
        setObteniendo(false);
      },
      () => { alert("No se pudo obtener la ubicación. Activa el GPS."); setObteniendo(false); },
      { enableHighAccuracy: true }
    );
  };

  const validar = () => {
    const e = {};
    if (!nombre.trim()) e.nombre = "El nombre del taller es requerido";
    if (!propietario.trim()) e.propietario = "El nombre del propietario es requerido";
    if (!telefono.trim() || telefono.length < 10) e.telefono = "Teléfono inválido";
    if (!direccion.trim()) e.direccion = "La ubicación es requerida";
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const guardar = async () => {
    if (!validar()) return;
    setGuardando(true);
    await new Promise(r => setTimeout(r, 600));
    const data = { nombre, propietario, telefono, direccion, logo, coords, registradoEn: new Date().toISOString() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setGuardando(false);
    onGuardado(data);
  };

  const S = {
    wrap: { minHeight:"100vh", background:"#0D0D0F", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", padding:20 },
    card: { background:"#111116", border:"1px solid #2A2A3E", borderRadius:24, width:"100%", maxWidth:460, overflow:"hidden", animation:"fadeUp 0.5s ease" },
    header: { background:"linear-gradient(135deg,#00B86B,#26D07C)", padding:"28px 24px 20px", textAlign:"center" },
    body: { padding:"24px" },
    lbl: { fontSize:12, fontWeight:800, color:"#26D07C", textTransform:"uppercase", letterSpacing:0.8, marginBottom:6, display:"block" },
    input: { width:"100%", background:"#0A0A0F", border:"2px solid #1E1E2E", color:"#F0F0F0", borderRadius:12, padding:"11px 14px", fontSize:14, outline:"none", fontFamily:"inherit", boxSizing:"border-box", transition:"border 0.2s" },
    error: { fontSize:11, color:"#FF4444", marginTop:4 },
    field: { marginBottom:16 },
  };

  return (
    <div style={S.wrap}>
      <style>{css}</style>
      <div style={S.card}>

        {/* Header */}
        <div style={S.header}>
          <div style={{ fontSize:44, marginBottom:8 }}>🏪</div>
          <div style={{ fontSize:22, fontWeight:900, color:"#fff", marginBottom:4 }}>Registro del Taller</div>
          <div style={{ fontSize:13, color:"#C9F7DE" }}>Configura tu taller una sola vez</div>
        </div>

        <div style={S.body}>

          {/* LOGO */}
          <div style={S.field}>
            <span style={S.lbl}>Logo o Foto del Taller</span>
            {logo ? (
              <div style={{ textAlign:"center", marginBottom:8 }}>
                <img src={logo} alt="logo" style={{ width:100, height:100, borderRadius:16, objectFit:"cover", border:"3px solid #00B86B", display:"block", margin:"0 auto 8px" }} />
                <button onClick={() => setLogo(null)} style={{ background:"#1A1A2A", border:"1px solid #2A2A3E", color:"#888", borderRadius:8, padding:"4px 14px", fontSize:12, cursor:"pointer", fontFamily:"inherit" }}>
                  Cambiar logo
                </button>
              </div>
            ) : (
              <div style={{ display:"flex", gap:10 }}>
                <div className="upload-box" onClick={() => camRef.current?.click()}
                  style={{ flex:1, background:"#0A0A0F", border:"2px dashed #2A2A3E", borderRadius:14, padding:"18px 10px", textAlign:"center" }}>
                  <div style={{ fontSize:28, marginBottom:4 }}>📷</div>
                  <div style={{ fontSize:12, color:"#666" }}>Tomar foto</div>
                  <input ref={camRef} type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={handleLogo} />
                </div>
                <div className="upload-box" onClick={() => logoRef.current?.click()}
                  style={{ flex:1, background:"#0A0A0F", border:"2px dashed #2A2A3E", borderRadius:14, padding:"18px 10px", textAlign:"center" }}>
                  <div style={{ fontSize:28, marginBottom:4 }}>🖼️</div>
                  <div style={{ fontSize:12, color:"#666" }}>Subir logo</div>
                  <input ref={logoRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleLogo} />
                </div>
              </div>
            )}
          </div>

          {/* NOMBRE DEL TALLER */}
          <div style={S.field}>
            <span style={S.lbl}>Nombre del Taller *</span>
            <input className="campo" style={{...S.input, borderColor: errores.nombre?"#FF4444":"#1E1E2E"}}
              placeholder="Ej: Taller Mecánico González"
              value={nombre} onChange={e => setNombre(e.target.value)} />
            {errores.nombre && <div style={S.error}>{errores.nombre}</div>}
          </div>

          {/* PROPIETARIO */}
          <div style={S.field}>
            <span style={S.lbl}>Nombre del Propietario *</span>
            <input className="campo" style={{...S.input, borderColor: errores.propietario?"#FF4444":"#1E1E2E"}}
              placeholder="Ej: Carlos González López"
              value={propietario} onChange={e => setPropietario(e.target.value)} />
            {errores.propietario && <div style={S.error}>{errores.propietario}</div>}
          </div>

          {/* TELÉFONO */}
          <div style={S.field}>
            <span style={S.lbl}>Teléfono Celular *</span>
            <input className="campo" style={{...S.input, borderColor: errores.telefono?"#FF4444":"#1E1E2E"}}
              placeholder="+52 55 1234 5678" type="tel"
              value={telefono} onChange={e => setTelefono(e.target.value)} />
            {errores.telefono && <div style={S.error}>{errores.telefono}</div>}
          </div>

          {/* UBICACIÓN */}
          <div style={S.field}>
            <span style={S.lbl}>Ubicación del Taller *</span>
            <div style={{ display:"flex", gap:8, marginBottom:8 }}>
              <button onClick={obtenerUbicacion} disabled={obteniendo}
                style={{ background:"linear-gradient(135deg,#00B86B,#26D07C)", color:"#fff", border:"none", borderRadius:10, padding:"9px 14px", fontSize:13, fontWeight:800, cursor:"pointer", fontFamily:"inherit", whiteSpace:"nowrap", opacity:obteniendo?0.7:1 }}>
                {obteniendo
                  ? <><div style={{width:14,height:14,border:"2px solid #fff",borderTop:"2px solid transparent",borderRadius:"50%",animation:"spin 1s linear infinite",display:"inline-block",marginRight:6,verticalAlign:"middle"}} />Obteniendo...</>
                  : "📍 Usar mi ubicación"
                }
              </button>
            </div>
            <textarea className="campo" style={{...S.input, minHeight:70, resize:"none", borderColor: errores.direccion?"#FF4444":"#1E1E2E"}}
              placeholder="O escribe tu dirección manualmente..."
              value={direccion} onChange={e => setDireccion(e.target.value)} />
            {coords && <div style={{ fontSize:11, color:"#00CC66", marginTop:4 }}>✅ Coordenadas GPS guardadas</div>}
            {errores.direccion && <div style={S.error}>{errores.direccion}</div>}
          </div>

          {/* BOTÓN GUARDAR */}
          <button className="btn-save" onClick={guardar} disabled={guardando}
            style={{ width:"100%", background:"linear-gradient(135deg,#00B86B,#26D07C)", color:"#fff", border:"none", borderRadius:14, padding:"15px 20px", fontSize:16, fontWeight:900, cursor:"pointer", fontFamily:"inherit", marginTop:8 }}>
            {guardando
              ? <><div style={{width:18,height:18,border:"3px solid #fff",borderTop:"3px solid transparent",borderRadius:"50%",animation:"spin 1s linear infinite",display:"inline-block",marginRight:8,verticalAlign:"middle"}} />Guardando...</>
              : "💾 Guardar y Continuar"
            }
          </button>

          <div style={{ textAlign:"center", fontSize:11, color:"#333", marginTop:12 }}>
            Estos datos solo se guardan en tu dispositivo
          </div>
        </div>
      </div>
    </div>
  );
}
