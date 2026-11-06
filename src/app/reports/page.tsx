'use client';

import React, { useState, useEffect } from 'react';
import { NavigationSidebar } from '@/components/NavigationSidebar';
import {
  BarChart3,
  TrendingUp,
  Receipt,
  Banknote,
  CreditCard,
  AlertTriangle,
  Calendar,
} from 'lucide-react';

export default function ReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/reports');
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex h-screen bg-slate-950 text-slate-100 items-center justify-center font-sans">
        <NavigationSidebar />
        <div className="text-sm text-slate-400">Cargando métricas y reportes...</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      <NavigationSidebar />

      <main className="flex-1 flex flex-col overflow-y-auto bg-slate-900/30 p-8">
        <div className="max-w-5xl mx-auto w-full space-y-6">
          <div>
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-amber-400" />
              Reportes de Ventas & Cuadratura General
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Información consolidada de facturación, desglose tributario y alertas de stock
            </p>
          </div>

          {/* Tarjetas KPI */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-slate-400" /> Transacciones Totales
              </div>
              <div className="text-2xl font-bold font-mono text-white">
                {data.summary.totalSalesCount}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" /> Ingresos Totales
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                ${data.summary.totalRevenue.toLocaleString()}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center gap-1.5">
                <Banknote className="w-4 h-4 text-amber-400" /> Recaudado en Efectivo
              </div>
              <div className="text-2xl font-bold font-mono text-amber-300">
                ${data.summary.totalCash.toLocaleString()}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-blue-400" /> Recaudado con Tarjeta
              </div>
              <div className="text-2xl font-bold font-mono text-blue-400">
                ${data.summary.totalCard.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Dos Columnas: Ventas Recientes vs Stock Crítico */}
          <div className="grid grid-cols-3 gap-6">
            {/* Ventas Recientes */}
            <div className="col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-400" /> Últimas Ventas Procesadas
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-400 border-b border-slate-800 pb-2">
                    <tr>
                      <th className="py-2">Factura</th>
                      <th className="py-2">Cliente</th>
                      <th className="py-2 text-right">Items</th>
                      <th className="py-2 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {data.recentSales.map((s: any) => {
                      const totalSale = s.payments?.reduce(
                        (acc: number, p: any) => acc + (p.paymentAmount - p.cashRefund),
                        0
                      );

                      return (
                        <tr key={s.id} className="hover:bg-slate-800/40">
                          <td className="py-2.5 text-amber-400 font-bold">{s.invoiceNumber}</td>
                          <td className="py-2.5 text-slate-300 font-sans">
                            {s.customer ? `${s.customer.person.firstName} ${s.customer.person.lastName}` : 'Particular'}
                          </td>
                          <td className="py-2.5 text-right text-slate-400">{s.items?.length ?? 0}</td>
                          <td className="py-2.5 text-right font-bold text-emerald-400">
                            ${totalSale.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Productos con Stock Crítico */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" /> Alerta de Stock Bajo
              </h2>
              <div className="space-y-3">
                {data.criticalStock.length === 0 ? (
                  <p className="text-xs text-slate-500">No hay productos bajo el nivel mínimo.</p>
                ) : (
                  data.criticalStock.map((item: any) => {
                    const currentStock = item.quantities?.reduce(
                      (acc: number, q: any) => acc + q.quantity,
                      0
                    );

                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-200">{item.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">{item.itemNumber}</div>
                        </div>
                        <span className="font-mono font-bold px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          {currentStock} un.
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
