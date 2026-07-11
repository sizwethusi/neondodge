import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import { getPlayer, savePlayer } from "../storage/playerStorage";
import type {
  DecrementResponse,
  IncrementResponse,
  InitResponse,
} from '../../shared/api';

interface GameResult {
  score: number;
  wave: number;
  combo: number;
  survivalTime: number;

      pickups: number;
    phaseUses: number;
}

type ErrorResponse = {
  status: 'error';
  message: string;
};




export const api = new Hono();

api.get("/player", async (c) => {
  const username = await reddit.getCurrentUsername();

  if (!username) {
    return c.json(
      {
        status: "error",
        message: "User not found",
      },
      400
    );
  }

  const player = await getPlayer(username);

      return c.json({
        ...player,

        progress: {
            first_run: player.gamesPlayed,

            games25: player.gamesPlayed,

            collector100: player.totalPickups,

            score10000: player.bestScore,

            wave5: player.highestWave,

            combo20: player.highestCombo,

            survivor: Math.floor(player.longestSurvival),

            phase100: player.totalPhaseUses,
        },
    });
});

api.get('/init', async (c) => {
  const { postId } = context;

  if (!postId) {
    console.error('API Init Error: postId not found in devvit context');
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const [count, username] = await Promise.all([
      redis.get('count'),
      reddit.getCurrentUsername(),
    ]);

    return c.json<InitResponse>({
      type: 'init',
      postId: postId,
      count: count ? parseInt(count) : 0,
      username: username ?? 'anonymous',
    });
  } catch (error) {
    console.error(`API Init Error for post ${postId}:`, error);
    let errorMessage = 'Unknown error during initialization';
    if (error instanceof Error) {
      errorMessage = `Initialization failed: ${error.message}`;
    }
    return c.json<ErrorResponse>(
      { status: 'error', message: errorMessage },
      400
    );
  }
});

type LeaderboardEntry = {
  username: string;
  score: number;
};

const LEADERBOARD_KEY = "leaderboard";

api.post("/submit-score", async (c) => {
  const username = await reddit.getCurrentUsername();

  const body = await c.req.json();

  const score = Number(body.score ?? 0);

  if (!username) {
    return c.json(
      {
        status: "error",
        message: "No username",
      },
      400
    );
  }

  const current = await redis.get(LEADERBOARD_KEY);

  let board: LeaderboardEntry[] = current
    ? JSON.parse(current)
    : [];

  const existing = board.find((x) => x.username === username);

  if (!existing) {
    board.push({
      username,
      score,
    });
  } else if (score > existing.score) {
    existing.score = score;
  }

  board.sort((a, b) => b.score - a.score);

  board = board.slice(0, 100);

  await redis.set(
    LEADERBOARD_KEY,
    JSON.stringify(board)
  );

  return c.json({
    success: true,
  });
});

api.get("/leaderboard", async (c) => {
  const current = await redis.get(LEADERBOARD_KEY);

  const board = current
    ? JSON.parse(current)
    : [];

  return c.json(board);
});

api.post('/increment', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', 1);
  return c.json<IncrementResponse>({
    count,
    postId,
    type: 'increment',
  });
});

api.post('/decrement', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', -1);
  return c.json<DecrementResponse>({
    count,
    postId,
    type: 'decrement',
  });
});


api.post("/game", async (c) => {
  const username = await reddit.getCurrentUsername();

  if (!username) {
    return c.json(
      {
        status: "error",
        message: "User not found",
      },
      400
    );
  }

  const result = (await c.req.json()) as GameResult;

  const player = await getPlayer(username);

  player.gamesPlayed++;

  player.totalScore += result.score;

  if (result.score > player.bestScore) {
    player.bestScore = result.score;
  }

  if (result.wave > player.highestWave) {
    player.highestWave = result.wave;
  }

  if (result.combo > player.highestCombo) {
    player.highestCombo = result.combo;
  }

  if (result.survivalTime > player.longestSurvival) {
    player.longestSurvival = result.survivalTime;
  }

  player.totalPickups += result.pickups;
player.phaseUses += result.phaseUses;

const unlock = (id: string) => {
    if (!player.achievements.includes(id)) {
        player.achievements.push(id);
    }
};

unlock("first_run");

if (player.bestScore >= 500)
    unlock("score_500");

if (player.bestScore >= 2000)
    unlock("score_2000");

if (player.bestScore >= 10000)
    unlock("legend");

if (player.highestCombo >= 10)
    unlock("combo_10");

if (player.highestWave >= 3)
    unlock("wave_3");

if (player.highestWave >= 5)
    unlock("wave_5");

if (player.totalPickups >= 500)
    unlock("collector");

if (player.longestSurvival >= 120)
    unlock("survivor");

if (player.phaseUses >= 50)
    unlock("phase_master");

  await savePlayer(player);

  return c.json(player);
});