import { createClient } from '@supabase/supabase-js';

const url = 'https://' + 'mfxzjtumtogiqsosqwgr.supabase.co';
const key = 'sb_publishable_JD1bFgFhVxxhWQPZ9n4TxA_0_7r92Ds';

export const supabase = createClient(url, key);