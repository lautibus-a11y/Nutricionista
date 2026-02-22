import React, { useState, useEffect } from 'react';
import {
    Plus, Search, Edit2, Trash2, Users, Loader2, X, Check,
    User, Calendar, Activity, Phone
} from 'lucide-react';
import { supabase } from '../lib/supabase/supabaseClient';
import { motion, AnimatePresence } from 'motion/react';

interface Profile {
    id: string;
    name: string;
}

interface Patient {
    id: string; // references profile.id
    nutritionist_id: string;
    age: number;
    weight: number;
    height: number;
    goal: string;
    phone: string;
    profiles: Profile;
}

export const PatientsManager = () => {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        age: '',
        weight: '',
        height: '',
        goal: '',
        phone: ''
    });

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            setLoading(true);
            // Fetch patients with their nested profile data
            const { data, error } = await supabase
                .from('patients')
                .select(`
          *,
          profiles:id (
            id,
            name
          )
        `);

            if (error) throw error;
            setPatients(data as unknown as Patient[] || []);
        } catch (error) {
            console.error('Error fetching patients:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (patient?: Patient) => {
        if (patient) {
            setEditingPatient(patient);
            setFormData({
                name: patient.profiles?.name || '',
                age: patient.age?.toString() || '',
                weight: patient.weight?.toString() || '',
                height: patient.height?.toString() || '',
                goal: patient.goal || '',
                phone: patient.phone || ''
            });
        } else {
            setEditingPatient(null);
            setFormData({
                name: '', age: '', weight: '', height: '', goal: '', phone: ''
            });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            if (editingPatient) {
                // Update profile
                await supabase.from('profiles').update({
                    name: formData.name
                }).eq('id', editingPatient.id);

                // Update patient details
                await supabase.from('patients').update({
                    age: parseInt(formData.age),
                    weight: parseFloat(formData.weight),
                    height: parseFloat(formData.height),
                    goal: formData.goal,
                    phone: formData.phone
                }).eq('id', editingPatient.id);

            } else {
                // Create new profile
                const { data: profileData, error: profileError } = await supabase
                    .from('profiles')
                    .insert([{
                        name: formData.name,
                        role: 'patient',
                    }])
                    .select('id')
                    .single();

                if (profileError) throw profileError;

                // Create patient details
                const { error: patientError } = await supabase
                    .from('patients')
                    .insert([{
                        id: profileData.id,
                        age: parseInt(formData.age) || null,
                        weight: parseFloat(formData.weight) || null,
                        height: parseFloat(formData.height) || null,
                        goal: formData.goal,
                        phone: formData.phone
                    }]);

                if (patientError) throw patientError;
            }

            await fetchPatients();
            setIsModalOpen(false);
        } catch (error) {
            console.error('Error saving patient:', error);
            alert('Error al guardar: ' + (error as any).message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('¿Estás seguro de que deseas eliminar este paciente? Toda su información será eliminada.')) return;
        try {
            // Due to ON DELETE CASCADE on profiles constraint, deleting profile will delete patient
            // Since we dropped the constraint, we might need to delete both. Actually when dropping constraint we kept FK on patients->profiles with ON DELETE CASCADE?
            // "id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE" is still there. 
            // So deleting the profile will delete the patient.
            const { error } = await supabase.from('profiles').delete().eq('id', id);
            if (error) throw error;
            await fetchPatients();
        } catch (error) {
            console.error('Error deleting patient:', error);
        }
    };

    const filteredPatients = patients.filter(p =>
        p.profiles?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.goal?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Mis Pacientes</h1>
                    <p className="text-slate-500">Gestiona los perfiles y datos de tus pacientes.</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-100 shrink-0"
                >
                    <Plus size={20} />
                    <span>Nuevo Paciente</span>
                </button>
            </header>

            <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={20} />
                <input
                    type="text"
                    placeholder="Buscar por nombre u objetivo..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                />
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <Loader2 className="animate-spin text-emerald-500 mb-4" size={40} />
                    <p className="text-slate-500 font-medium tracking-wide">Cargando pacientes...</p>
                </div>
            ) : filteredPatients.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                        <Users size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-1">Sin pacientes</h3>
                    <p className="text-slate-500">Comienza agregando tu primer paciente.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AnimatePresence mode="popLayout">
                        {filteredPatients.map((patient) => (
                            <motion.div
                                key={patient.id}
                                layout
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition-all group p-6"
                            >
                                <div className="flex justify-between items-start mb-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 font-bold text-xl">
                                            {patient.profiles?.name?.charAt(0).toUpperCase() || '?'}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-800 text-lg group-hover:text-emerald-600 transition-colors">
                                                {patient.profiles?.name || 'Sin Nombre'}
                                            </h3>
                                            <p className="text-slate-400 text-sm">ID: {patient.id.slice(0, 8)}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleOpenModal(patient)}
                                            className="p-2 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 rounded-xl transition-all"
                                        >
                                            <Edit2 size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(patient.id)}
                                            className="p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="flex items-center gap-3 text-slate-600 text-sm bg-slate-50 p-3 rounded-xl">
                                        <Calendar size={16} className="text-slate-400" />
                                        <span><strong className="text-slate-700">Edad:</strong> {patient.age || '-'} años</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-slate-600 text-sm bg-slate-50 p-3 rounded-xl border border-transparent group-hover:border-emerald-100 transition-colors">
                                        <Activity size={16} className="text-emerald-500" />
                                        <div className="flex gap-4">
                                            <span><strong className="text-slate-700">Peso:</strong> {patient.weight || '-'} kg</span>
                                            <span><strong className="text-slate-700">Alt:</strong> {patient.height || '-'} cm</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 text-slate-600 text-sm bg-slate-50 p-3 rounded-xl">
                                        <Phone size={16} className="text-slate-400" />
                                        <span>{patient.phone || 'No registrado'}</span>
                                    </div>
                                </div>

                                {patient.goal && (
                                    <div className="mt-4 pt-4 border-t border-slate-100">
                                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block mb-1">Objetivo</span>
                                        <p className="text-slate-700 text-sm font-medium">{patient.goal}</p>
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
                                        {editingPatient ? 'Editar Paciente' : 'Nuevo Paciente'}
                                    </h2>
                                    <button
                                        onClick={() => setIsModalOpen(false)}
                                        className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                                    >
                                        <X size={24} />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Nombre Completo</label>
                                        <input
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all"
                                            placeholder="Ej: Juan Pérez"
                                        />
                                    </div>

                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-slate-700 ml-1">Edad</label>
                                            <input
                                                type="number"
                                                value={formData.age}
                                                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                                                className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-slate-700 ml-1">Peso (kg)</label>
                                            <input
                                                type="number"
                                                step="0.1"
                                                value={formData.weight}
                                                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                                                className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-slate-700 ml-1">Alt. (cm)</label>
                                            <input
                                                type="number"
                                                value={formData.height}
                                                onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                                                className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Teléfono</label>
                                        <input
                                            value={formData.phone}
                                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all"
                                            placeholder="+54 11 1234-5678"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Objetivo</label>
                                        <textarea
                                            rows={2}
                                            value={formData.goal}
                                            onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all resize-none"
                                            placeholder="Ej: Descenso de grasa y recomposición corporal..."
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
                                            {isSaving ? (
                                                <>
                                                    <Loader2 className="animate-spin" size={20} />
                                                    <span>Guardando...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Check size={20} />
                                                    <span>{editingPatient ? 'Actualizar' : 'Guardar'}</span>
                                                </>
                                            )}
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
