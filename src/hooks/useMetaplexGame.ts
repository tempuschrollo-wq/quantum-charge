import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useState, useCallback } from 'react';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { walletAdapterIdentity } from '@metaplex-foundation/umi-signer-wallet-adapters';
import {
    mplCore,
    fetchAssetsByOwner,
    fetchAssetsByCollection,
    createCollection,
    create,
    update,
    fetchAsset,
    fetchCollection
} from '@metaplex-foundation/mpl-core';
import {
    TransactionBuilderSendAndConfirmOptions,
    createSignerFromKeypair,
    generateSigner,
    publicKey,
    some,
    signerIdentity
} from '@metaplex-foundation/umi';
import {
    PlayerData,
    Hostile,
    HOSTILES,
    NFT_NAME_PREFIX,
    getClassImagePath
} from '../types/game';
import { clusterApiUrl } from '@solana/web3.js';
import bs58 from 'bs58';

const COLLECTION_NAME = import.meta.env.VITE_COLLECTION_NAME;
const COLLECTION_ADDRESS = import.meta.env.VITE_COLLECTION_ADDRESS;
const SIGNER_KEY = import.meta.env.VITE_SIGNER_KEY;
const SIGNER_ADDRESS = import.meta.env.VITE_SIGNER_ADDRESS;

