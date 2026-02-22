import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  Apple, 
  TrendingUp, 
  ShoppingBag, 
  Settings, 
  LogOut,
  Menu,
  X,
  User
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useAuthStore } from '../store';

interface SidebarItemProps {
  icon: React.ElementType;
  label: string;
  href: string;
  active?: boolean;
}

const SidebarItem = ({ icon: Icon, label, href, active }: SidebarItemProps) => (
  <Link
    to={href}
    className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
      active 
        ? "bg-emerald-500 text-white shadow-lg shadow-emerald-200" 
        : "text-slate-500 hover:bg-slate-100 hover:text-emerald-600"
    )}
  >
    <Icon size={20} className={cn("transition-transform group-hover:scale-110", active ? "text-white" : "text-slate-400")} />
    <span className="font-medium">{label}</span>
  </Link>
);

export const Sidebar = () => {
  const location = useLocation();
  const { role, logout } = useAuthStore();
  const [isOpen, setIsOpen] = React.useState(false);

  const nutritionistItems = [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard' },
    { icon: Users, label: 'Pacientes', href: '/pacientes' },
    { icon: Apple, label: 'Planes', href: '/planes' },
    { icon: Calendar, label: 'Agenda', href: '/agenda' },
    { icon: ShoppingBag, label: 'Programas', href: '/programas' },
    { icon: Settings, label: 'Configuración', href: '/settings' },
  ];

  const patientItems = [
    { icon: LayoutDashboard, label: 'Mi Progreso', href: '/dashboard' },
    { icon: Apple, label: 'Mi Plan', href: '/mi-plan' },
    { icon: TrendingUp, label: 'Evolución', href: '/evolucion' },
    { icon: Calendar, label: 'Mis Turnos', href: '/mis-turnos' },
    { icon: ShoppingBag, label: 'Tienda', href: '/tienda' },
  ];

  const items = role === 'nutritionist' ? nutritionistItems : patientItems;

  return (
    <>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-md"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-100 transition-transform duration-300 transform lg:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center gap-2 mb-10 px-2">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white font-bold text-xl">
              N
            </div>
            <span className="text-xl font-bold text-slate-800 tracking-tight">NutriSaaS</span>
          </div>

          <nav className="flex-1 space-y-2">
            {items.map((item) => (
              <SidebarItem 
                key={item.href} 
                {...item} 
                active={location.pathname === item.href} 
              />
            ))}
          </nav>

          <div className="pt-6 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-3 px-4 py-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <User size={20} />
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-sm font-semibold text-slate-800 truncate">Dra. Maria Luz</span>
                <span className="text-xs text-slate-400 truncate">{role === 'nutritionist' ? 'Nutricionista' : 'Paciente'}</span>
              </div>
            </div>
            <button 
              onClick={logout}
              className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <LogOut size={20} />
              <span className="font-medium">Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </aside>

      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};
