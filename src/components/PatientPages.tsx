import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase/supabaseClient';
import { useAuthStore } from '../store';
import {
    Apple, Calendar, TrendingUp, ShoppingBag,
    Clock, Download, ArrowRight, Activity, Ruler, Weight
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export const PatientPlan = () => {
    const { user } = useAuthStore();
    const [plan, setPlan] = useState<any>(null);

    useEffect(() => {
        const fetchPlan = async () => {
            const { data } = await supabase
                .from('plans')
                .select('*')
                .eq('patient_id', user.id)
                .eq('status', 'active')
                .order('created_at', { ascending: false })
                .limit(1)
                .single();
            setPlan(data);
        };
        if (user) fetchPlan();
    }, [user]);

    if (!plan) return (
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4"><Apple className="text-slate-300" size={32} /></div>
            <p className="text-slate-500 font-medium">No tienes ningún plan alimentario activo por el momento.</p>
        </div>
    );

    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-slate-800">Mi Plan Alimentario</h1>
                <p className="text-slate-500">Sigue estas indicaciones para alcanzar tus metas.</p>
            </header>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
                <div className="flex items-center gap-4 mb-8 pb-8 border-b border-slate-100">
                    <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                        <Apple size={32} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800">{plan.title}</h2>
                        <p className="text-emerald-600 font-medium text-sm mt-1">Plan Activo</p>
                    </div>
                </div>

                <div className="prose max-w-none">
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Indicaciones de tu Nutricionista:</h3>
                    <p className="text-slate-600 whitespace-pre-wrap leading-relaxed">{plan.description}</p>
                </div>

                <button className="mt-8 flex items-center gap-2 px-6 py-3 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold rounded-xl transition-colors">
                    <Download size={20} />
                    <span>Descargar PDF</span>
                </button>
            </div>
        </div>
    );
};

