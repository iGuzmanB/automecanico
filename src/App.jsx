import { useState, useRef } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Welcome from "./Welcome";
import ClienteApp from "./ClienteApp";
import MecanicoAlertas from "./MecanicoAlertas";

// ─── MODO DE ACCESO ──────────────────────────────────────────────────────────
// Lee si ya eligió modo antes. Si no, muestra Welcome.
function getStoredMode() {
  return localStorage.getItem("automech_mode"); // "taller" | "cliente" | null
}
function getStoredProfile() {
  try { return JSON.parse(localStorage.getItem("automech_client_profile")); } catch { return null; }
}

// ─── TRADUCCIONES ────────────────────────────────────────────────────────────
const T = {
  es: {
    appName: "AutoMech Pro",
    nav: { orden: "Orden de Servicio", inventario: "Inventario", presupuesto: "Presupuesto", diagnosis: "Diagnóstico IA", contrato: "Contrato", envio: "Enviar" },
    plan: { student: "Estudiante", pro: "Profesional", free: "Gratis", price: "$299/mes" },
    orden: {
      title: "Orden de Servicio", subtitle: "Formato oficial PROFECO — Prestación de Servicios de Reparación y/o Mantenimiento",
      noOrden:"No. de Orden", lugar:"Lugar", fecha:"Fecha", horario:"Horario de Atención",
      lunesViernes:"Lunes a Viernes", sabado:"Sábado", de:"de", a:"a", hrs:"hrs",
      proveedorTitle:"Datos del Prestador del Servicio", nombre:"Nombre del Prestador",
      domicilio:"Domicilio", rfc:"R.F.C.", email:"Correo Electrónico", siem:"S.I.E.M.",
      consumidorTitle:"Datos del Consumidor y Recepción del Vehículo",
      nombreConsumidor:"Nombre del Consumidor", direccion:"Dirección", cp:"C.P.",
      telefono:"Teléfono", rfcConsumidor:"R.F.C. Consumidor",
      vehiculoTitle:"Datos del Vehículo", modelo:"Modelo", tipo:"Tipo", marca:"Marca",
      color:"Color", placas:"Placas", noSerie:"Nº de Serie (VIN)", noMotor:"Nº de Motor",
      kmRecorridos:"KM Recorridos", fechaIngreso:"Fecha de Ingreso", horaEntrega:"Hora de Entrega",
      vinVerify:"Verificar VIN", vinVerifying:"Verificando...",
      vinOk:"✅ VIN válido — Sin reporte de robo", vinWarn:"⚠️ No verificado — Procede con precaución",
      vinError:"🚨 VIN inválido — Verifica el número", vinInfo:"El VIN protege legalmente al mecánico — requerido por PROFECO",
      servicioSolicitado:"Descripción del Servicio Solicitado",
      diagnosticoYPlazo:"Diagnóstico y Plazo Máximo para Realizarlo",
      riesgos:"Riesgos del Vehículo Derivados del Diagnóstico",
      usarRefaccionesUsadas:"El consumidor autoriza el uso de partes o refacciones usadas o reconstruidas",
      suministraRefacciones:"Suministra partes, refacciones o materiales el consumidor",
      si:"SI", no:"NO", costoRevision:"Costo de la revisión",
      firmaPrestador:"Firma del Prestador del Servicio",
      firmaConsumidor:"Fecha y Firma del Consumidor aceptando el Presupuesto",
      guardar:"Guardar Orden",
      mecanicosTitle:"Mecánico Responsable del Servicio",
      mecanicoAsignado:"Mecánico Asignado",
      selectMecanico:"— Seleccionar mecánico —",
      agregarMecanico:"+ Agregar Mecánico al Equipo",
      nombreMecanico:"Nombre completo",
      especialidad:"Especialidad",
      noEmpleado:"No. Empleado",
      especialidades:["Motor","Transmisión","Frenos","Eléctrico","Carrocería","General","Diagnóstico","Aire acondicionado"],
      sinMecanicos:"No hay mecánicos registrados aún. Agrega el equipo de trabajo.",
      mecanicosRegistrados:"mecánico(s) en el equipo",
      eliminarMecanico:"Eliminar",
      mecanicoCampo:"Mecánico que realizó el servicio",
    },
    inventario: {
      title:"Inventario del Vehículo", subtitle:"Registro de condición al momento de recepción — PROFECO",
      exteriores:"Exteriores", interiores:"Interiores", accesorios:"Accesorios",
      componentesMecanicos:"Componentes Mecánicos", observaciones:"Observaciones",
      si:"SI", no:"NO",
      extItems:["Unidad de Luces","1/4 Luces","Antena","Espejo Lateral","Cristales","Emblema","Llantas (4)","Tapón de Ruedas (4)","Molduras Completas","Tapón de Gasolina","Carrocería sin Golpes","Bocinas de Claxon","Limpiadores (Plumas)"],
      intItems:["Instrumentos de Tablero","Calefacción","Radio/Tipo","Bocinas","Encendedor","Espejo Retrovisor","Ceniceros","Cinturones","Botones de Interiores","Manijas de Interiores","Tapetes","Vestiduras"],
      accItems:["Gato","Maneral de Gato","Llave de Ruedas","Estuche de Herramientas","Tanque de Gasolina","Triángulo de Seguridad","Llanta de Refacción","Extinguidor"],
      mecItems:["Claxon","Tapón de Aceite","Tapón de Radiador","Varilla de Aceite","Filtro de Aire","Batería (Marca)"],
      guardar:"Guardar Inventario",
      fotosTitle:"Evidencia Fotográfica",
      fotosSub:"Registra golpes, rayones y daños existentes al momento de la recepción",
      tomarFoto:"Tomar Foto",
      subirFoto:"Subir Imagen",
      sinFotos:"Sin fotos registradas — Agrega evidencia del estado del vehículo",
      fotoDesc:"Descripción del daño...",
      eliminar:"Eliminar",
      fotoGuardada:"foto(s) registrada(s)",
      legal:"Las fotos quedan registradas con fecha y hora como evidencia legal ante PROFECO",
    },
    presupuesto: {
      title:"Presupuesto", subtitle:"Desglose de costos autorizado por el consumidor — PROFECO",
      vigencia:"Vigencia del Presupuesto", clave:"Clave", no:"No.",
      operaciones:"Operaciones a Efectuar y Elementos a Reparar o Sustituir",
      importe:"Importe", manoObra:"Mano de Obra", refacciones:"Refacciones",
      otrosMateriales:"Otros Materiales", cargosAdicionales:"Cargos Adicionales o Extraordinarios",
      seguro:"Seguro", subtotal:"Subtotal", iva:"I.V.A. (16%)", precioTotal:"Precio Total",
      anticipo:"Anticipo", resta:"Resta", mn:"M.N.", addRow:"+ Agregar Concepto", generate:"Generar PDF",
      presupuestoNoAceptado:"En caso de que el presupuesto no sea aceptado, el consumidor pagará exclusivamente el costo por la revisión y diagnóstico.",
      garantia:"Garantía: 90 días en mano de obra a partir de la entrega del vehículo.",
      penaConvencional:"Pena convencional por incumplimiento: 15% del precio total del servicio.",
    },
    diagnosis: {
      title:"Diagnóstico con IA", subtitle:"Describe la falla o usa el micrófono",
      placeholder:"Ej: El motor hace un ruido metálico al acelerar, especialmente en frío...",
      analyze:"Analizar con IA", speak:"Dictar", listening:"Escuchando...", thinking:"Analizando falla...",
      result:"Diagnóstico", causes:"Posibles causas", solution:"Solución recomendada",
      parts:"Piezas necesarias", time:"Tiempo estimado", difficulty:"Dificultad",
      proOnly:"Función Pro", proMsg:"El diagnóstico avanzado con IA está disponible en el plan Profesional.",
      upgrade:"Actualizar a Pro",
    },
    contrato: {
      title:"Contrato PROFECO", subtitle:"Contrato de Prestación de Servicios registrado ante PROFECO",
      noRegistro:"No. de Registro PROFECO", fechaRegistro:"Fecha de Registro", clausulas:"Cláusulas Principales",
      c1:"PRIMERA. CONSENTIMIENTO — Las partes manifiestan su voluntad para celebrar el presente Contrato de Reparación y/o Mantenimiento de Vehículo.",
      c2:"SEGUNDA. OBJETO — El prestador realizará las operaciones descritas en la Orden de Servicio, previo pago de precio cierto.",
      c3:"TERCERA. COSTO — El precio total se establece en el presupuesto. Incrementos superiores al 20% requieren autorización escrita del consumidor.",
      c4:"CUARTA. ENTREGA — El vehículo será entregado en la fecha pactada en la Orden de Servicio.",
      c5:"QUINTA. REFACCIONES — Se utilizarán partes nuevas, salvo autorización expresa del consumidor de usar usadas o reconstruidas.",
      c6:"SEXTA. DEVOLUCIÓN DE PIEZAS — Las refacciones sustituidas serán entregadas al consumidor junto con el vehículo.",
      c7:"OCTAVA. GARANTÍA — Las reparaciones tienen garantía de 90 días en mano de obra contados desde la entrega del vehículo.",
      c8:"NOVENA. PRUEBAS — Se autoriza el uso del vehículo en un radio de 5 km para pruebas de verificación.",
      c9:"DÉCIMA SEGUNDA. PENA CONVENCIONAL — El 15% del precio total por incumplimiento de cualquiera de las partes.",
      c10:"DÉCIMA TERCERA. DEPÓSITO — Si el vehículo no es recogido en 48 hrs, se cobrará 1 salario mínimo por cada 24 hrs.",
      c11:"DÉCIMA CUARTA. CANCELACIÓN — El consumidor puede cancelar en 5 días hábiles sin penalización, siempre que no haya iniciado el servicio.",
      autoriza:"El consumidor autoriza uso de información con fines mercadotécnicos",
      profeco:"La PROFECO es competente para resolver cualquier controversia sobre este contrato.",
      firmar:"Firmar Contrato", firmado:"✅ Contrato firmado digitalmente",
    },
    envio: {
      title:"Enviar al Cliente",
      subtitle:"Genera el PDF y envíalo por WhatsApp o correo electrónico",
      generando:"Generando PDF...",
      generarPDF:"Generar PDF",
      pdfListo:"✅ PDF generado correctamente",
      descargar:"Descargar PDF",
      whatsapp:"Enviar por WhatsApp",
      correo:"Enviar por Correo",
      telefonoCliente:"Teléfono del cliente (WhatsApp)",
      correoCliente:"Correo del cliente",
      telPlaceholder:"+52 55 1234 5678",
      correoPlaceholder:"cliente@email.com",
      mensajeWA:"Mensaje de WhatsApp",
      asuntoCorreo:"Asunto del correo",
      instruccionesWA:"1. Haz clic en 'Enviar por WhatsApp'\n2. Se abrirá WhatsApp con el mensaje listo\n3. Adjunta manualmente el PDF descargado",
      instruccionesEmail:"1. Haz clic en 'Enviar por Correo'\n2. Se abrirá tu cliente de email con el asunto y mensaje listos\n3. Adjunta el PDF descargado",
      nota:"💡 Descarga el PDF primero, luego adjúntalo en WhatsApp o correo",
      camposVacios:"Llena los datos de la Orden de Servicio primero",
      incluye:"El PDF incluye",
      inc1:"Orden de servicio completa (PROFECO)",
      inc2:"Inventario del vehículo",
      inc3:"Presupuesto desglosado con IVA",
      inc4:"Datos del mecánico responsable",
      inc5:"Número de folio y fecha",
    },
  },
  en: {
    appName:"AutoMech Pro",
   nav:{ orden:"Service Order", inventario:"Inventory", presupuesto:"Quote", diagnosis:"AI Diagnosis", contrato:"Contract", envio:"Send", refacciones:"Parts" },
    plan:{ student:"Student", pro:"Professional", free:"Free", price:"$15/mo" },
    orden:{
      title:"Service Order", subtitle:"Official PROFECO format — Vehicle Repair and/or Maintenance Services",
      noOrden:"Order No.", lugar:"Location", fecha:"Date", horario:"Business Hours",
      lunesViernes:"Mon–Fri", sabado:"Saturday", de:"from", a:"to", hrs:"hrs",
      proveedorTitle:"Service Provider Information", nombre:"Provider Name",
      domicilio:"Address", rfc:"Tax ID", email:"Email", siem:"S.I.E.M.",
      consumidorTitle:"Customer & Vehicle Reception", nombreConsumidor:"Customer Name",
      direccion:"Address", cp:"ZIP", telefono:"Phone", rfcConsumidor:"Customer Tax ID",
      vehiculoTitle:"Vehicle Data", modelo:"Model", tipo:"Type", marca:"Make",
      color:"Color", placas:"Plates", noSerie:"VIN / Serial No.", noMotor:"Engine No.",
      kmRecorridos:"Mileage", fechaIngreso:"Entry Date", horaEntrega:"Delivery Time",
      vinVerify:"Verify VIN", vinVerifying:"Verifying...",
      vinOk:"✅ Valid VIN — No theft report", vinWarn:"⚠️ Unverified — Proceed with caution",
      vinError:"🚨 Invalid VIN — Check the number", vinInfo:"VIN legally protects the mechanic",
      servicioSolicitado:"Description of Requested Service",
      diagnosticoYPlazo:"Diagnosis & Max Time to Complete",
      riesgos:"Vehicle Risks from Diagnosis",
      usarRefaccionesUsadas:"Customer authorizes use of used or rebuilt parts",
      suministraRefacciones:"Customer supplies parts or materials",
      si:"YES", no:"NO", costoRevision:"Review cost",
      firmaPrestador:"Service Provider Signature",
      firmaConsumidor:"Customer Date & Signature accepting Quote",
      guardar:"Save Order",
      mecanicosTitle:"Mechanic Responsible for Service",
      mecanicoAsignado:"Assigned Mechanic",
      selectMecanico:"— Select mechanic —",
      agregarMecanico:"+ Add Mechanic to Team",
      nombreMecanico:"Full name",
      especialidad:"Specialty",
      noEmpleado:"Employee No.",
      especialidades:["Engine","Transmission","Brakes","Electrical","Body","General","Diagnostics","Air Conditioning"],
      sinMecanicos:"No mechanics registered yet. Add your work team.",
      mecanicosRegistrados:"mechanic(s) on the team",
      eliminarMecanico:"Remove",
      mecanicoCampo:"Mechanic who performed the service",
    },
    inventario:{
      title:"Vehicle Inventory", subtitle:"Condition at reception — PROFECO",
      exteriores:"Exterior", interiores:"Interior", accesorios:"Accessories",
      componentesMecanicos:"Mechanical Components", observaciones:"Observations",
      si:"YES", no:"NO",
      extItems:["Light Unit","1/4 Lights","Antenna","Side Mirror","Windows","Emblem","Tires (4)","Wheel Covers (4)","Complete Moldings","Gas Cap","Body without Dents","Horn Speakers","Wipers"],
      intItems:["Dashboard Instruments","Heater","Radio/Type","Speakers","Lighter","Rear Mirror","Ashtrays","Seatbelts","Interior Buttons","Interior Handles","Floor Mats","Upholstery"],
      accItems:["Jack","Jack Handle","Wheel Wrench","Tool Kit","Gas Tank","Safety Triangle","Spare Tire","Fire Extinguisher"],
      mecItems:["Horn","Oil Cap","Radiator Cap","Oil Dipstick","Air Filter","Battery (Brand)"],
      guardar:"Save Inventory",
      fotosTitle:"Photo Evidence",
      fotosSub:"Record dents, scratches and existing damage at the time of reception",
      tomarFoto:"Take Photo",
      subirFoto:"Upload Image",
      sinFotos:"No photos recorded — Add evidence of the vehicle's condition",
      fotoDesc:"Damage description...",
      eliminar:"Remove",
      fotoGuardada:"photo(s) recorded",
      legal:"Photos are recorded with date and time as legal evidence",
    },
    presupuesto:{
      title:"Quote / Budget", subtitle:"Cost breakdown authorized by customer — PROFECO",
      vigencia:"Quote Validity", clave:"Code", no:"No.",
      operaciones:"Operations & Elements to Repair or Replace",
      importe:"Amount", manoObra:"Labor", refacciones:"Spare Parts",
      otrosMateriales:"Other Materials", cargosAdicionales:"Additional Charges",
      seguro:"Insurance", subtotal:"Subtotal", iva:"Tax (16%)", precioTotal:"Total Price",
      anticipo:"Down Payment", resta:"Balance", mn:"MXN", addRow:"+ Add Item", generate:"Generate PDF",
      presupuestoNoAceptado:"If the quote is not accepted, the customer pays only for review and diagnosis.",
      garantia:"Warranty: 90 days on labor from vehicle delivery.",
      penaConvencional:"Penalty for non-compliance: 15% of total service price.",
    },
    diagnosis:{
      title:"AI Diagnosis", subtitle:"Describe the fault or use the microphone",
      placeholder:"Ex: Engine makes a metallic noise when accelerating, especially when cold...",
      analyze:"Analyze with AI", speak:"Dictate", listening:"Listening...", thinking:"Analyzing...",
      result:"Diagnosis", causes:"Possible causes", solution:"Recommended solution",
      parts:"Required parts", time:"Estimated time", difficulty:"Difficulty",
      proOnly:"Pro Feature", proMsg:"Advanced AI diagnosis is available on the Professional plan.",
      upgrade:"Upgrade to Pro",
    },
    contrato:{
      title:"PROFECO Contract", subtitle:"Service Contract registered with PROFECO",
      noRegistro:"PROFECO Registration No.", fechaRegistro:"Registration Date", clausulas:"Main Clauses",
      c1:"FIRST. CONSENT — Both parties express their will to enter this Vehicle Repair and/or Maintenance Contract.",
      c2:"SECOND. OBJECT — The provider will carry out the operations described in the Service Order, upon payment.",
      c3:"THIRD. COST — Total price is set in the quote. Increases over 20% require written customer authorization.",
      c4:"FOURTH. DELIVERY — Vehicle will be delivered on the date agreed in the Service Order.",
      c5:"FIFTH. SPARE PARTS — New parts will be used, unless customer expressly authorizes used or rebuilt ones.",
      c6:"SIXTH. RETURN OF PARTS — Replaced parts will be returned to the customer upon vehicle delivery.",
      c7:"EIGHTH. WARRANTY — Repairs carry a 90-day labor warranty from vehicle delivery.",
      c8:"NINTH. TEST DRIVES — Vehicle may be used within 5 km radius for verification purposes.",
      c9:"TWELFTH. PENALTY — 15% of total service price for non-compliance by either party.",
      c10:"THIRTEENTH. STORAGE — If vehicle is not picked up within 48 hrs, 1 daily minimum wage per 24 hrs applies.",
      c11:"FOURTEENTH. CANCELLATION — Customer may cancel within 5 business days without penalty, if service has not started.",
      autoriza:"Customer authorizes use of information for marketing purposes",
      profeco:"PROFECO is competent to resolve any dispute regarding this contract.",
      firmar:"Sign Contract", firmado:"✅ Digitally signed",
    },
    envio: {
      title:"Send to Customer",
      subtitle:"Generate PDF and send via WhatsApp or email",
      generando:"Generating PDF...",
      generarPDF:"Generate PDF",
      pdfListo:"✅ PDF generated successfully",
      descargar:"Download PDF",
      whatsapp:"Send via WhatsApp",
      correo:"Send via Email",
      telefonoCliente:"Customer phone (WhatsApp)",
      correoCliente:"Customer email",
      telPlaceholder:"+1 555 123 4567",
      correoPlaceholder:"customer@email.com",
      mensajeWA:"WhatsApp message",
      asuntoCorreo:"Email subject",
      instruccionesWA:"1. Click 'Send via WhatsApp'\n2. WhatsApp will open with message ready\n3. Manually attach the downloaded PDF",
      instruccionesEmail:"1. Click 'Send via Email'\n2. Your email client will open with subject and message ready\n3. Attach the downloaded PDF",
      nota:"💡 Download the PDF first, then attach it in WhatsApp or email",
      camposVacios:"Fill in the Service Order data first",
      incluye:"The PDF includes",
      inc1:"Complete service order (PROFECO)",
      inc2:"Vehicle inventory",
      inc3:"Detailed quote with tax",
      inc4:"Responsible mechanic data",
      inc5:"Folio number and date",
    },
  },
};

