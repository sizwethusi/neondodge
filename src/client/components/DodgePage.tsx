import { useCallback, useEffect, useRef, useState } from "react";
import NeonDodge from "./NeonDodge";
import { DodgeStats, loadStats, saveStats } from "../game/dodgeStorage";
import type { DodgeScene } from "../game/DodgeScene";
import { ACHIEVEMENTS } from "../game/achievements";


export default DodgePage;

type Phase = "idle" | "playing" | "over";

interface HUD {
  score: number;
  combo: number;
  best: number;
}

interface WaveInfo {
  name: string;
  index: number;
}



function DodgePage() {
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [hud, setHud] = useState<HUD>({ score: 0, combo: 0, best: 0 });
  const [charges, setCharges] = useState(0);
  const [chargeProgress, setChargeProgress] = useState(0);
  const [wave, setWave] = useState<WaveInfo>({ name: "DRIFT", index: 0 });
  const [waveFlash, setWaveFlash] = useState(0);
  const [stats, setStats] = useState<DodgeStats>({ best: 0, runs: 0, totalPickups: 0 });
  const [lastRun, setLastRun] = useState<{ score: number; pickups: number; newBest: boolean } | null>(null);
  const [leaderboard, setLeaderboard] = useState<{ username: string; score: number }[]>([]);
  const [achievements, setAchievements] = useState<string[]>([]);
  const [newAchievement, setNewAchievement] = useState<string | null>(null);
  const [playerProgress, setPlayerProgress] = useState<Record<string, number>>({});




  const sceneRef = useRef<DodgeScene | null>(null);
  const statsRef = useRef(stats);
  statsRef.current = stats;

  useEffect(() => {
    const s = loadStats();
    setStats(s);
    setHud((h) => ({ ...h, best: s.best }));
    setReady(true);
    loadLeaderboard();
    loadPlayer();
  }, []);

  const handleScore = useCallback((score: number, combo: number, best: number) => {
    setHud({ score, combo, best: Math.max(best, statsRef.current.best) });
  }, []);

  const handleStart = useCallback(() => {
    setPhase("playing");
    setLastRun(null);
    setCharges(0);
    setChargeProgress(0);
  }, []);

  const handleGameOver = useCallback(
async (
    score: number,
    _best: number,
    pickups: number,
    combo: number,
    wave: number,
    survivalTime: number,
    phaseUses: number
) => {
    const prev = statsRef.current;
    const newBest = score > prev.best;
    const next: DodgeStats = {
      best: Math.max(prev.best, score),
      runs: prev.runs + 1,
      totalPickups: prev.totalPickups + pickups,
    };
    setStats(next);
    saveStats(next);
    await fetch("/api/submit-score", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    score,
  }),
});

await fetch("/api/game", {
    method: "POST",
    headers: {
        "Content-Type": "application/json",
    },
    body: JSON.stringify({
        score,
        wave,
        combo,
        survivalTime,
        pickups,
        phaseUses,
    }),
});

await loadLeaderboard();

const response = await fetch("/api/player");

if (response.ok) {
    const player = await response.json();

    const previous = achievements;

    setAchievements(player.achievements);

    const unlocked = player.achievements.find(
        (a: string) => !previous.includes(a)
    );

    if (unlocked) {
        setNewAchievement(unlocked);

        setTimeout(() => {
            setNewAchievement(null);
        }, 3500);
    }
}

    setHud((h) => ({ ...h, best: next.best }));
    setLastRun({ score, pickups, newBest });
    setPhase("over");
  }, []);

  const handleCharges = useCallback((c: number, p: number) => {
    setCharges(c);
    setChargeProgress(p);
  }, []);

  const handleWave = useCallback((name: string, index: number) => {
    setWave({ name, index });
    setWaveFlash(Date.now());
  }, []);

  const restart = useCallback(() => {
    sceneRef.current?.startRun();
  }, []);

  const triggerPhase = useCallback(() => {
    sceneRef.current?.triggerPhase();
  }, []);

  const loadLeaderboard = async () => {
  const response = await fetch("/api/leaderboard");

  if (!response.ok) return;

  const board = await response.json();

  setLeaderboard(board);
};

