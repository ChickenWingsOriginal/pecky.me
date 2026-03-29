"use client";

import { useState } from "react";
import { css } from "@/styled-system/css";
import { RetroBox } from "../RetroBox";
import { useTranslations } from "next-intl";
import { rarityLabel } from "@/app/utils/nodeService";

// Map 3-letter location codes to readable names
const LOCATION_LABELS: Record<string, string> = {
  ABV: "Abuja",
  ADD: "Addis Ababa",
  AMS: "Amsterdam",
  ATH: "Athens",
  BCN: "Barcelona",
  BER: "Berlin",
  BKK: "Bangkok",
  BOG: "Bogotá",
  BOM: "Mumbai",
  BOS: "Boston",
  BRU: "Brussels",
  BUE: "Buenos Aires",
  CAI: "Cairo",
  CHI: "Chicago",
  CPH: "Copenhagen",
  DEL: "Delhi",
  DIY: "Diyarbakır",
  DOH: "Doha",
  DUB: "Dublin",
  DXB: "Dubai",
  FRA: "Frankfurt",
  HEL: "Helsinki",
  HKG: "Hong Kong",
  IST: "Istanbul",
  JNB: "Johannesburg",
  KOK: "Kochi",
  LAX: "Los Angeles",
  LIM: "Lima",
  LIS: "Lisbon",
  LON: "London",
  MAD: "Madrid",
  MEX: "Mexico City",
  MIA: "Miami",
  MIL: "Milan",
  MNL: "Manila",
  MUC: "Munich",
  NBO: "Nairobi",
  OSL: "Oslo",
  PAR: "Paris",
  PRG: "Prague",
  RIO: "Rio de Janeiro",
  ROM: "Rome",
  SAO: "São Paulo",
  SCL: "Santiago",
  SEA: "Seattle",
  SFO: "San Francisco",
  SGP: "Singapore",
  STO: "Stockholm",
  SYD: "Sydney",
  TYO: "Tokyo",
  VIE: "Vienna",
  VLC: "Valencia",
  WAW: "Warsaw",
  YTO: "Toronto",
  YVR: "Vancouver",
  ZRH: "Zurich",
};

function getLocationLabel(code: string): string {
  return LOCATION_LABELS[code] || code;
}

interface RarityNFT {
  tokenName: string;
  rarity: string;
}

interface NodeWithData {
  nodeId: string;
  name: string;
  isActivated: boolean;
  needsReset: boolean;
  rewards?: number;
  rewardsLive?: number;
  apy?: number;
  linkedRarities?: RarityNFT[];
  availableRarities?: RarityNFT[];
}

interface PeckyNodeOwnedProps {
  walletAddress: string | null;
  isLoadingNodes: boolean;
  ownedNodes: NodeWithData[];
  handleRefreshNode: (nodeId: string) => void;
  handleClaimRewards: (nodeId: string) => void;
  isClaimingRewards: boolean;
  claimingNodeId: string | null;
  handleUnlinkRarity: (nodeId: string, tokenName: string) => void;
  isUnlinking: boolean;
  handleLinkRarity: (nodeId: string, tokenName: string) => void;
  isLinking: boolean;
  handleActivateNode: (
    nodeId: string,
    displayName: string,
    location: string,
  ) => void;
  isActivatingNode: boolean;
  activatingNodeId: string | null;
  handleResetNode: (nodeId: string) => void;
  isResettingNode: boolean;
  resettingNodeId: string | null;
  availableLocations: string[];
}