export const PatientEvolution = () => {
    const { user } = useAuthStore();
    const [evolution, setEvolution] = useState<any[]>([]);

    useEffect(() => {
        const fetchEvolution = async () => {
            const { data } = await supabase
                .from('evolution')
                .select('*')
                .eq('patient_id', user.id)
                .order('date', { ascending: false });
            setEvolution(data || []);
        };
        if (user) fetchEvolution();
    }, [user]);

    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-slate-800">Mi Evolución</h1>
                <p className="text-slate-500">Historial de tus mediciones y controles corporales.</p>
            </header>

            {evolution.length === 0 ? (
                <div className="flex flex-col items-center justify-center min-h-[40vh] bg-white rounded-3xl border border-dashed border-slate-200">
                    <TrendingUp className="text-slate-300 mb-2" size={32} />
                    <p className="text-slate-500 font-medium">Aún no hay registros de evolución.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {evolution.map((evo) => (
                        <div key={evo.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                                    <Activity size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">{format(new Date(evo.date), "dd 'de' MMMM, yyyy", { locale: es })}</h3>
                                    <p className="text-slate-500 text-sm">{evo.notes || 'Control mensual'}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                                <div className="text-center bg-slate-50 px-6 py-3 rounded-xl border border-slate-100">
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Peso</span>
                                    <span className="text-xl font-black text-slate-800">{evo.weight || '-'} <span className="text-sm font-medium text-slate-400">kg</span></span>
                                </div>
                                <div className="text-center bg-slate-50 px-6 py-3 rounded-xl border border-slate-100">
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Masa Musc.</span>
                                    <span className="text-xl font-black text-slate-800">{evo.muscle_mass || '-'} <span className="text-sm font-medium text-slate-400">%</span></span>
                                </div>
                                <div className="text-center bg-slate-50 px-6 py-3 rounded-xl border border-slate-100 col-span-2 md:col-span-1">
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Grasa Corp.</span>
                                    <span className="text-xl font-black text-slate-800">{evo.body_fat || '-'} <span className="text-sm font-medium text-slate-400">%</span></span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export const PatientAppointments = () => {
    const { user } = useAuthStore();
    const [appointments, setAppointments] = useState<any[]>([]);

    useEffect(() => {
        const fetchAppts = async () => {
            const { data } = await supabase
                .from('appointments')
                .select('*')
                .eq('patient_id', user.id)
                .order('start_time', { ascending: true });
            setAppointments(data || []);
        };
        if (user) fetchAppts();
    }, [user]);

    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-slate-800">Mis Turnos</h1>
                <p className="text-slate-500">Tus citas programadas con tu nutricionista.</p>
            </header>

            {appointments.length === 0 ? (
                <div className="flex flex-col items-center justify-center min-h-[40vh] bg-white rounded-3xl border border-dashed border-slate-200">
                    <Calendar className="text-slate-300 mb-2" size={32} />
                    <p className="text-slate-500 font-medium">No tienes turnos agendados.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {appointments.map((appt) => (
                        <div key={appt.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden">
                            <div className={`absolute top-0 left-0 w-full h-1.5 ${appt.status === 'booked' ? 'bg-emerald-500' :
                                    appt.status === 'available' ? 'bg-blue-400' : 'bg-red-400'
                                }`} />

                            <div className="pt-2">
                                <span className="text-sm font-bold text-emerald-600 uppercase tracking-wider mb-2 block">
                                    {format(new Date(appt.start_time), "EEEE d 'de' MMMM", { locale: es })}
                                </span>
                                <span className="text-4xl font-black text-slate-800 tracking-tight block mb-4">
                                    {format(new Date(appt.start_time), "HH:mm")}
                                </span>

                                <div className="bg-slate-50 p-3 rounded-lg flex items-center gap-2 text-sm text-slate-600 font-medium mb-4">
                                    <Clock size={16} className="text-slate-400" />
                                    Duración aproximada: 60 min.
                                </div>

                                <div className={`inline-block px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wide ${appt.status === 'booked' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                                    }`}>
                                    {appt.status === 'booked' ? 'Confirmado' : appt.status}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export const PatientStore = () => {
    const [programs, setPrograms] = useState<any[]>([]);

    useEffect(() => {
        const fetchPrograms = async () => {
            const { data } = await supabase
                .from('programs')
                .select('*')
                .order('created_at', { ascending: false });
            setPrograms(data || []);
        };
        fetchPrograms();
    }, []);

    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-slate-800">Tienda de Programas</h1>
                <p className="text-slate-500">Descubre nuestros retos y materiales digitales.</p>
            </header>

            {programs.length === 0 ? (
                <div className="flex flex-col items-center justify-center min-h-[40vh] bg-white rounded-3xl border border-dashed border-slate-200">
                    <ShoppingBag className="text-slate-300 mb-2" size={32} />
                    <p className="text-slate-500 font-medium">No hay programas disponibles por el momento.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {programs.map((prog) => (
                        <div key={prog.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden group hover:shadow-xl transition-all">
                            <div className="aspect-video relative overflow-hidden bg-slate-100">
                                {prog.image_url ? (
                                    <img src={prog.image_url} alt={prog.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center"><ShoppingBag className="text-slate-300" size={32} /></div>
                                )}
                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl font-black text-slate-800 shadow-sm">
                                    ${prog.price}
                                </div>
                                {prog.category && (
                                    <div className="absolute bottom-4 left-4 bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg uppercase tracking-wider">
                                        {prog.category}
                                    </div>
                                )}
                            </div>
                            <div className="p-6">
                                <h3 className="font-bold text-slate-800 text-lg mb-2">{prog.title}</h3>
                                <p className="text-slate-500 text-sm line-clamp-2 leading-relaxed mb-6">{prog.description}</p>
                                <button className="w-full py-4 bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-600 font-bold rounded-2xl transition-all flex items-center justify-center gap-2 group/btn">
                                    <span>Adquirir Programa</span>
                                    <ArrowRight size={18} className="group-hover/btn:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
