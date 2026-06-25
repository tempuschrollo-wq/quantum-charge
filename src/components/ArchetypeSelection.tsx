import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import ThemeToggle from '@/components/ThemeToggle';
import {
    CHARACTER_CLASSES,
    DEFAULT_CHARACTER_STATS,
    GAME_NAME,
    getClassImagePath
} from '@/types/game';
import { Zap } from 'lucide-react';

const ARCHETYPE_TAGLINES: Record<string, string> = {
    Titan: 'Heavy assault — peak durability',
    'Psi-Weaver': 'Quantum psychic — max intelligence',
    Photon: 'Energy striker — speed & precision',
    Phase: 'Phase infiltrator — unmatched agility'
};

interface ArchetypeSelectionProps {
    onSelect: (className: string) => void;
    isDisabled?: boolean;
}

export const ArchetypeSelection = ({
    onSelect,
    isDisabled = false
}: ArchetypeSelectionProps) => {
    return (
        <div className='h-screen flex flex-col overflow-hidden bg-gradient-to-br from-[#05051a] via-[#0a1628] to-[#120828]'>
            <header className='shrink-0 flex items-center justify-between border-b border-cyan-500/20 bg-[#05051a]/80 backdrop-blur-md px-6 lg:px-10 py-3'>
                <div className='flex items-center gap-3'>
                    <img
                        src='/favicon.ico'
                        alt='Logo'
                        draggable={false}
                        className='w-9 h-9 lg:w-10 lg:h-10'
                    />
                    <h1 className='text-xl lg:text-2xl font-bold text-cyan-400 tracking-tight'>
                        {GAME_NAME}
                    </h1>
                </div>
                <div className='flex items-center gap-2'>
                    <ThemeToggle />
                    <WalletMultiButton className='!bg-cyan-500 !text-black hover:!bg-cyan-400 !h-9' />
                </div>
            </header>

            <main className='flex-1 flex flex-col min-h-0 w-full max-w-6xl mx-auto px-6 lg:px-10 py-5 lg:py-6'>
                <div className='shrink-0 text-center mb-5 lg:mb-6'>
                    <p className='text-xs uppercase tracking-[0.2em] text-purple-400/80 mb-2'>
                        Operative Deployment
                    </p>
                    <h2 className='text-2xl lg:text-3xl font-bold text-foreground mb-2'>
                        Choose Your Archetype
                    </h2>
                    <p className='text-sm lg:text-base text-muted-foreground max-w-2xl mx-auto'>
                        Select a quantum operative class. Your progress syncs
                        to the cloud instantly.
                    </p>
                </div>

                <div className='flex-1 grid grid-cols-2 grid-rows-2 gap-4 lg:gap-5 min-h-0'>
                    {CHARACTER_CLASSES.map((className) => {
                        const stats = DEFAULT_CHARACTER_STATS[className];

                        return (
                            <button
                                key={className}
                                type='button'
                                disabled={isDisabled}
                                onClick={() => onSelect(className)}
                                className='group relative flex flex-col h-full min-h-0 rounded-xl border border-cyan-500/25 bg-gradient-to-b from-[#0d1f35]/90 to-[#05051a] overflow-hidden text-left transition-all duration-200 hover:border-cyan-400/50 hover:shadow-[0_0_24px_rgba(34,211,238,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed'
                            >
                                <div className='relative flex-1 min-h-0 overflow-hidden'>
                                    <img
                                        src={getClassImagePath(className)}
                                        alt={className}
                                        draggable={false}
                                        className='w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105'
                                    />
                                    <div className='absolute inset-0 bg-gradient-to-t from-[#05051a] via-[#05051a]/40 to-transparent' />
                                    <div className='absolute top-2 right-2 grid grid-cols-2 gap-1'>
                                        {Object.entries(stats).map(
                                            ([key, value]) => (
                                                <span
                                                    key={key}
                                                    className='rounded bg-black/60 backdrop-blur-sm border border-cyan-500/20 px-1.5 py-0.5 text-[10px] lg:text-xs font-mono text-cyan-300'
                                                >
                                                    {key.toUpperCase()}{' '}
                                                    <span className='font-bold text-white'>
                                                        {value}
                                                    </span>
                                                </span>
                                            )
                                        )}
                                    </div>
                                </div>

                                <div className='shrink-0 px-4 py-3 lg:px-5 lg:py-4 border-t border-cyan-500/15 bg-[#05051a]/90'>
                                    <div className='flex items-center justify-between gap-2'>
                                        <div className='min-w-0'>
                                            <h3 className='text-base lg:text-lg font-bold text-cyan-400 truncate'>
                                                {className}
                                            </h3>
                                            <p className='text-[11px] lg:text-xs text-muted-foreground truncate'>
                                                {ARCHETYPE_TAGLINES[className]}
                                            </p>
                                        </div>
                                        <span className='shrink-0 flex items-center gap-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 group-hover:bg-cyan-500 group-hover:text-black transition-colors'>
                                            <Zap className='w-3.5 h-3.5' />
                                            Deploy
                                        </span>
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>

                <p className='shrink-0 flex items-center justify-center gap-1.5 text-xs text-muted-foreground mt-4'>
                    <Zap className='w-3 h-3 text-purple-400' />
                    Archetype syncs to cloud save automatically
                </p>
            </main>
        </div>
    );
};
