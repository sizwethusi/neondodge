export interface Achievement {
  id: string;
  name: string;
  description: string;
  goal: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first_run",
    name: "First Run",
    description: "Play your first game",
    goal: 1,
  },
  {
    id: "survivor",
    name: "Survivor",
    description: "Survive for 60 seconds",
    goal: 60,
  },
  {
    id: "wave5",
    name: "Wave Rider",
    description: "Reach Wave 5",
    goal: 5,
  },
  {
    id: "combo20",
    name: "Combo Master",
    description: "Reach a 20x Combo",
    goal: 20,
  },
  {
    id: "collector100",
    name: "Collector",
    description: "Collect 100 Sparks",
    goal: 100,
  },
  {
    id: "score10000",
    name: "Neon Legend",
    description: "Score 10,000",
    goal: 10000,
  },
  {
    id: "phase100",
    name: "Phase Expert",
    description: "Use PHASE 100 times",
    goal: 100,
  },
  {
    id: "games25",
    name: "Persistent",
    description: "Play 25 games",
    goal: 25,
  }
];