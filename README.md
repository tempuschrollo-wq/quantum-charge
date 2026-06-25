# ⚡ Quantum Charge

**Quantum Charge** is a sci-fi idle GameFi game on Solana. Deploy a quantum operative, engage hostile entities across the network, and harvest energy credits — all synced on-chain via Metaplex NFTs.

Forked from [solana-fantasy-rpg](https://github.com/guysuvijak/solana-fantasy-rpg) and rethemed for a quantum energy universe.

## Game Overview

In the far future, quantum harvesters roam the Solana network extracting charge from unstable anomalies. Choose your operative archetype, fight digital hostiles, level up your charge capacity, and climb the leaderboard.

## Features

- **Wallet Connect** — Phantom, Solflare, and other Solana wallet adapters
- **4 Archetypes** — Titan, Psi-Weaver, Photon, Phase (each with unique stats)
- **Combat Grid** — Engage Glitch, Drone, Sentinel, and Anomaly hostiles
- **Supply Depot** — Purchase energy cells to restore shield
- **Charge System** — Level up by accumulating quantum charge (EXP)
- **Leaderboard** — Ranked by hostiles neutralized, cached every 3 minutes
- **On-chain Operatives** — Each player is minted as a Metaplex Core NFT
- **Cloud Save** — Progress synced via Supabase (wallet auth + RLS)

## Cloud Save (Supabase)

Player progress (energy, credits, battle logs) disimpan di cloud dan bisa diakses dari device manapun setelah login dengan Solana wallet.

Lihat panduan lengkap: [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md)

## Tech Stack

- React + Vite + TypeScript + TailwindCSS
- Solana wallet adapter + Metaplex Core
- Deployed on Vercel

## Project Structure

```
public/
│   ├── collection/quantum-charge-collection.json
│   └── quantum-charge-exp.json
src/
├── components/GameInterface.tsx   # Main game UI
├── hooks/useMetaplexGame.ts       # On-chain game logic
├── pages/leaderboard.tsx          # Leaderboard
├── types/game.ts                  # Types & sci-fi constants
└── ...
```

## Getting Started

```bash
git clone https://github.com/YOUR_USERNAME/quantum-charge.git
cd quantum-charge
pnpm install
cp .env.example .env   # fill in Metaplex + Supabase config
pnpm dev
```

## License

MIT
