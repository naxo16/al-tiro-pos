'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShoppingCart,
  Package,
  Users,
  Coins,
  BarChart3,
  LogOut,
  Flame,
  Store,
} from 'lucide-react';

interface SidebarProps {
  currentCashier?: string;
  onLogout?: () => void;
}

export function NavigationSidebar({ currentCashier = 'Admin', onLogout }: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    { href: '/', label: 'Punto de Venta', icon: ShoppingCart, badge: 'Caja' },
    { href: '/items', label: 'Inventario & Artículos', icon: Package },
    { href: '/customers', label: 'Clientes & Frecuentes', icon: Users },
    { href: '/cashup', label: 'Arqueo & Cierres', icon: Coins },
    { href: '/reports', label: 'Reportes & Cuadratura', icon: BarChart3 },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0 select-none">
      <div>
        {/* Branding Al Tiro POS */}
        <div className="h-16 flex items-center px-5 gap-3 border-b border-slate-800 bg-slate-950/60">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-rose-950/40">
            <Flame className="w-6 h-6 fill-white" />
          </div>
          <div>
            <div className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
              Al Tiro <span className="text-amber-400 font-black">POS</span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Store className="w-3 h-3 text-slate-500" />
              <span>Negocio Local</span>
            </div>
          </div>
        </div>

        {/* Menú de Navegación */}
        <nav className="p-3 space-y-1.5">
          <div className="px-3 py-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Módulos del Sistema
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-3 rounded-xl font-medium text-sm transition-all ${
                  isActive
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-400/20 text-amber-300">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Info Cajero & Cerrar Sesión */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-amber-400">
              {currentCashier.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-200">{currentCashier}</div>
              <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Turno Activo
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              if (onLogout) onLogout();
              else window.location.href = '/login';
            }}
            title="Cerrar Turno / Salir"
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
