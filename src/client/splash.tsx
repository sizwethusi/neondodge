import "./index.css";

import { requestExpandedMode } from "@devvit/web/client";
import { context } from "@devvit/web/client";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

export const Splash = () => {
  return (
    <div className="flex h-screen flex-col items-center justify-center overflow-hidden bg-background px-6 text-center">

      {/* Background glow */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-30"
        style={{
          background:
            "radial-gradient(circle at center, rgba(0,245,212,0.18), transparent 65%)",
        }}
      />

      {/* Logo */}
      <div className="relative z-10">

        <h1 className="font-display text-5xl font-black tracking-[0.35em] text-primary text-glow-teal">
          NEON
        </h1>

        <h2 className="mt-2 font-display text-4xl font-black tracking-[0.3em] text-accent text-glow-pink">
          DODGE
        </h2>

        <p className="mt-6 text-sm tracking-[0.25em] text-muted-foreground">
          Welcome {context.username ?? "Pilot"}
        </p>

        <p className="mt-3 max-w-sm text-xs leading-6 tracking-wider text-muted-foreground">
          Dodge neon hazards, collect Sparks, charge PHASE and survive
          increasingly dangerous waves.
        </p>

        <button
          onClick={(e) => requestExpandedMode(e.nativeEvent, "game")}
          className="mt-10 rounded-sm border border-primary bg-primary/10 px-8 py-3 font-display text-sm font-bold tracking-[0.3em] text-primary shadow-glow-teal transition-all hover:bg-primary hover:text-primary-foreground hover:scale-105"
        >
          ▶ START RUN
        </button>

      </div>

      <div className="absolute bottom-6 text-[10px] tracking-[0.35em] text-muted-foreground">
        SURVIVE • SCORE • DOMINATE
      </div>
    </div>
  );
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);