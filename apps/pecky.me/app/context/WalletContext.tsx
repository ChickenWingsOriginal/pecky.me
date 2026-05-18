"use client";

import React, {
  createContext,
  useReducer,
  useCallback,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import {
  fetchOwnedNfts,
  fetchOwnedNodeNfts,
  fetchPeckyBalance,
  checkDiscordLinkStatus,
} from "@/app/utils/walletService";
import {
  rarityLabel,
  fetchActiveNodesSorted,
  getAttachedMainNames,
  getPendingUnstakes,
  getUserStakedNodes,
  getOperatorRewards,
  getOperatorRewardsLive,
  getOperatorApyForOwner,
  isNodeActivated,
  isNodeOwner,
  type PendingUnstake,
  type UserStakeInfo,
} from "@/app/utils/nodeService";
import { fetchStakingData as fetchMeridianStake } from "@/app/utils/fetchStakingData";
import { fetchNextClaimTime as fetchMeridianNextClaim } from "@/app/utils/fetchNextClaimTime";
import { MERIDIAN_POOL } from "@/app/utils/constants";

// Types
export interface NFT {
  id: string;
  name: string;
  imageUrl?: string;
  collection?: string;
  rarity?: string;
}

export interface DelegationPoolInfo {
  poolAddress: string;
  stakedAmount: bigint;
  rewards?: bigint;
}

export interface ActiveNode {
  nodeId: string;
  name: string;
}

export interface OwnedNode {
  nodeId: string;
  name: string;
  isActivated: boolean; // Whether node is activated on-chain
  needsReset: boolean; // True if activated but owned by different wallet (ownership mismatch)
  linkedRarities: string[]; // NFT token names linked to this node
  rewards?: number; // Node operator rewards
  rewardsLive?: number; // Live operator rewards
  apy?: number; // APY for node owner
}

// Staking namespace - all staking-page specific data
export interface StakingState {
  // Meridian Pool Staking
  meridian: {
    stakedAmount: bigint | null;
    nextClaimTime: number | null;
  };

  // Pecky Node Staking
  peckyNode: {
    pendingUnstakes: PendingUnstake[];
    userStakedNodes: UserStakeInfo[];
  };

  isLoading: boolean;
}

export interface WalletState {
  // Connection
  walletAddress: string | null;
  isConnecting: boolean;
  isConnected: boolean;
  error: string | null;

  // Balances (shared across app)
  peckyBalance: bigint | null;
  supraBalance: bigint | null;

  // Staking (staking page specific data)
  staking: StakingState;

  // NFTs
  ownedNfts: NFT[] | null;
  ownedRarityNfts: string[] | null; // TOKEN_X names that user owns
  availableRarityNfts: string[] | null; // TOKEN_X names not linked to any node

  // Nodes
  allNodes: ActiveNode[] | null; // All active nodes in the network
  ownedNodes: OwnedNode[] | null;

  // Status
  isRegistered: boolean | null;
  isDiscordLinked: boolean | null;
  discordId: string | null;

  // Refresh status
  isLoadingBalances: boolean;
  isLoadingNfts: boolean;
  isLoadingNodes: boolean;
  lastBalanceRefresh: number | null;
  lastNftRefresh: number | null;
}

export type WalletAction =
  | { type: "WALLET_CONNECTING" }
  | { type: "WALLET_CONNECTED"; payload: { address: string } }
  | { type: "WALLET_DISCONNECTED" }
  | { type: "SET_PECKY_BALANCE"; payload: bigint }
  | { type: "SET_SUPRA_BALANCE"; payload: bigint }
  | { type: "SET_NFTS"; payload: NFT[] }
  | { type: "SET_OWNED_RARITY_NFTS"; payload: string[] }
  | { type: "SET_AVAILABLE_RARITY_NFTS"; payload: string[] }
  | { type: "SET_ALL_NODES"; payload: ActiveNode[] }
  | { type: "SET_OWNED_NODES"; payload: OwnedNode[] }
  | { type: "SET_REGISTRATION_STATUS"; payload: boolean }
  | {
      type: "SET_DISCORD_STATUS";
      payload: { isLinked: boolean; discordId?: string };
    }
  | { type: "SET_LOADING_BALANCES"; payload: boolean }
  | { type: "SET_LOADING_NFTS"; payload: boolean }
  | { type: "SET_LOADING_NODES"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "UPDATE_REFRESH_TIME"; payload: "balances" | "nfts" }
  // Staking actions
  | { type: "SET_STAKING_LOADING"; payload: boolean }
  | { type: "SET_MERIDIAN_STAKED_AMOUNT"; payload: bigint }
  | { type: "SET_MERIDIAN_NEXT_CLAIM_TIME"; payload: number | null }
  | { type: "SET_PENDING_UNSTAKES"; payload: PendingUnstake[] }
  | { type: "SET_USER_STAKED_NODES"; payload: UserStakeInfo[] };

const initialState: WalletState = {
  walletAddress: null,
  isConnecting: false,
  isConnected: false,
  error: null,
  peckyBalance: null,
  supraBalance: null,
  staking: {
    meridian: {
      stakedAmount: null,
      nextClaimTime: null,
    },
    peckyNode: {
      pendingUnstakes: [],
      userStakedNodes: [],
    },
    isLoading: false,
  },
  ownedNfts: null,
  ownedRarityNfts: null,
  availableRarityNfts: null,
  allNodes: null,
  ownedNodes: null,
  isRegistered: null,
  isDiscordLinked: null,
  discordId: null,
  isLoadingBalances: false,
  isLoadingNfts: false,
  isLoadingNodes: false,
  lastBalanceRefresh: null,
  lastNftRefresh: null,
};

function walletReducer(state: WalletState, action: WalletAction): WalletState {
  switch (action.type) {
    case "WALLET_CONNECTING":
      return { ...state, isConnecting: true, error: null };

    case "WALLET_CONNECTED":
      return {
        ...state,
        walletAddress: action.payload.address,
        isConnected: true,
        isConnecting: false,
        error: null,
      };

    case "WALLET_DISCONNECTED":
      return initialState;

    case "SET_PECKY_BALANCE":
      return { ...state, peckyBalance: action.payload };

    case "SET_SUPRA_BALANCE":
      return { ...state, supraBalance: action.payload };

    case "SET_NFTS":
      return { ...state, ownedNfts: action.payload };

    case "SET_OWNED_RARITY_NFTS":
      return { ...state, ownedRarityNfts: action.payload };

    case "SET_AVAILABLE_RARITY_NFTS":
      return { ...state, availableRarityNfts: action.payload };

    case "SET_ALL_NODES":
      return { ...state, allNodes: action.payload };

    case "SET_OWNED_NODES":
      return { ...state, ownedNodes: action.payload };

    case "SET_REGISTRATION_STATUS":
      return { ...state, isRegistered: action.payload };

    case "SET_DISCORD_STATUS":
      return {
        ...state,
        isDiscordLinked: action.payload.isLinked,
        discordId: action.payload.discordId || null,
      };

    case "SET_LOADING_BALANCES":
      return { ...state, isLoadingBalances: action.payload };

    case "SET_LOADING_NFTS":
      return { ...state, isLoadingNfts: action.payload };

    case "SET_LOADING_NODES":
      return { ...state, isLoadingNodes: action.payload };

    case "SET_ERROR":
      return { ...state, error: action.payload };

    case "UPDATE_REFRESH_TIME":
      if (action.payload === "balances") {
        return { ...state, lastBalanceRefresh: Date.now() };
      } else if (action.payload === "nfts") {
        return { ...state, lastNftRefresh: Date.now() };
      }
      return state;

    // Staking actions
    case "SET_STAKING_LOADING":
      return {
        ...state,
        staking: {
          ...state.staking,
          isLoading: action.payload,
        },
      };

    case "SET_MERIDIAN_STAKED_AMOUNT":
      return {
        ...state,
        staking: {
          ...state.staking,
          meridian: {
            ...state.staking.meridian,
            stakedAmount: action.payload,
          },
        },
      };

    case "SET_MERIDIAN_NEXT_CLAIM_TIME":
      return {
        ...state,
        staking: {
          ...state.staking,
          meridian: {
            ...state.staking.meridian,
            nextClaimTime: action.payload,
          },
        },
      };

    case "SET_PENDING_UNSTAKES":
      return {
        ...state,
        staking: {
          ...state.staking,
          peckyNode: {
            ...state.staking.peckyNode,
            pendingUnstakes: action.payload,
          },
        },
      };

    case "SET_USER_STAKED_NODES":
      return {
        ...state,
        staking: {
          ...state.staking,
          peckyNode: {
            ...state.staking.peckyNode,
            userStakedNodes: action.payload,
          },
        },
      };

    default:
      return state;
  }
}

interface WalletContextType {
  state: WalletState;
  dispatch: React.Dispatch<WalletAction>;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => Promise<void>;
  refreshBalances: () => Promise<void>;
  refreshNfts: () => Promise<void>;
  refreshStakingInfo: () => Promise<void>;
  refreshDiscordStatus: () => Promise<void>;
  refreshNodeOperatorData: () => Promise<void>;
  refreshOwnedNodesData: () => Promise<void>;
}

export const WalletContext = createContext<WalletContextType | undefined>(
  undefined,
);

interface WalletProviderProps {
  children: ReactNode;
}

const STAKING_CLAIM_TABLE =
  "0x68ff22fd7edc5d53bb61af22aa979170286489af715fbab3d080ed57df6717a4";

export function WalletProvider({ children }: WalletProviderProps) {
  const [state, dispatch] = useReducer(walletReducer, initialState);

  const connectWallet = useCallback(async () => {
    // This will be handled by the SupraConnect hook
    // We listen for connection events here
    dispatch({ type: "WALLET_CONNECTING" });
  }, []);

  const disconnectWallet = useCallback(async () => {
    dispatch({ type: "WALLET_DISCONNECTED" });
  }, []);

  const refreshBalances = useCallback(async () => {
    if (!state.walletAddress) return;
    dispatch({ type: "SET_LOADING_BALANCES", payload: true });
    try {
      const peckyBalance = await fetchPeckyBalance(state.walletAddress);
      dispatch({ type: "SET_PECKY_BALANCE", payload: peckyBalance });
      dispatch({ type: "UPDATE_REFRESH_TIME", payload: "balances" });
    } catch (error) {
      dispatch({
        type: "SET_ERROR",
        payload:
          error instanceof Error ? error.message : "Failed to refresh balances",
      });
    } finally {
      dispatch({ type: "SET_LOADING_BALANCES", payload: false });
    }
  }, [state.walletAddress]);

  const refreshNfts = useCallback(async () => {
    if (!state.walletAddress) return;
    dispatch({ type: "SET_LOADING_NFTS", payload: true });
    try {
      const nfts = await fetchOwnedNfts(state.walletAddress);
      dispatch({
        type: "SET_NFTS",
        payload: nfts.map((nft) => ({
          id: nft.id,
          name: nft.name,
          image: nft.image,
          rarity: rarityLabel(nft.name),
        })),
      });
      dispatch({ type: "UPDATE_REFRESH_TIME", payload: "nfts" });
    } catch (error) {
      dispatch({
        type: "SET_ERROR",
        payload:
          error instanceof Error ? error.message : "Failed to refresh NFTs",
      });
    } finally {
      dispatch({ type: "SET_LOADING_NFTS", payload: false });
    }
  }, [state.walletAddress]);

  const refreshStakingInfo = useCallback(async () => {
    if (!state.walletAddress) return;
    dispatch({ type: "SET_STAKING_LOADING", payload: true });
    try {
      // Fetch Meridian staking data
      const [meridianStaked, meridianNextClaim] = await Promise.all([
        fetchMeridianStake(state.walletAddress, MERIDIAN_POOL),
        fetchMeridianNextClaim(state.walletAddress, STAKING_CLAIM_TABLE),
      ]);

      if (meridianStaked !== null) {
        dispatch({
          type: "SET_MERIDIAN_STAKED_AMOUNT",
          payload: meridianStaked,
        });
      }

      if (meridianNextClaim !== null) {
        dispatch({
          type: "SET_MERIDIAN_NEXT_CLAIM_TIME",
          payload: meridianNextClaim,
        });
      }

      // Fetch Pecky Node staking data
      const [pendingUnstakes, userStakedNodes] = await Promise.all([
        getPendingUnstakes(state.walletAddress),
        getUserStakedNodes(state.walletAddress),
      ]);

      dispatch({
        type: "SET_PENDING_UNSTAKES",
        payload: pendingUnstakes,
      });

      dispatch({
        type: "SET_USER_STAKED_NODES",
        payload: userStakedNodes,
      });
    } catch (error) {
      console.error("Failed to refresh staking info:", error);
      dispatch({
        type: "SET_ERROR",
        payload:
          error instanceof Error
            ? error.message
            : "Failed to refresh staking info",
      });
    } finally {
      dispatch({ type: "SET_STAKING_LOADING", payload: false });
    }
  }, [state.walletAddress]);

  const refreshDiscordStatus = useCallback(async () => {
    if (!state.walletAddress) return;
    try {
      const discordStatus = await checkDiscordLinkStatus(state.walletAddress);
      dispatch({
        type: "SET_DISCORD_STATUS",
        payload: discordStatus,
      });
    } catch (error) {
      console.error("Failed to refresh Discord status:", error);
      dispatch({
        type: "SET_ERROR",
        payload:
          error instanceof Error
            ? error.message
            : "Failed to refresh Discord status",
      });
    }
  }, [state.walletAddress]);

  const refreshOwnedNodesData = useCallback(async () => {
    if (!state.walletAddress) return;

    dispatch({ type: "SET_LOADING_NODES", payload: true });
    try {
      const walletAddress = state.walletAddress;

      // Fetch owned node NFTs and all active nodes
      const [ownedNodeTokenNames, allNodes] = await Promise.all([
        fetchOwnedNodeNfts(walletAddress),
        fetchActiveNodesSorted(),
      ]);

      // Store all active nodes
      dispatch({ type: "SET_ALL_NODES", payload: allNodes });

      // For ALL owned node NFTs, check activation status and fetch details
      const ownedNodesWithLinked: any[] = [];
      console.log(
        `[refreshOwnedNodesData] Checking ${ownedNodeTokenNames.length} owned node NFTs for wallet ${walletAddress}`,
      );

      for (let i = 0; i < ownedNodeTokenNames.length; i++) {
        const nodeId = ownedNodeTokenNames[i];
        if (i > 0) await new Promise((resolve) => setTimeout(resolve, 10));

        console.log(`[refreshOwnedNodesData] Checking node ${nodeId}...`);

        // Check if node is activated on-chain
        const activated = await isNodeActivated(nodeId);
        console.log(
          `[refreshOwnedNodesData] ${nodeId} - isActivated: ${activated}`,
        );

        // For activated nodes, check if there's an ownership mismatch
        let needsReset = false;
        if (activated) {
          // Check if current wallet is the registered owner on-chain
          const isOwner = await isNodeOwner(nodeId, walletAddress);
          console.log(
            `[refreshOwnedNodesData] ${nodeId} - isNodeOwner: ${isOwner} (checking wallet ${walletAddress})`,
          );

          // If node is activated but wallet is NOT the registered owner, needs reset
          needsReset = !isOwner;
          console.log(
            `[refreshOwnedNodesData] ${nodeId} - needsReset: ${needsReset} (activated but not the owner)`,
          );
        }

        // Find node name from allNodes if activated, otherwise use nodeId
        const activeNode = allNodes.find((node: any) => node.nodeId === nodeId);
        const nodeName = activeNode?.name || nodeId;

        // Fetch linked rarities only for activated nodes
        const linkedNames = activated ? await getAttachedMainNames(nodeId) : [];

        ownedNodesWithLinked.push({
          nodeId,
          name: nodeName,
          isActivated: activated,
          needsReset,
          linkedRarities: linkedNames,
        });

        console.log(
          `[refreshOwnedNodesData] ${nodeId} - Final state: { isActivated: ${activated}, needsReset: ${needsReset} }`,
        );
      }

      console.log(
        `[refreshOwnedNodesData] Final ownedNodes:`,
        ownedNodesWithLinked,
      );

      dispatch({ type: "SET_OWNED_NODES", payload: ownedNodesWithLinked });
    } catch (error) {
      console.error("Failed to refresh owned nodes data:", error);
      dispatch({
        type: "SET_ERROR",
        payload:
          error instanceof Error
            ? error.message
            : "Failed to refresh owned nodes data",
      });
    } finally {
      dispatch({ type: "SET_LOADING_NODES", payload: false });
    }
  }, [state.walletAddress]);

  // Use ref to access current state without causing dependency issues
  const stateRef = useRef(state);
  stateRef.current = state;

  const refreshNodeOperatorData = useCallback(async () => {
    // Access current state via ref to avoid closure issues
    const currentOwnedNodes = stateRef.current.ownedNodes;
    if (!currentOwnedNodes || currentOwnedNodes.length === 0) return;

    try {
      const updatedNodes: OwnedNode[] = [];

      for (let i = 0; i < currentOwnedNodes.length; i++) {
        const node = currentOwnedNodes[i];
        if (i > 0) await new Promise((resolve) => setTimeout(resolve, 10));

        // Only fetch operator data for activated nodes
        if (node.isActivated) {
          const [rewards, rewardsLive, apy] = await Promise.all([
            getOperatorRewards(node.nodeId),
            getOperatorRewardsLive(node.nodeId),
            getOperatorApyForOwner(node.nodeId),
          ]);

          updatedNodes.push({
            ...node,
            rewards,
            rewardsLive,
            apy,
          });
        } else {
          // Keep unactivated nodes as-is
          updatedNodes.push(node);
        }
      }

      dispatch({ type: "SET_OWNED_NODES", payload: updatedNodes });
    } catch (error) {
      console.error("Failed to refresh node operator data:", error);
    }
  }, []); // Stable function - uses ref to access current state

  // When wallet connects, fetch: 1) balance, 2) NFTs, 3) all nodes in parallel
  // Then: 4) owned nodes, 5) linked NFTs per node in parallel
  // Then: calculate available NFTs
  useEffect(() => {
    if (!state.walletAddress) return;

    const walletAddress = state.walletAddress;

    (async () => {
      try {
        // PHASE 1: Parallel fetch - Rarity NFTs, Node NFTs, and all active nodes
        dispatch({ type: "SET_LOADING_NFTS", payload: true });
        dispatch({ type: "SET_LOADING_NODES", payload: true });

        const [nfts, ownedNodeTokenNames, allNodes] = await Promise.all([
          fetchOwnedNfts(walletAddress),
          fetchOwnedNodeNfts(walletAddress),
          fetchActiveNodesSorted(),
        ]);

        // Store all active nodes in context
        dispatch({ type: "SET_ALL_NODES", payload: allNodes });

        // Update NFTs in state
        dispatch({
          type: "SET_NFTS",
          payload: nfts.map((nft) => ({
            id: nft.id,
            name: nft.name,
            image: nft.image,
            rarity: rarityLabel(nft.name),
          })),
        });

        // Extract rarity NFT names from owned NFTs
        const ownedRarityNames = nfts
          .map((nft) => nft.name)
          .filter((name) => /^TOKEN_\d+$/.test(name));

        dispatch({ type: "SET_OWNED_RARITY_NFTS", payload: ownedRarityNames });

        // PHASE 2: For ALL owned node NFTs, check activation status and fetch details
        const ownedNodesWithLinked: OwnedNode[] = [];
        console.log(
          `[WalletContext] Checking ${ownedNodeTokenNames.length} owned node NFTs for wallet ${walletAddress}`,
        );

        for (let i = 0; i < ownedNodeTokenNames.length; i++) {
          const nodeId = ownedNodeTokenNames[i];
          if (i > 0) await new Promise((resolve) => setTimeout(resolve, 10)); // 10ms delay

          console.log(`[WalletContext] Checking node ${nodeId}...`);

          // Check if node is activated on-chain
          const activated = await isNodeActivated(nodeId);
          console.log(`[WalletContext] ${nodeId} - isActivated: ${activated}`);

          // For activated nodes, check if there's an ownership mismatch
          let needsReset = false;
          if (activated) {
            // Check if current wallet is the registered owner on-chain
            const isOwner = await isNodeOwner(nodeId, walletAddress);
            console.log(
              `[WalletContext] ${nodeId} - isNodeOwner: ${isOwner} (checking wallet ${walletAddress})`,
            );

            // If node is activated but wallet is NOT the registered owner, needs reset
            needsReset = !isOwner;
            console.log(
              `[WalletContext] ${nodeId} - needsReset: ${needsReset} (activated but not the owner)`,
            );
          }

          // Find node name from allNodes if activated, otherwise use nodeId
          const activeNode = allNodes.find((node) => node.nodeId === nodeId);
          const nodeName = activeNode?.name || nodeId;

          // Fetch linked rarities only for activated nodes
          const linkedNames = activated
            ? await getAttachedMainNames(nodeId)
            : [];

          ownedNodesWithLinked.push({
            nodeId,
            name: nodeName,
            isActivated: activated,
            needsReset,
            linkedRarities: linkedNames,
          });

          console.log(
            `[WalletContext] ${nodeId} - Final state: { isActivated: ${activated}, needsReset: ${needsReset} }`,
          );
        }

        console.log(`[WalletContext] Final ownedNodes:`, ownedNodesWithLinked);

        dispatch({ type: "SET_OWNED_NODES", payload: ownedNodesWithLinked });

        // PHASE 3: Calculate available NFTs
        const allLinkedNfts = new Set(
          ownedNodesWithLinked.flatMap((node) => node.linkedRarities),
        );
        const availableRarities = ownedRarityNames.filter(
          (name) => !allLinkedNfts.has(name),
        );

        dispatch({
          type: "SET_AVAILABLE_RARITY_NFTS",
          payload: availableRarities,
        });

        console.log("Wallet data fetched:", {
          ownedRarityNames,
          ownedNodeTokenNames,
          ownedNodes: ownedNodesWithLinked,
          availableRarities,
        });

        // Fetch staking data (non-blocking)
        refreshStakingInfo();
      } catch (error) {
        console.error("Failed to fetch wallet data:", error);
        dispatch({
          type: "SET_ERROR",
          payload:
            error instanceof Error
              ? error.message
              : "Failed to fetch wallet data",
        });
      } finally {
        dispatch({ type: "SET_LOADING_NFTS", payload: false });
        dispatch({ type: "SET_LOADING_NODES", payload: false });
      }
    })();
  }, [state.walletAddress, refreshStakingInfo]);

  // Fetch node operator data when owned nodes are loaded
  useEffect(() => {
    if (state.ownedNodes && state.ownedNodes.length > 0) {
      refreshNodeOperatorData();
    }
  }, [state.ownedNodes?.length, refreshNodeOperatorData]);

  // Auto-refresh node operator data and staking rewards every 30 seconds
  useEffect(() => {
    const hasOwnedNodes = state.ownedNodes && state.ownedNodes.length > 0;
    const hasUserStakes = state.staking.peckyNode.userStakedNodes.length > 0;

    if (!hasOwnedNodes && !hasUserStakes) return;

    const interval = setInterval(async () => {
      try {
        if (hasOwnedNodes) {
          await refreshNodeOperatorData();
        }
        if (hasUserStakes) {
          refreshStakingInfo();
        }
      } catch (error) {
        console.error("Failed to refresh rewards:", error);
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [
    state.ownedNodes?.length,
    state.staking.peckyNode.userStakedNodes.length,
    refreshNodeOperatorData,
    refreshStakingInfo,
  ]);

  return (
    <WalletContext.Provider
      value={{
        state,
        dispatch,
        connectWallet,
        disconnectWallet,
        refreshBalances,
        refreshNfts,
        refreshStakingInfo,
        refreshDiscordStatus,
        refreshNodeOperatorData,
        refreshOwnedNodesData,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = React.useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
}
