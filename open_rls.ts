import { query } from './src/lib/db.ts';

async function setupPublicAccess() {
    console.log('🔓 Opening database for local prototyping (Disabling Auth constraints & RLS)...');

    try {
        // Drop the foreign key constraint on profiles
        await query(`
      ALTER TABLE public.profiles 
      DROP CONSTRAINT IF EXISTS profiles_id_fkey;
    `);

        // Add default UUID to profiles
        await query(`
      ALTER TABLE public.profiles 
      ALTER COLUMN id SET DEFAULT uuid_generate_v4();
    `);

        console.log('✅ Removed Auth dependency on profiles.');

        const tables = ['profiles', 'patients', 'plans', 'appointments', 'programs', 'evolution'];

        for (const table of tables) {
            // We will create an 'ALLOW ALL' policy for each table
            const policyName = `Allow All on ${table}`;

            await query(`DROP POLICY IF EXISTS "${policyName}" ON public.${table};`);

            await query(`
        CREATE POLICY "${policyName}" ON public.${table}
        FOR ALL
        USING (true)
        WITH CHECK (true);
      `);
            console.log(`✅ Set public ALL policy on ${table}.`);
        }

        console.log('✅ Database is now open for prototyping!');
    } catch (err) {
        console.error('❌ Error during database modification:', err);
    } finally {
        process.exit();
    }
}

setupPublicAccess();