export const useMetaplexGame = () => {
    const { connection } = useConnection();
    const { wallet, publicKey: walletPublicKey } = useWallet();
    const [isLoading, setIsLoading] = useState(false);
    const [playerAssetAddress, setPlayerAssetAddress] = useState<string | null>(
        null
    );
    const [collectionAddress, setCollectionAddress] = useState<string | null>(
        null
    );

    const getUmi = useCallback(() => {
        if (!walletPublicKey) return null;
        if (!wallet || !wallet.adapter?.connected) {
            throw new Error('Wallet not connected properly.');
        }
        const umi = createUmi(clusterApiUrl('devnet'))
            .use(walletAdapterIdentity(wallet?.adapter))
            .use(mplCore());

        return umi;
    }, [connection, walletPublicKey]);

    const getSigner = () => {
        const umi = getUmi();
        if (!umi) throw new Error('Umi not initialized');
        const secret1 = new Uint8Array(Buffer.from(SIGNER_KEY, 'base64'));
        const myKeypair1 = umi.eddsa.createKeypairFromSecretKey(secret1);
        const collectionSigner1 = createSignerFromKeypair(umi, myKeypair1);
        umi.use(signerIdentity(collectionSigner1));

        const signer = generateSigner(umi);
        const myKeypair = umi.eddsa.generateKeypair();
        const keypair = createSignerFromKeypair(umi, myKeypair);
        console.log('signer', signer);
        console.log('keypair', keypair);
    };

    const findPlayerAsset = useCallback(async (): Promise<string | null> => {
        if (!walletPublicKey) return null;
        const umi = getUmi();
        if (!umi) return null;
        try {
            const assets = await fetchAssetsByOwner(
                umi,
                publicKey(walletPublicKey.toString())
            );
            const gameAsset = assets.find((asset) =>
                asset.name.startsWith(NFT_NAME_PREFIX)
            );
            return gameAsset ? gameAsset.publicKey.toString() : null;
        } catch (error) {
            console.error('Error finding player asset:', error);
            return null;
        }
    }, [walletPublicKey, getUmi]);

    const initializePlayer = useCallback(
        async (className: string): Promise<PlayerData> => {
            if (!walletPublicKey) throw new Error('Wallet not connected');
            const umi = getUmi();
            if (!umi) throw new Error('Umi not initialized');
            const secret1 = new Uint8Array(Buffer.from(SIGNER_KEY, 'base64'));
            const myKeypair1 = umi.eddsa.createKeypairFromSecretKey(secret1);
            const collectionSigner1 = createSignerFromKeypair(umi, myKeypair1);
            umi.use(signerIdentity(collectionSigner1));
            setIsLoading(true);
            try {
                const initialPlayerData: PlayerData = {
                    class: className,
                    killed: 0,
                    gold: 0,
                    hp: 100,
                    exp: 0
                };
                const assetSigner = generateSigner(umi);
                const collection = await fetchCollection(
                    umi,
                    collectionAddress || COLLECTION_ADDRESS
                );

                await create(umi, {
                    name: `${NFT_NAME_PREFIX} - ${className}`,
                    uri: await uploadMetadata(initialPlayerData),
                    asset: assetSigner,
                    owner: publicKey(walletPublicKey.toString()),
                    collection: collection,
                    plugins: [
                        {
                            type: 'TransferDelegate',
                            authority: {
                                type: 'Address',
                                address: publicKey(SIGNER_ADDRESS)
                            }
                        },
                        {
                            type: 'UpdateDelegate',
                            authority: {
                                type: 'Address',
                                address: publicKey(SIGNER_ADDRESS)
                            },
                            additionalDelegates: [publicKey(SIGNER_ADDRESS)]
                        }
                    ]
                }).sendAndConfirm(umi, {
                    confirm: { commitment: 'finalized' }
                });

                const assetAddress = assetSigner.publicKey.toString();
                setPlayerAssetAddress(assetAddress);
                return initialPlayerData;
            } finally {
                setIsLoading(false);
            }
        },
        [walletPublicKey, getUmi, collectionAddress]
    );

    const uploadMetadata = async (playerData: PlayerData): Promise<string> => {
        const classImage = getClassImagePath(playerData.class);
        const metadata = {
            name: `${NFT_NAME_PREFIX} - ${playerData.class}`,
            description: `A ${playerData.class} operative harvesting quantum energy in Quantum Charge`,
            image: classImage,
            attributes: [
                { trait_type: 'Archetype', value: playerData.class },
                {
                    trait_type: 'Hostiles Neutralized',
                    value: playerData.killed
                },
                { trait_type: 'Credits', value: playerData.gold },
                { trait_type: 'Shield', value: playerData.hp },
                { trait_type: 'Charge', value: playerData.exp }
            ],
            properties: {
                category: 'image',
                files: [
                    {
                        uri: classImage,
                        type: 'image/png'
                    }
                ]
            }
        };
        return `data:application/json;base64,${btoa(JSON.stringify(metadata))}`;
    };

    const createCollectionCharacter = useCallback(async () => {
        const umi = getUmi();
        if (!umi) throw new Error('Umi not initialized');
        const secret1 = new Uint8Array(Buffer.from(SIGNER_KEY, 'base64'));
        const myKeypair1 = umi.eddsa.createKeypairFromSecretKey(secret1);
        const collectionSigner1 = createSignerFromKeypair(umi, myKeypair1);
        umi.use(signerIdentity(collectionSigner1));

        const collectionSigner = generateSigner(umi);

        const txConfig: TransactionBuilderSendAndConfirmOptions = {
            send: { skipPreflight: true },
            confirm: { commitment: 'processed' }
        };

        await createCollection(umi, {
            collection: collectionSigner,
            name: COLLECTION_NAME,
            uri: '/collection/quantum-charge-collection.json'
        }).sendAndConfirm(umi, txConfig);

        const collectionAddr = collectionSigner.publicKey.toString();
        console.log('collectionAddr', collectionAddr);
        setCollectionAddress(collectionAddr);
        return collectionAddr;
    }, [walletPublicKey, getUmi]);

    const loadPlayerData = useCallback(async (): Promise<PlayerData | null> => {
        if (!walletPublicKey) return null;
        const umi = getUmi();
        if (!umi) return null;

        setIsLoading(true);
        try {
            const assetAddress = await findPlayerAsset();
            if (!assetAddress) return null;

            setPlayerAssetAddress(assetAddress);

            const assets = await fetchAssetsByOwner(
                umi,
                publicKey(walletPublicKey.toString())
            );

            const asset = assets.find((a) =>
                a.name.startsWith(NFT_NAME_PREFIX)
            );
            if (!asset || !asset.uri) return null;

            const metadataResponse = await fetch(asset.uri);
            const metadata = await metadataResponse.json();

            const attributes = metadata.attributes;

            if (attributes) {
                const findAttr = (types: string[]) =>
                    attributes.find((a: { trait_type: string }) =>
                        types.includes(a.trait_type)
                    )?.value;

                return {
                    class:
                        findAttr(['Archetype', 'Class']) ?? 'Titan',
                    killed:
                        Number(
                            findAttr([
                                'Hostiles Neutralized',
                                'Monsters Killed'
                            ]) ?? 0
                        ),
                    gold: Number(findAttr(['Credits', 'Gold']) ?? 0),
                    hp: Number(findAttr(['Shield', 'HP']) ?? 100),
                    exp: Number(findAttr(['Charge', 'EXP']) ?? 0),
                    owner: attributes.owner
                };
            }

            return null;
        } catch (e) {
            console.error('loadPlayerData failed', e);
            return null;
        } finally {
            setIsLoading(false);
        }
    }, [walletPublicKey, getUmi, findPlayerAsset]);

    const updatePlayerData = useCallback(
        async (playerData: PlayerData): Promise<string> => {
            if (!walletPublicKey || !playerAssetAddress)
                throw new Error('Player not initialized');
            const umi = getUmi();
            if (!umi) throw new Error('Umi not initialized');
            const secret1 = new Uint8Array(Buffer.from(SIGNER_KEY, 'base64'));
            const myKeypair1 = umi.eddsa.createKeypairFromSecretKey(secret1);
            const collectionSigner1 = createSignerFromKeypair(umi, myKeypair1);
            umi.use(signerIdentity(collectionSigner1));
            setIsLoading(true);
            try {
                const asset = await fetchAsset(
                    umi,
                    publicKey(playerAssetAddress)
                );
                const collection = await fetchCollection(
                    umi,
                    collectionAddress || COLLECTION_ADDRESS
                );
                const tx = await update(umi, {
                    asset: asset,
                    uri: some(await uploadMetadata(playerData)),
                    collection: collection
                }).sendAndConfirm(umi);
                const txSignature = bs58.encode(tx.signature);
                return txSignature;
            } finally {
                setIsLoading(false);
            }
        },
        [walletPublicKey, playerAssetAddress, getUmi]
    );

    const loadLeaderboardData = useCallback(async () => {
        if (!walletPublicKey) return null;
        const umi = getUmi();
        if (!umi) return null;

        const collectionPubKey = publicKey(COLLECTION_ADDRESS);

        const assets = await fetchAssetsByCollection(umi, collectionPubKey);

        const players: PlayerData[] = [];

        for (const asset of assets) {
            if (!asset.uri) continue;
            const res = await fetch(asset.uri);
            const metadata = await res.json();
            const attrs = metadata.attributes;

            const findAttr = (types: string[]) =>
                attrs.find((a: { trait_type: string }) =>
                    types.includes(a.trait_type)
                )?.value;

            players.push({
                class: findAttr(['Archetype', 'Class']) ?? 'Unknown',
                killed: Number(
                    findAttr(['Hostiles Neutralized', 'Monsters Killed']) ?? 0
                ),
                gold: Number(findAttr(['Credits', 'Gold']) ?? 0),
                exp: Number(findAttr(['Charge', 'EXP']) ?? 0),
                owner: asset.owner,
                mint: asset.publicKey
            });
        }

        return players.sort((a, b) => b.killed - a.killed);
    }, [getUmi]);

    const attackMonster = useCallback(
        async (
            currentPlayerData: PlayerData
        ): Promise<{
            monster: Hostile;
            goldEarned: number;
            expEarned: number;
            lostHp: number;
            newPlayerData: PlayerData;
            txSignature: string;
        }> => {
            const monster =
                HOSTILES[Math.floor(Math.random() * HOSTILES.length)];
            const goldEarned = Math.floor(Math.random() * 10) + 1;
            const lostHp = Math.floor(Math.random() * 11);
            const expEarned = Math.floor(Math.random() * 10) + 1;
            const newPlayerData: PlayerData = {
                ...currentPlayerData,
                killed: currentPlayerData.killed + 1,
                gold: currentPlayerData.gold + goldEarned,
                hp: currentPlayerData.hp
                    ? Math.max(currentPlayerData.hp - lostHp, 0)
                    : 100,
                exp: currentPlayerData.exp
                    ? currentPlayerData.exp + expEarned
                    : expEarned
            };

            const txSignature = playerAssetAddress
                ? await updatePlayerData(newPlayerData)
                : `cloud-${Date.now()}`;

            return {
                monster,
                goldEarned,
                expEarned,
                lostHp,
                newPlayerData,
                txSignature
            };
        },
        [playerAssetAddress, updatePlayerData]
    );

    const buyPotion = useCallback(
        async (currentPlayerData: PlayerData): Promise<PlayerData> => {
            if (currentPlayerData.hp === 100) {
                throw new Error('Shield already at maximum.');
            }

            if (currentPlayerData.gold < 10) {
                throw new Error('Not enough credits to buy energy cell');
            }

            const newHp = Math.min((currentPlayerData.hp || 0) + 20, 100);
            const newGold = currentPlayerData.gold - 10;

            const updatedPlayer: PlayerData = {
                ...currentPlayerData,
                gold: newGold,
                hp: newHp
            };

            if (playerAssetAddress) {
                await updatePlayerData(updatedPlayer);
            }

            return updatedPlayer;
        },
        [playerAssetAddress, updatePlayerData]
    );

    return {
        initializePlayer,
        loadPlayerData,
        updatePlayerData,
        createCollectionCharacter,
        loadLeaderboardData,
        attackMonster,
        findPlayerAsset,
        buyPotion,
        getSigner,
        isLoading,
        isConnected: !!walletPublicKey,
        playerAssetAddress
    };
};
