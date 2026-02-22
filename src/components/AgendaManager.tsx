import React, { useState, useEffect } from 'react';
import {
    Plus, Search, Edit2, Trash2, Calendar as CalendarIcon, Loader2, X, Check,
    User, Clock, AlignLeft
} from 'lucide-react';
import { supabase } from '../lib/supabase/supabaseClient';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface PatientProfile {
    id: string;
    name: string;
}

interface Patient {
    id: string;
    profiles: PatientProfile;
}

interface Appointment {
    id: string;
    nutritionist_id: string;
    patient_id: string;
    start_time: string;
    end_time: string;
    status: string;
    notes: string;
    patient_profile?: PatientProfile;
}

export const AgendaManager = () => {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const [formData, setFormData] = useState({
        patient_id: '',
        start_time: '',
        end_time: '',
        status: 'booked',
        notes: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);

            const { data: patientsData } = await supabase
                .from('patients')
                .select(`
          id,
          profiles:id(id, name)
        `);
            setPatients((patientsData as unknown as Patient[]) || []);

            const { data: apptData, error } = await supabase
                .from('appointments')
                .select(`
          *,
          profiles:patient_id (id, name)
        `)
                .order('start_time', { ascending: true });

            if (error) throw error;

            const mappedAppt = (apptData || []).map(p => ({
                ...p,
                patient_profile: p.profiles
            }));
            setAppointments(mappedAppt);

        } catch (error) {
            console.error('Error fetching appointments:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (appt?: Appointment) => {
        if (appt) {
            setEditingAppt(appt);
            setFormData({
                patient_id: appt.patient_id || '',
                start_time: appt.start_time.slice(0, 16),
                end_time: appt.end_time.slice(0, 16),
                status: appt.status || 'booked',
                notes: appt.notes || ''
            });
        } else {
            setEditingAppt(null);
            // Default dates
            const now = new Date();
            now.setMinutes(0, 0, 0);
            const start = new Date(now.getTime() + 60 * 60 * 1000); // next hour
            const end = new Date(start.getTime() + 60 * 60 * 1000); // 1 hr later

            const toLocalISO = (d: Date) => {
                const offset = d.getTimezoneOffset() * 60000;
                return new Date(d.getTime() - offset).toISOString().slice(0, 16);
            };

            setFormData({
                patient_id: '',
                start_time: toLocalISO(start),
                end_time: toLocalISO(end),
                status: 'booked',
                notes: ''
            });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            if (editingAppt) {
                const { error } = await supabase.from('appointments').update({
                    patient_id: formData.patient_id || null,
                    start_time: new Date(formData.start_time).toISOString(),
                    end_time: new Date(formData.end_time).toISOString(),
                    status: formData.status,
                    notes: formData.notes
                }).eq('id', editingAppt.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('appointments').insert([{
                    patient_id: formData.patient_id || null,
                    start_time: new Date(formData.start_time).toISOString(),
                    end_time: new Date(formData.end_time).toISOString(),
                    status: formData.status,
                    notes: formData.notes
                }]);
                if (error) throw error;
            }

            await fetchData();
            setIsModalOpen(false);
        } catch (error) {
            console.error('Error saving appointment:', error);
            alert('Error al guardar el turno');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('¿Estás seguro de que deseas eliminar este turno?')) return;
        try {
            const { error } = await supabase.from('appointments').delete().eq('id', id);
            if (error) throw error;
            await fetchData();
        } catch (error) {
            console.error('Error deleting appointment:', error);
        }
    };

    const filtered = appointments.filter(p =>
        p.patient_profile?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.notes?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'available': return 'bg-blue-100 text-blue-700';
            case 'booked': return 'bg-emerald-100 text-emerald-700';
            case 'cancelled': return 'bg-red-100 text-red-700';
            default: return 'bg-slate-100 text-slate-700';
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'available': return 'Disponible';
            case 'booked': return 'Reservado';
            case 'cancelled': return 'Cancelado';
            default: return status;
        }
    };

    return (
        <div className="space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Agenda de Turnos</h1>
                    <p className="text-slate-500">Gestiona tus horarios y citas con pacientes.</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-100 shrink-0"
                >
                    <Plus size={20} />
                    <span>Nuevo Turno</span>
                </button>
            </header>

            <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={20} />
                <input
                    type="text"
                    placeholder="Buscar por paciente o notas..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                />
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <Loader2 className="animate-spin text-emerald-500 mb-4" size={40} />
                    <p className="text-slate-500 font-medium tracking-wide">Cargando agenda...</p>
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                        <CalendarIcon size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-1">Sin turnos</h3>
                    <p className="text-slate-500">Aún no hay reservas en tu agenda.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AnimatePresence mode="popLayout">
                        {filtered.map((appt) => (
                            <motion.div
                                key={appt.id}
                                layout
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition-all group p-6 relative overflow-hidden"
                            >
                                <div className={`absolute top-0 left-0 w-1.5 h-full ${appt.status === 'booked' ? 'bg-emerald-500' :
                                        appt.status === 'available' ? 'bg-blue-400' : 'bg-red-400'
                                    }`} />

                                <div className="flex justify-between items-start mb-4 pl-2">
                                    <div className="flex flex-col">
                                        <span className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">
                                            {format(new Date(appt.start_time), 'HH:mm')}
                                        </span>
                                        <span className="text-slate-500 text-sm font-medium capitalize">
                                            {format(new Date(appt.start_time), "EEEE d 'de' MMMM", { locale: es })}
                                        </span>
                                    </div>
                                    <div className="flex gap-1">
                                        <button onClick={() => handleOpenModal(appt)} className="p-2 text-slate-400 hover:text-emerald-600 transition-colors">
                                            <Edit2 size={16} />
                                        </button>
                                        <button onClick={() => handleDelete(appt.id)} className="p-2 text-slate-400 hover:text-red-600 transition-colors">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>

                                <div className="bg-slate-50 p-4 rounded-xl space-y-3 mb-4 ml-2 border border-slate-100/50">
                                    <div className="flex items-center gap-3 text-sm">
                                        <User size={16} className="text-slate-400" />
                                        <span className="font-bold text-slate-700">{appt.patient_profile?.name || 'Turno Libre'}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm">
                                        <Clock size={16} className="text-slate-400" />
                                        <span className="text-slate-600">Duración: {
                                            Math.round((new Date(appt.end_time).getTime() - new Date(appt.start_time).getTime()) / 60000)
                                        } min</span>
                                    </div>
                                    <div className="pt-2">
                                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${getStatusColor(appt.status)}`}>
                                            {getStatusText(appt.status)}
                                        </span>
                                    </div>
                                </div>

                                {appt.notes && (
                                    <div className="ml-2 flex items-start gap-2">
                                        <AlignLeft size={14} className="text-slate-400 mt-1 shrink-0" />
                                        <p className="text-slate-500 text-sm line-clamp-2 italic">{appt.notes}</p>
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            {/* Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsModalOpen(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative w-full max-w-lg bg-white rounded-[32px] shadow-2xl overflow-hidden"
                        >
                            <div className="p-8">
                                <div className="flex justify-between items-center mb-8">
                                    <h2 className="text-2xl font-bold text-slate-800">
                                        {editingAppt ? 'Editar Turno' : 'Nuevo Turno'}
                                    </h2>
                                    <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                                        <X size={24} />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-6">

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-slate-700 ml-1">Inicio</label>
                                            <input
                                                required
                                                type="datetime-local"
                                                value={formData.start_time}
                                                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                                                className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all text-sm"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-slate-700 ml-1">Fin</label>
                                            <input
                                                required
                                                type="datetime-local"
                                                value={formData.end_time}
                                                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                                                className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Asignar a Paciente (Opcional)</label>
                                        <select
                                            value={formData.patient_id}
                                            onChange={(e) => setFormData({ ...formData, patient_id: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all appearance-none"
                                        >
                                            <option value="">Ninguno (Turno Libre)</option>
                                            {patients.map(p => (
                                                <option key={p.id} value={p.id}>{p.profiles?.name || 'Sin nombre'}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Estado</label>
                                        <select
                                            value={formData.status}
                                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all appearance-none"
                                        >
                                            <option value="available">Disponible</option>
                                            <option value="booked">Reservado</option>
                                            <option value="cancelled">Cancelado</option>
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Notas (Opcional)</label>
                                        <textarea
                                            rows={2}
                                            value={formData.notes}
                                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all resize-none"
                                            placeholder="Ej: Primera consulta, traer estudios..."
                                        />
                                    </div>

                                    <div className="flex gap-4 pt-4">
                                        <button
                                            type="button"
                                            onClick={() => setIsModalOpen(false)}
                                            className="flex-1 px-6 py-4 border-2 border-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 transition-all"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            disabled={isSaving}
                                            type="submit"
                                            className="flex-1 px-6 py-4 bg-emerald-600 text-white font-bold rounded-2xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-50 flex items-center justify-center gap-2"
                                        >
                                            {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Check size={20} />}
                                            <span>{editingAppt ? 'Actualizar' : 'Guardar'}</span>
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};
