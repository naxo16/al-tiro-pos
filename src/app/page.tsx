'use client';

import React, { useState, useEffect, useRef } from 'react';
import { NavigationSidebar } from '@/components/NavigationSidebar';
import {
  CartService,
  CartItem,
  PaymentEntry,
} from '@/core/domain/CartService';
import {
  Barcode,
  Search,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  RotateCcw,
  PauseCircle,
  PlayCircle,
  CheckCircle2,
  User,
  AlertCircle,
  Calculator,
  X,
} from 'lucide-react';

export default function PosPage() {
  const [catalog, setCatalog] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [customer, setCustomer] = useState('Consumidor Final');
  const [suspendedCarts, setSuspendedCarts] = useState<CartItem[][]>([]);
  const [amountToPay, setAmountToPay] = useState<string>('');
  const [saleFinished, setSaleFinished] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [activeShift, setActiveShift] = useState<any>(null);
  const [isCashModalOpen, setIsCashModalOpen] = useState(false);
  const [modalCashAmount, setModalCashAmount] = useState<string>('');

  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const paymentInputRef = useRef<HTMLInputElement>(null);
  const modalCashInputRef = useRef<HTMLInputElement>(null);

  // Cargar catálogo de base de datos y turno activo
  useEffect(() => {
    const initData = async () => {
      try {
        const [itemsRes, cashupRes] = await Promise.all([
          fetch('/api/items'),
          fetch('/api/cashup'),
        ]);
        const itemsData = await itemsRes.json();
        const cashupData = await cashupRes.json();

        if (itemsData.success) setCatalog(itemsData.items);
        if (cashupData.success) setActiveShift(cashupData.activeShift);
      } catch (e) {
        console.error('Error cargando datos iniciales', e);
      }
    };

    initData();
    barcodeInputRef.current?.focus();
  }, []);

  const totals = CartService.calculate(cart, payments, false);

  // Atajos de teclado nativos de OSPOS
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isCashModalOpen) {
          handleCloseCashModal();
        } else {
          handleClearCart();
        }
      } else if (e.altKey && e.key === '1') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      } else if (e.altKey && e.key === '3') {
        e.preventDefault();
        handleSuspendCart();
      } else if (e.altKey && e.key === '4') {
        e.preventDefault();
        handleResumeCart();
      } else if (e.altKey && e.key === '5') {
        e.preventDefault();
        paymentInputRef.current?.focus();
      } else if (e.altKey && e.key === '6') {
        e.preventDefault();
        handleOpenCashModal();
      } else if (e.altKey && e.key === '7' || (e.ctrlKey && e.key === 'Enter')) {
        e.preventDefault();
        handleFinishSale();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, payments, totals.remainingDue, isCashModalOpen]);

  const handleAddItem = (codeOrName: string) => {
    if (!codeOrName.trim()) return;
    const clean = codeOrName.trim().toLowerCase();
    const found = catalog.find(
      (p) => p.itemNumber?.toLowerCase() === clean || p.name.toLowerCase().includes(clean)
    );

    if (found) {
      setCart((prev) => {
        const existing = prev.find((item) => item.id === found.id);
        if (existing) {
          return prev.map((item) =>
            item.id === found.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        }
        return [
          ...prev,
          {
            id: found.id,
            itemNumber: found.itemNumber,
            name: found.name,
            unitPrice: found.unitPrice,
            costPrice: found.costPrice,
            quantity: 1,
            discountPercent: 0,
            taxRatePercent: 19,
          },
        ];
      });
      setBarcodeInput('');
    } else {
      alert(`Artículo "${codeOrName}" no encontrado en catálogo.`);
    }
  };

  const handleUpdateQty = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveItem = (id: number) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearCart = () => {
    if (cart.length > 0 && confirm('¿Deseas cancelar la venta actual?')) {
      setCart([]);
      setPayments([]);
      setAmountToPay('');
      setSaleFinished(false);
      barcodeInputRef.current?.focus();
    }
  };

  const handleSuspendCart = () => {
    if (cart.length === 0) return;
    setSuspendedCarts((prev) => [...prev, cart]);
    setCart([]);
    setPayments([]);
    setAmountToPay('');
    barcodeInputRef.current?.focus();
  };

  const handleResumeCart = () => {
    if (suspendedCarts.length === 0) return;
    const last = suspendedCarts[suspendedCarts.length - 1];
    setSuspendedCarts((prev) => prev.slice(0, -1));
    setCart(last);
    barcodeInputRef.current?.focus();
  };

  const handleOpenCashModal = () => {
    if (totals.remainingDue <= 0) return;
    setModalCashAmount(amountToPay || totals.remainingDue.toString());
    setIsCashModalOpen(true);
    setTimeout(() => {
      modalCashInputRef.current?.focus();
      modalCashInputRef.current?.select();
    }, 50);
  };

  const handleCloseCashModal = () => {
    setIsCashModalOpen(false);
    barcodeInputRef.current?.focus();
  };

  const handleAddPayment = (type: PaymentEntry['type'], customAmount?: number) => {
    const rawAmount = customAmount !== undefined ? customAmount : parseFloat(amountToPay);
    const amount = !isNaN(rawAmount) && rawAmount > 0 ? rawAmount : totals.remainingDue;
    if (amount <= 0) return;

    setPayments((prev) => [...prev, { type, amount }]);
    setAmountToPay('');
    setIsCashModalOpen(false);
    barcodeInputRef.current?.focus();
  };

  // Checkout Atómico con Persistencia en BD y Kardex
  const handleFinishSale = async () => {
    if (cart.length === 0) return;
    if (totals.remainingDue > 0) {
      alert(`Aún falta por abonar $${totals.remainingDue.toLocaleString()}`);
      paymentInputRef.current?.focus();
      return;
    }

    setProcessing(true);
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart,
          payments,
          customerId: 2,
          employeeId: 1,
          locationId: 1,
          cashUpId: activeShift?.id || 1,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSaleFinished(true);
      } else {
        alert(data.error || 'Error al procesar venta');
      }
    } catch (err: any) {
      alert('Error en conexión con el servidor POS');
    } finally {
      setProcessing(false);
    }
  };

  const handleNewSale = () => {
    setCart([]);
    setPayments([]);
    setAmountToPay('');
    setSaleFinished(false);
    barcodeInputRef.current?.focus();
  };

  return (
    <div className="flex h-screen bg-slate-950 font-sans text-slate-100 overflow-hidden">
      {/* 1. Sidebar de Módulos OSPOS */}
      <NavigationSidebar />

      {/* 2. Pantalla de Venta */}
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-900/20">
        {/* Header con Atajos */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between px-6 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-white">Terminal Caja 01</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs text-slate-400">
                Turno #{activeShift?.id ?? 1} (Abierto)
              </span>
            </div>
            <div className="text-[11px] text-slate-500">
              Escanea productos para agregar al carro
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400">
            <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-300">ALT+1</kbd> Lector
            <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-300">ALT+3</kbd> Suspender ({suspendedCarts.length})
            <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-300">ALT+5</kbd> Cobrar
            <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-300">ALT+6</kbd> Vuelto
            <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-300">ESC</kbd> Cancelar
          </div>

          <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 text-xs">
            <User className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-200">Cajero: Admin</span>
          </div>
        </header>

        {/* Cuerpo Principal del POS */}
        <div className="flex flex-1 overflow-hidden">
          {/* Panel Izquierdo: Lista de Productos y Carrito */}
          <section className="flex-[3] flex flex-col border-r border-slate-800 bg-slate-900/30">
            {/* Barra de Búsqueda y Escaneo */}
            <div className="p-3 border-b border-slate-800 bg-slate-900/60 flex gap-2">
              <div className="relative flex-1">
                <Barcode className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-amber-400" />
                <input
                  ref={barcodeInputRef}
                  type="text"
                  placeholder="Escanear código de barras o escribir nombre [ALT+1]..."
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAddItem(barcodeInput);
                    }
                  }}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-lg pl-11 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <button
                onClick={() => handleAddItem(barcodeInput)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-bold text-sm transition-colors"
              >
                Agregar
              </button>
            </div>

            {/* Tabla de Productos en el Carrito */}
            <div className="flex-1 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2">
                  <Barcode className="w-12 h-12 stroke-[1.2] text-slate-600" />
                  <p className="text-sm">El carrito está vacío. Escanea un código o escribe su nombre.</p>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase sticky top-0 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Producto</th>
                      <th className="py-2.5 px-3 font-medium text-right">Precio</th>
                      <th className="py-2.5 px-3 font-medium text-center">Cant.</th>
                      <th className="py-2.5 px-3 font-medium text-right">Desc.</th>
                      <th className="py-2.5 px-4 font-medium text-right">Total</th>
                      <th className="py-2.5 px-2 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {totals.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-200">{item.name}</div>
                          <div className="text-xs text-slate-500 font-mono">{item.itemNumber}</div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-300">
                          ${item.unitPrice.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="inline-flex items-center gap-1.5 bg-slate-800 rounded-lg p-1 border border-slate-700">
                            <button
                              onClick={() => handleUpdateQty(item.id, -1)}
                              className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center font-bold text-slate-100">{item.quantity}</span>
                            <button
                              onClick={() => handleUpdateQty(item.id, 1)}
                              className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right text-amber-400 font-mono text-xs">
                          {item.discountPercent > 0 ? `-${item.discountPercent}%` : '-'}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-100 font-mono">
                          ${item.lineTotal.toLocaleString()}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <button
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-1.5 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Barra Inferior de Acciones Rápidas */}
            <div className="p-3 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between">
              <button
                onClick={handleClearCart}
                disabled={cart.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/10 disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Cancelar [ESC]
              </button>
              <div className="flex gap-2">
                <button
                  onClick={handleSuspendCart}
                  disabled={cart.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40"
                >
                  <PauseCircle className="w-3.5 h-3.5" /> Suspender [ALT+3]
                </button>
                <button
                  onClick={handleResumeCart}
                  disabled={suspendedCarts.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40"
                >
                  <PlayCircle className="w-3.5 h-3.5" /> Recuperar ({suspendedCarts.length}) [ALT+4]
                </button>
              </div>
            </div>
          </section>

          {/* Panel Derecho: Totales y Cobro */}
          <section className="flex-[2] flex flex-col bg-slate-950 p-4 justify-between">
            <div>
              {/* Selector de Cliente */}
              <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-slate-800 rounded-lg text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Cliente</div>
                    <div className="text-sm font-semibold text-slate-200">{customer}</div>
                  </div>
                </div>
                <a href="/customers" className="text-xs text-amber-400 hover:underline">Ver Directorio</a>
              </div>

              {/* Cuadro Resumen de Totales */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-4 space-y-2.5">
                <div className="flex justify-between text-sm text-slate-400">
                  <span>Subtotal ({cart.reduce((acc, i) => acc + i.quantity, 0)} artículos)</span>
                  <span className="font-mono text-slate-300">${totals.subtotal.toLocaleString()}</span>
                </div>
                {totals.totalDiscount > 0 && (
                  <div className="flex justify-between text-sm text-amber-400">
                    <span>Descuentos</span>
                    <span className="font-mono">-${totals.totalDiscount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-slate-400">
                  <span>IVA (19%)</span>
                  <span className="font-mono text-slate-300">${totals.totalTax.toLocaleString()}</span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between items-baseline">
                  <span className="text-base font-bold text-slate-100">Total a Pagar</span>
                  <span className="text-3xl font-extrabold text-amber-400 font-mono tracking-tight">
                    ${totals.total.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Pagos Abonados */}
              {payments.length > 0 && (
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3 mb-4 space-y-2">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pagos Registrados</div>
                  {payments.map((p, idx) => (
                    <div key={idx} className="flex justify-between text-xs text-slate-300">
                      <span className="flex items-center gap-1.5">
                        {p.type === 'CASH' ? <Banknote className="w-3.5 h-3.5 text-emerald-400" /> : <CreditCard className="w-3.5 h-3.5 text-blue-400" />}
                        {p.type === 'CASH' ? 'Efectivo' : 'Tarjeta'}
                      </span>
                      <span className="font-mono font-bold">${p.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Saldo Restante y Vuelto */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                  <div className="text-xs text-slate-400">Saldo Restante</div>
                  <div className="text-lg font-bold text-rose-400 font-mono">
                    ${totals.remainingDue.toLocaleString()}
                  </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                  <div className="text-xs text-slate-400">Vuelto (Cambio)</div>
                  <div className="text-lg font-bold text-amber-300 font-mono">
                    ${totals.changeDue.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Entrada para Monto a Pagar & Billetes Rápidos */}
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Paga con / Efectivo Recibido [ALT+5]
                  </label>
                  <button
                    type="button"
                    onClick={handleOpenCashModal}
                    disabled={totals.remainingDue === 0}
                    className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold disabled:opacity-40 transition-colors"
                  >
                    <Calculator className="w-3.5 h-3.5" /> Asistente de Vuelto
                  </button>
                </div>
                <input
                  ref={paymentInputRef}
                  type="number"
                  placeholder={`Monto restante: $${totals.remainingDue}`}
                  value={amountToPay}
                  onChange={(e) => setAmountToPay(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-base font-mono text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />

                {/* Vuelto Proyectado en Vivo */}
                {(() => {
                  const entered = parseFloat(amountToPay);
                  if (isNaN(entered) || entered <= 0 || totals.remainingDue === 0) return null;
                  const diff = entered - totals.remainingDue;
                  if (diff >= 0) {
                    return (
                      <div className="mt-1.5 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs animate-in fade-in">
                        <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                          <Banknote className="w-3.5 h-3.5" /> Vuelto Proyectado:
                        </span>
                        <span className="font-mono font-bold text-emerald-300 text-sm">
                          ${diff.toLocaleString()}
                        </span>
                      </div>
                    );
                  } else {
                    return (
                      <div className="mt-1.5 p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-xs">
                        <span className="text-rose-400 font-semibold">Monto menor al total (Faltan):</span>
                        <span className="font-mono font-bold text-rose-300 text-sm">
                          ${Math.abs(diff).toLocaleString()}
                        </span>
                      </div>
                    );
                  }
                })()}

                {/* Billetes Rápidos Chile */}
                <div className="mt-2">
                  <div className="text-[11px] text-slate-400 font-medium mb-1">Billetes rápidos (Chile 🇨🇱):</div>
                  <div className="grid grid-cols-6 gap-1">
                    <button
                      type="button"
                      onClick={() => setAmountToPay(totals.remainingDue.toString())}
                      disabled={totals.remainingDue === 0}
                      className="px-1 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 border border-slate-700 rounded-lg text-[11px] font-bold text-slate-300 transition-colors disabled:opacity-40 text-center"
                    >
                      Exacto
                    </button>
                    {[1000, 2000, 5000, 10000, 20000].map((bill) => (
                      <button
                        key={bill}
                        type="button"
                        onClick={() => setAmountToPay(bill.toString())}
                        disabled={totals.remainingDue === 0}
                        className="px-1 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 border border-slate-700 rounded-lg text-[11px] font-mono font-bold text-slate-300 transition-colors disabled:opacity-40 text-center"
                      >
                        ${bill >= 1000 ? `${bill / 1000}k` : bill}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Métodos de Pago Rápido */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <button
                  onClick={() => handleAddPayment('CASH')}
                  disabled={totals.remainingDue === 0}
                  className="flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl font-medium text-sm text-slate-200 transition-colors disabled:opacity-40"
                >
                  <Banknote className="w-4 h-4 text-emerald-400" />
                  Efectivo
                </button>
                <button
                  onClick={() => handleAddPayment('DEBIT_CARD')}
                  disabled={totals.remainingDue === 0}
                  className="flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl font-medium text-sm text-slate-200 transition-colors disabled:opacity-40"
                >
                  <CreditCard className="w-4 h-4 text-blue-400" />
                  Tarjeta Débito
                </button>
              </div>
            </div>

            {/* Botón Finalizar Venta */}
            <div>
              {saleFinished ? (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 text-center space-y-3">
                  <div className="flex items-center justify-center gap-2 text-emerald-400 font-bold text-lg">
                    <CheckCircle2 className="w-6 h-6" /> ¡Venta Completada con Éxito!
                  </div>
                  <div className="text-xs text-slate-300">
                    Vuelto entregado: <span className="font-mono font-bold text-amber-300">${totals.changeDue.toLocaleString()}</span>
                  </div>
                  <button
                    onClick={handleNewSale}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-base transition-colors shadow-lg shadow-emerald-900/30"
                  >
                    Nueva Venta [Enter]
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleFinishSale}
                  disabled={cart.length === 0 || totals.remainingDue > 0 || processing}
                  className="w-full py-4 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-600 disabled:border-slate-800 text-slate-950 border border-amber-400/30 rounded-2xl font-extrabold text-lg transition-all shadow-lg shadow-amber-950/40 flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {processing ? 'Procesando Kardex...' : 'Completar Venta [ALT+7]'}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
      {/* Modal / Diálogo Rápido de Pago en Efectivo y Calculadora de Vuelto */}
      {isCashModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Calculadora de Vuelto</h3>
                  <p className="text-xs text-slate-400">Pago en Efectivo</p>
                </div>
              </div>
              <button
                onClick={handleCloseCashModal}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Total a Pagar */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-baseline justify-between">
              <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Total a Cobrar</span>
              <span className="text-2xl font-mono font-extrabold text-amber-400">
                ${totals.remainingDue.toLocaleString()}
              </span>
            </div>

            {/* Input con cuánto cancela */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                ¿Con cuánto cancela el cliente?
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-lg font-bold">$</span>
                <input
                  ref={modalCashInputRef}
                  type="number"
                  value={modalCashAmount}
                  onChange={(e) => setModalCashAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const val = parseFloat(modalCashAmount);
                      if (!isNaN(val) && val >= totals.remainingDue) {
                        handleAddPayment('CASH', val);
                      }
                    } else if (e.key === 'Escape') {
                      handleCloseCashModal();
                    }
                  }}
                  placeholder="0"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-4 py-3 text-2xl font-mono font-bold text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Botones de billetes rápidos en el modal */}
            <div>
              <div className="text-xs text-slate-400 mb-1.5 font-medium">Billetes rápidos (Chile 🇨🇱):</div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setModalCashAmount(totals.remainingDue.toString())}
                  className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-bold text-slate-200 transition-colors"
                >
                  Monto Exacto
                </button>
                {[1000, 2000, 5000, 10000, 20000].map((bill) => (
                  <button
                    key={bill}
                    type="button"
                    onClick={() => setModalCashAmount(bill.toString())}
                    className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-200 transition-colors"
                  >
                    ${bill.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Visualización de Vuelto */}
            {(() => {
              const entered = parseFloat(modalCashAmount);
              const isEntered = !isNaN(entered) && entered > 0;
              const change = isEntered ? entered - totals.remainingDue : 0;
              if (isEntered && change >= 0) {
                return (
                  <div className="bg-emerald-500/10 border border-emerald-500/40 rounded-xl p-4 text-center">
                    <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">
                      Vuelto a Entregar
                    </div>
                    <div className="text-3xl font-extrabold font-mono text-emerald-300">
                      ${change.toLocaleString()}
                    </div>
                  </div>
                );
              } else if (isEntered && change < 0) {
                return (
                  <div className="bg-rose-500/10 border border-rose-500/40 rounded-xl p-4 text-center">
                    <div className="text-xs font-semibold text-rose-400 uppercase tracking-wider mb-1">
                      Monto Insuficiente (Faltan)
                    </div>
                    <div className="text-2xl font-bold font-mono text-rose-300">
                      ${Math.abs(change).toLocaleString()}
                    </div>
                  </div>
                );
              }
              return null;
            })()}

            {/* Botones de acción del modal */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleCloseCashModal}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-xl text-sm font-semibold transition-colors"
              >
                Cancelar [ESC]
              </button>
              <button
                type="button"
                onClick={() => {
                  const val = parseFloat(modalCashAmount);
                  if (!isNaN(val) && val > 0) {
                    handleAddPayment('CASH', val);
                  }
                }}
                disabled={!parseFloat(modalCashAmount) || parseFloat(modalCashAmount) < totals.remainingDue}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl text-sm font-bold transition-colors shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Confirmar Pago
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
