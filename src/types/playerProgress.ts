import { BattleLog } from './game';

/** Extra game state stored in the `upgrades` jsonb column. */
export interface PlayerProgressUpgrades {
    battle_logs?: BattleLog[];
    archetype?: string;
    killed?: number;
    charge?: number;
    nft_address?: string | null;
}

export interface PlayerProgress {
    id: string;
    user_id: string;
    wallet_address: string;
    energy: number;
    quantum_tokens_earned: number;
    upgrades: PlayerProgressUpgrades;
    last_updated: string;
}

export type PlayerProgressUpsert = Pick<
    PlayerProgress,
    | 'user_id'
    | 'wallet_address'
    | 'energy'
    | 'quantum_tokens_earned'
    | 'upgrades'
>;
