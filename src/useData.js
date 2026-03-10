import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabase'

// ── Mapping: app camelCase ↔ DB snake_case ──
const TABLES = {
  productos: {
    table: 'productos',
    toDb: r => ({ id:r.id, marca:r.marca, modelo:r.modelo, ref:r.ref, categoria:r.categoria, segmento:r.segmento, mat_caja:r.matCaja, mat_correa:r.matCorrea, diametro:r.diametro, resist_agua:r.resistAgua, costo:r.costo, venta:r.venta, estado:r.estado, notas:r.notas }),
    toApp: r => ({ id:r.id, marca:r.marca, modelo:r.modelo, ref:r.ref, categoria:r.categoria, segmento:r.segmento, matCaja:r.mat_caja, matCorrea:r.mat_correa, diametro:r.diametro, resistAgua:r.resist_agua, costo:r.costo, venta:r.venta, estado:r.estado, notas:r.notas }),
  },
  inventario: {
    table: 'inventario',
    toDb: r => ({ id:r.id, id_producto:r.idProducto, num_serie:r.numSerie, id_compra:r.idCompra, costo:r.costo, fecha_ingreso:r.fechaIngreso||null, ubicacion:r.ubicacion, condicion:r.condicion, estado:r.estado, id_venta:r.idVenta, fecha_venta:r.fechaVenta||null }),
    toApp: r => ({ id:r.id, idProducto:r.id_producto, numSerie:r.num_serie, idCompra:r.id_compra, costo:r.costo, fechaIngreso:r.fecha_ingreso, ubicacion:r.ubicacion, condicion:r.condicion, estado:r.estado, idVenta:r.id_venta, fechaVenta:r.fecha_venta }),
  },
  proveedores: {
    table: 'proveedores',
    toDb: r => ({ id:r.id, nombre:r.nombre, contacto:r.contacto, tel:r.tel, email:r.email, pais:r.pais, marcas:r.marcas, plazo:r.plazo, cond_pago:r.condPago, moneda:r.moneda, calif:r.calif, estado:r.estado, notas:r.notas }),
    toApp: r => ({ id:r.id, nombre:r.nombre, contacto:r.contacto, tel:r.tel, email:r.email, pais:r.pais, marcas:r.marcas, plazo:r.plazo, condPago:r.cond_pago, moneda:r.moneda, calif:r.calif, estado:r.estado, notas:r.notas }),
  },
  compras: {
    table: 'compras',
    toDb: r => ({ id:r.id, fecha:r.fecha||null, id_prov:r.idProv, id_producto:r.idProducto, cantidad:r.cantidad, costo_unit:r.costoUnit, envio:r.envio, met_pago:r.metPago, fecha_recep:r.fechaRecep||null, estado:r.estado, fact_ref:r.factRef }),
    toApp: r => ({ id:r.id, fecha:r.fecha, idProv:r.id_prov, idProducto:r.id_producto, cantidad:r.cantidad, costoUnit:r.costo_unit, envio:r.envio, metPago:r.met_pago, fechaRecep:r.fecha_recep, estado:r.estado, factRef:r.fact_ref }),
  },
  clientes: {
    table: 'clientes',
    toDb: r => ({ id:r.id, nombre:r.nombre, tel:r.tel, email:r.email, tipo_doc:r.tipoDoc, num_doc:r.numDoc, ciudad:r.ciudad, canal:r.canal, fecha_reg:r.fechaReg||null, notas:r.notas }),
    toApp: r => ({ id:r.id, nombre:r.nombre, tel:r.tel, email:r.email, tipoDoc:r.tipo_doc, numDoc:r.num_doc, ciudad:r.ciudad, canal:r.canal, fechaReg:r.fecha_reg, notas:r.notas }),
  },
  ventas: {
    table: 'ventas',
    toDb: r => ({ id:r.id, fecha:r.fecha||null, id_cliente:r.idCliente, id_unidad:r.idUnidad, id_producto:r.idProducto, precio_lista:r.precioLista, descuento:r.descuento, met_pago:r.metPago, canal:r.canal, vendedor:r.vendedor, estado:r.estado, fact_ref:r.factRef }),
    toApp: r => ({ id:r.id, fecha:r.fecha, idCliente:r.id_cliente, idUnidad:r.id_unidad, idProducto:r.id_producto, precioLista:r.precio_lista, descuento:r.descuento, metPago:r.met_pago, canal:r.canal, vendedor:r.vendedor, estado:r.estado, factRef:r.fact_ref }),
  },
  gastos: {
    table: 'gastos',
    toDb: r => ({ id:r.id, fecha:r.fecha||null, categoria:r.categoria, descripcion:r.descripcion, monto:r.monto, met_pago:r.metPago, recurrente:r.recurrente, comp_ref:r.compRef, notas:r.notas }),
    toApp: r => ({ id:r.id, fecha:r.fecha, categoria:r.categoria, descripcion:r.descripcion, monto:r.monto, metPago:r.met_pago, recurrente:r.recurrente, compRef:r.comp_ref, notas:r.notas }),
  },
  servicios: {
    table: 'servicios',
    toDb: r => ({ id:r.id, fecha_ing:r.fechaIng||null, id_cliente:r.idCliente, tipo:r.tipo, marca_reloj:r.marcaReloj, descripcion:r.descripcion, costo_mat:r.costoMat, precio_cobrado:r.precioCobrado, fecha_entrega:r.fechaEntrega||null, estado:r.estado }),
    toApp: r => ({ id:r.id, fechaIng:r.fecha_ing, idCliente:r.id_cliente, tipo:r.tipo, marcaReloj:r.marca_reloj, descripcion:r.descripcion, costoMat:r.costo_mat, precioCobrado:r.precio_cobrado, fechaEntrega:r.fecha_entrega, estado:r.estado }),
  },
}

