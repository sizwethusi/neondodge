export interface Achievement {
    id: string;
    title: string;
    description: string;
    icon: string;
    goal: number;
}

export const ACHIEVEMENTS: Achievement[] = [
    {
        id: "first_run",
        title: "First Steps",
        description: "Finish your first run.",
        icon: "🚀",
        goal: 1,
    },
    {
        id: "score_500",
        title: "Neon Rookie",
        description: "Reach 500 points.",
        icon: "⭐",
        goal: 500,
    },
    {
        id: "score_2000",
        title: "Neon Veteran",
        description: "Reach 2,000 points.",
        icon: "🔥",
        goal: 2000,
    },
    {
        id: "combo_10",
        title: "Combo Master",
        description: "Reach a combo of 10.",
        icon: "⚡",
        goal: 10,
    },
    {
        id: "wave_3",
        title: "Wave Rider",
        description: "Reach Wave 3.",
        icon: "🌊",
        goal: 3,
    },
    {
        id: "wave_5",
        title: "Dimension Breaker",
        description: "Reach Wave 5.",
        icon: "💎",
        goal: 5,
    },
    {
        id: "phase_master",
        title: "Ghost",
        description: "Use Phase 50 times.",
        icon: "👻",
        goal: 50,
    },
    {
        id: "collector",
        title: "Spark Collector",
        description: "Collect 500 Sparks.",
        icon: "✨",
        goal: 500,
    },
    {
        id: "survivor",
        title: "Survivor",
        description: "Survive 2 minutes.",
        icon: "🛡️",
        goal: 120,
    },
    {
        id: "legend",
        title: "Neon Legend",
        description: "Score over 10,000.",
        icon: "👑",
        goal: 10000,
    },
];