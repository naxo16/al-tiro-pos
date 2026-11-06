'use client';

import React, { useState, useEffect } from 'react';
import { NavigationSidebar } from '@/components/NavigationSidebar';
import {
  Coins,
  Lock,
  Unlock,
  AlertCircle,
  CheckCircle2,
  Banknote,
  CreditCard,
  History,
} from 'lucide-react';

export default function CashUpPage() {
  const [activeShift, setActiveShift] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Apertura
  const [initialAmount, setInitialAmount] = useState('50000');
  const [openNote, setOpenNote] = useState('Apertura turno mañana');

  // Cierre
  const [closedAmount, setClosedAmount] = useState('');
  const [closeNote, setCloseNote] = useState('Arqueo final de turno');

  const fetchShift = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/cashup');
      const data = await res.json();
      if (data.success) {
        setActiveShift(data.activeShift);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShift();
  }, []);

  const handleOpen = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/cashup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'OPEN',
        initialAmount: parseFloat(initialAmount) || 0,
        note: openNote,
      }),
    });

    const data = await res.json();
    if (data.success) {
      fetchShift();
    } else {
      alert(data.error || 'Error abriendo turno');
    }
  };

  const handleClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closedAmount) {
      alert('Debes ingresar el conteo físico de la gaveta');
      return;
    }

    const res = await fetch('/api/cashup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'CLOSE',
        cashUpId: activeShift.id,
        closedAmount: parseFloat(closedAmount),
        note: closeNote,
      }),
    });

    const data = await res.json();
    if (data.success) {
      alert('Turno cerrado exitosamente y arqueo registrado.');
      setClosedAmount('');
      fetchShift();
    } else {
      alert(data.error || 'Error cerrando turno');
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      <NavigationSidebar />

      <main className="flex-1 flex flex-col overflow-y-auto bg-slate-900/30 p-8">
        <div className="max-w-4xl mx-auto w-full space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <Coins className="w-6 h-6 text-amber-400" />
              Control de Turnos, Arqueos & Cierre de Caja
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Cuadratura financiera entre efectivo esperado y conteo real de gaveta
            </p>
          </div>

          {activeShift ? (
            /* Turno Actualmente Abierto */
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20">
                      <Unlock className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white">
                        Turno de Caja Activo (N° {activeShift.id})
                      </h2>
                      <div className="text-xs text-slate-400">
                        Apertura: {new Date(activeShift.openTime).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    En Operación
                  </span>
                </div>

                {/* Métricas del Turno */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <div className="text-xs text-slate-400 mb-1">Fondo Inicial en Caja</div>
                    <div className="text-xl font-mono font-bold text-slate-200">
                      ${activeShift.initialAmount.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <div className="text-xs text-slate-400 mb-1 flex items-center gap-1.5">
                      <Banknote className="w-3.5 h-3.5 text-emerald-400" /> Ventas en Efectivo
                    </div>
                    <div className="text-xl font-mono font-bold text-emerald-400">
                      ${activeShift.cashSalesTotal.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <div className="text-xs text-slate-400 mb-1 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-blue-400" /> Ventas con Tarjeta
                    </div>
                    <div className="text-xl font-mono font-bold text-blue-400">
                      ${activeShift.cardSalesTotal.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-4 flex justify-between items-center mb-6">
                  <div>
                    <div className="text-xs font-semibold text-amber-400">Efectivo Teórico Esperado</div>
                    <div className="text-[11px] text-slate-400">Fondo Inicial + Ventas en Efectivo netas</div>
                  </div>
                  <div className="text-2xl font-mono font-extrabold text-amber-300">
                    ${activeShift.expectedCashTotal.toLocaleString()}
                  </div>
                </div>

                {/* Formulario de Cierre / Arqueo */}
                <form onSubmit={handleClose} className="border-t border-slate-800 pt-6 space-y-4">
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <Lock className="w-4 h-4 text-rose-400" /> Realizar Arqueo y Cerrar Turno
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Conteo Físico Real de Efectivo ($)
                      </label>
                      <input
                        type="number"
                        required
                        placeholder="Contar monedas y billetes..."
                        value={closedAmount}
                        onChange={(e) => setClosedAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Nota de Cierre</label>
                      <input
                        type="text"
                        value={closeNote}
                        onChange={(e) => setCloseNote(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-rose-950/40"
                  >
                    Cerrar Turno & Registrar Cuadratura
                  </button>
                </form>
              </div>
            </div>
          ) : (
            /* No hay turno abierto -> Apertura */
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center max-w-lg mx-auto shadow-2xl">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto mb-4 border border-amber-500/20">
                <Coins className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-white mb-2">No hay Turno de Caja Abierto</h2>
              <p className="text-xs text-slate-400 mb-6">
                Para comenzar a vender en el POS, debes declarar el monto inicial en efectivo de tu gaveta.
              </p>
              <form onSubmit={handleOpen} className="space-y-4 text-left">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Monto Inicial en Efectivo ($)</label>
                  <input
                    type="number"
                    required
                    value={initialAmount}
                    onChange={(e) => setInitialAmount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nota / Observación</label>
                  <input
                    type="text"
                    value={openNote}
                    onChange={(e) => setOpenNote(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm rounded-xl transition-all shadow-md shadow-amber-950/30"
                >
                  Abrir Turno de Caja
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
