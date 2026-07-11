export interface PlayerStats {
  username: string;

  gamesPlayed: number;

  bestScore: number;

  totalScore: number;

  highestWave: number;

  highestCombo: number;

  longestSurvival: number;

  achievements: string[];

  updatedAt: number;
}

export interface GameResult {
  score: number;
  wave: number;
  combo: number;
  survivalTime: number;
}