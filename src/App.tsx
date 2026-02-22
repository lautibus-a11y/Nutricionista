import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { NutritionistDashboard, PatientDashboard } from './components/Dashboards';
import { ProgramsManager } from './components/ProgramsManager';
import { PatientsManager } from './components/PatientsManager';
import { PlansManager } from './components/PlansManager';
import { AgendaManager } from './components/AgendaManager';
import { PatientPlan, PatientEvolution, PatientAppointments, PatientStore } from './components/PatientPages';
import { useAuthStore } from './store';
import {
  LogIn,
  UserPlus,
  Apple,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { motion } from 'motion/react';

import { supabase } from './lib/supabase/supabaseClient';

const Landing = () => {
  const { setUser } = useAuthStore();
  const [loading, setLoading] = React.useState(false);

  const handleLogin = async (role: 'nutritionist' | 'patient') => {
    try {
      setLoading(true);

      let query = supabase
        .from('profiles')
        .select('*')
        .eq('role', role);

      if (role === 'patient') {
        query = query.eq('name', 'Juan Pérez');
      } else {
        query = query.eq('name', 'Dra. Maria Luz');
      }

      const { data, error } = await query.limit(1).maybeSingle();

      if (data) {
        setUser(data, role);
      } else {
        const { data: fallback } = await supabase.from('profiles').select('*').eq('role', role).limit(1).maybeSingle();
        if (fallback) setUser(fallback, role);
        else throw new Error('No user found');
      }
    } catch (err) {
      console.error('Error logging in:', err);
      alert('Error al iniciar sesión. Verifica la conexión a DB.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-white p-10 rounded-3xl shadow-xl border border-slate-100 text-center"
      >
        <div className="w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center text-white font-bold text-3xl mx-auto mb-6 shadow-lg shadow-emerald-200">
          N
        </div>
        <h1 className="text-3xl font-bold text-slate-800 mb-2">NutriSaaS</h1>
        <p className="text-slate-500 mb-10">Tu consultorio digital profesional</p>

        <div className="space-y-4">
          <button
            disabled={loading}
            onClick={() => handleLogin('nutritionist')}
            className="w-full flex items-center justify-between px-6 py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all group disabled:opacity-50"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck size={20} />
              <span>Soy Nutricionista</span>
            </div>
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            disabled={loading}
            onClick={() => handleLogin('patient')}
            className="w-full flex items-center justify-between px-6 py-4 bg-white text-slate-700 border-2 border-slate-100 rounded-2xl font-bold hover:bg-slate-50 transition-all group disabled:opacity-50"
          >
            <div className="flex items-center gap-3">
              <Apple size={20} className="text-emerald-500" />
              <span>Soy Paciente</span>
            </div>
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100">
          <p className="text-sm text-slate-400">
            ¿No tienes cuenta? <span className="text-emerald-600 font-bold cursor-pointer hover:underline">Regístrate</span>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <main className="lg:ml-64 p-4 lg:p-8 min-h-screen">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

const PlaceholderPage = ({ title }: { title: string }) => (
  <Layout>
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mb-6">
        <ShieldCheck size={40} />
      </div>
      <h1 className="text-2xl font-bold text-slate-800 mb-2">{title}</h1>
      <p className="text-slate-500 max-w-md">Esta sección está siendo implementada para ofrecerte la mejor experiencia profesional.</p>
    </div>
  </Layout>
);

export default function App() {
  const { user, role } = useAuthStore();

  if (!user) {
    return (
      <Router>
        <Routes>
          <Route path="*" element={<Landing />} />
        </Routes>
      </Router>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/dashboard" element={
          <Layout>
            {role === 'nutritionist' ? <NutritionistDashboard /> : <PatientDashboard />}
          </Layout>
        } />

        {/* Rutas Nutricionista */}
        <Route path="/pacientes" element={
          <Layout>
            <PatientsManager />
          </Layout>
        } />
        <Route path="/planes" element={
          <Layout>
            <PlansManager />
          </Layout>
        } />
        <Route path="/agenda" element={
          <Layout>
            <AgendaManager />
          </Layout>
        } />
        <Route path="/programas" element={
          <Layout>
            <ProgramsManager />
          </Layout>
        } />

        {/* Rutas Paciente */}
        <Route path="/mi-plan" element={<Layout><PatientPlan /></Layout>} />
        <Route path="/evolucion" element={<Layout><PatientEvolution /></Layout>} />
        <Route path="/mis-turnos" element={<Layout><PatientAppointments /></Layout>} />
        <Route path="/tienda" element={<Layout><PatientStore /></Layout>} />

        <Route path="/settings" element={<PlaceholderPage title="Configuración" />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}
