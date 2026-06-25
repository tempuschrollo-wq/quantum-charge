import type { WalletContextState } from '@solana/wallet-adapter-react';

/** Minimal Solana wallet shape expected by `supabase.auth.signInWithWeb3`. */
type SupabaseSolanaWallet = {
    publicKey?: { toBase58: () => string } | null;
    signMessage?: (
        message: Uint8Array,
        encoding?: 'utf8' | string
    ) => Promise<Uint8Array> | undefined;
};

/**
 * Maps wallet-adapter state to Supabase's Solana wallet interface.
 * Omits `signIn` to avoid incompatible Wallet Standard type versions.
 */
export const toSupabaseSolanaWallet = (
    wallet: WalletContextState
): SupabaseSolanaWallet => ({
    publicKey: wallet.publicKey
        ? { toBase58: () => wallet.publicKey!.toBase58() }
        : null,
    signMessage: wallet.signMessage
        ? (message) => wallet.signMessage!(message)
        : undefined
});
