import React, { useState, useEffect } from 'react';
import {
    Plus, Search, Edit2, Trash2, Apple, Loader2, X, Check,
    User, Calendar, FileText
} from 'lucide-react';
import { supabase } from '../lib/supabase/supabaseClient';
import { motion, AnimatePresence } from 'motion/react';

interface PatientProfile {
    id: string;
    name: string;
}

interface Patient {
    id: string;
    profiles: PatientProfile;
}

interface Plan {
    id: string;
    patient_id: string;
    title: string;
    description: string;
    status: string;
    created_at: string;
    patient_profile?: PatientProfile;
}

export const PlansManager = () => {
    const [plans, setPlans] = useState<Plan[]>([]);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const [formData, setFormData] = useState({
        title: '',
        patient_id: '',
        description: '',
        status: 'active'
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);

            // Fetch patients for dropdown
            const { data: patientsData } = await supabase
                .from('patients')
                .select(`
          id,
          profiles:id(id, name)
        `);
            setPatients((patientsData as unknown as Patient[]) || []);

            // Fetch plans with patient profile info
            const { data: plansData, error } = await supabase
                .from('plans')
                .select(`
          *,
          profiles:patient_id (id, name)
        `)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const mappedPlans = (plansData || []).map(p => ({
                ...p,
                patient_profile: p.profiles
            }));
            setPlans(mappedPlans);

        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (plan?: Plan) => {
        if (plan) {
            setEditingPlan(plan);
            setFormData({
                title: plan.title,
                patient_id: plan.patient_id,
                description: plan.description || '',
                status: plan.status || 'active'
            });
        } else {
            setEditingPlan(null);
            setFormData({
                title: '', patient_id: '', description: '', status: 'active'
            });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            if (editingPlan) {
                const { error } = await supabase.from('plans').update({
                    title: formData.title,
                    patient_id: formData.patient_id,
                    description: formData.description,
                    status: formData.status
                }).eq('id', editingPlan.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('plans').insert([{
                    title: formData.title,
                    patient_id: formData.patient_id,
                    description: formData.description,
                    status: formData.status,
                    content: {}
                }]);
                if (error) throw error;
            }

            await fetchData();
            setIsModalOpen(false);
        } catch (error) {
            console.error('Error saving plan:', error);
            alert('Error al guardar el plan');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('¿Estás seguro de que deseas eliminar este plan?')) return;
        try {
            const { error } = await supabase.from('plans').delete().eq('id', id);
            if (error) throw error;
            await fetchData();
        } catch (error) {
            console.error('Error deleting plan:', error);
        }
    };

    const filteredPlans = plans.filter(p =>
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.patient_profile?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Planes Alimentarios</h1>
                    <p className="text-slate-500">Crea y asigna planes nutricionales a tus pacientes.</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-100 shrink-0"
                >
                    <Plus size={20} />
                    <span>Nuevo Plan</span>
                </button>
            </header>

            <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={20} />
                <input
                    type="text"
                    placeholder="Buscar planes o pacientes..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                />
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <Loader2 className="animate-spin text-emerald-500 mb-4" size={40} />
                    <p className="text-slate-500 font-medium tracking-wide">Cargando planes...</p>
                </div>
            ) : filteredPlans.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                        <Apple size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-1">Sin planes asignados</h3>
                    <p className="text-slate-500">Aún no has creado ningún plan alimentario.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AnimatePresence mode="popLayout">
                        {filteredPlans.map((plan) => (
                            <motion.div
                                key={plan.id}
                                layout
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition-all group p-6"
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                                            <Apple size={24} />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-800 text-lg">{plan.title}</h3>
                                            <p className="text-slate-400 text-xs">ID: {plan.id.slice(0, 8)}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-1">
                                        <button onClick={() => handleOpenModal(plan)} className="p-2 text-slate-400 hover:text-emerald-600 transition-colors">
                                            <Edit2 size={18} />
                                        </button>
                                        <button onClick={() => handleDelete(plan.id)} className="p-2 text-slate-400 hover:text-red-600 transition-colors">
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div className="bg-slate-50 p-4 rounded-xl space-y-3 mb-4">
                                    <div className="flex items-center gap-3 text-sm">
                                        <User size={16} className="text-emerald-500" />
                                        <span className="font-medium text-slate-700">Paciente:</span>
                                        <span className="text-slate-600">{plan.patient_profile?.name || 'No asignado'}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm">
                                        <FileText size={16} className="text-slate-400" />
                                        <span className="font-medium text-slate-700">Estado:</span>
                                        <span className={`px-2 py-0.5 rounded-md text-xs font-bold uppercase tracking-wide ${plan.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                                            {plan.status === 'active' ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </div>
                                </div>

                                <p className="text-slate-500 text-sm line-clamp-2">{plan.description}</p>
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
                                        {editingPlan ? 'Editar Plan' : 'Nuevo Plan'}
                                    </h2>
                                    <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                                        <X size={24} />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Título del Plan</label>
                                        <input
                                            required
                                            value={formData.title}
                                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all"
                                            placeholder="Ej: Plan Descenso Keto"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Asignar a Paciente</label>
                                        <select
                                            required
                                            value={formData.patient_id}
                                            onChange={(e) => setFormData({ ...formData, patient_id: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all appearance-none"
                                        >
                                            <option value="" disabled>Selecciona un paciente</option>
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
                                            <option value="active">Activo</option>
                                            <option value="inactive">Inactivo</option>
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Indicaciones / Descripción</label>
                                        <textarea
                                            rows={4}
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all resize-none"
                                            placeholder="Ej: Consumir 2 litros de agua diarios, evitar azúcares..."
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
                                            <span>{editingPlan ? 'Actualizar' : 'Guardar'}</span>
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
