'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../../services/api'
import Modal from '../../components/ui/Modal'

type Props = { id: number; onClose: () => void; productos: any[]; almacenes: any[]; tipos: Record<string, string> }

// Tipos que admite la columna tipo_documento del Kardex.
const TIPOS = ['SALDO_INICIAL', 'RECEPCION', 'COMPRA', 'TRANSFERENCIA_IN', 'TRANSFERENCIA_OUT',
  'AJUSTE_POS', 'AJUSTE_NEG', 'CONSUMO', 'DEVOLUCION', 'SALIDA_CONSUMO', 'SALIDA_RESERVA']

export default function KardexEditar(props: Props) {
  const { data: mov, isError } = useQuery({
    queryKey: ['kardex-movimiento', props.id],
    queryFn: () => api.get(`/kardex/${props.id}`).then(r => r.data),
    gcTime: 0,
  })
  const { data: centros } = useQuery({ queryKey: ['centros-costo'], queryFn: () => api.get('/centros-costo').then(r => r.data) })

  return (
    <Modal isOpen onClose={props.onClose} title="Editar movimiento del Kardex">
      {isError ? <p className="p-6 text-sm text-red-600">No se pudo cargar el movimiento.</p>
        : !mov || !centros ? <p className="p-6 text-sm text-slate-500">Cargando...</p>
        : <Formulario {...props} mov={mov} centros={centros.data || centros} />}
    </Modal>
  )
}

function Formulario({ id, onClose, productos, almacenes, tipos, mov, centros }: Props & { mov: any; centros: any[] }) {
  const qc = useQueryClient()
  const { register, handleSubmit, watch } = useForm({
    defaultValues: {
      fecha: String(mov.fecha).slice(0, 10), numero_documento: mov.numero_documento || '', nro_factura: mov.nro_factura || '',
      tipo_documento: mov.tipo_documento, movimiento: mov.movimiento, tipo_stock: mov.tipo_stock || 'consumo',
      producto_id: String(mov.producto_id), almacen_id: String(mov.almacen_id),
      centro_costo_id: mov.centro_costo_id ? String(mov.centro_costo_id) : '',
      cantidad: String(Number(mov.cantidad)), costo_unitario: String(Number(mov.costo_unitario)), password: '',
    },
  })
  const total = (Number(watch('cantidad')) || 0) * (Number(watch('costo_unitario')) || 0)

  const guardar = useMutation({
    mutationFn: (d: any) => api.put(`/kardex/${id}`, d),
    onSuccess: () => {
      ['kardex', 'kardex-indexado', 'kardex-cuadre', 'inventario-multi'].forEach(k => qc.invalidateQueries({ queryKey: [k] }))
      toast.success('Movimiento actualizado')
      onClose()
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || 'Error al editar el movimiento'),
  })

  // El producto o almacén del movimiento puede no estar en el catálogo (inactivo): se conserva.
  const conActual = (lista: any[], actual: number) =>
    lista.some(x => x.id === actual) ? lista : [...lista, { id: actual, descripcion: `#${actual}`, nombre: `#${actual}` }]

  return (
    <form onSubmit={handleSubmit(d => guardar.mutate(d))} className="p-6 space-y-4">
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-sm text-yellow-800">
        Se ajustan el stock y los saldos. La cantidad y el costo también se actualizan en la salida o transferencia de origen;
        las recepciones, órdenes de compra y los demás datos del documento no cambian.
        El botón <strong>Recalcular</strong> puede reemplazar el costo que escriba aquí.
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Fecha *</label>
          <input className="input" type="date" {...register('fecha', { required: true })} />
        </div>
        <div>
          <label className="label">Documento *</label>
          <input className="input" {...register('numero_documento', { required: true })} />
        </div>
        <div>
          <label className="label">Factura</label>
          <input className="input" {...register('nro_factura')} />
        </div>
        <div>
          <label className="label">Concepto *</label>
          <select className="select" {...register('tipo_documento', { required: true })}>
            {TIPOS.map(t => <option key={t} value={t}>{tipos[t] || t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Movimiento *</label>
          <select className="select" {...register('movimiento')}>
            <option value="entrada">Entrada</option>
            <option value="salida">Salida</option>
          </select>
        </div>
        <div>
          <label className="label">Tipo de stock *</label>
          <select className="select" {...register('tipo_stock')}>
            <option value="consumo">Consumo</option>
            <option value="reserva">Reserva</option>
          </select>
        </div>
        <div className="col-span-2">
          <label className="label">Producto *</label>
          <select className="select" {...register('producto_id', { required: true })}>
            {conActual(productos, mov.producto_id).map(p => <option key={p.id} value={p.id}>{p.descripcion}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Almacén *</label>
          <select className="select" {...register('almacen_id', { required: true })}>
            {conActual(almacenes, mov.almacen_id).map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Centro de costo</label>
          <select className="select" {...register('centro_costo_id')}>
            <option value="">— Ninguno —</option>
            {centros.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Cantidad *</label>
          <input className="input" type="number" step="0.0001" min="0.0001" {...register('cantidad', { required: true })} />
        </div>
        <div>
          <label className="label">Precio unitario *</label>
          <input className="input" type="number" step="0.0001" min="0" {...register('costo_unitario', { required: true })} />
        </div>
        <div>
          <label className="label">Total</label>
          <input className="input bg-slate-50" readOnly value={`S/ ${total.toFixed(2)}`} />
        </div>
        <div>
          <label className="label">Contraseña de confirmación *</label>
          <input className="input" type="password" autoComplete="new-password" {...register('password', { required: true })} />
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn-primary" disabled={guardar.isPending}>
          {guardar.isPending ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  )
}
