import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load .env.local if we're in a Node environment and keys are missing
if (typeof process !== 'undefined' && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
}

// Note: This should ONLY be used in server-side contexts
// It uses the service role key which bypasses RLS
const supabaseUrl = process.env.VITE_SUPABASE_URL || (typeof (import.meta as any).env !== 'undefined' ? (import.meta as any).env.VITE_SUPABASE_URL : undefined);
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
    // We don't throw here to avoid crashing the build if these aren't available during client build
    console.warn('Supabase server environment variables missing');
}

export const supabaseAdmin = createClient(
    supabaseUrl || '',
    supabaseServiceRoleKey || '',
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);
