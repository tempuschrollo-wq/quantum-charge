import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode
} from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { toSupabaseSolanaWallet } from '@/lib/supabaseSolanaWallet';
import {
    buildProgressPayload,
    hasPlayerArchetype
} from '@/lib/playerProgressMapper';
import {
    BattleLog,
    createDefaultPlayerData,
    GAME_NAME,
    PlayerData
} from '@/types/game';
import { PlayerProgress } from '@/types/playerProgress';
import { toast } from 'sonner';

interface SupabaseAuthContextValue {
    session: Session | null;
    isAuthLoading: boolean;
    isAuthenticated: boolean;
    isSigningIn: boolean;
    progress: PlayerProgress | null;
    isProgressLoading: boolean;
    isSavingProgress: boolean;
    hasResolvedPlayer: boolean;
    needsArchetypeSelection: boolean;
    isPlayerInitialized: boolean;
    walletAddress: string | null;
    refreshProgress: () => Promise<PlayerProgress | null>;
    saveProgress: (
        playerData: PlayerData,
        battleLogs: BattleLog[],
        nftAddress?: string | null
    ) => Promise<void>;
    selectArchetype: (className: string) => Promise<void>;
    signInWithWallet: () => Promise<void>;
    signOut: () => Promise<void>;
}

const SupabaseAuthContext = createContext<SupabaseAuthContextValue | null>(
    null
);

const AUTH_STATEMENT = `Sign in to ${GAME_NAME} and sync your operative progress across devices.`;

const resetPlayerInitState = () => ({
    needsArchetypeSelection: false,
    isPlayerInitialized: false,
    hasResolvedPlayer: false
});

