import { BattleLog, PlayerData } from '@/types/game';
import {
    PlayerProgress,
    PlayerProgressUpsert,
    PlayerProgressUpgrades
} from '@/types/playerProgress';

export const buildProgressPayload = (
    userId: string,
    walletAddress: string,
    playerData: PlayerData,
    battleLogs: BattleLog[],
    nftAddress?: string | null
): PlayerProgressUpsert => {
    const upgrades: PlayerProgressUpgrades = {
        battle_logs: battleLogs,
        archetype: playerData.class,
        killed: playerData.killed,
        charge: playerData.exp ?? 0,
        nft_address: nftAddress ?? null
    };

    return {
        user_id: userId,
        wallet_address: walletAddress,
        energy: playerData.hp ?? 100,
        quantum_tokens_earned: playerData.gold,
        upgrades
    };
};

export const battleLogsFromProgress = (
    progress: PlayerProgress | null
): BattleLog[] => progress?.upgrades?.battle_logs ?? [];

export const hasPlayerArchetype = (
    progress: PlayerProgress | null
): boolean => Boolean(progress?.upgrades?.archetype);

export const playerDataFromProgress = (
    progress: PlayerProgress
): PlayerData => ({
    class: progress.upgrades.archetype ?? 'Titan',
    killed: progress.upgrades.killed ?? 0,
    gold: progress.quantum_tokens_earned,
    hp: progress.energy,
    exp: progress.upgrades.charge ?? 0
});