export function PeckyNodeOwned({
  walletAddress,
  isLoadingNodes,
  ownedNodes,
  handleRefreshNode,
  handleClaimRewards,
  isClaimingRewards,
  claimingNodeId,
  handleUnlinkRarity,
  isUnlinking,
  handleLinkRarity,
  isLinking,
  handleActivateNode,
  isActivatingNode,
  activatingNodeId,
  handleResetNode,
  isResettingNode,
  resettingNodeId,
  availableLocations,
}: PeckyNodeOwnedProps) {
  const t = useTranslations("staking.peckyNode.owned");

  console.log(`[PeckyNodeOwned] Received ${ownedNodes.length} owned nodes:`, ownedNodes.map(n => ({
    nodeId: n.nodeId,
    isActivated: n.isActivated,
    needsReset: n.needsReset
  })));

  // State for activation form inputs (keyed by nodeId)
  const [activationForms, setActivationForms] = useState<
    Record<string, { displayName: string; location: string }>
  >({});

  // Initialize form values for a node if not already set
  const getFormValues = (nodeId: string) => {
    if (!activationForms[nodeId]) {
      // Smart defaults: display name as nodeId (e.g., "TOKEN_23"), location as first available
      const defaultDisplayName = nodeId;
      const defaultLocation = availableLocations[0] || "";
      setActivationForms((prev) => ({
        ...prev,
        [nodeId]: {
          displayName: defaultDisplayName,
          location: defaultLocation,
        },
      }));
      return { displayName: defaultDisplayName, location: defaultLocation };
    }
    return activationForms[nodeId];
  };

  const updateFormValue = (
    nodeId: string,
    field: "displayName" | "location",
    value: string,
  ) => {
    setActivationForms((prev) => ({
      ...prev,
      [nodeId]: { ...getFormValues(nodeId), [field]: value },
    }));
  };

  return (
    <>
      <RetroBox startOpen={false}>
        <RetroBox.Title showToggle>{t("infoTitle")}</RetroBox.Title>
        <RetroBox.Content>
          <div
            className={css({
              fontSize: "13px",
              color: "#4a2c00",
              lineHeight: "1.7",
            })}
          >
            <div className={css({ fontWeight: "600", mb: "6px", mt: "12px" })}>
              {t("activationTitle")}
            </div>
            <ul
              className={css({
                pl: "20px",
                m: "0 0 8px 0",
                lineHeight: "1.5",
                fontSize: "12px",
              })}
            >
              <li>{t("activationReq1")}</li>
              <li>
                {t("activationReq2")}
                <ul
                  className={css({
                    pl: "20px",
                    mt: "4px",
                    mb: "4px",
                  })}
                >
                  <li>{t("activationLP1")}</li>
                  <li>{t("activationLP2")}</li>
                  <li>{t("activationLP3")}</li>
                </ul>
              </li>
            </ul>

            <div
              className={css({
                bg: "#fff3e8",
                p: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #ffb84d",
                mb: "12px",
                fontSize: "12px",
              })}
            >
              <div
                className={css({
                  fontWeight: "600",
                  mb: "4px",
                  color: "#c55000",
                })}
              >
                {t("warningTitle")}
              </div>
              <div className={css({ color: "#8a4000" })}>
                {t("warningText")}
                <ul className={css({ pl: "20px", m: "4px 0 0 0" })}>
                  <li>{t("warningPoint1")}</li>
                  <li>{t("warningPoint2")}</li>
                  <li>{t("warningPoint3")}</li>
                </ul>
              </div>
            </div>

            <div className={css({ fontWeight: "600", mb: "6px", mt: "12px" })}>
              {t("boostingTitle")}
            </div>
            <ul
              className={css({
                pl: "20px",
                m: "0 0 8px 0",
                lineHeight: "1.5",
                fontSize: "12px",
              })}
            >
              <li>{t("boostingText1")}</li>
              <li>
                {t("boostingText2")}
                <ul className={css({ pl: "20px", mt: "4px", mb: "4px" })}>
                  <li>{t("boostCommon")}</li>
                  <li>{t("boostRare")}</li>
                  <li>{t("boostEpic")}</li>
                  <li>{t("boostLegendary")}</li>
                  <li>{t("boostMythic")}</li>
                </ul>
              </li>
              <li>{t("boostingText3")}</li>
              <li>{t("boostingText4")}</li>
            </ul>

            <div className={css({ fontWeight: "600", mb: "6px", mt: "12px" })}>
              {t("rewardsTitle")}
            </div>
            <ul
              className={css({
                pl: "20px",
                m: "0 0 8px 0",
                lineHeight: "1.5",
                fontSize: "12px",
              })}
            >
              <li>
                {t("rewardsText1")}
                <ul className={css({ pl: "20px", mt: "4px", mb: "4px" })}>
                  <li>{t("rewardsPoint1")}</li>
                  <li>{t("rewardsPoint2")}</li>
                </ul>
              </li>
              <li>{t("rewardsText2")}</li>
              <li>{t("rewardsText3")}</li>
            </ul>

            <div className={css({ fontWeight: "600", mb: "6px", mt: "12px" })}>
              {t("habitsTitle")}
            </div>
            <ul
              className={css({
                pl: "20px",
                m: "0",
                lineHeight: "1.5",
                fontSize: "12px",
              })}
            >
              <li>{t("habit1")}</li>
              <li>{t("habit2")}</li>
              <li>{t("habit3")}</li>
              <li>{t("habit4")}</li>
            </ul>
          </div>
        </RetroBox.Content>
      </RetroBox>

      <RetroBox>
        <div className={css({ textAlign: "center", mb: "20px" })}>
          <h2
            className={css({
              fontSize: "24px",
              fontWeight: "700",
              color: "#a06500",
            })}
          >
            {t("title")}
          </h2>
        </div>

        {!walletAddress ? (
          <div
            className={css({
              textAlign: "center",
              p: "24px",
              color: "#b48512",
              fontSize: "13px",
            })}
          >
            {t("connectWallet")}
          </div>
        ) : isLoadingNodes ? (
          <div
            className={css({
              textAlign: "center",
              p: "24px",
              color: "#b48512",
              fontSize: "13px",
            })}
          >
            {t("loading")}
          </div>
        ) : ownedNodes.length > 0 ? (
          <div
            className={css({
              display: "flex",
              flexDir: "column",
              gap: "12px",
            })}
          >
            {ownedNodes.map((node) => {
              const formValues = getFormValues(node.nodeId);
              const rarity = rarityLabel(node.nodeId);

              return (
                <div
                  key={node.nodeId}
                  className={css({
                    p: "16px",
                    bg: "#fffbe8",
                    borderRadius: "12px",
                    border: node.isActivated
                      ? "2px solid #ffaa00"
                      : "2px solid #ccc",
                  })}
                >
                  <div
                    className={css({
                      position: "relative",
                      w: "100%",
                      mb: "12px",
                      borderRadius: "8px",
                      overflow: "hidden",
                    })}
                  >
                    <img
                      src={`https://smartnft.pecky.me/animation/pecky-node/${node.nodeId}.gif?cb=${Math.floor(Date.now() / (15 * 60 * 1000)) * (15 * 60 * 1000)}`}
                      alt={node.name}
                      loading="lazy"
                      className={css({
                        w: "100%",
                        objectFit: "cover",
                      })}
                    />
                  </div>
                  <div className={css({ mb: "12px" })}>
                    <div
                      className={css({
                        fontSize: "14px",
                        fontWeight: "700",
                        color: "#a06500",
                        mb: "4px",
                      })}
                    >
                      {node.name}
                    </div>
                    <div
                      className={css({
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      })}
                    >
                      <div
                        className={css({ fontSize: "12px", color: "#b48512" })}
                      >
                        ID: {node.nodeId} — {rarity}
                      </div>
                      {node.isActivated && (
                        <button
                          onClick={() => handleRefreshNode(node.nodeId)}
                          className={css({
                            fontSize: "11px",
                            px: "8px",
                            py: "2px",
                            bg: "white",
                            border: "1px solid #ffaa00",
                            borderRadius: "4px",
                            color: "#ff7700",
                            fontWeight: "600",
                            cursor: "pointer",
                            transition: "opacity 0.2s ease",
                            _hover: {
                              bg: "#fff9f0",
                            },
                          })}
                        >
                          ↻
                        </button>
                      )}
                    </div>
                  </div>

                  {!node.isActivated ? (
                    // UNACTIVATED NODE - Show activation form
                    <>
                      <div
                        className={css({
                          bg: "#fff3e8",
                          p: "10px 12px",
                          borderRadius: "8px",
                          border: "1px solid #ffb84d",
                          mb: "12px",
                          fontSize: "12px",
                          fontWeight: "600",
                          color: "#c55000",
                          textAlign: "center",
                        })}
                      >
                        Node Not Activated
                      </div>

                      <div className={css({ mb: "12px" })}>
                        <label
                          className={css({
                            display: "block",
                            fontSize: "12px",
                            fontWeight: "600",
                            color: "#513d0a",
                            mb: "6px",
                          })}
                        >
                          Display Name
                        </label>
                        <input
                          type="text"
                          value={formValues.displayName}
                          onChange={(e) =>
                            updateFormValue(
                              node.nodeId,
                              "displayName",
                              e.target.value,
                            )
                          }
                          placeholder="Enter node display name"
                          className={css({
                            w: "100%",
                            p: "8px 12px",
                            fontSize: "13px",
                            border: "2px solid #ffaa00",
                            borderRadius: "8px",
                            bg: "white",
                            color: "#513d0a",
                            fontWeight: "500",
                            outline: "none",
                            _focus: {
                              borderColor: "#ff7700",
                            },
                          })}
                        />
                      </div>

                      <div className={css({ mb: "12px" })}>
                        <label
                          className={css({
                            display: "block",
                            fontSize: "12px",
                            fontWeight: "600",
                            color: "#513d0a",
                            mb: "6px",
                          })}
                        >
                          Location
                        </label>
                        <select
                          value={formValues.location}
                          onChange={(e) =>
                            updateFormValue(
                              node.nodeId,
                              "location",
                              e.target.value,
                            )
                          }
                          className={css({
                            w: "100%",
                            p: "8px 12px",
                            fontSize: "13px",
                            border: "2px solid #ffaa00",
                            borderRadius: "8px",
                            bg: "white",
                            color: "#513d0a",
                            fontWeight: "500",
                            outline: "none",
                            cursor: "pointer",
                            _focus: {
                              borderColor: "#ff7700",
                            },
                          })}
                        >
                          {availableLocations.map((loc) => (
                            <option key={loc} value={loc}>
                              {`${getLocationLabel(loc)} (${loc})`}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        onClick={() =>
                          handleActivateNode(
                            node.nodeId,
                            formValues.displayName,
                            formValues.location,
                          )
                        }
                        disabled={
                          isActivatingNode ||
                          !formValues.displayName ||
                          !formValues.location
                        }
                        className={css({
                          w: "100%",
                          fontSize: "13px",
                          px: "16px",
                          py: "10px",
                          bg: "linear-gradient(to right, #ffaa00, #ff7700)",
                          border: "none",
                          borderRadius: "8px",
                          color: "white",
                          fontWeight: "700",
                          cursor:
                            isActivatingNode ||
                            !formValues.displayName ||
                            !formValues.location
                              ? "not-allowed"
                              : "pointer",
                          opacity:
                            isActivatingNode ||
                            !formValues.displayName ||
                            !formValues.location
                              ? 0.4
                              : 1,
                          transition: "opacity 0.2s ease",
                        })}
                      >
                        {isActivatingNode && activatingNodeId === node.nodeId
                          ? "Activating..."
                          : "Activate Node"}
                      </button>
                    </>
                  ) : (
                    // ACTIVATED NODE - Show operator rewards and NFT linking
                    <>
                      <div
                        className={css({
                          fontSize: "12px",
                          color: "#b48512",
                          mb: "6px",
                        })}
                      >
                        {t("operatorApy")}{" "}
                        <strong>{(node.apy ?? 0).toFixed(2)}%</strong>
                      </div>
                      <div
                        className={css({
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: "12px",
                          fontWeight: "600",
                          color: "#ff7700",
                          mb: "12px",
                        })}
                      >
                        <div>
                          {t("operatorRewards")}{" "}
                          <strong>
                            {(node.rewardsLive ?? 0).toLocaleString("en-US", {
                              maximumFractionDigits: 2,
                            })}{" "}
                            $Pecky
                          </strong>
                        </div>
                        <button
                          onClick={() => handleClaimRewards(node.nodeId)}
                          disabled={
                            !(node.rewardsLive && node.rewardsLive > 0) ||
                            isClaimingRewards
                          }
                          className={css({
                            fontSize: "11px",
                            px: "12px",
                            py: "4px",
                            bg: "linear-gradient(to right, #ffaa00, #ff7700)",
                            border: "none",
                            borderRadius: "6px",
                            color: "white",
                            fontWeight: "600",
                            cursor:
                              !(node.rewardsLive && node.rewardsLive > 0) ||
                              isClaimingRewards
                                ? "not-allowed"
                                : "pointer",
                            opacity:
                              !(node.rewardsLive && node.rewardsLive > 0) ||
                              isClaimingRewards
                                ? 0.4
                                : 1,
                            transition: "opacity 0.2s ease",
                          })}
                        >
                          {isClaimingRewards && claimingNodeId === node.nodeId
                            ? t("claiming")
                            : t("claim")}
                        </button>
                      </div>

                      {node.needsReset && (
                        <div
                          className={css({
                            mb: "12px",
                            p: "12px",
                            bg: "#fff3e8",
                            borderRadius: "8px",
                            border: "1px solid #ffb84d",
                          })}
                        >
                          <div
                            className={css({
                              fontSize: "12px",
                              fontWeight: "600",
                              color: "#c55000",
                              mb: "8px",
                            })}
                          >
                            ⚠️ {t("ownershipMismatchTitle")}
                          </div>
                          <div
                            className={css({
                              fontSize: "12px",
                              color: "#8a4000",
                              mb: "10px",
                            })}
                          >
                            {t("ownershipMismatchText")}
                          </div>
                          <div
                            className={css({
                              fontSize: "11px",
                              color: "#b87700",
                              fontStyle: "italic",
                              mb: "12px",
                            })}
                          >
                            {t("resetWarning")}
                          </div>
                          <button
                            onClick={() => handleResetNode(node.nodeId)}
                            disabled={isResettingNode}
                            className={css({
                              w: "100%",
                              fontSize: "13px",
                              px: "16px",
                              py: "8px",
                              bg: "#ff7700",
                              border: "none",
                              borderRadius: "6px",
                              color: "white",
                              fontWeight: "600",
                              cursor: isResettingNode ? "not-allowed" : "pointer",
                              opacity: isResettingNode ? 0.4 : 1,
                              transition: "opacity 0.2s ease",
                              _hover: {
                                bg: "#ff8800",
                              },
                            })}
                          >
                            {isResettingNode && resettingNodeId === node.nodeId
                              ? t("resetting")
                              : t("resetNode")}
                          </button>
                        </div>
                      )}

                      {node.linkedRarities &&
                        node.linkedRarities.length > 0 && (
                          <div
                            className={css({
                              mb: "12px",
                              pb: "12px",
                              borderBottom: "1px dashed #ffd36e",
                            })}
                          >
                            <div
                              className={css({
                                fontSize: "12px",
                                fontWeight: "600",
                                color: "#513d0a",
                                mb: "8px",
                              })}
                            >
                              {t("unlinkRarityTitle")}
                            </div>
                            {node.linkedRarities.map((rarity) => (
                              <div
                                key={`${node.nodeId}-linked-${rarity.tokenName}`}
                                className={css({
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  mb: "6px",
                                  p: "8px",
                                  bg: "#fff",
                                  borderRadius: "8px",
                                })}
                              >
                                <div
                                  className={css({
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    color: "#a06500",
                                  })}
                                >
                                  {rarity.tokenName} — {rarity.rarity}
                                </div>
                                <button
                                  onClick={() =>
                                    handleUnlinkRarity(
                                      node.nodeId,
                                      rarity.tokenName,
                                    )
                                  }
                                  disabled={isUnlinking}
                                  className={css({
                                    fontSize: "11px",
                                    px: "8px",
                                    py: "4px",
                                    bg: "white",
                                    border: "1px solid #ff7700",
                                    borderRadius: "6px",
                                    color: "#ff7700",
                                    fontWeight: "600",
                                    cursor: isUnlinking
                                      ? "not-allowed"
                                      : "pointer",
                                  })}
                                >
                                  {isUnlinking ? t("unlinking") : t("unlink")}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                      {node.availableRarities &&
                        node.availableRarities.length > 0 && (
                          <div className={css({ mb: "12px" })}>
                            <div
                              className={css({
                                fontSize: "12px",
                                fontWeight: "600",
                                color: "#513d0a",
                                mb: "8px",
                              })}
                            >
                              {t("linkRarityTitle")}
                            </div>
                            {node.availableRarities.map((rarity) => (
                              <div
                                key={`${node.nodeId}-available-${rarity.tokenName}`}
                                className={css({
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  mb: "6px",
                                  p: "8px",
                                  bg: "#fff",
                                  borderRadius: "8px",
                                })}
                              >
                                <div className={css({ flex: "1" })}>
                                  <div
                                    className={css({
                                      fontSize: "12px",
                                      fontWeight: "600",
                                      color: "#a06500",
                                    })}
                                  >
                                    {rarity.tokenName} — {rarity.rarity}
                                  </div>
                                </div>
                                <button
                                  onClick={() =>
                                    handleLinkRarity(
                                      node.nodeId,
                                      rarity.tokenName,
                                    )
                                  }
                                  disabled={isLinking}
                                  className={css({
                                    fontSize: "11px",
                                    px: "8px",
                                    py: "4px",
                                    bg: "linear-gradient(to right, #ffaa00, #ff7700)",
                                    border: "none",
                                    borderRadius: "6px",
                                    color: "white",
                                    fontWeight: "600",
                                    cursor: isLinking
                                      ? "not-allowed"
                                      : "pointer",
                                  })}
                                >
                                  {isLinking ? t("linking") : t("link")}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className={css({
              textAlign: "center",
              p: "24px",
              color: "#b48512",
              fontSize: "13px",
            })}
          >
            {t("noNodes")}
            <br />
            {t("getNodeAt")}{" "}
            <a
              href="https://crystara.trade/trade/peckynode"
              target="_blank"
              rel="noopener noreferrer"
              className={css({
                color: "#ff7700",
                fontWeight: "600",
                textDecoration: "underline",
                _hover: {
                  color: "#ffaa00",
                },
              })}
            >
              {t("crystara")}
            </a>
          </div>
        )}
      </RetroBox>
    </>
  );
}