export function useSupabaseData() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState(null)

  // ── Load all tables on mount ──
  useEffect(() => {
    loadAll()

    // ── Realtime subscriptions ──
    const channels = Object.keys(TABLES).map(key => {
      const { table } = TABLES[key]
      return supabase
        .channel(`realtime-${table}`)
        .on('postgres_changes', { event: '*', schema: 'public', table }, () => {
          // Reload the changed table
          loadTable(key)
        })
        .subscribe()
    })

    return () => { channels.forEach(ch => supabase.removeChannel(ch)) }
  }, [])

  const loadTable = useCallback(async (key) => {
    const { table, toApp } = TABLES[key]
    const { data: rows, error } = await supabase.from(table).select('*').order('created_at', { ascending: true })
    if (!error && rows) {
      setData(prev => prev ? { ...prev, [key]: rows.map(toApp) } : prev)
    }
  }, [])

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = {}
      for (const [key, { table, toApp }] of Object.entries(TABLES)) {
        const { data: rows, error: err } = await supabase.from(table).select('*').order('created_at', { ascending: true })
        if (err) throw err
        result[key] = (rows || []).map(toApp)
      }
      setData(result)
    } catch (err) {
      console.error('Error loading data:', err)
      setError(err.message)
    }
    setLoading(false)
  }, [])

  // ── CRUD operations ──
  const addItem = useCallback(async (key, item) => {
    setSyncing(true)
    const { table, toDb } = TABLES[key]
    const dbRow = toDb(item)
    const { error } = await supabase.from(table).insert(dbRow)
    if (error) { console.error(error); setError(error.message) }
    else { setData(prev => ({ ...prev, [key]: [...prev[key], item] })) }
    setSyncing(false)
  }, [])

  const updateItem = useCallback(async (key, item) => {
    setSyncing(true)
    const { table, toDb } = TABLES[key]
    const dbRow = toDb(item)
    const { error } = await supabase.from(table).update(dbRow).eq('id', item.id)
    if (error) { console.error(error); setError(error.message) }
    else { setData(prev => ({ ...prev, [key]: prev[key].map(i => i.id === item.id ? item : i) })) }
    setSyncing(false)
  }, [])

  const deleteItem = useCallback(async (key, id) => {
    setSyncing(true)
    const { table } = TABLES[key]
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) { console.error(error); setError(error.message) }
    else { setData(prev => ({ ...prev, [key]: prev[key].filter(i => i.id !== id) })) }
    setSyncing(false)
  }, [])

  return { data, loading, syncing, error, addItem, updateItem, deleteItem, reload: loadAll }
}
