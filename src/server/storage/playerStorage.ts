import { redis } from "@devvit/web/server";

export interface PlayerStats {
    username: string;

    gamesPlayed: number;

    bestScore: number;

    totalScore: number;

    highestWave: number;

    highestCombo: number;

    longestSurvival: number;

    totalPickups: number;   // NEW

    phaseUses: number;      // NEW

    achievements: string[];

    updatedAt: number;

    totalPhaseUses:number;

    totalSurvival:number;

    totalCombo:number;

    totalWaves:number;
}

const playerKey = (username: string) => `player:${username}`;

export async function getPlayer(
  username: string
): Promise<PlayerStats> {
  const json = await redis.get(playerKey(username));

  if (json) {
    return JSON.parse(json) as PlayerStats;
  }

  return {
    username,

    gamesPlayed: 0,

    bestScore: 0,

    totalScore: 0,

    highestWave: 0,

    highestCombo: 0,

    longestSurvival: 0,
    totalPickups: 0,   // NEW

    phaseUses: 0,      // NEW
    achievements: [],

    totalPhaseUses: 0,
    totalSurvival: 0,
    totalCombo: 0,
    totalWaves: 0,

    updatedAt: Date.now(),
  };
}

export async function savePlayer(
  player: PlayerStats
): Promise<void> {
  player.updatedAt = Date.now();

  await redis.set(
    playerKey(player.username),
    JSON.stringify(player)
  );
}