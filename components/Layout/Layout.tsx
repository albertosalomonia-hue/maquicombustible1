'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import Sidebar from './Sidebar'
import Header from './Header'
import AlertaOrdenesPendientes from './AlertaOrdenesPendientes'

export default function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  // El Kardex tiene muchas columnas: ocupa toda la pantalla y el menú se abre con el botón.
  const pantallaCompleta = usePathname().startsWith('/kardex')

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <AlertaOrdenesPendientes />
      {/* Desktop Sidebar */}
      {!pantallaCompleta && (
        <aside className="hidden lg:flex lg:shrink-0 lg:w-64 xl:w-72">
          <Sidebar />
        </aside>
      )}

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className={`fixed inset-0 z-40 ${pantallaCompleta ? '' : 'lg:hidden'}`}>
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 h-full">
            <Sidebar onClose={() => setSidebarOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header onMenuClick={() => setSidebarOpen(true)} menuSiempre={pantallaCompleta} />
        <main className="flex-1 overflow-y-auto">
          <div className={pantallaCompleta ? 'p-3' : 'p-6 max-w-screen-2xl mx-auto'}>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
