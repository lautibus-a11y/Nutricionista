import { query } from './src/lib/db.ts';

async function seedDatabase() {
    console.log('🌱 Starting database seeding with mock data...');

    try {
        // 1. Create a Nutritionist Profile
        console.log('Creating nutritionist profile...');
        const resultNutri = await query(`
      INSERT INTO public.profiles (name, role, avatar_url)
      VALUES ('Dra. Maria Luz', 'nutritionist', 'https://images.unsplash.com/photo-1594824436901-344cb8ba2e4d?w=400&h=400&fit=crop')
      RETURNING id;
    `);
        const nutriId = resultNutri.rows[0].id;

        // 2. Create Patient Profiles and Details
        console.log('Creating patients...');
        const patientsData = [
            { name: 'Juan Pérez', age: 34, weight: 82.5, height: 178, goal: 'Bajar de peso y tonificar', phone: '+54 11 1234-5678' },
            { name: 'Ana García', age: 28, weight: 65.0, height: 165, goal: 'Aumento de masa muscular', phone: '+54 11 8765-4321' },
            { name: 'Roberto Sosa', age: 45, weight: 95.2, height: 182, goal: 'Reducir colesterol y mejorar salud cardiovascular', phone: '+54 11 5555-5555' },
            { name: 'Carla Ruiz', age: 31, weight: 58.5, height: 160, goal: 'Nutrición deportiva', phone: '+54 11 9999-1111' },
            { name: 'Martín Gómez', age: 25, weight: 75.0, height: 175, goal: 'Recomposición corporal', phone: '+54 11 2222-3333' }
        ];

        const patientIds = [];

        for (const p of patientsData) {
            const resultProfile = await query(`
        INSERT INTO public.profiles (name, role, avatar_url)
        VALUES ($1, 'patient', null)
        RETURNING id;
      `, [p.name]);
            const patientId = resultProfile.rows[0].id;
            patientIds.push(patientId);

            await query(`
        INSERT INTO public.patients (id, nutritionist_id, age, weight, height, goal, phone)
        VALUES ($1, $2, $3, $4, $5, $6, $7);
      `, [patientId, nutriId, p.age, p.weight, p.height, p.goal, p.phone]);
        }

        // 3. Create Plans
        console.log('Creating plans...');
        await query(`
      INSERT INTO public.plans (patient_id, nutritionist_id, title, description, status)
      VALUES 
      ($1, $5, 'Plan Descenso Keto', 'Dieta cetogénica estricta de 4 semanas. Enfocada en reducción rápida de porcentaje de grasa.', 'active'),
      ($2, $5, 'Ganancia Limpia', 'Plan hipercalórico controlado con alta carga proteica para crecimiento muscular.', 'active'),
      ($3, $5, 'Salud Cardiovascular', 'Dieta DASH modificada. Reducción de sodio y grasas saturadas, aumento de fibra.', 'active'),
      ($4, $5, 'Carga de Carbohidratos Pre-Maratón', 'Protocolo de supercompensación de glucógeno para semana previa a la carrera.', 'active')
    `, [patientIds[0], patientIds[1], patientIds[2], patientIds[3], nutriId]);

        // 4. Create Appointments
        console.log('Creating appointments...');
        const now = new Date();
        const getFutureDate = (days: number, hour: number) => {
            const d = new Date(now);
            d.setDate(d.getDate() + days);
            d.setHours(hour, 0, 0, 0);
            return d.toISOString();
        };
        const addHours = (dStr: string, h: number) => {
            const d = new Date(dStr);
            d.setHours(d.getHours() + h);
            return d.toISOString();
        };

        await query(`
      INSERT INTO public.appointments (nutritionist_id, patient_id, start_time, end_time, status, notes)
      VALUES 
      ($1, $2, $3, $4, 'booked', 'Primera cita, revisión de análisis clínicos.'),
      ($1, $5, $6, $7, 'booked', 'Control de progreso y ajuste de macros.'),
      ($1, null, $8, $9, 'available', '')
    `, [
            nutriId,
            patientIds[0], getFutureDate(1, 9), addHours(getFutureDate(1, 9), 1),
            patientIds[1], getFutureDate(2, 11), addHours(getFutureDate(2, 11), 1),
            getFutureDate(1, 14), addHours(getFutureDate(1, 14), 1)
        ]);

        // 5. Create Programs
        console.log('Creating programs...');
        await query(`
      INSERT INTO public.programs (title, description, price, image_url, category)
      VALUES 
      ('Reto 21 Días Detox', 'Limpia tu organismo y pierde líquidos retenidos en 21 días con recetas fáciles y prácticas.', 29.99, 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800&auto=format&fit=crop', 'Retos'),
      ('Guía de Suplementación Deportiva', 'Aprende qué, cuánto y cuándo tomar suplementos para maximizar tu rendimiento en el gimnasio.', 15.50, 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=800&auto=format&fit=crop', 'E-books'),
      ('Batch Cooking Semanal', 'Organiza tu semana de comidas en solo 2 horas. Incluye lista de súper y menú interactivo.', 19.00, 'https://images.unsplash.com/photo-1506084868230-bb9d95c24759?w=800&auto=format&fit=crop', 'Recetarios')
    `);

        // 6. Create Evolution Data
        console.log('Creating evolution tracking...');
        await query(`
      INSERT INTO public.evolution (patient_id, date, weight, body_fat, muscle_mass, notes)
      VALUES 
      ($1, current_date - interval '60 days', 86.5, 24.5, 38.2, 'Inicio del programa'),
      ($1, current_date - interval '30 days', 84.0, 22.8, 38.5, 'Buen progreso, buena adherencia'),
      ($1, current_date, 82.5, 21.0, 39.0, 'Control mensual excelente')
    `, [patientIds[0]]);

        console.log('✅ Database seeded successfully with fictitious data!');
    } catch (err) {
        console.error('❌ Error during database seeding:', err);
    } finally {
        process.exit();
    }
}

seedDatabase();
