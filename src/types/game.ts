export const GAME_NAME = 'Quantum Charge';
export const NFT_NAME_PREFIX = 'Quantum Charge Operative';

export const CHARACTER_CLASSES = [
    'Titan',
    'Psi-Weaver',
    'Photon',
    'Phase'
] as const;

export type CharacterClass = (typeof CHARACTER_CLASSES)[number];

/** Maps sci-fi class names to placeholder class artwork from the original fork. */
export const CLASS_IMAGE_MAP: Record<string, string> = {
    Titan: 'warrior',
    'Psi-Weaver': 'mage',
    Photon: 'archer',
    Phase: 'rogue'
};

export const getClassImagePath = (className: string): string => {
    const imageKey =
        CLASS_IMAGE_MAP[className] ?? className.toLowerCase().replace(/\s+/g, '-');
    return `/class/class-${imageKey}.png`;
};

export interface PlayerData {
    class: string;
    killed: number;
    gold: number;
    hp?: number;
    owner?: string;
    mint?: string;
    exp?: number;
}

export const createDefaultPlayerData = (archetype: string): PlayerData => ({
    class: archetype,
    killed: 0,
    gold: 0,
    hp: 100,
    exp: 0
});

export interface BattleLog {
    id: string;
    monster: string;
    goldEarned: number;
    expEarned: number;
    lostHp: number;
    timestamp: number;
    txSignature: string;
}

export type Hostile = 'Glitch' | 'Drone' | 'Sentinel' | 'Anomaly';

export const HOSTILES: Hostile[] = ['Glitch', 'Drone', 'Sentinel', 'Anomaly'];

/** @deprecated Use Hostile */
export type Monster = Hostile;

/** @deprecated Use HOSTILES */
export const MONSTERS: Hostile[] = HOSTILES;

export interface CharacterStats {
    atk: number;
    agi: number;
    vit: number;
    int: number;
}

export const DEFAULT_CHARACTER_STATS: Record<string, CharacterStats> = {
    Titan: { atk: 5, agi: 5, vit: 5, int: 0 },
    'Psi-Weaver': { atk: 1, agi: 3, vit: 4, int: 7 },
    Photon: { atk: 4, agi: 6, vit: 2, int: 3 },
    Phase: { atk: 4, agi: 7, vit: 4, int: 0 }
};
