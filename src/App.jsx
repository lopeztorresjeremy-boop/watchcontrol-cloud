import { useState, useCallback, useMemo } from "react";
import { useSupabaseData } from "./useData";

const MODULES = [
  { id: "dash", label: "Dashboard", icon: "📈" },
  { id: "cat", label: "Catálogo", icon: "⌚" },
  { id: "inv", label: "Inventario", icon: "📦" },
  { id: "prov", label: "Proveedores", icon: "🏭" },
  { id: "com", label: "Compras", icon: "🛒" },
  { id: "cli", label: "Clientes", icon: "👤" },
  { id: "vta", label: "Ventas", icon: "💰" },
  { id: "gas", label: "Gastos", icon: "📊" },
  { id: "svc", label: "Servicios", icon: "🔧" },
  { id: "alertas", label: "Alertas", icon: "🚨" },
];

const CATEGORIAS = ["Automático","Cuarzo","Solar","Smartwatch","Cronógrafo","Diver","Dress","Field","Pilot"];
const SEGMENTOS = ["Entrada","Medio","Premium","Lujo"];
const MAT_CAJA = ["Acero inoxidable","Titanio","Oro","Cerámica","Resina","Bronce","Fibra de carbono"];
const MAT_CORREA = ["Acero","Cuero","Caucho","NATO/Nylon","Silicona","Titanio","Malla milanesa"];
const CANALES = ["Tienda física","Instagram","Facebook","MercadoLibre","Web propia","WhatsApp","Referido"];
const MET_PAGO = ["Efectivo","Tarjeta débito","Tarjeta crédito","Transferencia","Yape","Plin","PayPal"];
const CONDICION = ["Nuevo","Usado - Excelente","Usado - Bueno","Reacondicionado"];
const UBICACIONES = ["Vitrina A","Vitrina B","Vitrina C","Bodega","Consigna","Reparación"];
const EST_INV = ["Disponible","Reservado","Vendido","Devuelto","En reparación"];
const EST_COM = ["Pendiente","En tránsito","Recibido","Cancelado","Parcial"];
const TIPO_SVC = ["Batería","Correa","Reparación","Revisión","Pulido","Ajuste","Cristal","Impermeabilización","Otro"];
const CAT_GASTOS = ["Alquiler","Publicidad","Envíos","Personal","Servicios","Herramientas","Empaques","Viajes","Impuestos","Seguros","Mantenimiento","Otros"];

// Data is loaded from Supabase — see useData.js

const daysBetween = (d1, d2) => { if(!d1||!d2) return 0; return Math.floor((new Date(d2)-new Date(d1))/(86400000)); };
const today = () => new Date().toISOString().split("T")[0];
const daysSince = (d) => d ? daysBetween(d, today()) : 0;
const fmt = (n) => "$" + Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const pct = (n) => (Number(n||0)*100).toFixed(1) + "%";
const nextId = (arr, prefix) => { const nums = arr.map(a => parseInt(a.id.split("-").pop())||0); return `${prefix}-${String(Math.max(0,...nums)+1).padStart(3,"0")}`; };