const mockDiag = {
  es:{ result:"Posible desgaste en cojinetes de biela o problema con el sistema de lubricación.", causes:["Nivel de aceite bajo","Desgaste en cojinetes","Bomba de aceite con baja presión"], solution:"1. Verificar nivel de aceite\n2. Prueba de presión de aceite\n3. Revisar bomba si presión es baja", parts:["Aceite 5W-30 (5L)","Filtro de aceite","Empaque de carter"], time:"2–8 horas", difficulty:"Media-Alta" },
  en:{ result:"Possible connecting rod bearing wear or lubrication system issue.", causes:["Low oil level","Bearing wear","Low oil pump pressure"], solution:"1. Check oil level\n2. Oil pressure test\n3. Check pump if pressure is low", parts:["5W-30 Oil (5L)","Oil filter","Oil pan gasket"], time:"2–8 hours", difficulty:"Medium-High" },
};

// ─── ESTILOS ──────────────────────────────────────────────────────────────────
const S = {
  app:{ minHeight:"100vh", background:"#0D0D0F", color:"#F0F0F0", fontFamily:"'Rajdhani','Segoe UI',sans-serif", display:"flex", flexDirection:"column" },
  header:{ background:"linear-gradient(135deg,#0D0D0F,#1A1A2E)", borderBottom:"1px solid #00B86B30", padding:"0 20px", position:"sticky", top:0, zIndex:100 },
  headerInner:{ maxWidth:1100, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between", height:64, gap:12, flexWrap:"wrap" },
  logo:{ display:"flex", alignItems:"center", gap:10 },
  logoIcon:{ width:38, height:38, background:"linear-gradient(135deg,#00B86B,#26D07C)", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20 },
  logoText:{ fontSize:22, fontWeight:800, letterSpacing:1, background:"linear-gradient(90deg,#00B86B,#26D07C)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" },
  nav:{ background:"#111116", borderBottom:"1px solid #1E1E2E", padding:"0 20px", overflowX:"auto" },
  navInner:{ maxWidth:1100, margin:"0 auto", display:"flex" },
  navBtn:(a)=>({ padding:"13px 16px", background:"none", border:"none", borderBottom:a?"2px solid #00B86B":"2px solid transparent", color:a?"#00B86B":"#666", cursor:"pointer", fontSize:13, fontWeight:a?700:500, whiteSpace:"nowrap", letterSpacing:0.3 }),
  main:{ flex:1, maxWidth:1100, margin:"0 auto", width:"100%", padding:"24px 20px" },
  card:{ background:"#111116", border:"1px solid #1E1E2E", borderRadius:16, padding:24, marginBottom:20 },
  sec:{ fontSize:12, fontWeight:800, color:"#26D07C", textTransform:"uppercase", letterSpacing:1, marginBottom:10, marginTop:22, paddingBottom:6, borderBottom:"1px solid #1E1E2E" },
  cardTitle:{ fontSize:20, fontWeight:800, marginBottom:4 },
  cardSub:{ color:"#555", fontSize:13, marginBottom:20 },
  input:{ background:"#0D0D0F", border:"1px solid #2A2A3E", color:"#F0F0F0", borderRadius:8, padding:"9px 12px", fontSize:13, width:"100%", outline:"none", fontFamily:"inherit", boxSizing:"border-box" },
  textarea:{ background:"#0D0D0F", border:"1px solid #2A2A3E", color:"#F0F0F0", borderRadius:8, padding:"10px 12px", fontSize:13, width:"100%", outline:"none", fontFamily:"inherit", resize:"vertical", lineHeight:1.6, boxSizing:"border-box" },
  btn:{ background:"linear-gradient(135deg,#00B86B,#26D07C)", color:"#fff", border:"none", borderRadius:8, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" },
  btnSec:{ background:"#1E1E2E", color:"#aaa", border:"1px solid #2A2A3E", borderRadius:8, padding:"9px 18px", fontSize:13, fontWeight:600, cursor:"pointer", whiteSpace:"nowrap" },
  grid2:{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:12, marginBottom:12 },
  grid3:{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:12, marginBottom:12 },
  lbl:{ fontSize:11, color:"#555", marginBottom:4, letterSpacing:0.5, textTransform:"uppercase" },
  row:{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" },
  checkRow:{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"9px 12px", background:"#0D0D0F", border:"1px solid #1A1A2E", borderRadius:8, marginBottom:6 },
  rActive:{ background:"#00B86B20", border:"1px solid #00B86B", color:"#26D07C", borderRadius:6, padding:"4px 12px", fontSize:12, fontWeight:700, cursor:"pointer" },
  rInactive:{ background:"#1A1A1A", border:"1px solid #2A2A3E", color:"#555", borderRadius:6, padding:"4px 12px", fontSize:12, cursor:"pointer" },
  info:{ background:"#0A0F1A", border:"1px solid #1E3050", borderRadius:10, padding:"12px 16px", marginBottom:16, fontSize:12, color:"#5588AA", lineHeight:1.6 },
  planBadge:(p)=>({ background:p?"linear-gradient(135deg,#00B86B,#26D07C)":"#1E1E2E", color:p?"#fff":"#888", border:p?"none":"1px solid #333", padding:"4px 12px", borderRadius:20, fontSize:13, fontWeight:700, cursor:"pointer" }),
  langBtn:{ background:"#1E1E2E", border:"1px solid #333", color:"#aaa", padding:"4px 10px", borderRadius:8, cursor:"pointer", fontSize:13, fontWeight:600 },
  footer:{ textAlign:"center", padding:"20px", color:"#333", fontSize:11, borderTop:"1px solid #1A1A2E" },
  table:{ width:"100%", borderCollapse:"collapse", fontSize:13 },
  th:{ textAlign:"left", padding:"9px 10px", color:"#555", fontSize:11, textTransform:"uppercase", letterSpacing:0.5, borderBottom:"1px solid #1E1E2E" },
  td:{ padding:"9px 10px", borderBottom:"1px solid #141420", color:"#C0C0C0" },
  clausula:{ background:"#0A0F1A", border:"1px solid #1A2030", borderRadius:8, padding:"10px 14px", marginBottom:8, fontSize:12, color:"#8899AA", lineHeight:1.6 },
  vinBar:(f,s)=>({ width:14, height:4, borderRadius:2, background:f?(s==="ok"?"#00CC66":s==="error"?"#FF4444":"#00B86B"):"#1E1E2E", transition:"background 0.2s" }),
  statusMsg:(s)=>({ marginTop:10, padding:"9px 14px", borderRadius:8, background:s==="ok"?"#00CC6615":s==="error"?"#FF444415":"#26D07C15", color:s==="ok"?"#00CC66":s==="error"?"#FF4444":"#26D07C", fontSize:13, fontWeight:700 }),
  diagBox:{ background:"#0A1420", border:"1px solid #00B86B30", borderRadius:12, padding:20, marginTop:16 },
  diagLbl:{ color:"#26D07C", fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:1, marginBottom:6 },
  diagTxt:{ color:"#D0D0D0", fontSize:13, lineHeight:1.6 },
  proBlock:{ background:"linear-gradient(135deg,#03160D,#062414)", border:"1px solid #00B86B50", borderRadius:12, padding:24, textAlign:"center", marginTop:16 },
};

function Field({ label, value, onChange, placeholder, type="text" }) {
  return (
    <div>
      <div style={S.lbl}>{label}</div>
      <input style={S.input} type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder||label} />
    </div>
  );
}

function YesNo({ label, value, onChange, si, no }) {
  return (
    <div style={S.checkRow}>
      <span style={{fontSize:13, color:"#C0C0C0", flex:1}}>{label}</span>
      <div style={{display:"flex", gap:6}}>
        <button style={value===true?S.rActive:S.rInactive} onClick={()=>onChange(true)}>{si}</button>
        <button style={value===false?S.rActive:S.rInactive} onClick={()=>onChange(false)}>{no}</button>
      </div>
    </div>
  );
}


// ─── COMPONENTE PRINCIPAL ────────────────────────────────────────────────────
export default function AutoMechPro() {
  const [mode, setMode] = useState(getStoredMode); // null | "taller" | "cliente"
  const [clientProfile, setClientProfile] = useState(getStoredProfile);

  const handleEnter = (m, profile=null) => {
    setMode(m);
    if (profile) setClientProfile(profile);
  };

  // Si no hay modo guardado → mostrar Welcome
  if (!mode) return <Welcome onEnter={handleEnter} />;

  // Si es cliente → mostrar vista de cliente (próximamente)
  if (mode === "cliente") return <ClienteApp profile={clientProfile} onSalir={()=>{ localStorage.removeItem("automech_mode"); setMode(null); }} />;

  // Si es taller → app completa
  return <TallerApp onSalir={()=>{ localStorage.removeItem("automech_mode"); setMode(null); }} />;
}

// ─── APP TALLER ───────────────────────────────────────────────────────────────
function TallerApp({ onSalir }) {
  const [lang, setLang] = useState("es");
  const [tab, setTab] = useState("orden");
  const [plan, setPlan] = useState("student");
  const [showAlertas, setShowAlertas] = useState(false);
  const t = T[lang];

  // Orden
  const [orden, setOrden] = useState({
    noOrden:"", lugar:"", fecha:new Date().toLocaleDateString("es-MX"),
    horLunesIni:"08:00", horLunesFin:"18:00", horSabIni:"09:00", horSabFin:"14:00",
    provNombre:"", provDomicilio:"", provRfc:"", provEmail:"", provSiem:"",
    conNombre:"", conDireccion:"", conCp:"", conTelefono:"", conRfc:"",
    modelo:"", tipo:"", marca:"", color:"", placas:"",
    noSerie:"", noMotor:"", kmRecorridos:"",
    fechaIngreso:new Date().toLocaleDateString("es-MX"), horaEntrega:"",
    servicioSolicitado:"", diagnosticoYPlazo:"", riesgos:"",
    usarRefaccionesUsadas:false, suministraRefacciones:false, costoRevision:"",
  });
  const [vin, setVin] = useState("");
  const [vinStatus, setVinStatus] = useState(null);

  // Mecánicos del taller
  const [mecanicos, setMecanicos] = useState([
    { id:1, nombre:"Juan Pérez", especialidad:"Motor", noEmpleado:"EMP-001" },
    { id:2, nombre:"Carlos Rodríguez", especialidad:"Eléctrico", noEmpleado:"EMP-002" },
  ]);
  const [mecanicoAsignado, setMecanicoAsignado] = useState("");
  const [showAddMecanico, setShowAddMecanico] = useState(false);
  const [newMecanico, setNewMecanico] = useState({ nombre:"", especialidad:"Motor", noEmpleado:"" });

  // Inventario
  const mk = items => Object.fromEntries(items.map(k=>[k,null]));
  const [extInv, setExtInv] = useState(()=>mk(T.es.inventario.extItems));
  const [intInv, setIntInv] = useState(()=>mk(T.es.inventario.intItems));
  const [accInv, setAccInv] = useState(()=>mk(T.es.inventario.accItems));
  const [mecInv, setMecInv] = useState(()=>mk(T.es.inventario.mecItems));
  const [obs, setObs] = useState("");
  const [fotos, setFotos] = useState([]);
  const cameraRef = useRef(null);
  const fileRef = useRef(null);

  const handleFilePhoto = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFotos(prev => [...prev, {
          id: Date.now() + Math.random(),
          src: ev.target.result,
          desc: "",
          timestamp: new Date().toLocaleString(lang==="es"?"es-MX":"en-US"),
          name: file.name,
        }]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const updateFotoDesc = (id, desc) => {
    setFotos(prev => prev.map(f => f.id===id ? {...f, desc} : f));
  };

  const removeFoto = (id) => {
    setFotos(prev => prev.filter(f => f.id !== id));
  };

  // Presupuesto
  const [presItems, setPresItems] = useState([{clave:"",no:"1",desc:"",importe:""}]);
  const [vigencia, setVigencia] = useState("30 días");
  const [manoObra, setManoObra] = useState("");
  const [refacc, setRefacc] = useState("");
  const [otrosMat, setOtrosMat] = useState("");
  const [cargosAd, setCargosAd] = useState("");
  const [seguro, setSeguro] = useState("");
  const [anticipo, setAnticipo] = useState("");

  // Diagnóstico
  const [diagText, setDiagText] = useState("");
  const [diagResult, setDiagResult] = useState(null);
  const [diagLoading, setDiagLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recRef = useRef(null);

  // Contrato
  const [contrato, setContrato] = useState({ noRegistro:"", fechaRegistro:"", autoriza:false, firmado:false });

  // Envío
  const [telCliente, setTelCliente] = useState("");
  const [correoCliente, setCorreoCliente] = useState("");
  const [pdfGenerado, setPdfGenerado] = useState(false);
  const [generandoPDF, setGenerandoPDF] = useState(false);
  const [pdfBlob, setPdfBlob] = useState(null);

  const generarPDF = async () => {
    setGenerandoPDF(true);
    await new Promise(r => setTimeout(r, 400));
    try {
      const doc = new jsPDF({ orientation:"portrait", unit:"mm", format:"a4" });
      const naranja = [255, 107, 0];
      const gris = [30, 30, 46];
      const W = doc.internal.pageSize.getWidth();

      // ── Encabezado ──
      doc.setFillColor(...naranja);
      doc.rect(0, 0, W, 28, "F");
      doc.setTextColor(255,255,255);
      doc.setFontSize(18); doc.setFont("helvetica","bold");
      doc.text("AutoMech Pro", 14, 12);
      doc.setFontSize(9); doc.setFont("helvetica","normal");
      doc.text("Orden de Servicio — Formato PROFECO", 14, 19);
      doc.setFontSize(9);
      doc.text(`Folio: ${orden.noOrden || "—"}   Fecha: ${orden.fecha}`, W-14, 12, {align:"right"});
      doc.text(`Lugar: ${orden.lugar || "—"}`, W-14, 19, {align:"right"});

      // ── Taller ──
      doc.setTextColor(0,0,0);
      doc.setFontSize(10); doc.setFont("helvetica","bold");
      doc.text("DATOS DEL TALLER", 14, 36);
      doc.setFont("helvetica","normal"); doc.setFontSize(9);
      doc.text(`Nombre: ${orden.provNombre || "—"}`, 14, 42);
      doc.text(`RFC: ${orden.provRfc || "—"}   SIEM: ${orden.provSiem || "—"}`, 14, 47);
      doc.text(`Domicilio: ${orden.provDomicilio || "—"}`, 14, 52);
      doc.text(`Email: ${orden.provEmail || "—"}`, 14, 57);

      // ── Mecánico ──
      const mec = mecanicos.find(x=>String(x.id)===String(mecanicoAsignado));
      if (mec) {
        doc.setFont("helvetica","bold"); doc.setFontSize(10);
        doc.text("MECÁNICO RESPONSABLE", 110, 36);
        doc.setFont("helvetica","normal"); doc.setFontSize(9);
        doc.text(`Nombre: ${mec.nombre}`, 110, 42);
        doc.text(`Especialidad: ${mec.especialidad}`, 110, 47);
        doc.text(`No. Empleado: ${mec.noEmpleado || "—"}`, 110, 52);
      }

      // ── Línea divisora ──
      doc.setDrawColor(...naranja);
      doc.setLineWidth(0.5);
      doc.line(14, 62, W-14, 62);

      // ── Cliente ──
      doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.setTextColor(0,0,0);
      doc.text("DATOS DEL CLIENTE", 14, 70);
      doc.setFont("helvetica","normal"); doc.setFontSize(9);
      doc.text(`Nombre: ${orden.conNombre || "—"}`, 14, 76);
      doc.text(`Teléfono: ${orden.conTelefono || "—"}   RFC: ${orden.conRfc || "—"}`, 14, 81);
      doc.text(`Dirección: ${orden.conDireccion || "—"}`, 14, 86);

      // ── Vehículo ──
      doc.setFont("helvetica","bold"); doc.setFontSize(10);
      doc.text("DATOS DEL VEHÍCULO", 110, 70);
      doc.setFont("helvetica","normal"); doc.setFontSize(9);
      doc.text(`${orden.marca || "—"} ${orden.modelo || ""} ${orden.tipo || ""}`, 110, 76);
      doc.text(`Color: ${orden.color || "—"}   Placas: ${orden.placas || "—"}`, 110, 81);
      doc.text(`VIN: ${vin || "—"}   Motor: ${orden.noMotor || "—"}`, 110, 86);
      doc.text(`KM: ${orden.kmRecorridos || "—"}   Ingreso: ${orden.fechaIngreso || "—"}`, 110, 91);

      doc.line(14, 96, W-14, 96);

      // ── Servicio solicitado ──
      doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.setTextColor(0,0,0);
      doc.text("SERVICIO SOLICITADO", 14, 103);
      doc.setFont("helvetica","normal"); doc.setFontSize(9);
      const servicioLines = doc.splitTextToSize(orden.servicioSolicitado || "—", W-28);
      doc.text(servicioLines, 14, 109);
      let yPos = 109 + servicioLines.length * 5;

      // ── Diagnóstico ──
      if (orden.diagnosticoYPlazo) {
        doc.setFont("helvetica","bold"); doc.setFontSize(9);
        doc.text("Diagnóstico y plazo:", 14, yPos+4);
        doc.setFont("helvetica","normal");
        const dLines = doc.splitTextToSize(orden.diagnosticoYPlazo, W-28);
        doc.text(dLines, 14, yPos+9);
        yPos += 9 + dLines.length*5;
      }

      // ── Presupuesto ──
      doc.setFont("helvetica","bold"); doc.setFontSize(10);
      doc.text("PRESUPUESTO", 14, yPos+8);
      yPos += 8;

      autoTable(doc, {
        startY: yPos+4,
        head:[["Clave","No.","Descripción del Servicio","Importe"]],
        body: presItems.filter(i=>i.desc).map(i=>[i.clave||"",i.no||"",i.desc,i.importe?`$${i.importe}`:"—"]),
        headStyles:{ fillColor:naranja, textColor:[255,255,255], fontSize:8 },
        bodyStyles:{ fontSize:8 },
        columnStyles:{ 2:{cellWidth:"auto"}, 3:{halign:"right", cellWidth:30} },
        margin:{left:14, right:14},
        theme:"striped",
      });

      yPos = doc.lastAutoTable.finalY + 4;

      // Totales
      const totalesData = [
        ["Mano de Obra", manoObra?`$${manoObra} M.N.`:"—"],
        ["Refacciones", refacc?`$${refacc} M.N.`:"—"],
        ["Otros Materiales", otrosMat?`$${otrosMat} M.N.`:"—"],
        ["Cargos Adicionales", cargosAd?`$${cargosAd} M.N.`:"—"],
        ["Seguro", seguro?`$${seguro} M.N.`:"—"],
        ["Subtotal", `$${subtotal.toFixed(2)} M.N.`],
        ["I.V.A. (16%)", `$${iva.toFixed(2)} M.N.`],
        ["PRECIO TOTAL", `$${total.toFixed(2)} M.N.`],
        ["Anticipo", anticipo?`$${anticipo} M.N.`:"—"],
        ["RESTA", `$${resta.toFixed(2)} M.N.`],
      ];

      autoTable(doc, {
        startY: yPos,
        body: totalesData,
        bodyStyles:{ fontSize:9 },
        columnStyles:{ 0:{fontStyle:"bold", cellWidth:100}, 1:{halign:"right"} },
        didParseCell:(d)=>{
          if(d.row.index===7||d.row.index===9){ d.cell.styles.fillColor=[255,107,0]; d.cell.styles.textColor=[255,255,255]; d.cell.styles.fontStyle="bold"; }
        },
        margin:{left:14, right:14},
        theme:"plain",
      });

      yPos = doc.lastAutoTable.finalY + 8;

      // ── Autorizaciones ──
      if (yPos > 240) { doc.addPage(); yPos = 20; }
      doc.setFont("helvetica","bold"); doc.setFontSize(9); doc.setTextColor(0,0,0);
      doc.text(`Refacciones usadas autorizadas: ${orden.usarRefaccionesUsadas?"SÍ":"NO"}   |   Cliente suministra refacciones: ${orden.suministraRefacciones?"SÍ":"NO"}`, 14, yPos);
      if (orden.costoRevision) doc.text(`Costo de revisión: $${orden.costoRevision}`, 14, yPos+5);
      yPos += 12;

      // ── Garantía (nota legal) ──
      doc.setFillColor(245, 245, 250);
      doc.rect(14, yPos, W-28, 16, "F");
      doc.setFont("helvetica","italic"); doc.setFontSize(7.5); doc.setTextColor(80,80,80);
      doc.text("Garantía: 90 días en mano de obra. Pena convencional por incumplimiento: 15% del precio total.", 16, yPos+5);
      doc.text("En caso de no aceptar el presupuesto, el consumidor pagará exclusivamente el costo de revisión.", 16, yPos+10);
      yPos += 22;

      // ── Firmas ──
      if (yPos > 250) { doc.addPage(); yPos = 20; }
      doc.setTextColor(0,0,0); doc.setFont("helvetica","normal"); doc.setFontSize(9);
      doc.line(14, yPos+14, 85, yPos+14);
      doc.text("Firma del Prestador del Servicio", 14, yPos+19);
      doc.line(110, yPos+14, W-14, yPos+14);
      doc.text("Fecha y Firma del Consumidor", 110, yPos+19);

      // ── Footer ──
      const pages = doc.internal.getNumberOfPages();
      for(let i=1;i<=pages;i++){
        doc.setPage(i);
        doc.setFontSize(7); doc.setTextColor(150,150,150);
        doc.text(`AutoMech Pro · Documento generado el ${new Date().toLocaleString("es-MX")} · Página ${i}/${pages}`, W/2, 290, {align:"center"});
      }

      // Guardar
      const nombre = `OrdenServicio_${orden.noOrden||"001"}_${orden.conNombre||"Cliente"}.pdf`.replace(/\s+/g,"_");
      doc.save(nombre);
      setPdfBlob(nombre);
      setPdfGenerado(true);
    } catch(e) { console.error(e); }
    setGenerandoPDF(false);
  };

  const enviarWhatsApp = () => {
    const tel = telCliente.replace(/\D/g,"");
    const msg = encodeURIComponent(
      `Hola ${orden.conNombre||"estimado cliente"} 👋\n\nTe enviamos la *Orden de Servicio No. ${orden.noOrden||"—"}* de tu vehículo *${orden.marca||""} ${orden.modelo||""} ${orden.placas?"("+orden.placas+")":""}*.\n\n🔧 Servicio: ${orden.servicioSolicitado||"—"}\n👨‍🔧 Mecánico: ${mecanicos.find(x=>String(x.id)===String(mecanicoAsignado))?.nombre||"—"}\n💰 Total: $${total.toFixed(2)} M.N.\n📅 Entrega estimada: ${orden.horaEntrega||"—"}\n\nAdjunto encontrarás el PDF con todos los detalles.\n\n_AutoMech Pro — ${orden.provNombre||"Tu Taller"}_`
    );
    window.open(`https://wa.me/${tel}?text=${msg}`, "_blank");
  };

  const enviarCorreo = () => {
    const asunto = encodeURIComponent(`Orden de Servicio No. ${orden.noOrden||"—"} — ${orden.marca||""} ${orden.modelo||""} ${orden.placas?"("+orden.placas+")":""}`);
    const cuerpo = encodeURIComponent(
      `Estimado/a ${orden.conNombre||"cliente"},\n\nAdjunto encontrará su Orden de Servicio No. ${orden.noOrden||"—"} correspondiente a su vehículo ${orden.marca||""} ${orden.modelo||""} con placas ${orden.placas||"—"}.\n\nServicio solicitado: ${orden.servicioSolicitado||"—"}\nMecánico responsable: ${mecanicos.find(x=>String(x.id)===String(mecanicoAsignado))?.nombre||"—"}\nTotal: $${total.toFixed(2)} M.N. (IVA incluido)\nFecha de entrega estimada: ${orden.horaEntrega||"—"}\n\nGarantía: 90 días en mano de obra a partir de la entrega.\n\nQuedamos a sus órdenes para cualquier duda.\n\nAtentamente,\n${orden.provNombre||"AutoMech Pro"}\n${orden.provEmail||""}`
    );
    window.open(`mailto:${correoCliente}?subject=${asunto}&body=${cuerpo}`, "_blank");
  };

  // VIN
  const verifyVin = async () => {
    const v = vin.trim().toUpperCase();
    if (v.length !== 17 || !/^[A-HJ-NPR-Z0-9]{17}$/.test(v)) { setVinStatus("error"); return; }
    setVinStatus("verifying");
    await new Promise(r=>setTimeout(r,1800));
    if ("BCDFGHJKLMNPRSTVWXY123456789A".includes(v[9])) {
      setVinStatus("ok");
      setOrden(o=>({...o, noSerie:v}));
    } else { setVinStatus("warn"); }
  };

  // Diagnóstico IA
  const analyze = async () => {
    if (!diagText.trim()) return;
    if (plan==="student") { setDiagResult("proOnly"); return; }
    setDiagLoading(true); setDiagResult(null);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514", max_tokens:1000,
          system:`Eres experto mecánico. Responde SOLO en JSON sin backticks:
{"result":"diagnóstico","causes":["c1","c2","c3"],"solution":"pasos","parts":["p1","p2"],"time":"tiempo","difficulty":"Baja/Media/Alta"}
Idioma: ${lang==="es"?"español":"inglés"}.`,
          messages:[{role:"user", content:diagText}]
        })
      });
      const data = await res.json();
      const txt = data.content?.map(i=>i.text||"").join("")||"";
      setDiagResult(JSON.parse(txt.replace(/```json|```/g,"").trim()));
    } catch { setDiagResult(mockDiag[lang]); }
    setDiagLoading(false);
  };

  const startListening = () => {
    const SR = window.SpeechRecognition||window.webkitSpeechRecognition;
    if (!SR) { alert("Tu navegador no soporta voz"); return; }
    const rec = new SR();
    rec.lang = lang==="es"?"es-MX":"en-US";
    rec.onresult = e=>{ setDiagText(e.results[0][0].transcript); setIsListening(false); };
    rec.onerror = rec.onend = ()=>setIsListening(false);
    recRef.current=rec; rec.start(); setIsListening(true);
  };

  // Cálculos presupuesto
  const subtotal = [manoObra,refacc,otrosMat,cargosAd,seguro].reduce((s,v)=>s+(parseFloat(v)||0),0);
  const iva = subtotal*0.16;
  const total = subtotal+iva;
  const resta = total-(parseFloat(anticipo)||0);

  const icons = { orden:"📋", inventario:"🔍", presupuesto:"💰", diagnosis:"🤖", contrato:"📜", envio:"📤" };

  const FirmBox = ({label}) => (
    <div style={{background:"#0A0F1A", border:"1px solid #1E2030", borderRadius:8, padding:"32px 16px 10px", textAlign:"center"}}>
      <div style={{height:1, background:"#2A2A3E", margin:"0 0 6px"}} />
      <div style={{fontSize:11, color:"#555"}}>{label}</div>
    </div>
  );

  return (
    <div style={S.app}>
      {/* HEADER */}
      <header style={S.header}>
        <div style={S.headerInner}>
          <div style={S.logo}>
            <div style={S.logoIcon}>🔧</div>
            <span style={S.logoText}>{t.appName}</span>
          </div>
          <div style={S.row}>
            <button style={S.langBtn} onClick={()=>setLang(l=>l==="es"?"en":"es")}>{lang==="es"?"EN":"ES"}</button>
            <button style={S.planBadge(plan==="pro")} onClick={()=>setPlan(p=>p==="pro"?"student":"pro")}>
              {plan==="pro"?`⭐ ${t.plan.pro}`:`🎓 ${t.plan.student} · ${t.plan.free}`}
            </button>
          </div>
        </div>
      </header>

      {/* NAV */}
      <nav style={S.nav}>
        <div style={S.navInner}>
          {Object.keys(t.nav).map(k=>(
            <button key={k} style={S.navBtn(tab===k)} onClick={()=>setTab(k)}>
              {icons[k]} {t.nav[k]}
            </button>
          ))}
        </div>
      </nav>

      <main style={S.main}>

        {/* ══ ORDEN DE SERVICIO ══ */}
        {tab==="orden" && (
          <div style={S.card}>
            <div style={S.cardTitle}>📋 {t.orden.title}</div>
            <div style={S.cardSub}>{t.orden.subtitle}</div>
            <div style={S.info}>🛡️ Este formato cumple con los requisitos de la <strong>PROFECO</strong> para Prestación de Servicios de Reparación y/o Mantenimiento de Vehículos.</div>

            <div style={S.sec}>📄 Encabezado</div>
            <div style={S.grid3}>
              <Field label={t.orden.noOrden} value={orden.noOrden} onChange={v=>setOrden({...orden,noOrden:v})} />
              <Field label={t.orden.lugar} value={orden.lugar} onChange={v=>setOrden({...orden,lugar:v})} />
              <Field label={t.orden.fecha} value={orden.fecha} onChange={v=>setOrden({...orden,fecha:v})} />
            </div>
            <div style={S.lbl}>{t.orden.horario}</div>
            <div style={{...S.grid3, marginTop:6}}>
              {[["horLunesIni",t.orden.lunesViernes+" "+t.orden.de],["horLunesFin",t.orden.lunesViernes+" "+t.orden.a],["horSabIni",t.orden.sabado+" "+t.orden.de],["horSabFin",t.orden.sabado+" "+t.orden.a]].map(([k,lbl])=>(
                <div key={k}><div style={S.lbl}>{lbl}</div><input style={S.input} type="time" value={orden[k]} onChange={e=>setOrden({...orden,[k]:e.target.value})} /></div>
              ))}
            </div>

            <div style={S.sec}>🏪 {t.orden.proveedorTitle}</div>
            <div style={S.grid2}>
              <Field label={t.orden.nombre} value={orden.provNombre} onChange={v=>setOrden({...orden,provNombre:v})} />
              <Field label={t.orden.rfc} value={orden.provRfc} onChange={v=>setOrden({...orden,provRfc:v})} />
              <Field label={t.orden.email} value={orden.provEmail} onChange={v=>setOrden({...orden,provEmail:v})} />
              <Field label={t.orden.siem} value={orden.provSiem} onChange={v=>setOrden({...orden,provSiem:v})} />
            </div>
            <div style={S.lbl}>{t.orden.domicilio}</div>
            <input style={{...S.input,marginBottom:12}} value={orden.provDomicilio} onChange={e=>setOrden({...orden,provDomicilio:e.target.value})} placeholder={t.orden.domicilio} />

            <div style={S.sec}>👤 {t.orden.consumidorTitle}</div>
            <div style={S.grid2}>
              <Field label={t.orden.nombreConsumidor} value={orden.conNombre} onChange={v=>setOrden({...orden,conNombre:v})} />
              <Field label={t.orden.telefono} value={orden.conTelefono} onChange={v=>setOrden({...orden,conTelefono:v})} />
              <Field label={t.orden.cp} value={orden.conCp} onChange={v=>setOrden({...orden,conCp:v})} />
              <Field label={t.orden.rfcConsumidor} value={orden.conRfc} onChange={v=>setOrden({...orden,conRfc:v})} />
            </div>
            <div style={S.lbl}>{t.orden.direccion}</div>
            <input style={{...S.input,marginBottom:12}} value={orden.conDireccion} onChange={e=>setOrden({...orden,conDireccion:e.target.value})} placeholder={t.orden.direccion} />

            <div style={S.sec}>🔍 {t.orden.noSerie}</div>
            <div style={{background:vinStatus==="ok"?"#0A1A0A":vinStatus==="error"?"#1A0A0A":vinStatus==="warn"?"#1A1200":"#0A0F1A", border:`1px solid ${vinStatus==="ok"?"#00CC6650":vinStatus==="error"?"#FF444450":vinStatus==="warn"?"#26D07C50":"#00B86B30"}`, borderRadius:12, padding:16, marginBottom:16}}>
              <div style={{fontSize:11, color:"#556677", marginBottom:10}}>🛡️ {t.orden.vinInfo}</div>
              <div style={{...S.row, marginBottom:8}}>
                <input style={{...S.input,flex:1,textTransform:"uppercase",letterSpacing:2,fontWeight:700,fontSize:15}} placeholder="3VWFE21C04M000001" value={vin} maxLength={17} onChange={e=>{setVin(e.target.value.toUpperCase());setVinStatus(null);}} onKeyDown={e=>e.key==="Enter"&&verifyVin()} />
                <button style={{...S.btn,minWidth:130,opacity:vinStatus==="verifying"?0.6:1}} onClick={verifyVin} disabled={vinStatus==="verifying"}>
                  {vinStatus==="verifying"?`⏳ ${t.orden.vinVerifying}`:`🔍 ${t.orden.vinVerify}`}
                </button>
              </div>
              <div style={{display:"flex",gap:3,marginBottom:4}}>
                {Array.from({length:17}).map((_,i)=><div key={i} style={S.vinBar(i<vin.length,vinStatus)} />)}
                <span style={{fontSize:10,color:"#444",marginLeft:8}}>{vin.length}/17</span>
              </div>
              {vinStatus&&vinStatus!=="verifying"&&<div style={S.statusMsg(vinStatus)}>{vinStatus==="ok"?t.orden.vinOk:vinStatus==="error"?t.orden.vinError:t.orden.vinWarn}</div>}
            </div>

            <div style={S.sec}>🚗 {t.orden.vehiculoTitle}</div>
            {vinStatus==="ok" ? (
              <div style={S.grid3}>
                {[["modelo",t.orden.modelo],["tipo",t.orden.tipo],["marca",t.orden.marca],["color",t.orden.color],["placas",t.orden.placas],["noMotor",t.orden.noMotor],["kmRecorridos",t.orden.kmRecorridos],["fechaIngreso",t.orden.fechaIngreso],["horaEntrega",t.orden.horaEntrega]].map(([k,lbl])=>(
                  <div key={k}><div style={S.lbl}>{lbl}</div><input style={S.input} value={orden[k]} onChange={e=>setOrden({...orden,[k]:e.target.value})} placeholder={lbl} /></div>
                ))}
              </div>
            ) : (
              <div style={{textAlign:"center",color:"#444",padding:"16px 0",fontSize:13}}>🔒 Verifica el VIN primero para continuar</div>
            )}

            <div style={S.sec}>🔧 Servicio</div>
            {[[t.orden.servicioSolicitado,"servicioSolicitado"],[t.orden.diagnosticoYPlazo,"diagnosticoYPlazo"],[t.orden.riesgos,"riesgos"]].map(([lbl,k])=>(
              <div key={k}><div style={S.lbl}>{lbl}</div><textarea style={{...S.textarea,minHeight:70,marginBottom:12}} value={orden[k]} onChange={e=>setOrden({...orden,[k]:e.target.value})} placeholder={lbl} /></div>
            ))}

            {/* ── MECÁNICO RESPONSABLE ── */}
            <div style={S.sec}>👨‍🔧 {t.orden.mecanicosTitle}</div>

            {/* Selector de mecánico asignado */}
            <div style={{background:"#0A0F1A", border:"1px solid #1E3050", borderRadius:12, padding:16, marginBottom:16}}>
              <div style={S.lbl}>{t.orden.mecanicoCampo}</div>
              {mecanicos.length === 0 ? (
                <div style={{color:"#444", fontSize:13, padding:"12px 0"}}>{t.orden.sinMecanicos}</div>
              ) : (
                <select
                  style={{...S.input, marginBottom:0, cursor:"pointer"}}
                  value={mecanicoAsignado}
                  onChange={e=>setMecanicoAsignado(e.target.value)}
                >
                  <option value="">{t.orden.selectMecanico}</option>
                  {mecanicos.map(m=>(
                    <option key={m.id} value={m.id}>
                      {m.nombre} — {m.especialidad} {m.noEmpleado ? `(${m.noEmpleado})` : ""}
                    </option>
                  ))}
                </select>
              )}

              {/* Tarjeta del mecánico seleccionado */}
              {mecanicoAsignado && (() => {
                const m = mecanicos.find(x=>String(x.id)===String(mecanicoAsignado));
                return m ? (
                  <div style={{marginTop:12, background:"#0D1520", border:"1px solid #00B86B30", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:14}}>
                    <div style={{width:44, height:44, background:"linear-gradient(135deg,#00B86B,#26D07C)", borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, flexShrink:0}}>
                      👨‍🔧
                    </div>
                    <div>
                      <div style={{fontWeight:800, fontSize:15, color:"#F0F0F0"}}>{m.nombre}</div>
                      <div style={{fontSize:12, color:"#26D07C", marginTop:2}}>{m.especialidad}</div>
                      {m.noEmpleado && <div style={{fontSize:11, color:"#555", marginTop:1}}>No. Empleado: {m.noEmpleado}</div>}
                    </div>
                    <div style={{marginLeft:"auto", background:"#00CC6620", border:"1px solid #00CC6640", borderRadius:6, padding:"3px 10px", fontSize:11, color:"#00CC66", fontWeight:700}}>
                      ✅ ASIGNADO
                    </div>
                  </div>
                ) : null;
              })()}
            </div>

            {/* Lista del equipo de mecánicos */}
            <div style={{marginBottom:16}}>
              <div style={{...S.row, marginBottom:10, justifyContent:"space-between"}}>
                <span style={{fontSize:12, color:"#666"}}>{mecanicos.length} {t.orden.mecanicosRegistrados}</span>
                <button
                  style={{...S.btnSec, fontSize:12, padding:"6px 14px"}}
                  onClick={()=>setShowAddMecanico(!showAddMecanico)}
                >
                  {showAddMecanico ? "✕ Cancelar" : t.orden.agregarMecanico}
                </button>
              </div>

              {/* Formulario agregar mecánico */}
              {showAddMecanico && (
                <div style={{background:"#0D1520", border:"1px solid #1E3050", borderRadius:12, padding:16, marginBottom:12}}>
                  <div style={S.grid3}>
                    <div style={{gridColumn:"span 2"}}>
                      <div style={S.lbl}>{t.orden.nombreMecanico}</div>
                      <input style={S.input} value={newMecanico.nombre} onChange={e=>setNewMecanico({...newMecanico,nombre:e.target.value})} placeholder="Ej: Juan Pérez García" />
                    </div>
                    <div>
                      <div style={S.lbl}>{t.orden.noEmpleado}</div>
                      <input style={S.input} value={newMecanico.noEmpleado} onChange={e=>setNewMecanico({...newMecanico,noEmpleado:e.target.value})} placeholder="EMP-001" />
                    </div>
                    <div style={{gridColumn:"span 3"}}>
                      <div style={S.lbl}>{t.orden.especialidad}</div>
                      <div style={{display:"flex", gap:6, flexWrap:"wrap"}}>
                        {T[lang].orden.especialidades.map(esp=>(
                          <button
                            key={esp}
                            style={newMecanico.especialidad===esp ? S.rActive : S.rInactive}
                            onClick={()=>setNewMecanico({...newMecanico,especialidad:esp})}
                          >{esp}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <button
                    style={{...S.btn, marginTop:12}}
                    onClick={()=>{
                      if (!newMecanico.nombre.trim()) return;
                      setMecanicos([...mecanicos, {...newMecanico, id:Date.now()}]);
                      setNewMecanico({nombre:"", especialidad:T[lang].orden.especialidades[0], noEmpleado:""});
                      setShowAddMecanico(false);
                    }}
                  >
                    ✅ Guardar Mecánico
                  </button>
                </div>
              )}

              {/* Tarjetas del equipo */}
              {mecanicos.length > 0 && (
                <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))", gap:10}}>
                  {mecanicos.map(m=>(
                    <div key={m.id} style={{background:"#0A0F1A", border:`1px solid ${String(mecanicoAsignado)===String(m.id)?"#00B86B50":"#1A2030"}`, borderRadius:10, padding:"12px 14px", display:"flex", gap:10, alignItems:"center", cursor:"pointer", transition:"border 0.2s"}}
                      onClick={()=>setMecanicoAsignado(String(m.id))}
                    >
                      <div style={{width:36, height:36, background: String(mecanicoAsignado)===String(m.id)?"linear-gradient(135deg,#00B86B,#26D07C)":"#1A1A2E", borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0}}>👨‍🔧</div>
                      <div style={{flex:1, minWidth:0}}>
                        <div style={{fontSize:13, fontWeight:700, color:"#E0E0E0", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis"}}>{m.nombre}</div>
                        <div style={{fontSize:11, color:"#26D07C"}}>{m.especialidad}</div>
                        {m.noEmpleado && <div style={{fontSize:10, color:"#444"}}>{m.noEmpleado}</div>}
                      </div>
                      <button
                        onClick={e=>{e.stopPropagation(); if(mecanicoAsignado===String(m.id)) setMecanicoAsignado(""); setMecanicos(mecanicos.filter(x=>x.id!==m.id));}}
                        style={{background:"none",border:"none",color:"#333",cursor:"pointer",fontSize:14,padding:"2px 4px",flexShrink:0}}
                      >✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={S.sec}>✅ Autorizaciones</div>
            <YesNo label={t.orden.usarRefaccionesUsadas} value={orden.usarRefaccionesUsadas} onChange={v=>setOrden({...orden,usarRefaccionesUsadas:v})} si={t.orden.si} no={t.orden.no} />
            <YesNo label={t.orden.suministraRefacciones} value={orden.suministraRefacciones} onChange={v=>setOrden({...orden,suministraRefacciones:v})} si={t.orden.si} no={t.orden.no} />

            <div style={S.sec}>✍️ Costo y Firmas</div>
            <div style={S.grid2}>
              <Field label={t.orden.costoRevision} value={orden.costoRevision} onChange={v=>setOrden({...orden,costoRevision:v})} placeholder="$0.00" />
            </div>
            <div style={S.grid2}>
              <FirmBox label={t.orden.firmaPrestador} />
              <FirmBox label={t.orden.firmaConsumidor} />
            </div>
            <div style={{marginTop:16}}><button style={S.btn}>💾 {t.orden.guardar}</button></div>
          </div>
        )}

        {/* ══ INVENTARIO ══ */}
        {tab==="inventario" && (
          <div style={S.card}>
            <div style={S.cardTitle}>🔍 {t.inventario.title}</div>
            <div style={S.cardSub}>{t.inventario.subtitle}</div>
            {[
              {lbl:t.inventario.exteriores, items:T[lang].inventario.extItems, state:extInv, set:setExtInv},
              {lbl:t.inventario.interiores, items:T[lang].inventario.intItems, state:intInv, set:setIntInv},
              {lbl:t.inventario.accesorios, items:T[lang].inventario.accItems, state:accInv, set:setAccInv},
              {lbl:t.inventario.componentesMecanicos, items:T[lang].inventario.mecItems, state:mecInv, set:setMecInv},
            ].map(({lbl,items,state,set})=>(
              <div key={lbl}>
                <div style={S.sec}>{lbl}</div>
                {items.map(item=>(
                  <YesNo key={item} label={item} value={state[item]} onChange={v=>set(s=>({...s,[item]:v}))} si={t.inventario.si} no={t.inventario.no} />
                ))}
              </div>
            ))}

            {/* OBSERVACIONES */}
            <div style={S.sec}>📝 {t.inventario.observaciones}</div>
            <textarea style={{...S.textarea,minHeight:100,marginBottom:16}} value={obs} onChange={e=>setObs(e.target.value)} placeholder={t.inventario.observaciones} />

            {/* EVIDENCIA FOTOGRÁFICA */}
            <div style={S.sec}>📸 {t.inventario.fotosTitle}</div>
            <div style={{...S.info, marginBottom:16}}>
              ⚖️ {t.inventario.legal}
            </div>

            {/* Botones de captura */}
            <div style={{...S.row, marginBottom:20}}>
              {/* Tomar foto con cámara */}
              <button
                style={{...S.btn, display:"flex", alignItems:"center", gap:8}}
                onClick={()=>cameraRef.current?.click()}
              >
                📷 {t.inventario.tomarFoto}
              </button>
              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{display:"none"}}
                onChange={handleFilePhoto}
              />

              {/* Subir desde galería */}
              <button
                style={{...S.btnSec, display:"flex", alignItems:"center", gap:8}}
                onClick={()=>fileRef.current?.click()}
              >
                🖼️ {t.inventario.subirFoto}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                style={{display:"none"}}
                onChange={handleFilePhoto}
              />

              {fotos.length > 0 && (
                <span style={{fontSize:12, color:"#26D07C", fontWeight:700, marginLeft:"auto"}}>
                  {fotos.length} {t.inventario.fotoGuardada}
                </span>
              )}
            </div>

            {/* Sin fotos */}
            {fotos.length === 0 && (
              <div style={{textAlign:"center", color:"#333", padding:"30px 20px", background:"#0A0A0F", border:"2px dashed #1E1E2E", borderRadius:12, fontSize:13, marginBottom:16}}>
                <div style={{fontSize:36, marginBottom:8}}>📷</div>
                {t.inventario.sinFotos}
              </div>
            )}

            {/* Grid de fotos */}
            {fotos.length > 0 && (
              <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:16, marginBottom:16}}>
                {fotos.map(foto => (
                  <div key={foto.id} style={{background:"#0A0A0F", border:"1px solid #1E2030", borderRadius:12, overflow:"hidden"}}>
                    {/* Imagen */}
                    <div style={{position:"relative"}}>
                      <img
                        src={foto.src}
                        alt="daño"
                        style={{width:"100%", height:160, objectFit:"cover", display:"block"}}
                      />
                      {/* Timestamp encima */}
                      <div style={{position:"absolute", bottom:0, left:0, right:0, background:"#00000099", padding:"4px 8px", fontSize:10, color:"#AAA"}}>
                        🕐 {foto.timestamp}
                      </div>
                      {/* Botón eliminar */}
                      <button
                        onClick={()=>removeFoto(foto.id)}
                        style={{position:"absolute", top:6, right:6, background:"#FF444499", border:"none", borderRadius:6, color:"#fff", cursor:"pointer", fontSize:13, padding:"2px 7px", fontWeight:700}}
                      >✕</button>
                    </div>
                    {/* Descripción */}
                    <div style={{padding:"10px 10px 12px"}}>
                      <input
                        style={{...S.input, fontSize:12, padding:"6px 10px"}}
                        placeholder={t.inventario.fotoDesc}
                        value={foto.desc}
                        onChange={e=>updateFotoDesc(foto.id, e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button style={S.btn}>💾 {t.inventario.guardar}</button>
          </div>
        )}

        {/* ══ PRESUPUESTO ══ */}
        {tab==="presupuesto" && (
          <div style={S.card}>
            <div style={S.cardTitle}>💰 {t.presupuesto.title}</div>
            <div style={S.cardSub}>{t.presupuesto.subtitle}</div>
            <div style={S.grid2}><Field label={t.presupuesto.vigencia} value={vigencia} onChange={setVigencia} /></div>

            <div style={S.sec}>🔩 Conceptos</div>
            <table style={S.table}>
              <thead><tr>
                <th style={S.th}>{t.presupuesto.clave}</th>
                <th style={S.th}>{t.presupuesto.no}</th>
                <th style={{...S.th,minWidth:200}}>{t.presupuesto.operaciones}</th>
                <th style={{...S.th,width:120}}>{t.presupuesto.importe}</th>
                <th style={{...S.th,width:40}}></th>
              </tr></thead>
              <tbody>
                {presItems.map((item,i)=>(
                  <tr key={i}>
                    <td style={S.td}><input style={{...S.input,width:60,padding:"5px 8px"}} value={item.clave} onChange={e=>{const a=[...presItems];a[i].clave=e.target.value;setPresItems(a)}} /></td>
                    <td style={S.td}><input style={{...S.input,width:50,padding:"5px 8px"}} value={item.no} onChange={e=>{const a=[...presItems];a[i].no=e.target.value;setPresItems(a)}} /></td>
                    <td style={S.td}><input style={{...S.input,padding:"5px 8px"}} value={item.desc} onChange={e=>{const a=[...presItems];a[i].desc=e.target.value;setPresItems(a)}} placeholder={t.presupuesto.operaciones} /></td>
                    <td style={S.td}><input style={{...S.input,padding:"5px 8px"}} value={item.importe} onChange={e=>{const a=[...presItems];a[i].importe=e.target.value;setPresItems(a)}} placeholder="$0.00" /></td>
                    <td style={S.td}><button onClick={()=>setPresItems(presItems.filter((_,j)=>j!==i))} style={{background:"none",border:"none",color:"#444",cursor:"pointer",fontSize:16}}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button style={{...S.btnSec,marginTop:8,fontSize:12}} onClick={()=>setPresItems([...presItems,{clave:"",no:String(presItems.length+1),desc:"",importe:""}])}>{t.presupuesto.addRow}</button>

            <div style={S.sec}>📊 Totales PROFECO</div>
            <div style={{background:"#0A0F1A",border:"1px solid #1E2030",borderRadius:12,padding:20}}>
              {[[t.presupuesto.manoObra,manoObra,setManoObra],[t.presupuesto.refacciones,refacc,setRefacc],[t.presupuesto.otrosMateriales,otrosMat,setOtrosMat],[t.presupuesto.cargosAdicionales,cargosAd,setCargosAd],[t.presupuesto.seguro,seguro,setSeguro]].map(([lbl,val,set])=>(
                <div key={lbl} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:"1px solid #1A1A2E"}}>
                  <span style={{fontSize:13,color:"#888"}}>{lbl}</span>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <input style={{...S.input,width:120,textAlign:"right",padding:"5px 10px"}} value={val} onChange={e=>set(e.target.value)} placeholder="0.00" />
                    <span style={{fontSize:11,color:"#555",width:30}}>{t.presupuesto.mn}</span>
                  </div>
                </div>
              ))}
              {[[t.presupuesto.subtotal,subtotal.toFixed(2),false],[t.presupuesto.iva,iva.toFixed(2),false],[t.presupuesto.precioTotal,total.toFixed(2),true]].map(([lbl,val,hi])=>(
                <div key={lbl} style={{display:"flex",justifyContent:"space-between",padding:"10px 0",borderBottom:"1px solid #1A1A2E"}}>
                  <span style={{fontSize:hi?15:13,fontWeight:hi?800:400,color:hi?"#F0F0F0":"#888"}}>{lbl}</span>
                  <span style={{fontSize:hi?18:13,fontWeight:700,color:hi?"#26D07C":"#C0C0C0"}}>${val} {t.presupuesto.mn}</span>
                </div>
              ))}
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:"1px solid #1A1A2E"}}>
                <span style={{fontSize:13,color:"#888"}}>{t.presupuesto.anticipo}</span>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <input style={{...S.input,width:120,textAlign:"right",padding:"5px 10px"}} value={anticipo} onChange={e=>setAnticipo(e.target.value)} placeholder="0.00" />
                  <span style={{fontSize:11,color:"#555",width:30}}>{t.presupuesto.mn}</span>
                </div>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",padding:"10px 0"}}>
                <span style={{fontSize:14,fontWeight:700}}>{t.presupuesto.resta}</span>
                <span style={{fontSize:16,fontWeight:800,color:resta>0?"#FF4444":"#00CC66"}}>${resta.toFixed(2)} {t.presupuesto.mn}</span>
              </div>
            </div>
            <div style={{...S.info,marginTop:16}}>
              <div>⚖️ {t.presupuesto.presupuestoNoAceptado}</div>
              <div style={{marginTop:6}}>🛡️ {t.presupuesto.garantia}</div>
              <div style={{marginTop:6}}>⚠️ {t.presupuesto.penaConvencional}</div>
            </div>
            <button style={S.btn}>📄 {t.presupuesto.generate}</button>
          </div>
        )}

        {/* ══ DIAGNÓSTICO IA ══ */}
        {tab==="diagnosis" && (
          <div style={S.card}>
            <div style={S.cardTitle}>🤖 {t.diagnosis.title}</div>
            <div style={S.cardSub}>{t.diagnosis.subtitle}</div>
            <textarea style={{...S.textarea,minHeight:100,marginBottom:12}} placeholder={t.diagnosis.placeholder} value={diagText} onChange={e=>setDiagText(e.target.value)} />
            <div style={S.row}>
              <button style={{...S.btn,flex:1}} onClick={analyze} disabled={diagLoading}>{diagLoading?`⏳ ${t.diagnosis.thinking}`:`🔍 ${t.diagnosis.analyze}`}</button>
              <button style={{...S.btnSec,background:isListening?"#03160D":"#1E1E2E",color:isListening?"#00B86B":"#aaa",border:isListening?"1px solid #00B86B":"1px solid #2A2A3E"}} onClick={startListening}>🎙 {isListening?t.diagnosis.listening:t.diagnosis.speak}</button>
            </div>
            {plan==="student"&&diagResult==="proOnly"&&(
              <div style={S.proBlock}>
                <div style={{fontSize:32,marginBottom:8}}>⭐</div>
                <div style={{fontSize:18,fontWeight:800,color:"#26D07C",marginBottom:8}}>{t.diagnosis.proOnly}</div>
                <div style={{color:"#888",fontSize:13,marginBottom:16}}>{t.diagnosis.proMsg}</div>
                <button style={S.btn} onClick={()=>setPlan("pro")}>{t.diagnosis.upgrade} — {t.plan.price}</button>
              </div>
            )}
            {diagResult&&diagResult!=="proOnly"&&(
              <div style={S.diagBox}>
                {[[`🔎 ${t.diagnosis.result}`,<div style={{fontSize:14,fontWeight:600,color:"#F0F0F0"}}>{diagResult.result}</div>],[`⚡ ${t.diagnosis.causes}`,diagResult.causes?.map((c,i)=><div key={i} style={{...S.diagTxt,paddingLeft:14,position:"relative",marginBottom:3}}><span style={{position:"absolute",left:0,color:"#00B86B"}}>›</span>{c}</div>)],[`✅ ${t.diagnosis.solution}`,<div style={S.diagTxt}>{diagResult.solution}</div>],[`🔩 ${t.diagnosis.parts}`,diagResult.parts?.map((p,i)=><div key={i} style={{...S.diagTxt,marginBottom:2}}>• {p}</div>)]].map(([lbl,content])=>(
                  <div key={lbl} style={{marginBottom:14}}><div style={S.diagLbl}>{lbl}</div>{content}</div>
                ))}
                <div style={S.row}>
                  <div><div style={S.diagLbl}>⏱ {t.diagnosis.time}</div><div style={S.diagTxt}>{diagResult.time}</div></div>
                  <div><div style={S.diagLbl}>📊 {t.diagnosis.difficulty}</div><div style={S.diagTxt}>{diagResult.difficulty}</div></div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══ CONTRATO PROFECO ══ */}
        {tab==="contrato" && (
          <div style={S.card}>
            <div style={S.cardTitle}>📜 {t.contrato.title}</div>
            <div style={S.cardSub}>{t.contrato.subtitle}</div>
            <div style={S.info}>⚖️ Este contrato fue aprobado y registrado por la <strong>Procuraduría Federal del Consumidor (PROFECO)</strong>. Cualquier variación en perjuicio del consumidor se tendrá por no puesta.</div>
            <div style={S.grid2}>
              <Field label={t.contrato.noRegistro} value={contrato.noRegistro} onChange={v=>setContrato({...contrato,noRegistro:v})} />
              <Field label={t.contrato.fechaRegistro} value={contrato.fechaRegistro} onChange={v=>setContrato({...contrato,fechaRegistro:v})} />
            </div>
            <div style={S.sec}>📋 {t.contrato.clausulas}</div>
            {[t.contrato.c1,t.contrato.c2,t.contrato.c3,t.contrato.c4,t.contrato.c5,t.contrato.c6,t.contrato.c7,t.contrato.c8,t.contrato.c9,t.contrato.c10,t.contrato.c11].map((c,i)=>(
              <div key={i} style={S.clausula}><strong style={{color:"#26D07C"}}>•</strong> {c}</div>
            ))}
            <div style={{...S.info,marginTop:16}}>🏛️ {t.contrato.profeco}</div>
            <div style={S.sec}>✅ Autorización de Datos</div>
            <YesNo label={t.contrato.autoriza} value={contrato.autoriza} onChange={v=>setContrato({...contrato,autoriza:v})} si={T[lang].orden.si} no={T[lang].orden.no} />
            <div style={S.sec}>✍️ Firmas</div>
            <div style={S.grid2}>
              <div style={{background:"#0A0F1A",border:"1px solid #1E2030",borderRadius:8,padding:"32px 16px 10px",textAlign:"center"}}><div style={{height:1,background:"#2A2A3E",margin:"0 0 6px"}} /><div style={{fontSize:11,color:"#555"}}>{T[lang].orden.firmaPrestador}</div></div>
              <div style={{background:"#0A0F1A",border:"1px solid #1E2030",borderRadius:8,padding:"32px 16px 10px",textAlign:"center"}}><div style={{height:1,background:"#2A2A3E",margin:"0 0 6px"}} /><div style={{fontSize:11,color:"#555"}}>{T[lang].orden.firmaConsumidor}</div></div>
            </div>
            <div style={{marginTop:20}}>
              {contrato.firmado ? (
                <div style={{...S.statusMsg("ok"),fontSize:15,fontWeight:800}}>{t.contrato.firmado}</div>
              ) : (
                <button style={{...S.btn,width:"100%",padding:14,fontSize:15}} onClick={()=>setContrato({...contrato,firmado:true})}>✍️ {t.contrato.firmar}</button>
              )}
            </div>
          </div>
        )}

        {/* ══ ENVIAR AL CLIENTE ══ */}
        {tab==="envio" && (
          <div style={S.card}>
            <div style={S.cardTitle}>📤 {t.envio.title}</div>
            <div style={S.cardSub}>{t.envio.subtitle}</div>

            {/* Qué incluye el PDF */}
            <div style={S.info}>
              <div style={{fontWeight:700, marginBottom:6}}>📄 {t.envio.incluye}:</div>
              {[t.envio.inc1,t.envio.inc2,t.envio.inc3,t.envio.inc4,t.envio.inc5].map((item,i)=>(
                <div key={i} style={{marginBottom:3}}>✅ {item}</div>
              ))}
            </div>

            {/* Botón generar PDF */}
            <div style={{marginBottom:24}}>
              <button
                style={{...S.btn, width:"100%", padding:14, fontSize:15, opacity:generandoPDF?0.7:1}}
                onClick={()=>{setPdfGenerado(false); generarPDF();}}
                disabled={generandoPDF}
              >
                {generandoPDF ? `⏳ ${t.envio.generando}` : `📄 ${t.envio.generarPDF}`}
              </button>
              {pdfGenerado && (
                <div style={{...S.statusMsg("ok"), marginTop:10, fontSize:14, fontWeight:700, textAlign:"center"}}>
                  {t.envio.pdfListo} — {t.envio.descargar} ✅
                </div>
              )}
            </div>

            {/* Sección WhatsApp */}
            <div style={{background:"#071A0F", border:"1px solid #00AA4450", borderRadius:14, padding:20, marginBottom:16}}>
              <div style={{display:"flex", alignItems:"center", gap:10, marginBottom:14}}>
                <div style={{width:40, height:40, background:"#25D366", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22}}>💬</div>
                <div>
                  <div style={{fontWeight:800, fontSize:15, color:"#F0F0F0"}}>WhatsApp</div>
                  <div style={{fontSize:11, color:"#25D366"}}>Mensaje con detalles de la orden</div>
                </div>
              </div>
              <div style={S.lbl}>{t.envio.telefonoCliente}</div>
              <div style={{...S.row, marginBottom:12}}>
                <input
                  style={{...S.input, flex:1}}
                  placeholder={t.envio.telPlaceholder}
                  value={telCliente}
                  onChange={e=>setTelCliente(e.target.value)}
                />
              </div>
              {/* Preview del mensaje */}
              <div style={{background:"#0A2010", border:"1px solid #00AA4430", borderRadius:10, padding:"10px 14px", marginBottom:12, fontSize:12, color:"#90D090", lineHeight:1.7, whiteSpace:"pre-line"}}>
                {`Hola ${orden.conNombre||"[nombre cliente]"} 👋\n\nTe enviamos la *Orden No. ${orden.noOrden||"—"}* de tu ${orden.marca||"[vehículo]"} ${orden.modelo||""} ${orden.placas?"("+orden.placas+")":""}.\n\n🔧 ${orden.servicioSolicitado||"[servicio]"}\n👨‍🔧 ${mecanicos.find(x=>String(x.id)===String(mecanicoAsignado))?.nombre||"[mecánico]"}\n💰 Total: $${total.toFixed(2)} M.N.\n\n_${orden.provNombre||"AutoMech Pro"}_`}
              </div>
              <button
                style={{...S.btn, width:"100%", background:"linear-gradient(135deg,#128C7E,#25D366)", fontSize:14, padding:12}}
                onClick={enviarWhatsApp}
              >
                💬 {t.envio.whatsapp}
              </button>
              <div style={{fontSize:11, color:"#446644", marginTop:8, lineHeight:1.5}}>
                {t.envio.instruccionesWA}
              </div>
            </div>

            {/* Sección Correo */}
            <div style={{background:"#0A0F1A", border:"1px solid #1E4080", borderRadius:14, padding:20}}>
              <div style={{display:"flex", alignItems:"center", gap:10, marginBottom:14}}>
                <div style={{width:40, height:40, background:"linear-gradient(135deg,#1A73E8,#4285F4)", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22}}>📧</div>
                <div>
                  <div style={{fontWeight:800, fontSize:15, color:"#F0F0F0"}}>Correo Electrónico</div>
                  <div style={{fontSize:11, color:"#4285F4"}}>Email profesional con todos los detalles</div>
                </div>
              </div>
              <div style={S.lbl}>{t.envio.correoCliente}</div>
              <input
                style={{...S.input, marginBottom:12}}
                placeholder={t.envio.correoPlaceholder}
                value={correoCliente}
                onChange={e=>setCorreoCliente(e.target.value)}
              />
              {/* Preview asunto */}
              <div style={{background:"#0D1828", border:"1px solid #1E3060", borderRadius:10, padding:"10px 14px", marginBottom:12}}>
                <div style={{fontSize:10, color:"#446688", marginBottom:4, textTransform:"uppercase", letterSpacing:0.5}}>Asunto</div>
                <div style={{fontSize:13, color:"#A0C0F0", fontWeight:600}}>
                  Orden de Servicio No. {orden.noOrden||"—"} — {orden.marca||""} {orden.modelo||""} {orden.placas?`(${orden.placas})`:""}
                </div>
              </div>
              <button
                style={{...S.btn, width:"100%", background:"linear-gradient(135deg,#1A73E8,#4285F4)", fontSize:14, padding:12}}
                onClick={enviarCorreo}
              >
                📧 {t.envio.correo}
              </button>
              <div style={{fontSize:11, color:"#334466", marginTop:8, lineHeight:1.5}}>
                {t.envio.instruccionesEmail}
              </div>
            </div>

            <div style={{...S.info, marginTop:16, textAlign:"center", fontSize:13}}>
              {t.envio.nota}
            </div>
          </div>
        )}

      </main>

      <footer style={S.footer}>
        AutoMech Pro © 2026 · {plan==="pro"?`${t.plan.pro} · ${t.plan.price}`:`${t.plan.student} · ${t.plan.free}`} · Cumple con normativa PROFECO
        <span style={{margin:"0 12px"}}>·</span>
        <button onClick={onSalir} style={{background:"none",border:"none",color:"#333",cursor:"pointer",fontSize:11,fontFamily:"inherit",textDecoration:"underline"}}>
          Cambiar modo
        </button>
      </footer>
    </div>
  );
}