export const SupabaseAuthProvider = ({ children }: { children: ReactNode }) => {
    const wallet = useWallet();
    const [session, setSession] = useState<Session | null>(null);
    const [isAuthLoading, setIsAuthLoading] = useState(true);
    const [isSigningIn, setIsSigningIn] = useState(false);
    const [progress, setProgress] = useState<PlayerProgress | null>(null);
    const [isProgressLoading, setIsProgressLoading] = useState(false);
    const [isSavingProgress, setIsSavingProgress] = useState(false);
    const [needsArchetypeSelection, setNeedsArchetypeSelection] =
        useState(false);
    const [isPlayerInitialized, setIsPlayerInitialized] = useState(false);
    const [hasResolvedPlayer, setHasResolvedPlayer] = useState(false);
    const signInAttemptRef = useRef<string | null>(null);

    const walletAddress = wallet.publicKey?.toBase58() ?? null;

    const applyProgressInitState = useCallback(
        (data: PlayerProgress | null) => {
            const initialized = hasPlayerArchetype(data);
            setNeedsArchetypeSelection(!initialized);
            setIsPlayerInitialized(initialized);
            setHasResolvedPlayer(true);
        },
        []
    );

    const clearPlayerSession = useCallback(() => {
        setProgress(null);
        const reset = resetPlayerInitState();
        setNeedsArchetypeSelection(reset.needsArchetypeSelection);
        setIsPlayerInitialized(reset.isPlayerInitialized);
        setHasResolvedPlayer(reset.hasResolvedPlayer);
    }, []);

    useEffect(() => {
        if (!isSupabaseConfigured) {
            setIsAuthLoading(false);
            return;
        }

        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setIsAuthLoading(false);
        });

        const {
            data: { subscription }
        } = supabase.auth.onAuthStateChange((_event, nextSession) => {
            setSession(nextSession);
            if (!nextSession) {
                clearPlayerSession();
            }
        });

        return () => subscription.unsubscribe();
    }, [clearPlayerSession]);

    const signOut = useCallback(async () => {
        if (!isSupabaseConfigured) return;
        await supabase.auth.signOut();
        setSession(null);
        clearPlayerSession();
        signInAttemptRef.current = null;
    }, [clearPlayerSession]);

    const signInWithWallet = useCallback(async () => {
        if (!isSupabaseConfigured) {
            throw new Error('Supabase is not configured');
        }
        if (!wallet.connected || !wallet.publicKey) {
            throw new Error('Wallet not connected');
        }

        const address = wallet.publicKey.toBase58();
        setIsSigningIn(true);

        try {
            const { data, error } = await supabase.auth.signInWithWeb3({
                chain: 'solana',
                statement: AUTH_STATEMENT,
                wallet: toSupabaseSolanaWallet(wallet)
            });

            if (error) throw error;
            setSession(data.session);
            signInAttemptRef.current = address;
        } finally {
            setIsSigningIn(false);
        }
    }, [wallet]);

    useEffect(() => {
        if (!isSupabaseConfigured) return;

        if (!wallet.connected || !wallet.publicKey) {
            if (session) {
                void signOut();
            }
            signInAttemptRef.current = null;
            return;
        }

        const address = wallet.publicKey.toBase58();

        if (session) {
            signInAttemptRef.current = address;
            return;
        }

        if (signInAttemptRef.current === address || isSigningIn) return;

        signInAttemptRef.current = address;

        void (async () => {
            try {
                await signInWithWallet();
            } catch (error) {
                signInAttemptRef.current = null;
                const message =
                    error instanceof Error ? error.message : 'Sign-in failed';
                toast.error(`Supabase auth failed: ${message}`);
                console.error('[SupabaseAuth] signInWithWeb3 failed', error);
            }
        })();
    }, [
        wallet.connected,
        wallet.publicKey,
        session,
        isSigningIn,
        signInWithWallet,
        signOut
    ]);

    const refreshProgress = useCallback(async (): Promise<PlayerProgress | null> => {
        if (!isSupabaseConfigured || !session) return null;

        setIsProgressLoading(true);
        setHasResolvedPlayer(false);

        try {
            const { data, error } = await supabase
                .from('player_progress')
                .select('*')
                .maybeSingle();

            if (error) throw error;
            setProgress(data);
            applyProgressInitState(data);
            return data;
        } catch (error) {
            console.error('[SupabaseAuth] refreshProgress failed', error);
            applyProgressInitState(null);
            return null;
        } finally {
            setIsProgressLoading(false);
        }
    }, [session, applyProgressInitState]);

    useEffect(() => {
        if (session) {
            void refreshProgress();
        }
    }, [session, refreshProgress]);

    const saveProgress = useCallback(
        async (
            playerData: PlayerData,
            battleLogs: BattleLog[],
            nftAddress?: string | null
        ) => {
            if (!isSupabaseConfigured || !session || !walletAddress) {
                throw new Error('Cannot save progress: not authenticated');
            }

            const payload = buildProgressPayload(
                session.user.id,
                walletAddress,
                playerData,
                battleLogs,
                nftAddress
            );

            setIsSavingProgress(true);
            try {
                const { data, error } = await supabase
                    .from('player_progress')
                    .upsert(payload, { onConflict: 'user_id' })
                    .select('*')
                    .single();

                if (error) throw error;
                setProgress(data);
                applyProgressInitState(data);
            } catch (error) {
                console.error('[SupabaseAuth] saveProgress failed', error);
                toast.error('Failed to sync progress to cloud');
                throw error;
            } finally {
                setIsSavingProgress(false);
            }
        },
        [session, walletAddress, applyProgressInitState]
    );

    const selectArchetype = useCallback(
        async (className: string) => {
            console.log(`Archetype selected: ${className}`);
            const data = createDefaultPlayerData(className);
            await saveProgress(data, [], null);
            toast.success(`Welcome to ${GAME_NAME}!`);
        },
        [saveProgress]
    );

    const value = useMemo<SupabaseAuthContextValue>(
        () => ({
            session,
            isAuthLoading,
            isAuthenticated: Boolean(session),
            isSigningIn,
            progress,
            isProgressLoading,
            isSavingProgress,
            hasResolvedPlayer,
            needsArchetypeSelection,
            isPlayerInitialized,
            walletAddress,
            refreshProgress,
            saveProgress,
            selectArchetype,
            signInWithWallet,
            signOut
        }),
        [
            session,
            isAuthLoading,
            isSigningIn,
            progress,
            isProgressLoading,
            isSavingProgress,
            hasResolvedPlayer,
            needsArchetypeSelection,
            isPlayerInitialized,
            walletAddress,
            refreshProgress,
            saveProgress,
            selectArchetype,
            signInWithWallet,
            signOut
        ]
    );

    return (
        <SupabaseAuthContext.Provider value={value}>
            {children}
        </SupabaseAuthContext.Provider>
    );
};

export const useSupabaseAuth = (): SupabaseAuthContextValue => {
    const context = useContext(SupabaseAuthContext);
    if (!context) {
        throw new Error(
            'useSupabaseAuth must be used within SupabaseAuthProvider'
        );
    }
    return context;
};
