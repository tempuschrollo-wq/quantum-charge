import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { battleLogsFromProgress } from '@/lib/playerProgressMapper';

/** Cloud save hook — wraps SupabaseAuthProvider context. */
export const usePlayerProgress = () => {
    const auth = useSupabaseAuth();

    return {
        ...auth,
        battleLogs: battleLogsFromProgress(auth.progress)
    };
};
