import { query } from './src/lib/db.ts';

async function setupDatabase() {
    console.log('🚀 Starting database setup...');

    try {
        // 1. Enable UUID extension
        await query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');

        // 2. Profiles Table
        console.log('Creating profiles table...');
        await query(`
      CREATE TABLE IF NOT EXISTS public.profiles (
        id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
        name TEXT,
        role TEXT CHECK (role IN ('nutritionist', 'patient')),
        avatar_url TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

        // 3. Patients Details Table
        console.log('Creating patients table...');
        await query(`
      CREATE TABLE IF NOT EXISTS public.patients (
        id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
        nutritionist_id UUID REFERENCES public.profiles(id),
        age INTEGER,
        weight NUMERIC,
        height NUMERIC,
        goal TEXT,
        phone TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

        // 4. Plans Table
        console.log('Creating plans table...');
        await query(`
      CREATE TABLE IF NOT EXISTS public.plans (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        patient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
        nutritionist_id UUID REFERENCES public.profiles(id),
        title TEXT NOT NULL,
        description TEXT,
        content JSONB,
        status TEXT DEFAULT 'active',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

        // 5. Appointments Table
        console.log('Creating appointments table...');
        await query(`
      CREATE TABLE IF NOT EXISTS public.appointments (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        nutritionist_id UUID REFERENCES public.profiles(id),
        patient_id UUID REFERENCES public.profiles(id),
        start_time TIMESTAMPTZ NOT NULL,
        end_time TIMESTAMPTZ NOT NULL,
        status TEXT DEFAULT 'available',
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

        // 6. Programs Table (Digital Products)
        console.log('Creating programs table...');
        await query(`
      CREATE TABLE IF NOT EXISTS public.programs (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        title TEXT NOT NULL,
        description TEXT,
        price NUMERIC NOT NULL,
        image_url TEXT,
        category TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

        // 7. Evolution Table
        console.log('Creating evolution table...');
        await query(`
      CREATE TABLE IF NOT EXISTS public.evolution (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        patient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
        date DATE DEFAULT CURRENT_DATE,
        weight NUMERIC,
        body_fat NUMERIC,
        muscle_mass NUMERIC,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

        // 8. Row Level Security (RLS)
        console.log('Configuring RLS and Policies...');

        const tables = ['profiles', 'patients', 'plans', 'appointments', 'programs', 'evolution'];

        for (const table of tables) {
            await query('ALTER TABLE public.' + table + ' ENABLE ROW LEVEL SECURITY;');
        }

        // Policies for profiles
        await query(`
      DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;
      CREATE POLICY "Public profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
      
      DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
      CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
    `);

        // Policies for patients (Nutritionists see their patients, patients see themselves)
        await query(`
      DROP POLICY IF EXISTS "View patients" ON patients;
      CREATE POLICY "View patients" ON patients FOR SELECT USING (
        auth.uid() = id OR auth.uid() = nutritionist_id
      );
    `);

        // Policies for plans
        await query(`
      DROP POLICY IF EXISTS "View plans" ON plans;
      CREATE POLICY "View plans" ON plans FOR SELECT USING (
        auth.uid() = patient_id OR auth.uid() = nutritionist_id
      );
    `);

        console.log('✅ Database setup successfully!');

    } catch (error) {
        console.error('❌ Error during database setup:', error);
    } finally {
        process.exit();
    }
}

setupDatabase();