// ─── Styles ───
const S = {
  app: { minHeight:"100vh", background:"#06060c", color:"#e2e8f0", fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif" },
  sidebar: { width:220, background:"#0a0a14", borderRight:"1px solid rgba(255,255,255,0.06)", display:"flex", flexDirection:"column", position:"fixed", top:0, left:0, bottom:0, zIndex:20 },
  main: { marginLeft:220, padding:"24px 32px", minHeight:"100vh" },
  navBtn: (active) => ({ display:"flex", alignItems:"center", gap:10, padding:"11px 16px", border:"none", background:active?"rgba(99,102,241,0.15)":"transparent", color:active?"#a5b4fc":"#64748b", cursor:"pointer", fontSize:13, fontWeight:active?600:400, borderLeft:active?"3px solid #6366f1":"3px solid transparent", transition:"all .15s", width:"100%", textAlign:"left", fontFamily:"inherit" }),
  card: { background:"rgba(255,255,255,0.025)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:12, padding:20, marginBottom:16 },
  kpi: (color) => ({ background:`${color}10`, border:`1px solid ${color}25`, borderRadius:12, padding:"18px 20px", textAlign:"center", flex:1, minWidth:150 }),
  input: { width:"100%", padding:"9px 12px", background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.12)", borderRadius:8, color:"#e2e8f0", fontSize:13, fontFamily:"inherit", outline:"none", boxSizing:"border-box" },
  select: { width:"100%", padding:"9px 12px", background:"#12121e", border:"1px solid rgba(255,255,255,0.12)", borderRadius:8, color:"#e2e8f0", fontSize:13, fontFamily:"inherit", outline:"none", boxSizing:"border-box" },
  btn: (color="#6366f1") => ({ padding:"9px 20px", background:color, color:"#fff", border:"none", borderRadius:8, cursor:"pointer", fontSize:13, fontWeight:600, fontFamily:"inherit" }),
  btnSm: (color="#6366f1") => ({ padding:"5px 12px", background:color, color:"#fff", border:"none", borderRadius:6, cursor:"pointer", fontSize:11, fontWeight:600, fontFamily:"inherit" }),
  th: { padding:"10px 14px", textAlign:"left", fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:.8, color:"#64748b", borderBottom:"1px solid rgba(255,255,255,0.08)", whiteSpace:"nowrap" },
  td: { padding:"9px 14px", fontSize:13, borderBottom:"1px solid rgba(255,255,255,0.04)", color:"#c7d2fe" },
  badge: (bg,color) => ({ display:"inline-block", padding:"3px 10px", borderRadius:20, fontSize:11, fontWeight:600, background:bg, color }),
  modal: { position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100, backdropFilter:"blur(4px)" },
  modalContent: { background:"#12121e", border:"1px solid rgba(255,255,255,0.1)", borderRadius:16, padding:"28px 32px", width:"90%", maxWidth:640, maxHeight:"85vh", overflowY:"auto" },
};

function Modal({ show, onClose, title, children }) {
  if (!show) return null;
  return (
    <div style={S.modal} onClick={onClose}>
      <div style={S.modalContent} onClick={e=>e.stopPropagation()}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
          <h3 style={{ margin:0, fontSize:18, color:"#fff", fontWeight:700 }}>{title}</h3>
          <button onClick={onClose} style={{ background:"none", border:"none", color:"#64748b", fontSize:22, cursor:"pointer" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom:14 }}>
      <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#94a3b8", marginBottom:4, textTransform:"uppercase", letterSpacing:.5 }}>{label}</label>
      {children}
    </div>
  );
}

function DataTable({ columns, data, onEdit, onDelete, emptyMsg="Sin registros" }) {
  if (!data.length) return <p style={{ color:"#475569", textAlign:"center", padding:40 }}>{emptyMsg}</p>;
  return (
    <div style={{ overflowX:"auto", borderRadius:10, border:"1px solid rgba(255,255,255,0.06)" }}>
      <table style={{ width:"100%", borderCollapse:"collapse" }}>
        <thead><tr style={{ background:"rgba(255,255,255,0.03)" }}>
          {columns.map(c=><th key={c.key} style={S.th}>{c.label}</th>)}
          {(onEdit||onDelete) && <th style={S.th}>Acciones</th>}
        </tr></thead>
        <tbody>
          {data.map((row,i)=>(
            <tr key={i} style={{ background:i%2===1?"rgba(255,255,255,0.015)":"transparent" }}>
              {columns.map(c=><td key={c.key} style={S.td}>{c.render?c.render(row[c.key],row):row[c.key]}</td>)}
              {(onEdit||onDelete) && <td style={S.td}>
                <div style={{display:"flex",gap:6}}>
                  {onEdit && <button style={S.btnSm("#6366f1")} onClick={()=>onEdit(row)}>Editar</button>}
                  {onDelete && <button style={S.btnSm("#ef4444")} onClick={()=>onDelete(row.id)}>×</button>}
                </div>
              </td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════
export default function App() {
  const [activeModule, setActiveModule] = useState("dash");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);

  // ── Supabase data layer (replaces localStorage) ──
  const { data, loading, syncing, error, addItem, updateItem, deleteItem, reload } = useSupabaseData();

  const getProducto = useCallback((id) => data?.productos.find(p=>p.id===id), [data]);
  const getCliente = useCallback((id) => data?.clientes.find(c=>c.id===id), [data]);
  const getProveedor = useCallback((id) => data?.proveedores.find(p=>p.id===id), [data]);

  // ── Computed metrics ──
  const metrics = useMemo(() => {
    if (!data) return {};
    const now = new Date();
    const cm = now.getMonth(), cy = now.getFullYear();
    const vtaMes = data.ventas.filter(v => { const d=new Date(v.fecha); return d.getMonth()===cm && d.getFullYear()===cy && v.estado==="Completada"; });
    const gasMes = data.gastos.filter(g => { const d=new Date(g.fecha); return d.getMonth()===cm && d.getFullYear()===cy; });
    const svcMes = data.servicios.filter(s => { const d=new Date(s.fechaIng); return d.getMonth()===cm && d.getFullYear()===cy; });

    const ventasTotales = vtaMes.reduce((s,v) => s + v.precioLista*(1-(v.descuento||0)/100), 0);
    const costoVendido = vtaMes.reduce((s,v) => {
      const u = data.inventario.find(i=>i.id===v.idUnidad);
      return s + (u?.costo||0);
    }, 0);
    const gananciaBruta = ventasTotales - costoVendido;
    const totalGastos = gasMes.reduce((s,g) => s + g.monto, 0);
    const ingresosSvc = svcMes.reduce((s,sv) => s + sv.precioCobrado, 0);
    const gananciaNeta = gananciaBruta + ingresosSvc - totalGastos;
    const stockDisp = data.inventario.filter(i=>i.estado==="Disponible").length;
    const valorInv = data.inventario.filter(i=>i.estado==="Disponible").reduce((s,i)=>s+i.costo,0);
    const estancados = data.inventario.filter(i=>i.estado==="Disponible" && daysSince(i.fechaIngreso)>90).length;
    const clientesInactivos = data.clientes.filter(c => {
      const lastSale = data.ventas.filter(v=>v.idCliente===c.id).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];
      return !lastSale || daysSince(lastSale.fecha) > 180;
    }).length;
    const margenBajo = data.ventas.filter(v => {
      const pf = v.precioLista*(1-(v.descuento||0)/100);
      const u = data.inventario.find(i=>i.id===v.idUnidad);
      const c = u?.costo||0;
      return pf > 0 && ((pf-c)/pf) < 0.20;
    }).length;
    const svcRetrasados = data.servicios.filter(s=>s.estado==="En proceso" && daysSince(s.fechaIng)>7).length;
    const compRetrasadas = data.compras.filter(c=>c.estado==="En tránsito" && daysSince(c.fecha)>30).length;

    return { ventasTotales, costoVendido, gananciaBruta, totalGastos, ingresosSvc, gananciaNeta, stockDisp, valorInv, estancados, clientesInactivos, margenBajo, svcRetrasados, compRetrasadas, udsVendidas: vtaMes.length, ticketProm: vtaMes.length ? ventasTotales/vtaMes.length : 0, totalAlertas: estancados+clientesInactivos+margenBajo+svcRetrasados+compRetrasadas };
  }, [data]);

  if (loading || !data) return <div style={{...S.app,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:12}}><div style={{width:32,height:32,border:"3px solid #1e1e3a",borderTop:"3px solid #6366f1",borderRadius:"50%",animation:"spin 1s linear infinite"}}></div><p style={{color:"#6366f1",fontSize:14}}>Conectando con la base de datos...</p>{error && <p style={{color:"#ef4444",fontSize:13}}>Error: {error}</p>}<style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></div>;

  const openForm = (item=null) => { setEditItem(item); setShowForm(true); };
  const closeForm = () => { setEditItem(null); setShowForm(false); };

  // ─── RENDER MODULE ───
  const renderModule = () => {
    switch(activeModule) {

    // ═══ DASHBOARD ═══
    case "dash": return (
      <div>
        <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:"0 0 4px"}}>Dashboard Ejecutivo</h2>
        <p style={{color:"#64748b",fontSize:13,margin:"0 0 24px"}}>Resumen del mes actual en tiempo real</p>

        <div style={{display:"flex",gap:14,flexWrap:"wrap",marginBottom:24}}>
          {[
            {label:"Ventas del Mes",value:fmt(metrics.ventasTotales),color:"#6366f1"},
            {label:"Ganancia Bruta",value:fmt(metrics.gananciaBruta),color:"#10b981"},
            {label:"Gastos del Mes",value:fmt(metrics.totalGastos),color:"#f59e0b"},
            {label:"Ganancia Neta",value:fmt(metrics.gananciaNeta),color:metrics.gananciaNeta>=0?"#10b981":"#ef4444"},
          ].map((k,i)=>(
            <div key={i} style={S.kpi(k.color)}>
              <p style={{margin:0,fontSize:11,color:"#94a3b8",fontWeight:600,textTransform:"uppercase",letterSpacing:1}}>{k.label}</p>
              <p style={{margin:"8px 0 0",fontSize:26,fontWeight:800,color:k.color}}>{k.value}</p>
            </div>
          ))}
        </div>

        <div style={{display:"flex",gap:14,flexWrap:"wrap",marginBottom:24}}>
          {[
            {label:"Uds Vendidas",value:metrics.udsVendidas,color:"#8b5cf6"},
            {label:"Ticket Promedio",value:fmt(metrics.ticketProm),color:"#06b6d4"},
            {label:"Stock Disponible",value:`${metrics.stockDisp} uds`,color:"#6366f1"},
            {label:"Valor Inventario",value:fmt(metrics.valorInv),color:"#ec4899"},
            {label:"Ingresos Servicios",value:fmt(metrics.ingresosSvc),color:"#14b8a6"},
          ].map((k,i)=>(
            <div key={i} style={S.kpi(k.color)}>
              <p style={{margin:0,fontSize:11,color:"#94a3b8",fontWeight:600,textTransform:"uppercase",letterSpacing:1}}>{k.label}</p>
              <p style={{margin:"8px 0 0",fontSize:22,fontWeight:700,color:k.color}}>{k.value}</p>
            </div>
          ))}
        </div>

        {metrics.totalAlertas > 0 && (
          <div style={{background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:12,padding:"16px 20px"}}>
            <p style={{margin:0,fontSize:14,fontWeight:700,color:"#f87171"}}>🚨 {metrics.totalAlertas} alerta{metrics.totalAlertas>1?"s":""} activa{metrics.totalAlertas>1?"s":""}</p>
            <p style={{margin:"6px 0 0",fontSize:13,color:"#fca5a5"}}>
              {metrics.estancados>0 && `${metrics.estancados} estancado${metrics.estancados>1?"s":""} · `}
              {metrics.clientesInactivos>0 && `${metrics.clientesInactivos} cliente${metrics.clientesInactivos>1?"s":""} inactivo${metrics.clientesInactivos>1?"s":""} · `}
              {metrics.margenBajo>0 && `${metrics.margenBajo} margen bajo · `}
              {metrics.svcRetrasados>0 && `${metrics.svcRetrasados} servicio${metrics.svcRetrasados>1?"s":""} retrasado${metrics.svcRetrasados>1?"s":""} · `}
              {metrics.compRetrasadas>0 && `${metrics.compRetrasadas} compra${metrics.compRetrasadas>1?"s":""} retrasada${metrics.compRetrasadas>1?"s":""}`}
            </p>
            <button style={{...S.btnSm("#ef4444"),marginTop:10}} onClick={()=>setActiveModule("alertas")}>Ver alertas →</button>
          </div>
        )}

        {/* Top products */}
        <div style={{...S.card, marginTop:20}}>
          <h3 style={{margin:"0 0 14px",fontSize:15,fontWeight:700,color:"#fff"}}>Top Productos por Ventas</h3>
          {(() => {
            const counts = {};
            data.ventas.filter(v=>v.estado==="Completada").forEach(v => { counts[v.idProducto] = (counts[v.idProducto]||0)+1; });
            const sorted = Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5);
            const maxC = sorted[0]?.[1]||1;
            return sorted.map(([pid,cnt])=>{
              const p = getProducto(pid);
              return (
                <div key={pid} style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}>
                  <span style={{fontSize:13,color:"#c7d2fe",width:160,flexShrink:0}}>{p?.marca} {p?.modelo?.substring(0,20)}</span>
                  <div style={{flex:1,height:24,background:"rgba(255,255,255,0.04)",borderRadius:6,overflow:"hidden"}}>
                    <div style={{width:`${(cnt/maxC)*100}%`,height:"100%",background:"linear-gradient(90deg,#6366f1,#8b5cf6)",borderRadius:6,display:"flex",alignItems:"center",paddingLeft:8}}>
                      <span style={{fontSize:11,fontWeight:700,color:"#fff"}}>{cnt} uds</span>
                    </div>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>
    );

    // ═══ CATÁLOGO ═══
    case "cat": return (
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div>
            <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:0}}>Catálogo de Productos</h2>
            <p style={{color:"#64748b",fontSize:13,margin:"4px 0 0"}}>{data.productos.length} productos registrados</p>
          </div>
          <button style={S.btn()} onClick={()=>openForm()}>+ Nuevo Producto</button>
        </div>
        <DataTable
          columns={[
            {key:"id",label:"ID"},
            {key:"marca",label:"Marca"},
            {key:"modelo",label:"Modelo"},
            {key:"categoria",label:"Categoría"},
            {key:"segmento",label:"Segmento",render:v=><span style={S.badge(v==="Lujo"?"#7c3aed20":"#6366f120",v==="Lujo"?"#a78bfa":"#a5b4fc")}>{v}</span>},
            {key:"costo",label:"Costo",render:v=>fmt(v)},
            {key:"venta",label:"Venta",render:v=>fmt(v)},
            {key:"margen",label:"Margen",render:(_,r)=>{const m=r.venta?(r.venta-r.costo)/r.venta:0;return <span style={{color:m>=0.3?"#10b981":m>=0.2?"#f59e0b":"#ef4444",fontWeight:600}}>{pct(m)}</span>}},
            {key:"estado",label:"Estado",render:v=><span style={S.badge(v==="Activo"?"#10b98120":"#ef444420",v==="Activo"?"#10b981":"#ef4444")}>{v}</span>},
          ]}
          data={data.productos}
          onEdit={openForm}
          onDelete={(id)=>deleteItem("productos",id)}
        />
        <Modal show={showForm} onClose={closeForm} title={editItem?"Editar Producto":"Nuevo Producto"}>
          <ProductForm item={editItem} onSave={(item)=>{editItem?updateItem("productos",item):addItem("productos",item);closeForm();}} data={data} />
        </Modal>
      </div>
    );

    // ═══ INVENTARIO ═══
    case "inv": return (
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div>
            <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:0}}>Inventario</h2>
            <p style={{color:"#64748b",fontSize:13,margin:"4px 0 0"}}>{data.inventario.filter(i=>i.estado==="Disponible").length} disponibles de {data.inventario.length} total</p>
          </div>
          <button style={S.btn()} onClick={()=>openForm()}>+ Nueva Unidad</button>
        </div>
        <DataTable
          columns={[
            {key:"id",label:"ID Unidad"},
            {key:"idProducto",label:"Producto",render:(v)=>{const p=getProducto(v);return p?`${p.marca} ${p.modelo?.substring(0,18)}`:"—"}},
            {key:"numSerie",label:"N° Serie"},
            {key:"costo",label:"Costo",render:v=>fmt(v)},
            {key:"fechaIngreso",label:"Ingreso"},
            {key:"ubicacion",label:"Ubicación"},
            {key:"condicion",label:"Condición"},
            {key:"estado",label:"Estado",render:v=><span style={S.badge(v==="Disponible"?"#10b98120":v==="Vendido"?"#6366f120":v==="Reservado"?"#f59e0b20":"#ef444420",v==="Disponible"?"#10b981":v==="Vendido"?"#6366f1":v==="Reservado"?"#f59e0b":"#ef4444")}>{v}</span>},
            {key:"dias",label:"Días",render:(_,r)=>{const d=r.estado==="Disponible"?daysSince(r.fechaIngreso):r.fechaVenta?daysBetween(r.fechaIngreso,r.fechaVenta):0;return <span style={{color:d>90?"#ef4444":d>60?"#f59e0b":"#94a3b8",fontWeight:d>60?700:400}}>{d}</span>}},
          ]}
          data={data.inventario}
          onEdit={openForm}
          onDelete={(id)=>deleteItem("inventario",id)}
        />
        <Modal show={showForm} onClose={closeForm} title={editItem?"Editar Unidad":"Nueva Unidad"}>
          <InventarioForm item={editItem} onSave={(item)=>{editItem?updateItem("inventario",item):addItem("inventario",item);closeForm();}} data={data} />
        </Modal>
      </div>
    );

    // ═══ PROVEEDORES ═══
    case "prov": return (
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div>
            <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:0}}>Proveedores</h2>
            <p style={{color:"#64748b",fontSize:13,margin:"4px 0 0"}}>{data.proveedores.length} proveedores</p>
          </div>
          <button style={S.btn()} onClick={()=>openForm()}>+ Nuevo Proveedor</button>
        </div>
        <DataTable
          columns={[
            {key:"id",label:"ID"},{key:"nombre",label:"Empresa"},{key:"contacto",label:"Contacto"},{key:"tel",label:"Teléfono"},
            {key:"marcas",label:"Marcas"},{key:"plazo",label:"Plazo (días)"},{key:"condPago",label:"Cond. Pago"},
            {key:"calif",label:"Calif.",render:v=>"⭐".repeat(v||0)},
            {key:"estado",label:"Estado",render:v=><span style={S.badge(v==="Activo"?"#10b98120":"#64748b20",v==="Activo"?"#10b981":"#64748b")}>{v}</span>},
          ]}
          data={data.proveedores}
          onEdit={openForm}
          onDelete={(id)=>deleteItem("proveedores",id)}
        />
        <Modal show={showForm} onClose={closeForm} title={editItem?"Editar Proveedor":"Nuevo Proveedor"}>
          <ProveedorForm item={editItem} onSave={(item)=>{editItem?updateItem("proveedores",item):addItem("proveedores",item);closeForm();}} data={data} />
        </Modal>
      </div>
    );

    // ═══ COMPRAS ═══
    case "com": return (
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div>
            <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:0}}>Órdenes de Compra</h2>
            <p style={{color:"#64748b",fontSize:13,margin:"4px 0 0"}}>{data.compras.length} órdenes</p>
          </div>
          <button style={S.btn()} onClick={()=>openForm()}>+ Nueva Compra</button>
        </div>
        <DataTable
          columns={[
            {key:"id",label:"ID"},{key:"fecha",label:"Fecha"},
            {key:"idProv",label:"Proveedor",render:v=>{const p=getProveedor(v);return p?.nombre||"—"}},
            {key:"idProducto",label:"Producto",render:v=>{const p=getProducto(v);return p?`${p.marca} ${p.modelo?.substring(0,15)}`:"—"}},
            {key:"cantidad",label:"Cant."},{key:"costoUnit",label:"C/U",render:v=>fmt(v)},
            {key:"total",label:"Total",render:(_,r)=>fmt(r.cantidad*r.costoUnit + (r.cantidad*r.costoUnit*0.18) + (r.envio||0))},
            {key:"estado",label:"Estado",render:(v,r)=>{const late=v==="En tránsito"&&daysSince(r.fecha)>30;return <span style={S.badge(late?"#ef444420":v==="Recibido"?"#10b98120":"#f59e0b20",late?"#ef4444":v==="Recibido"?"#10b981":"#f59e0b")}>{v}{late?" ⚠️":""}</span>}},
          ]}
          data={data.compras}
          onEdit={openForm}
          onDelete={(id)=>deleteItem("compras",id)}
        />
        <Modal show={showForm} onClose={closeForm} title={editItem?"Editar Compra":"Nueva Compra"}>
          <CompraForm item={editItem} onSave={(item)=>{editItem?updateItem("compras",item):addItem("compras",item);closeForm();}} data={data} />
        </Modal>
      </div>
    );

    // ═══ CLIENTES ═══
    case "cli": return (
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div>
            <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:0}}>Clientes</h2>
            <p style={{color:"#64748b",fontSize:13,margin:"4px 0 0"}}>{data.clientes.length} clientes</p>
          </div>
          <button style={S.btn()} onClick={()=>openForm()}>+ Nuevo Cliente</button>
        </div>
        <DataTable
          columns={[
            {key:"id",label:"ID"},{key:"nombre",label:"Nombre"},{key:"tel",label:"Teléfono"},{key:"ciudad",label:"Ciudad"},{key:"canal",label:"Canal"},
            {key:"totalCompras",label:"Total",render:(_,r)=>{const t=data.ventas.filter(v=>v.idCliente===r.id&&v.estado==="Completada").reduce((s,v)=>s+v.precioLista*(1-(v.descuento||0)/100),0);return fmt(t)}},
            {key:"numCompras",label:"# Compras",render:(_,r)=>data.ventas.filter(v=>v.idCliente===r.id&&v.estado==="Completada").length},
            {key:"cat",label:"Categoría",render:(_,r)=>{const t=data.ventas.filter(v=>v.idCliente===r.id&&v.estado==="Completada").reduce((s,v)=>s+v.precioLista*(1-(v.descuento||0)/100),0);const c=t>=2000?"VIP":t>=500?"Regular":t>0?"Nuevo":"Sin compras";return <span style={S.badge(c==="VIP"?"#10b98120":c==="Regular"?"#6366f120":"#64748b20",c==="VIP"?"#10b981":c==="Regular"?"#6366f1":"#64748b")}>{c}</span>}},
          ]}
          data={data.clientes}
          onEdit={openForm}
          onDelete={(id)=>deleteItem("clientes",id)}
        />
        <Modal show={showForm} onClose={closeForm} title={editItem?"Editar Cliente":"Nuevo Cliente"}>
          <ClienteForm item={editItem} onSave={(item)=>{editItem?updateItem("clientes",item):addItem("clientes",item);closeForm();}} data={data} />
        </Modal>
      </div>
    );

    // ═══ VENTAS ═══
    case "vta": return (
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div>
            <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:0}}>Ventas</h2>
            <p style={{color:"#64748b",fontSize:13,margin:"4px 0 0"}}>{data.ventas.length} ventas registradas</p>
          </div>
          <button style={S.btn()} onClick={()=>openForm()}>+ Nueva Venta</button>
        </div>
        <DataTable
          columns={[
            {key:"id",label:"ID"},{key:"fecha",label:"Fecha"},
            {key:"idCliente",label:"Cliente",render:v=>{const c=getCliente(v);return c?.nombre||"—"}},
            {key:"idProducto",label:"Producto",render:v=>{const p=getProducto(v);return p?`${p.marca} ${p.modelo?.substring(0,15)}`:"—"}},
            {key:"precioLista",label:"P. Lista",render:v=>fmt(v)},
            {key:"descuento",label:"Desc.",render:v=>`${v||0}%`},
            {key:"precioFinal",label:"P. Final",render:(_,r)=>fmt(r.precioLista*(1-(r.descuento||0)/100))},
            {key:"ganancia",label:"Ganancia",render:(_,r)=>{const pf=r.precioLista*(1-(r.descuento||0)/100);const u=data.inventario.find(i=>i.id===r.idUnidad);const c=u?.costo||0;return <span style={{color:pf-c>0?"#10b981":"#ef4444"}}>{fmt(pf-c)}</span>}},
            {key:"canal",label:"Canal"},{key:"vendedor",label:"Vendedor"},
            {key:"estado",label:"Estado",render:v=><span style={S.badge(v==="Completada"?"#10b98120":"#ef444420",v==="Completada"?"#10b981":"#ef4444")}>{v}</span>},
          ]}
          data={data.ventas}
          onEdit={openForm}
          onDelete={(id)=>deleteItem("ventas",id)}
        />
        <Modal show={showForm} onClose={closeForm} title={editItem?"Editar Venta":"Nueva Venta"}>
          <VentaForm item={editItem} onSave={(item)=>{
            if(!editItem) {
              // Mark inventory unit as sold
              const inv = data.inventario.find(i=>i.id===item.idUnidad);
              if(inv) updateItem("inventario",{...inv, estado:"Vendido", idVenta:item.id, fechaVenta:item.fecha});
            }
            editItem?updateItem("ventas",item):addItem("ventas",item);
            closeForm();
          }} data={data} />
        </Modal>
      </div>
    );

    // ═══ GASTOS ═══
    case "gas": return (
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div>
            <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:0}}>Gastos Operativos</h2>
            <p style={{color:"#64748b",fontSize:13,margin:"4px 0 0"}}>{data.gastos.length} registros</p>
          </div>
          <button style={S.btn()} onClick={()=>openForm()}>+ Nuevo Gasto</button>
        </div>
        <DataTable
          columns={[
            {key:"id",label:"ID"},{key:"fecha",label:"Fecha"},
            {key:"categoria",label:"Categoría",render:v=><span style={S.badge("#f59e0b20","#f59e0b")}>{v}</span>},
            {key:"descripcion",label:"Descripción"},
            {key:"monto",label:"Monto",render:v=><span style={{fontWeight:700,color:"#f87171"}}>{fmt(v)}</span>},
            {key:"metPago",label:"Método"},{key:"recurrente",label:"Recurrente"},
          ]}
          data={data.gastos}
          onEdit={openForm}
          onDelete={(id)=>deleteItem("gastos",id)}
        />
        <Modal show={showForm} onClose={closeForm} title={editItem?"Editar Gasto":"Nuevo Gasto"}>
          <GastoForm item={editItem} onSave={(item)=>{editItem?updateItem("gastos",item):addItem("gastos",item);closeForm();}} data={data} />
        </Modal>
      </div>
    );

    // ═══ SERVICIOS ═══
    case "svc": return (
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div>
            <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:0}}>Servicios Postventa</h2>
            <p style={{color:"#64748b",fontSize:13,margin:"4px 0 0"}}>{data.servicios.length} servicios</p>
          </div>
          <button style={S.btn()} onClick={()=>openForm()}>+ Nuevo Servicio</button>
        </div>
        <DataTable
          columns={[
            {key:"id",label:"ID"},{key:"fechaIng",label:"Ingreso"},
            {key:"idCliente",label:"Cliente",render:v=>{const c=getCliente(v);return c?.nombre||"—"}},
            {key:"tipo",label:"Tipo",render:v=><span style={S.badge("#14b8a620","#14b8a6")}>{v}</span>},
            {key:"marcaReloj",label:"Marca"},{key:"descripcion",label:"Descripción"},
            {key:"costoMat",label:"Costo Mat.",render:v=>fmt(v)},
            {key:"precioCobrado",label:"Cobrado",render:v=>fmt(v)},
            {key:"ganancia",label:"Ganancia",render:(_,r)=><span style={{color:"#10b981",fontWeight:600}}>{fmt(r.precioCobrado-r.costoMat)}</span>},
            {key:"estado",label:"Estado",render:(v,r)=>{const late=v==="En proceso"&&daysSince(r.fechaIng)>7;return <span style={S.badge(v==="Entregado"?"#10b98120":late?"#ef444420":"#f59e0b20",v==="Entregado"?"#10b981":late?"#ef4444":"#f59e0b")}>{v}{late?" ⚠️":""}</span>}},
          ]}
          data={data.servicios}
          onEdit={openForm}
          onDelete={(id)=>deleteItem("servicios",id)}
        />
        <Modal show={showForm} onClose={closeForm} title={editItem?"Editar Servicio":"Nuevo Servicio"}>
          <ServicioForm item={editItem} onSave={(item)=>{editItem?updateItem("servicios",item):addItem("servicios",item);closeForm();}} data={data} />
        </Modal>
      </div>
    );

    // ═══ ALERTAS ═══
    case "alertas": {
      const alerts = [];
      data.inventario.filter(i=>i.estado==="Disponible"&&daysSince(i.fechaIngreso)>90).forEach(i=>{const p=getProducto(i.idProducto);alerts.push({type:"Estancado",severity:"Alta",detail:`${p?.marca} ${p?.modelo} (${i.numSerie}) — ${daysSince(i.fechaIngreso)} días`,action:"Aplicar descuento o promoción"})});
      data.clientes.forEach(c=>{const last=data.ventas.filter(v=>v.idCliente===c.id).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];if(!last||daysSince(last.fecha)>180) alerts.push({type:"Cliente inactivo",severity:"Media",detail:`${c.nombre} — ${last?daysSince(last.fecha)+" días":"sin compras"}`,action:"Campaña de reactivación"})});
      data.ventas.forEach(v=>{const pf=v.precioLista*(1-(v.descuento||0)/100);const u=data.inventario.find(i=>i.id===v.idUnidad);const c=u?.costo||0;if(pf>0&&(pf-c)/pf<0.2) alerts.push({type:"Margen bajo",severity:"Alta",detail:`${v.id} — Margen: ${pct((pf-c)/pf)}`,action:"Revisar política de descuentos"})});
      data.servicios.filter(s=>s.estado==="En proceso"&&daysSince(s.fechaIng)>7).forEach(s=>{const c=getCliente(s.idCliente);alerts.push({type:"Servicio retrasado",severity:"Alta",detail:`${s.id} (${c?.nombre}) — ${daysSince(s.fechaIng)} días`,action:"Priorizar entrega"})});
      data.compras.filter(c=>c.estado==="En tránsito"&&daysSince(c.fecha)>30).forEach(c=>{const p=getProveedor(c.idProv);alerts.push({type:"Compra retrasada",severity:"Crítica",detail:`${c.id} (${p?.nombre}) — ${daysSince(c.fecha)} días`,action:"Contactar proveedor"})});

      return (
        <div>
          <h2 style={{fontSize:22,fontWeight:700,color:"#fff",margin:"0 0 4px"}}>Panel de Alertas</h2>
          <p style={{color:"#64748b",fontSize:13,margin:"0 0 24px"}}>{alerts.length} alerta{alerts.length!==1?"s":""} activa{alerts.length!==1?"s":""}</p>
          {alerts.length===0 ? <div style={{...S.card,textAlign:"center",padding:40}}><p style={{fontSize:48,margin:0}}>✅</p><p style={{color:"#10b981",fontSize:16,fontWeight:600}}>Todo en orden. Sin alertas activas.</p></div> :
            alerts.map((a,i)=>(
              <div key={i} style={{...S.card,borderLeft:`4px solid ${a.severity==="Crítica"?"#ef4444":a.severity==="Alta"?"#f59e0b":"#6366f1"}`}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                  <span style={{fontWeight:700,color:"#fff",fontSize:14}}>🚨 {a.type}</span>
                  <span style={S.badge(a.severity==="Crítica"?"#ef444430":a.severity==="Alta"?"#f59e0b30":"#6366f130",a.severity==="Crítica"?"#ef4444":a.severity==="Alta"?"#f59e0b":"#6366f1")}>{a.severity}</span>
                </div>
                <p style={{margin:"0 0 4px",fontSize:13,color:"#c7d2fe"}}>{a.detail}</p>
                <p style={{margin:0,fontSize:12,color:"#10b981"}}>→ {a.action}</p>
              </div>
            ))
          }
        </div>
      );
    }

    default: return null;
    }
  };

  return (
    <div style={S.app}>
      {/* Sidebar */}
      <div style={S.sidebar}>
        <div style={{padding:"20px 16px 16px",borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:28}}>⌚</span>
            <div>
              <p style={{margin:0,fontSize:15,fontWeight:800,color:"#fff",letterSpacing:"-0.3px"}}>WatchControl</p>
              <p style={{margin:0,fontSize:10,color:"#10b981",fontWeight:600,letterSpacing:1}}>
                {syncing ? "⟳ Sincronizando..." : "● En la nube"}
              </p>
            </div>
          </div>
        </div>
        <nav style={{padding:"12px 8px",flex:1,overflowY:"auto"}}>
          {MODULES.map(m=>(
            <button key={m.id} style={S.navBtn(activeModule===m.id)} onClick={()=>{setActiveModule(m.id);closeForm();}}>
              <span style={{fontSize:16}}>{m.icon}</span>
              <span>{m.label}</span>
              {m.id==="alertas" && metrics.totalAlertas>0 && <span style={{marginLeft:"auto",background:"#ef4444",color:"#fff",fontSize:10,fontWeight:700,borderRadius:10,padding:"2px 7px"}}>{metrics.totalAlertas}</span>}
            </button>
          ))}
        </nav>
        <div style={{padding:"12px 16px",borderTop:"1px solid rgba(255,255,255,0.06)"}}>
          <button style={{...S.btnSm("#6366f1"),width:"100%",padding:"8px"}} onClick={()=>reload()}>
            ↻ Recargar datos
          </button>
        </div>
      </div>

      {/* Main */}
      <div style={S.main}>
        {renderModule()}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// FORMS
// ═══════════════════════════════════════════════════════
function ProductForm({ item, onSave, data }) {
  const [f, setF] = useState(item || { id:nextId(data.productos,"REL"), marca:"", modelo:"", ref:"", categoria:"Cuarzo", segmento:"Entrada", matCaja:"Acero inoxidable", matCorrea:"Acero", diametro:"", resistAgua:"", costo:"", venta:"", estado:"Activo", notas:"" });
  const u = (k,v) => setF({...f,[k]:v});
  const marcas = [...new Set(data.productos.map(p=>p.marca).concat(["Casio","Seiko","Citizen","Tissot","Hamilton","Orient","Bulova","Invicta","Fossil","G-Shock","Swatch","Mido","Certina","Luminox","Victorinox"]))].sort();
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <Field label="ID"><input style={S.input} value={f.id} readOnly /></Field>
        <Field label="Marca"><select style={S.select} value={f.marca} onChange={e=>u("marca",e.target.value)}><option value="">Seleccionar...</option>{marcas.map(m=><option key={m}>{m}</option>)}</select></Field>
        <Field label="Modelo"><input style={S.input} value={f.modelo} onChange={e=>u("modelo",e.target.value)} /></Field>
        <Field label="Referencia"><input style={S.input} value={f.ref} onChange={e=>u("ref",e.target.value)} /></Field>
        <Field label="Categoría"><select style={S.select} value={f.categoria} onChange={e=>u("categoria",e.target.value)}>{CATEGORIAS.map(c=><option key={c}>{c}</option>)}</select></Field>
        <Field label="Segmento"><select style={S.select} value={f.segmento} onChange={e=>u("segmento",e.target.value)}>{SEGMENTOS.map(s=><option key={s}>{s}</option>)}</select></Field>
        <Field label="Material Caja"><select style={S.select} value={f.matCaja} onChange={e=>u("matCaja",e.target.value)}>{MAT_CAJA.map(m=><option key={m}>{m}</option>)}</select></Field>
        <Field label="Material Correa"><select style={S.select} value={f.matCorrea} onChange={e=>u("matCorrea",e.target.value)}>{MAT_CORREA.map(m=><option key={m}>{m}</option>)}</select></Field>
        <Field label="Diámetro (mm)"><input style={S.input} type="number" value={f.diametro} onChange={e=>u("diametro",e.target.value)} /></Field>
        <Field label="Resistencia al Agua"><input style={S.input} value={f.resistAgua} onChange={e=>u("resistAgua",e.target.value)} placeholder="ej: 100m" /></Field>
        <Field label="Precio Costo (USD)"><input style={S.input} type="number" step="0.01" value={f.costo} onChange={e=>u("costo",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Precio Venta (USD)"><input style={S.input} type="number" step="0.01" value={f.venta} onChange={e=>u("venta",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Estado"><select style={S.select} value={f.estado} onChange={e=>u("estado",e.target.value)}><option>Activo</option><option>Descontinuado</option></select></Field>
      </div>
      <Field label="Notas"><input style={S.input} value={f.notas} onChange={e=>u("notas",e.target.value)} /></Field>
      {f.venta>0 && <p style={{fontSize:13,color:((f.venta-f.costo)/f.venta)>=0.3?"#10b981":"#f59e0b",marginBottom:16}}>Margen: {pct((f.venta-f.costo)/f.venta)}</p>}
      <button style={S.btn()} onClick={()=>onSave(f)} disabled={!f.marca||!f.modelo}>Guardar Producto</button>
    </div>
  );
}

function InventarioForm({ item, onSave, data }) {
  const [f, setF] = useState(item || { id:nextId(data.inventario,"U"), idProducto:"", numSerie:"", idCompra:"", costo:"", fechaIngreso:today(), ubicacion:"Vitrina A", condicion:"Nuevo", estado:"Disponible", idVenta:"", fechaVenta:"" });
  const u = (k,v) => setF({...f,[k]:v});
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <Field label="ID Unidad"><input style={S.input} value={f.id} readOnly /></Field>
        <Field label="Producto"><select style={S.select} value={f.idProducto} onChange={e=>{const p=data.productos.find(p=>p.id===e.target.value);u("idProducto",e.target.value);if(p)setF(prev=>({...prev,idProducto:e.target.value,costo:p.costo}))}}><option value="">Seleccionar...</option>{data.productos.filter(p=>p.estado==="Activo").map(p=><option key={p.id} value={p.id}>{p.marca} {p.modelo}</option>)}</select></Field>
        <Field label="N° Serie"><input style={S.input} value={f.numSerie} onChange={e=>u("numSerie",e.target.value)} /></Field>
        <Field label="ID Compra"><select style={S.select} value={f.idCompra} onChange={e=>u("idCompra",e.target.value)}><option value="">Seleccionar...</option>{data.compras.map(c=><option key={c.id} value={c.id}>{c.id} — {new Date(c.fecha).toLocaleDateString()}</option>)}</select></Field>
        <Field label="Costo Unitario (USD)"><input style={S.input} type="number" step="0.01" value={f.costo} onChange={e=>u("costo",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Fecha Ingreso"><input style={S.input} type="date" value={f.fechaIngreso} onChange={e=>u("fechaIngreso",e.target.value)} /></Field>
        <Field label="Ubicación"><select style={S.select} value={f.ubicacion} onChange={e=>u("ubicacion",e.target.value)}>{UBICACIONES.map(u=><option key={u}>{u}</option>)}</select></Field>
        <Field label="Condición"><select style={S.select} value={f.condicion} onChange={e=>u("condicion",e.target.value)}>{CONDICION.map(c=><option key={c}>{c}</option>)}</select></Field>
        <Field label="Estado"><select style={S.select} value={f.estado} onChange={e=>u("estado",e.target.value)}>{EST_INV.map(e=><option key={e}>{e}</option>)}</select></Field>
      </div>
      <button style={S.btn()} onClick={()=>onSave(f)} disabled={!f.idProducto}>Guardar Unidad</button>
    </div>
  );
}

function ProveedorForm({ item, onSave, data }) {
  const [f, setF] = useState(item || { id:nextId(data.proveedores,"PROV"), nombre:"", contacto:"", tel:"", email:"", pais:"", marcas:"", plazo:"", condPago:"Contado", moneda:"USD", calif:3, estado:"Activo", notas:"" });
  const u = (k,v) => setF({...f,[k]:v});
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <Field label="ID"><input style={S.input} value={f.id} readOnly /></Field>
        <Field label="Empresa"><input style={S.input} value={f.nombre} onChange={e=>u("nombre",e.target.value)} /></Field>
        <Field label="Contacto"><input style={S.input} value={f.contacto} onChange={e=>u("contacto",e.target.value)} /></Field>
        <Field label="Teléfono"><input style={S.input} value={f.tel} onChange={e=>u("tel",e.target.value)} /></Field>
        <Field label="Email"><input style={S.input} value={f.email} onChange={e=>u("email",e.target.value)} /></Field>
        <Field label="País"><input style={S.input} value={f.pais} onChange={e=>u("pais",e.target.value)} /></Field>
        <Field label="Marcas que maneja"><input style={S.input} value={f.marcas} onChange={e=>u("marcas",e.target.value)} placeholder="Ej: Casio, Seiko" /></Field>
        <Field label="Plazo entrega (días)"><input style={S.input} type="number" value={f.plazo} onChange={e=>u("plazo",parseInt(e.target.value)||0)} /></Field>
        <Field label="Condición pago"><select style={S.select} value={f.condPago} onChange={e=>u("condPago",e.target.value)}><option>Contado</option><option>50% adelanto, 50% entrega</option><option>100% adelanto</option><option>30 días crédito</option><option>60 días crédito</option></select></Field>
        <Field label="Moneda"><select style={S.select} value={f.moneda} onChange={e=>u("moneda",e.target.value)}><option>USD</option><option>PEN</option><option>EUR</option></select></Field>
        <Field label="Calificación (1-5)"><input style={S.input} type="number" min="1" max="5" value={f.calif} onChange={e=>u("calif",parseInt(e.target.value)||1)} /></Field>
        <Field label="Estado"><select style={S.select} value={f.estado} onChange={e=>u("estado",e.target.value)}><option>Activo</option><option>Inactivo</option><option>En evaluación</option></select></Field>
      </div>
      <Field label="Notas"><input style={S.input} value={f.notas} onChange={e=>u("notas",e.target.value)} /></Field>
      <button style={S.btn()} onClick={()=>onSave(f)} disabled={!f.nombre}>Guardar Proveedor</button>
    </div>
  );
}

function CompraForm({ item, onSave, data }) {
  const [f, setF] = useState(item || { id:nextId(data.compras,"COM"), fecha:today(), idProv:"", idProducto:"", cantidad:1, costoUnit:0, envio:0, metPago:"Transferencia", fechaRecep:"", estado:"Pendiente", factRef:"" });
  const u = (k,v) => setF({...f,[k]:v});
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <Field label="ID"><input style={S.input} value={f.id} readOnly /></Field>
        <Field label="Fecha"><input style={S.input} type="date" value={f.fecha} onChange={e=>u("fecha",e.target.value)} /></Field>
        <Field label="Proveedor"><select style={S.select} value={f.idProv} onChange={e=>u("idProv",e.target.value)}><option value="">Seleccionar...</option>{data.proveedores.filter(p=>p.estado==="Activo").map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}</select></Field>
        <Field label="Producto"><select style={S.select} value={f.idProducto} onChange={e=>{const p=data.productos.find(p=>p.id===e.target.value);u("idProducto",e.target.value);if(p)setF(prev=>({...prev,idProducto:e.target.value,costoUnit:p.costo}))}}><option value="">Seleccionar...</option>{data.productos.map(p=><option key={p.id} value={p.id}>{p.marca} {p.modelo}</option>)}</select></Field>
        <Field label="Cantidad"><input style={S.input} type="number" min="1" value={f.cantidad} onChange={e=>u("cantidad",parseInt(e.target.value)||1)} /></Field>
        <Field label="Costo Unitario"><input style={S.input} type="number" step="0.01" value={f.costoUnit} onChange={e=>u("costoUnit",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Costo Envío"><input style={S.input} type="number" step="0.01" value={f.envio} onChange={e=>u("envio",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Método Pago"><select style={S.select} value={f.metPago} onChange={e=>u("metPago",e.target.value)}>{MET_PAGO.map(m=><option key={m}>{m}</option>)}</select></Field>
        <Field label="Fecha Recepción"><input style={S.input} type="date" value={f.fechaRecep} onChange={e=>u("fechaRecep",e.target.value)} /></Field>
        <Field label="Estado"><select style={S.select} value={f.estado} onChange={e=>u("estado",e.target.value)}>{EST_COM.map(e=><option key={e}>{e}</option>)}</select></Field>
        <Field label="Ref. Factura"><input style={S.input} value={f.factRef} onChange={e=>u("factRef",e.target.value)} /></Field>
      </div>
      <div style={{background:"rgba(99,102,241,0.08)",borderRadius:8,padding:12,marginBottom:16,fontSize:13,color:"#c7d2fe"}}>
        Subtotal: {fmt(f.cantidad*f.costoUnit)} · IGV (18%): {fmt(f.cantidad*f.costoUnit*0.18)} · Envío: {fmt(f.envio)} · <strong>Total: {fmt(f.cantidad*f.costoUnit*1.18 + (f.envio||0))}</strong>
      </div>
      <button style={S.btn()} onClick={()=>onSave(f)} disabled={!f.idProv||!f.idProducto}>Guardar Compra</button>
    </div>
  );
}

function ClienteForm({ item, onSave, data }) {
  const [f, setF] = useState(item || { id:nextId(data.clientes,"CLI"), nombre:"", tel:"", email:"", tipoDoc:"DNI", numDoc:"", ciudad:"", canal:"Tienda física", fechaReg:today(), notas:"" });
  const u = (k,v) => setF({...f,[k]:v});
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <Field label="ID"><input style={S.input} value={f.id} readOnly /></Field>
        <Field label="Nombre Completo"><input style={S.input} value={f.nombre} onChange={e=>u("nombre",e.target.value)} /></Field>
        <Field label="Teléfono"><input style={S.input} value={f.tel} onChange={e=>u("tel",e.target.value)} /></Field>
        <Field label="Email"><input style={S.input} value={f.email} onChange={e=>u("email",e.target.value)} /></Field>
        <Field label="Tipo Documento"><select style={S.select} value={f.tipoDoc} onChange={e=>u("tipoDoc",e.target.value)}><option>DNI</option><option>RUC</option><option>Pasaporte</option><option>CE</option></select></Field>
        <Field label="N° Documento"><input style={S.input} value={f.numDoc} onChange={e=>u("numDoc",e.target.value)} /></Field>
        <Field label="Ciudad"><input style={S.input} value={f.ciudad} onChange={e=>u("ciudad",e.target.value)} /></Field>
        <Field label="Canal Captación"><select style={S.select} value={f.canal} onChange={e=>u("canal",e.target.value)}>{CANALES.map(c=><option key={c}>{c}</option>)}</select></Field>
      </div>
      <Field label="Notas"><input style={S.input} value={f.notas} onChange={e=>u("notas",e.target.value)} placeholder="Preferencias, colecciones, etc." /></Field>
      <button style={S.btn()} onClick={()=>onSave(f)} disabled={!f.nombre}>Guardar Cliente</button>
    </div>
  );
}

function VentaForm({ item, onSave, data }) {
  const disponibles = data.inventario.filter(i=>i.estado==="Disponible");
  const [f, setF] = useState(item || { id:nextId(data.ventas,"VTA"), fecha:today(), idCliente:"", idUnidad:"", idProducto:"", precioLista:0, descuento:0, metPago:"Efectivo", canal:"Tienda física", vendedor:"", estado:"Completada", factRef:"" });
  const u = (k,v) => setF({...f,[k]:v});
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <Field label="ID"><input style={S.input} value={f.id} readOnly /></Field>
        <Field label="Fecha"><input style={S.input} type="date" value={f.fecha} onChange={e=>u("fecha",e.target.value)} /></Field>
        <Field label="Cliente"><select style={S.select} value={f.idCliente} onChange={e=>u("idCliente",e.target.value)}><option value="">Seleccionar...</option>{data.clientes.map(c=><option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Field>
        <Field label="Unidad (pieza)"><select style={S.select} value={f.idUnidad} onChange={e=>{const inv=disponibles.find(i=>i.id===e.target.value);const prod=inv?data.productos.find(p=>p.id===inv.idProducto):null;setF(prev=>({...prev,idUnidad:e.target.value,idProducto:inv?.idProducto||"",precioLista:prod?.venta||0}))}}><option value="">Seleccionar pieza disponible...</option>{disponibles.map(i=>{const p=data.productos.find(p=>p.id===i.idProducto);return <option key={i.id} value={i.id}>{i.id} — {p?.marca} {p?.modelo} ({i.numSerie})</option>})}</select></Field>
        <Field label="Precio Lista"><input style={S.input} type="number" step="0.01" value={f.precioLista} onChange={e=>u("precioLista",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Descuento (%)"><input style={S.input} type="number" min="0" max="100" value={f.descuento} onChange={e=>u("descuento",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Método Pago"><select style={S.select} value={f.metPago} onChange={e=>u("metPago",e.target.value)}>{MET_PAGO.map(m=><option key={m}>{m}</option>)}</select></Field>
        <Field label="Canal Venta"><select style={S.select} value={f.canal} onChange={e=>u("canal",e.target.value)}>{CANALES.map(c=><option key={c}>{c}</option>)}</select></Field>
        <Field label="Vendedor"><input style={S.input} value={f.vendedor} onChange={e=>u("vendedor",e.target.value)} /></Field>
        <Field label="Estado"><select style={S.select} value={f.estado} onChange={e=>u("estado",e.target.value)}><option>Completada</option><option>Devolución</option><option>Garantía</option><option>Cancelada</option></select></Field>
        <Field label="Ref. Factura/Boleta"><input style={S.input} value={f.factRef} onChange={e=>u("factRef",e.target.value)} /></Field>
      </div>
      {f.precioLista > 0 && (
        <div style={{background:"rgba(16,185,129,0.08)",borderRadius:8,padding:12,marginBottom:16,fontSize:13,color:"#a7f3d0"}}>
          Precio Final: {fmt(f.precioLista*(1-(f.descuento||0)/100))} · Costo: {fmt(disponibles.find(i=>i.id===f.idUnidad)?.costo||0)} · <strong>Ganancia: {fmt(f.precioLista*(1-(f.descuento||0)/100) - (disponibles.find(i=>i.id===f.idUnidad)?.costo||0))}</strong>
        </div>
      )}
      <button style={S.btn("#10b981")} onClick={()=>onSave(f)} disabled={!f.idCliente||!f.idUnidad}>Registrar Venta</button>
    </div>
  );
}

function GastoForm({ item, onSave, data }) {
  const [f, setF] = useState(item || { id:nextId(data.gastos,"GAS"), fecha:today(), categoria:"Otros", descripcion:"", monto:0, metPago:"Efectivo", recurrente:"No", compRef:"", notas:"" });
  const u = (k,v) => setF({...f,[k]:v});
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <Field label="ID"><input style={S.input} value={f.id} readOnly /></Field>
        <Field label="Fecha"><input style={S.input} type="date" value={f.fecha} onChange={e=>u("fecha",e.target.value)} /></Field>
        <Field label="Categoría"><select style={S.select} value={f.categoria} onChange={e=>u("categoria",e.target.value)}>{CAT_GASTOS.map(c=><option key={c}>{c}</option>)}</select></Field>
        <Field label="Monto (USD)"><input style={S.input} type="number" step="0.01" value={f.monto} onChange={e=>u("monto",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Método Pago"><select style={S.select} value={f.metPago} onChange={e=>u("metPago",e.target.value)}>{MET_PAGO.map(m=><option key={m}>{m}</option>)}</select></Field>
        <Field label="Recurrente"><select style={S.select} value={f.recurrente} onChange={e=>u("recurrente",e.target.value)}><option>Sí</option><option>No</option></select></Field>
        <Field label="Ref. Comprobante"><input style={S.input} value={f.compRef} onChange={e=>u("compRef",e.target.value)} /></Field>
      </div>
      <Field label="Descripción"><input style={S.input} value={f.descripcion} onChange={e=>u("descripcion",e.target.value)} /></Field>
      <button style={S.btn("#f59e0b")} onClick={()=>onSave(f)} disabled={!f.descripcion||!f.monto}>Guardar Gasto</button>
    </div>
  );
}

function ServicioForm({ item, onSave, data }) {
  const [f, setF] = useState(item || { id:nextId(data.servicios,"SVC"), fechaIng:today(), idCliente:"", tipo:"Batería", marcaReloj:"", descripcion:"", costoMat:0, precioCobrado:0, fechaEntrega:"", estado:"En proceso" });
  const u = (k,v) => setF({...f,[k]:v});
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <Field label="ID"><input style={S.input} value={f.id} readOnly /></Field>
        <Field label="Fecha Ingreso"><input style={S.input} type="date" value={f.fechaIng} onChange={e=>u("fechaIng",e.target.value)} /></Field>
        <Field label="Cliente"><select style={S.select} value={f.idCliente} onChange={e=>u("idCliente",e.target.value)}><option value="">Seleccionar...</option>{data.clientes.map(c=><option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Field>
        <Field label="Tipo Servicio"><select style={S.select} value={f.tipo} onChange={e=>u("tipo",e.target.value)}>{TIPO_SVC.map(t=><option key={t}>{t}</option>)}</select></Field>
        <Field label="Marca del Reloj"><input style={S.input} value={f.marcaReloj} onChange={e=>u("marcaReloj",e.target.value)} /></Field>
        <Field label="Costo Material"><input style={S.input} type="number" step="0.01" value={f.costoMat} onChange={e=>u("costoMat",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Precio Cobrado"><input style={S.input} type="number" step="0.01" value={f.precioCobrado} onChange={e=>u("precioCobrado",parseFloat(e.target.value)||0)} /></Field>
        <Field label="Fecha Entrega"><input style={S.input} type="date" value={f.fechaEntrega} onChange={e=>u("fechaEntrega",e.target.value)} /></Field>
        <Field label="Estado"><select style={S.select} value={f.estado} onChange={e=>u("estado",e.target.value)}><option>En proceso</option><option>Listo para entrega</option><option>Entregado</option><option>Cancelado</option></select></Field>
      </div>
      <Field label="Descripción"><input style={S.input} value={f.descripcion} onChange={e=>u("descripcion",e.target.value)} /></Field>
      {f.precioCobrado > 0 && <p style={{fontSize:13,color:"#10b981",marginBottom:16}}>Ganancia: {fmt(f.precioCobrado - f.costoMat)}</p>}
      <button style={S.btn("#14b8a6")} onClick={()=>onSave(f)} disabled={!f.descripcion}>Guardar Servicio</button>
    </div>
  );
}
