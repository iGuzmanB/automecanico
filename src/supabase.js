import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://ecidcnsjcujlptgsmfsa.supabase.co";
const SUPABASE_KEY = "sb_publishable_8vMvMBFaLv8RcPGmeIZLSw_3AnQJmHO";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);