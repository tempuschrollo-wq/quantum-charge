import { useState, useEffect, useCallback } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useMetaplexGame } from '@/hooks/useMetaplexGame';
import { usePlayerProgress } from '@/hooks/usePlayerProgress';
import {
    battleLogsFromProgress,
    playerDataFromProgress
} from '@/lib/playerProgressMapper';
import {
    PlayerData,
    BattleLog,
    Hostile,
    DEFAULT_CHARACTER_STATS,
    GAME_NAME,
    getClassImagePath
} from '@/types/game';
import {
    Coins,
    Scroll,
    Zap,
    Bug,
    Bot,
    Shield,
    Atom,
    ShoppingCart,
    ExternalLink,
    SearchCheck,
    Info
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TooltipWrapper } from '@/components/TooltipWrapper';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent } from '@/components/ui/card';
import ThemeToggle from '@/components/ThemeToggle';
import { ArchetypeSelection } from '@/components/ArchetypeSelection';
import { Button } from '@/components/ui/button';

export const GameInterface = () => {
    const { connected } = useWallet();
    const {
        attackMonster,
        buyPotion,
        isLoading,
        playerAssetAddress
    } = useMetaplexGame();

    const {
        isAuthenticated,
        isSigningIn,
        isAuthLoading,
        isProgressLoading,
        isSavingProgress,
        hasResolvedPlayer,
        needsArchetypeSelection,
        isPlayerInitialized,
        progress,
        saveProgress,
        selectArchetype
    } = usePlayerProgress();

    const [playerData, setPlayerData] = useState<PlayerData | null>(null);
    const [expTable, setExpTable] = useState<Record<string, number>>({});
    const [battleLogs, setBattleLogs] = useState<BattleLog[]>([]);
    const [isAttacking, setIsAttacking] = useState(false);
    const [attackProgress, setAttackProgress] = useState(0);
    const [isBuying, setIsBuying] = useState(false);

    const loadExpTable = useCallback(() => {
        fetch('/quantum-charge-exp.json')
            .then((res) => res.json())
            .then((data) => setExpTable(data))
            .catch((err) => {
                toast('Failed to load exp table');
                console.error('Failed to load exp table', err);
            });
    }, []);

    useEffect(() => {
        if (!connected) {
            setPlayerData(null);
            setBattleLogs([]);
            return;
        }

        if (isPlayerInitialized && progress) {
            setPlayerData(playerDataFromProgress(progress));
            setBattleLogs(battleLogsFromProgress(progress));
            loadExpTable();
        }
    }, [connected, isPlayerInitialized, progress, loadExpTable]);

    const syncToCloud = useCallback(
        async (
            data: PlayerData,
            logs: BattleLog[],
            nftAddress?: string | null
        ) => {
            if (!isAuthenticated) return;
            await saveProgress(data, logs, nftAddress ?? playerAssetAddress);
        },
        [isAuthenticated, saveProgress, playerAssetAddress]
    );

    const getErrorMessage = (error: unknown): string => {
        if (error instanceof Error) return error.message;
        if (typeof error === 'string') return error;
        return 'An unknown error occurred';
    };

    const attack = async () => {
        if (!playerData || isAttacking) return;
        if (playerData.hp && playerData.hp < 10) {
            toast('Shield below 10%. Recharge with an energy cell first.');
        }

        setIsAttacking(true);
        setAttackProgress(0);

        // 5-second progress animation
        const interval = setInterval(() => {
            setAttackProgress((prev) => {
                if (prev >= 100) {
                    clearInterval(interval);
                    return 100;
                }
                return prev + 2;
            });
        }, 100);

        try {
            // Wait for animation
            await new Promise((resolve) => setTimeout(resolve, 5000));

            // Execute attack on-chain
            const {
                monster,
                goldEarned,
                expEarned,
                lostHp,
                newPlayerData,
                txSignature
            } = await attackMonster(playerData);

            setPlayerData(newPlayerData);

            const newLog: BattleLog = {
                id: Date.now().toString(),
                monster,
                goldEarned,
                expEarned,
                lostHp,
                timestamp: Date.now(),
                txSignature
            };

            const updatedLogs = [newLog, ...battleLogs].slice(0, 10);
            setBattleLogs(updatedLogs);

            await syncToCloud(newPlayerData, updatedLogs);
            toast('Engagement successful.');
        } catch (error) {
            toast(`Engagement failed: ${getErrorMessage(error)}`);
            console.error(`Engagement failed: ${getErrorMessage(error)}`);
        }

        setIsAttacking(false);
        setAttackProgress(0);
    };

    const buyPotionClick = async (playerData: PlayerData) => {
        try {
            setIsBuying(true);
            const updated = await buyPotion(playerData);
            setPlayerData(updated);
            await syncToCloud(updated, battleLogs);
            toast('Energy cell acquired.');
            setIsBuying(false);
        } catch (err) {
            toast(`Purchase failed: ${getErrorMessage(err)}`);
            console.error(`Purchase failed: ${getErrorMessage(err)}`);
            setIsBuying(false);
        }
    };

    const getLevelFromExp = (exp: number): number => {
        const levels = Object.entries(expTable)
            .map(([level, threshold]) => ({ level: Number(level), threshold }))
            .sort((a, b) => a.level - b.level);

        for (let i = 0; i < levels.length; i++) {
            if (exp < levels[i].threshold) {
                return levels[i].level;
            }
        }

        return levels[levels.length - 1]?.level || 1; // Max level fallback
    };

    const LoadingScreen = ({ message }: { message: string }) => (
        <div className='h-screen bg-gradient-to-br from-[#05051a] via-[#0a1628] to-[#120828] flex flex-col items-center justify-center px-6'>
            <div className='animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-cyan-400 mb-6' />
            <div className='text-center space-y-2'>
                <h1 className='text-2xl sm:text-3xl font-semibold text-white'>
                    {message}
                </h1>
                <p className='text-gray-400 text-sm sm:text-base'>
                    {isSigningIn
                        ? 'Approve the signature in your wallet to sync cloud save.'
                        : 'Please wait...'}
                </p>
            </div>
        </div>
    );

    if (!connected) {
        return (
            <div className='h-screen flex items-center justify-center bg-gradient-to-br from-[#05051a] via-[#0a1628] to-[#120828] px-6'>
                <div className='text-center max-w-lg'>
                    <h1 className='text-4xl lg:text-5xl font-bold text-cyan-400 mb-4 tracking-tight'>
                        {GAME_NAME}
                    </h1>
                    <p className='text-white/90 mb-4 text-base lg:text-lg'>
                        Harvest quantum energy across the Solana network. An
                        idle GameFi experience powered by cloud-synced
                        operatives.
                    </p>
                    <p className='text-muted-foreground mb-8 text-sm'>
                        Connect your Solana wallet to deploy your operative.
                    </p>
                    <WalletMultiButton className='!bg-cyan-500 !text-black hover:!bg-cyan-400' />
                </div>
            </div>
        );
    }

    const isBootstrapping =
        isAuthLoading ||
        isSigningIn ||
        isProgressLoading ||
        (isAuthenticated && !hasResolvedPlayer) ||
        (connected && !isAuthenticated);

    if (isBootstrapping) {
        return (
            <LoadingScreen
                message={
                    isSigningIn
                        ? 'Signing in with wallet...'
                        : 'Loading operative data...'
                }
            />
        );
    }

    if (needsArchetypeSelection) {
        return (
            <ArchetypeSelection
                onSelect={async (className) => {
                    try {
                        await selectArchetype(className);
                    } catch (error) {
                        toast(
                            `Failed to save archetype: ${getErrorMessage(error)}`
                        );
                    }
                }}
                isDisabled={isSavingProgress || isLoading}
            />
        );
    }

    if (!isPlayerInitialized || !playerData) {
        return <LoadingScreen message='Preparing your operative...' />;
    }

    const currentLevel = getLevelFromExp(playerData.exp || 0);
    const exp = playerData.exp || 0;

    const currentLevelExp = expTable[(currentLevel - 1).toString()] || 0;
    const nextLevelExp = expTable[currentLevel.toString()] || 100;

    const expRange = nextLevelExp - currentLevelExp;
    const expIntoLevel = exp - currentLevelExp;
    const expPercent =
        expRange > 0 ? Math.floor((expIntoLevel / expRange) * 100) : 0;

    const getComputedStats = () => {
        const base = DEFAULT_CHARACTER_STATS[playerData.class];
        const level = currentLevel - 1;

        return {
            atk: base.atk + level,
            agi: base.agi + level,
            vit: base.vit + level,
            int: base.int + level
        };
    };

    const IconHostile = (hostile: Hostile) => {
        switch (hostile) {
            case 'Glitch':
                return (
                    <Bug
                        size={20}
                        className='text-green-500 dark:text-green-400'
                    />
                );
            case 'Drone':
                return (
                    <Bot
                        size={20}
                        className='text-cyan-600 dark:text-cyan-400'
                    />
                );
            case 'Sentinel':
                return <Shield size={20} className='text-red-500' />;
            case 'Anomaly':
                return (
                    <Atom
                        size={20}
                        className='text-purple-500 dark:text-purple-400'
                    />
                );
            default:
                return <Atom size={20} className='text-foreground' />;
        }
    };

    return (
        <div className='min-h-screen bg-gradient-to-br from-[#05051a]/5 via-background to-[#120828]/10 text-foreground'>
            {/* Header */}
            <div className='flex sticky top-0 z-10 justify-between items-center bg-background/80 backdrop-blur-md border-b border-cyan-500/15 px-6 lg:px-10 py-2.5'>
                <div className='flex items-center gap-1 md:gap-2'>
                    <img
                        src={'/favicon.ico'}
                        alt={'Logo'}
                        draggable={false}
                        className='w-[32px] h-[32px] md:w-[40px] md:h-[40px]'
                    />
                    <h1 className='text-lg md:text-3xl font-bold'>
                        {GAME_NAME}
                    </h1>
                </div>
                <div className='flex items-center gap-2'>
                    <ThemeToggle />
                    <WalletMultiButton className='!bg-white !text-black hover:!bg-gray-200' />
                </div>
            </div>
            <div className='max-w-6xl mx-auto px-6 lg:px-10 py-4 lg:py-5 space-y-4 lg:space-y-5'>
                {/* Operative stats */}
                <Card className='flex flex-col bg-gradient-to-tr from-background to-cyan-950/20 dark:to-[#0d1a2e] border-cyan-500/15 p-4 lg:p-5 items-center gap-4'>
                        <Card className='w-full'>
                            <CardContent className='flex flex-col sm:flex-row gap-6 px-6 items-center sm:items-start justify-center'>
                                <img
                                    src={getClassImagePath(playerData.class)}
                                    alt={playerData.class}
                                    draggable={false}
                                    className='w-32 h-32 rounded-full'
                                />
                                <div className='flex flex-col gap-1 w-full max-w-md'>
                                    <div className='flex justify-between items-end gap-2'>
                                        <h2 className='text-xl font-semibold text-cyan-600 dark:text-cyan-400'>
                                            {playerData.class}
                                        </h2>
                                        <h2 className='text-xl font-semibold'>
                                            LV{' '}
                                            <span className='text-green-600 dark:text-green-400'>
                                                {currentLevel}
                                            </span>
                                        </h2>
                                    </div>
                                    <p>
                                        Shield:{' '}
                                        <span className='text-cyan-400'>
                                            {playerData.hp || 100}/100
                                        </span>
                                    </p>
                                    <div className='bg-muted rounded-full h-2 mb-1 w-full'>
                                        <div
                                            className='bg-cyan-500 h-2 rounded-full transition-all duration-100'
                                            style={{
                                                width: `${playerData.hp}%`
                                            }}
                                        ></div>
                                    </div>
                                    <p>
                                        Charge:{' '}
                                        <span className='text-cyan-600 dark:text-cyan-400'>
                                            {playerData.exp || 0}/{nextLevelExp}
                                        </span>
                                    </p>
                                    <div className='bg-muted rounded-full h-2 mb-1 w-full'>
                                        <div
                                            className='bg-purple-500 dark:bg-purple-400 h-2 rounded-full transition-all duration-100'
                                            style={{ width: `${expPercent}%` }}
                                        ></div>
                                    </div>
                                    <div className='grid grid-cols-2 gap-4 mt-1'>
                                        <TooltipWrapper message='Hostiles neutralized via combat'>
                                            <div className='flex items-center'>
                                                <Zap
                                                    className='mr-2 text-cyan-600 dark:text-cyan-400'
                                                    size={20}
                                                />
                                                <span>
                                                    Neutralized:{' '}
                                                    {playerData.killed}
                                                </span>
                                            </div>
                                        </TooltipWrapper>
                                        <TooltipWrapper message='Credits earned from engagements'>
                                            <div className='flex items-center'>
                                                <Coins
                                                    className='mr-2 text-cyan-600 dark:text-cyan-400'
                                                    size={20}
                                                />
                                                <span>
                                                    Credits: {playerData.gold}
                                                </span>
                                            </div>
                                        </TooltipWrapper>
                                    </div>
                                    {playerAssetAddress && (
                                        <>
                                            <p className='text-xs text-muted-foreground mt-2'>
                                                Operative NFT Address:
                                            </p>
                                            <div className='flex items-center gap-2 flex-wrap'>
                                                <p className='text-sm font-mono text-foreground'>
                                                    {`${playerAssetAddress.slice(0, 5)}.....${playerAssetAddress.slice(-5)}`}
                                                </p>
                                                <TooltipWrapper message='Detail on Solscan'>
                                                    <a
                                                        href={`https://solscan.io/token/${playerAssetAddress}?cluster=devnet`}
                                                        target='_blank'
                                                        rel='noopener noreferrer'
                                                        className='flex items-center justify-center text-xs bg-blue-600 hover:bg-blue-700 text-white px-1 py-1 rounded transition'
                                                    >
                                                        <SearchCheck size={14} />
                                                    </a>
                                                </TooltipWrapper>
                                                <TooltipWrapper message='Detail on Metaplex'>
                                                    <a
                                                        href={`https://core.metaplex.com/explorer/${playerAssetAddress}?env=devnet`}
                                                        target='_blank'
                                                        rel='noopener noreferrer'
                                                        className='flex items-center justify-center text-xs bg-blue-600 hover:bg-blue-700 text-white px-1 py-1 rounded transition'
                                                    >
                                                        <ExternalLink size={14} />
                                                    </a>
                                                </TooltipWrapper>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Character Stats Section */}
                        <Card className='px-0 sm:px-2 py-4 pb-2 space-y-1 text-sm'>
                            <CardContent className='space-y-2'>
                                <div className='grid grid-cols-4 gap-2 sm:gap-4'>
                                    {Object.entries(getComputedStats()).map(
                                        ([key, value]) => (
                                            <div
                                                key={key}
                                                className='flex flex-col bg-gradient-to-b from-background to-muted border border-border rounded text-center items-center justify-center py-4'
                                            >
                                                <span className='text-muted-foreground'>
                                                    {key.toUpperCase()}
                                                </span>
                                                <span className='text-xl font-bold text-foreground'>
                                                    {value}
                                                </span>
                                            </div>
                                        )
                                    )}
                                </div>
                                <p className='text-muted-foreground text-center'>
                                    Stats scale with archetype and increase by
                                    +1 per level.
                                </p>
                            </CardContent>
                        </Card>
                        <Separator />

                        <Link
                            to='/leaderboard'
                            className='w-full text-center bg-cyan-500 text-black font-bold py-2 px-4 rounded hover:bg-cyan-400 transition'
                        >
                            ⚡ View Leaderboard
                        </Link>
                    </Card>

                {/* Shop Section */}
                <Card className='border-cyan-500/10'>
                    <CardContent>
                        <h3 className='text-lg font-semibold flex items-center mb-4'>
                            <ShoppingCart className='mr-2' size={20} />
                            Supply Depot
                        </h3>

                        <div className='flex justify-evenly items-center'>
                            <div className='flex flex-col items-center justify-center space-y-2'>
                                <img
                                    src='/assets/shop/potion.webp'
                                    alt='Energy Cell'
                                    draggable={false}
                                    className='w-[80px] h-[80px] md:w-[120px] md:h-[120px] rounded-full'
                                />
                                <p className='text-center whitespace-pre-wrap'>
                                    Energy Cell (Shield +20)
                                </p>
                                <TooltipWrapper message='Buy Energy Cell'>
                                    <Button
                                        onClick={() =>
                                            buyPotionClick(playerData)
                                        }
                                        variant={'default'}
                                        className='cursor-pointer'
                                        disabled={isBuying}
                                    >
                                        <div className='flex items-center gap-2'>
                                            {isBuying ? (
                                                <div className='animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white' />
                                            ) : (
                                                <>
                                                    <span>10</span>
                                                    <Coins
                                                        className='text-cyan-500 dark:text-cyan-400'
                                                        size={18}
                                                    />
                                                </>
                                            )}
                                        </div>
                                    </Button>
                                </TooltipWrapper>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Attack Section */}
                <Card className='border-cyan-500/10'>
                    <CardContent>
                        <h3 className='text-lg font-semibold flex items-center mb-4'>
                            <Zap className='mr-2' size={20} />
                            Combat Grid
                            <TooltipWrapper message='Engage hostiles to earn Credits & Charge'>
                                <Info
                                    size={20}
                                    className='ml-2 text-muted-foreground hover:text-foreground'
                                />
                            </TooltipWrapper>
                        </h3>

                        {isAttacking ? (
                            <div className='mb-4'>
                                <div className='bg-muted rounded-full h-4 mb-2'>
                                    <div
                                        className='bg-gradient-to-r from-primary/30 to-primary h-4 rounded-full transition-all duration-100'
                                        style={{ width: `${attackProgress}%` }}
                                    ></div>
                                </div>
                            </div>
                        ) : (
                            <div className='bg-muted rounded-full h-4 mb-4' />
                        )}

                        <Button
                            onClick={attack}
                            disabled={isAttacking}
                            className={`w-full flex items-center justify-center gap-2 font-bold p-6 rounded-lg transition-colors
                            ${
                                isAttacking
                                    ? 'bg-muted text-muted-foreground cursor-not-allowed'
                                    : 'bg-cyan-600 hover:bg-cyan-700 text-white cursor-pointer'
                            }
                        `}
                        >
                            {isAttacking ? (
                                <>
                                    <div className='animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-black dark:border-white' />
                                    Engaging... {Math.round(attackProgress)}%
                                </>
                            ) : (
                                <>⚡ Engage Hostile</>
                            )}
                        </Button>

                        <p className='text-xs text-muted-foreground mt-2 text-center'>
                            Each engagement syncs your operative NFT on-chain
                        </p>
                        <p className='text-xs text-muted-foreground mt-2 text-center'>
                            (random hostiles: Glitch, Drone, Sentinel, Anomaly)
                        </p>
                    </CardContent>
                </Card>

                {/* Battle Log */}
                <Card className='border-cyan-500/10'>
                    <CardContent>
                        <h3 className='text-lg font-semibold flex items-center'>
                            <Scroll className='mr-2' size={20} />
                            Mission Log
                        </h3>

                        <div className='max-h-64 overflow-y-auto space-y-2'>
                            {battleLogs.length === 0 ? (
                                <p className='text-muted-foreground text-center py-4'>
                                    No engagements yet. Deploy into the combat
                                    grid to begin harvesting charge!
                                </p>
                            ) : (
                                battleLogs.map((log) => (
                                    <Card
                                        key={log.id}
                                        className='bg-muted rounded-lg p-3 mt-4'
                                    >
                                        <div className='flex items-center gap-1'>
                                            {IconHostile(
                                                log.monster as Hostile
                                            )}
                                            <p className='text-green-700 dark:text-green-400'>
                                                Neutralized a{' '}
                                                <span className='font-semibold text-foreground'>
                                                    {log.monster}
                                                </span>{' '}
                                                and harvested{' '}
                                                <span className='font-semibold text-cyan-600 dark:text-cyan-400'>
                                                    {log.goldEarned || 0}{' '}
                                                    credits &{' '}
                                                    {log.expEarned || 0} charge
                                                </span>
                                                .
                                            </p>
                                        </div>
                                        <div className='text-xs text-muted-foreground mt-1 flex justify-between items-center'>
                                            <span className='text-muted-foreground'>
                                                {new Date(
                                                    log.timestamp
                                                ).toLocaleTimeString()}
                                            </span>
                                            <TooltipWrapper message='View Tx (Solscan)'>
                                                <a
                                                    href={`https://solscan.io/tx/${log.txSignature}?cluster=devnet`}
                                                    target='_blank'
                                                    rel='noopener noreferrer'
                                                    className='text-blue-600 dark:text-blue-400 hover:underline ml-2'
                                                >
                                                    View Tx
                                                </a>
                                            </TooltipWrapper>
                                        </div>
                                    </Card>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
            {/* Footer */}
            <footer className='w-full border-t border-cyan-500/10 bg-background/50 text-muted-foreground text-center text-sm py-3 mt-4'>
                {GAME_NAME} — Quantum idle GameFi on Solana |{' '}
                <a
                    href='https://github.com/guysuvijak/solana-fantasy-rpg'
                    target='_blank'
                    rel='noopener noreferrer'
                    className='underline hover:text-primary'
                >
                    Forked from solana-fantasy-rpg
                </a>
            </footer>
        </div>
    );
};