const loadPlayer = async () => {
    const response = await fetch("/api/player");

    if (!response.ok) return;

    const player = await response.json();

    setAchievements(player.achievements ?? []);
    setPlayerProgress(player.progress ?? {});
};

  return (
    <div className="relative flex h-svh w-full flex-col overflow-hidden bg-background font-body text-foreground">
      {/* Ambient grid backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,245,212,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,212,0.08) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          maskImage: "radial-gradient(ellipse at center, #000 40%, transparent 85%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(241,91,181,0.28), transparent 65%)" }}
      />

      {/* HUD */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-3 pt-2 pb-1 sm:px-5">
        <div className="min-w-0">
          <h1 className="font-display text-xs font-black tracking-[0.35em] text-primary text-glow-teal sm:text-base">
            NEON DODGE
          </h1>
          <p className="truncate text-[9px] tracking-[0.25em] text-muted-foreground">
            WAVE {String(wave.index + 1).padStart(2, "0")} · {wave.name}
          </p>
        </div>
        <div className="flex items-center gap-3 text-right sm:gap-4">
          <div>
            <p className="font-display text-lg font-black leading-none text-foreground sm:text-2xl">
              {hud.score.toLocaleString()}
            </p>
            <p className="text-[8px] tracking-[0.3em] text-muted-foreground">SCORE</p>
          </div>
          <div>
            <p className="font-display text-lg font-black leading-none text-neon-yellow text-glow-yellow sm:text-2xl">
              {hud.best.toLocaleString()}
            </p>
            <p className="text-[8px] tracking-[0.3em] text-muted-foreground">BEST</p>
          </div>
        </div>
      </header>

      {/* Combo pill */}
      {phase === "playing" && hud.combo > 1 && (
        <div className="pointer-events-none absolute left-1/2 top-14 z-20 -translate-x-1/2">
          <span className="rounded-full border border-neon-yellow/70 bg-background/70 px-3 py-1 font-display text-xs font-bold tracking-[0.2em] text-neon-yellow text-glow-yellow backdrop-blur-sm">
            COMBO ×{hud.combo}
          </span>
        </div>
      )}

      {/* Wave flash */}
      {phase === "playing" && waveFlash > 0 && (
        <div
          key={waveFlash}
          className="pointer-events-none absolute left-1/2 top-24 z-20 -translate-x-1/2 animate-in fade-in slide-in-from-top-2 duration-300"
        >
          <span className="rounded-sm border border-primary/60 bg-background/80 px-4 py-1.5 font-display text-[10px] font-black tracking-[0.4em] text-primary text-glow-teal backdrop-blur-sm">
            ▲ WAVE {wave.index + 1} — {wave.name}
          </span>
        </div>
      )}

      {/* Playfield */}
      <main className="relative z-10 min-h-0 flex-1">
        {ready ? (
          <NeonDodge
            best={stats.best}
            callbacks={{
              onScore: handleScore,
              onGameOver: handleGameOver,
              onStart: handleStart,
              onCharges: handleCharges,
              onWave: handleWave,
            }}
            onReady={(s) => {
              sceneRef.current = s;
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs tracking-[0.3em] text-muted-foreground">
            SPINNING UP REACTOR…
          </div>
        )}

        {/* Phase controls (bottom-right) */}
        {phase === "playing" && (
          <div className="pointer-events-none absolute bottom-3 left-0 right-0 z-20 flex items-end justify-between px-3 sm:px-5">
            {/* Charge meter */}
            <div className="pointer-events-none flex flex-col gap-1">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`h-2 w-5 rounded-sm border ${
                      i < charges
                        ? "border-neon-yellow bg-neon-yellow/80 shadow-glow-teal"
                        : "border-border/60 bg-background/40"
                    }`}
                  />
                ))}
              </div>
              <div className="h-1 w-16 overflow-hidden rounded-full bg-background/50">
                <div
                  className="h-full bg-neon-yellow/70 transition-[width] duration-200"
                  style={{ width: `${Math.min(100, chargeProgress * 100)}%` }}
                />
              </div>
              <p className="text-[8px] tracking-[0.3em] text-muted-foreground">SPARKS</p>
            </div>

            {/* Phase button */}
            <button
              onClick={triggerPhase}
              disabled={charges <= 0}
              className={`pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full border-2 font-display text-[10px] font-black tracking-[0.2em] transition-all sm:h-16 sm:w-16 ${
                charges > 0
                  ? "border-neon-yellow bg-neon-yellow/15 text-neon-yellow text-glow-yellow shadow-glow-teal active:scale-95"
                  : "border-border/50 bg-background/30 text-muted-foreground opacity-60"
              }`}
              aria-label="Trigger phase"
            >
              PHASE
            </button>
          </div>
        )}

        {/* Idle overlay */}
        {phase === "idle" && ready && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/55 px-4 backdrop-blur-[2px]">
            <p className="font-display text-2xl font-black tracking-[0.3em] text-primary text-glow-teal sm:text-3xl">
              READY?
            </p>
            <div className="max-w-[260px] space-y-1.5 text-center text-[11px] leading-relaxed tracking-wider text-muted-foreground">
              <p>DRAG to steer. Skim between neon shapes.</p>
              <p>
                Collect <span className="text-neon-yellow">sparks</span> to charge{" "}
                <span className="text-neon-yellow">PHASE</span> — 1.2s of invulnerability.
              </p>
              <p>Every 20s the wave shifts. Survive as long as you dare.</p>
            </div>
            <button
              onClick={() => sceneRef.current?.startRun()}
              className="pointer-events-auto mt-2 rounded-sm border border-primary bg-primary/10 px-6 py-2 font-display text-sm font-bold tracking-[0.3em] text-primary shadow-glow-teal transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              TAP TO START
            </button>
          </div>
        )}

        {newAchievement && (
            <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-50">
                <div className="rounded-lg border border-yellow-400 bg-black/90 px-5 py-3 shadow-xl animate-bounce">
                    <div className="text-center">
                        <div className="text-yellow-400 text-xs tracking-widest">
                            ACHIEVEMENT UNLOCKED
                        </div>

                        <div className="mt-1 text-lg font-bold text-white">
                            🏆 {newAchievement}
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* Game over overlay */}
        {phase === "over" && lastRun && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm">
            <div className="flex w-full max-w-xs max-h-[92svh] flex-col overflow-hidden rounded-md border border-accent/60 bg-card/95 shadow-glow-pink">
              {/* Scrollable body: everything except the RETRY button lives in here */}
              <div className="min-h-0 flex-1 overflow-y-auto p-5">
                <p className="text-center font-display text-lg font-black tracking-[0.25em] text-accent text-glow-pink">
                  {lastRun.newBest ? "NEW HIGH SCORE" : "RUN ENDED"}
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-sm border border-border bg-background/60 py-2">
                    <p className="font-display text-lg font-black text-foreground">
                      {lastRun.score.toLocaleString()}
                    </p>
                    <p className="text-[9px] tracking-[0.25em] text-muted-foreground">SCORE</p>
                  </div>
                  <div className="rounded-sm border border-border bg-background/60 py-2">
                    <p className="font-display text-lg font-black text-neon-yellow">{lastRun.pickups}</p>
                    <p className="text-[9px] tracking-[0.25em] text-muted-foreground">SPARKS</p>
                  </div>
                  <div className="rounded-sm border border-border bg-background/60 py-2">
                    <p className="font-display text-lg font-black text-primary">
                      {stats.best.toLocaleString()}
                    </p>
                    <p className="text-[9px] tracking-[0.25em] text-muted-foreground">BEST</p>
                  </div>
                </div>
                <p className="mt-3 text-center text-[10px] tracking-[0.2em] text-muted-foreground">
                  RUN #{stats.runs} · {stats.totalPickups} TOTAL SPARKS
                </p>

                {/* Missions — collapsed by default, own capped scroll area when open */}
                <details className="group mt-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between rounded border border-primary/20 bg-background/40 px-3 py-2 font-display text-sm font-bold text-primary">
                    <span>🏆 MISSIONS</span>
                    <span className="text-xs text-muted-foreground transition-transform group-open:rotate-180">▾</span>
                  </summary>

                  <div className="mt-2 max-h-52 space-y-3 overflow-y-auto pr-1">
                    {ACHIEVEMENTS.map((a) => {
                      const value = playerProgress[a.id] ?? 0;
                      const percent = Math.min(100, (value / a.goal) * 100);
                      const unlocked = achievements.includes(a.title);

                      return (
                        <div key={a.id} className="rounded border border-primary/20 bg-background/40 p-2">
                          <div className="flex justify-between">
                            <div>
                              <div className="font-bold">
                                {unlocked ? "✅" : "⬜"} {a.icon} {a.title}
                              </div>
                              <div className="text-xs text-muted-foreground">{a.description}</div>
                            </div>
                            <div>
                              {value}/{a.goal}
                            </div>
                          </div>
                          <div className="mt-2 h-2 rounded bg-background">
                            <div className="h-full rounded bg-primary" style={{ width: `${percent}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </details>

                {/* Global leaderboard — collapsed by default, own capped scroll area when open */}
                <details className="group mt-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between rounded border border-primary/20 bg-background/40 px-3 py-2 font-display text-sm font-bold text-primary">
                    <span>🌍 GLOBAL LEADERBOARD</span>
                    <span className="text-xs text-muted-foreground transition-transform group-open:rotate-180">▾</span>
                  </summary>

                  <div className="mt-2 max-h-48 overflow-y-auto rounded border border-primary/30 bg-background/40 p-2">
                    {leaderboard.length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted-foreground">No scores submitted yet</p>
                    ) : (
                      leaderboard.map((player, index) => (
                        <div
                          key={player.username}
                          className="flex items-center justify-between border-b border-primary/10 py-1 last:border-0"
                        >
                          <span>
                            #{index + 1} {player.username}
                          </span>
                          <span className="font-bold text-neon-yellow">{player.score}</span>
                        </div>
                      ))
                    )}
                  </div>
                </details>

                {/* Achievements — collapsed by default, own capped scroll area when open */}
                <details className="group mt-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between rounded border border-primary/20 bg-background/40 px-3 py-2 font-display text-sm font-bold text-primary">
                    <span>🏆 ACHIEVEMENTS</span>
                    <span className="text-xs text-muted-foreground transition-transform group-open:rotate-180">▾</span>
                  </summary>

                  <div className="mt-2 max-h-40 overflow-y-auto">
                    <div className="grid grid-cols-2 gap-2">
                      {achievements.length === 0 ? (
                        <div className="col-span-2 rounded border border-primary/20 p-3 text-center text-xs text-muted-foreground">
                          No achievements yet...
                        </div>
                      ) : (
                        achievements.map((achievement) => (
                          <div
                            key={achievement}
                            className="rounded border border-yellow-500/40 bg-yellow-500/10 px-2 py-2 text-center text-xs font-bold text-yellow-300"
                          >
                            🏆 {achievement}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </details>
              </div>

              {/* Sticky footer: RETRY is always visible, never pushed off-screen */}
              <div className="shrink-0 border-t border-border/60 bg-card/95 p-5 pt-3">
                <button
                  onClick={restart}
                  className="w-full rounded-sm bg-primary px-3 py-2.5 font-display text-sm font-bold tracking-[0.3em] text-primary-foreground transition-opacity hover:opacity-85"
                >
                  RETRY
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}