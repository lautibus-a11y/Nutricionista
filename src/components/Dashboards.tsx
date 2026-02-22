import React, { useEffect, useState } from 'react';
import {
  Users, Calendar, TrendingUp, ArrowUpRight, ArrowDownRight,
  Clock, CheckCircle2, Apple
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase/supabaseClient';
import { useAuthStore } from '../store';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const StatCard = ({ title, value, icon: Icon, trend, trendValue }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow"
  >
    <div className="flex justify-between items-start mb-4">
      <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
        <Icon size={24} />
      </div>
      {trend && (
        <div className={cn(
          "flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full",
          trend === 'up' ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
        )}>
          {trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {trendValue}
        </div>
      )}
    </div>
    <h3 className="text-slate-500 text-sm font-medium mb-1">{title}</h3>
    <p className="text-2xl font-bold text-slate-800">{value}</p>
  </motion.div>
);

export const NutritionistDashboard = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({ activePatients: 0, todayAppts: 0, programs: 0 });
  const [appointments, setAppointments] = useState<any[]>([]);
  const [weeklyData, setWeeklyData] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      // Patients count
      const { count: patientCount } = await supabase
        .from('patients')
        .select('*', { count: 'exact', head: true })
        .eq('nutritionist_id', user.id);

      // Programs sold (mocking as programs table count) 
      const { count: programCount } = await supabase
        .from('programs')
        .select('*', { count: 'exact', head: true });

      // Today's appointments
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const { data: todayApptsData, count: todayApptsCount } = await supabase
        .from('appointments')
        .select('*, profiles:patient_id(name)', { count: 'exact' })
        .eq('nutritionist_id', user.id)
        .gte('start_time', today.toISOString())
        .lt('start_time', tomorrow.toISOString())
        .order('start_time', { ascending: true });

      setStats({
        activePatients: patientCount || 0,
        todayAppts: todayApptsCount || 0,
        programs: programCount || 0
      });

      setAppointments(todayApptsData || []);

      // Mock weekly for visual
      setWeeklyData([
        { name: 'Lun', pacientes: 4 },
        { name: 'Mar', pacientes: 7 },
        { name: 'Mie', pacientes: 5 },
        { name: 'Jue', pacientes: 8 },
        { name: 'Vie', pacientes: 6 },
        { name: 'Sab', pacientes: 2 },
      ]);
    };
    fetchData();
  }, [user]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-800">Panel de Control</h1>
        <p className="text-slate-500">Bienvenida de nuevo, {user?.name}.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Pacientes Activos" value={stats.activePatients} icon={Users} trend="up" trendValue="+12%" />
        <StatCard title="Turnos Hoy" value={stats.todayAppts} icon={Calendar} trend="down" trendValue="-5%" />
        <StatCard title="Programas Creados" value={stats.programs} icon={TrendingUp} trend="up" trendValue="+24%" />
        <StatCard title="Tasa de Éxito" value="92%" icon={CheckCircle2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Actividad Semanal</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="pacientes" fill="#10b981" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Próximos Turnos (Hoy)</h3>
          <div className="space-y-4">
            {appointments.length === 0 ? (
              <p className="text-slate-500 text-center py-4">No hay turnos para hoy.</p>
            ) : appointments.map((turno, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold">
                    {turno.profiles?.name?.[0] || '?'}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{turno.profiles?.name || 'Turno Libre'}</p>
                    <p className="text-xs text-slate-500 line-clamp-1">{turno.notes || 'Sin notas'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-sm font-medium text-slate-700">
                    <Clock size={14} className="text-emerald-500" />
                    {format(new Date(turno.start_time), 'HH:mm')}
                  </div>
                  <span className={cn(
                    "text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full",
                    turno.status === 'booked' ? "bg-emerald-100 text-emerald-700" :
                      turno.status === 'available' ? "bg-blue-100 text-blue-700" : "bg-red-100 text-red-700"
                  )}>
                    {turno.status === 'booked' ? 'Reservado' : turno.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const PatientDashboard = () => {
  const { user } = useAuthStore();
  const [evolution, setEvolution] = useState<any[]>([]);
  const [nextAppt, setNextAppt] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      // Evolucion
      const { data: evoData } = await supabase
        .from('evolution')
        .select('*')
        .eq('patient_id', user.id)
        .order('date', { ascending: true });

      if (evoData) {
        setEvolution(evoData.map(e => ({
          month: format(new Date(e.date), 'MMM', { locale: es }),
          peso: parseFloat(e.weight)
        })));
      }

      // Next Appt
      const { data: apptData } = await supabase
        .from('appointments')
        .select('*')
        .eq('patient_id', user.id)
        .gte('start_time', new Date().toISOString())
        .order('start_time', { ascending: true })
        .limit(1)
        .single();

      setNextAppt(apptData);
    };
    fetchData();
  }, [user]);

  const currentWeight = evolution.length > 0 ? evolution[evolution.length - 1].peso : 0;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-800">Hola, {user?.name.split(' ')[0]}</h1>
        <p className="text-slate-500">Aquí tienes tu progreso.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Peso Actual" value={`${currentWeight || '--'} kg`} icon={TrendingUp} trend="down" trendValue="-1.2kg" />
        <StatCard title="Días de Racha" value="12" icon={CheckCircle2} trend="up" trendValue="+3" />
        <StatCard
          title="Próximo Turno"
          value={nextAppt ? format(new Date(nextAppt.start_time), "dd MMM") : 'Sin turno'}
          icon={Calendar}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Evolución de Peso</h3>
          <div className="h-80">
            {evolution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evolution}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} domain={['dataMin - 2', 'dataMax + 2']} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="peso"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">Sin datos de evolución</div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Checklist Hoy</h3>
          <div className="space-y-4">
            {[
              { label: 'Desayuno Saludable', done: true },
              { label: '2L de Agua', done: true },
              { label: 'Snack Media Mañana', done: false },
              { label: 'Almuerzo Proteico', done: false },
              { label: '30 min Caminata', done: false },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer">
                <div className={cn(
                  "w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors",
                  item.done ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-200"
                )}>
                  {item.done && <CheckCircle2 size={16} />}
                </div>
                <span className={cn(
                  "text-sm font-medium",
                  item.done ? "text-slate-400 line-through" : "text-slate-700"
                )}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
