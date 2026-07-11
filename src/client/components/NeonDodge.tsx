import { useEffect, useRef } from "react";
import { DodgeScene, SceneCallbacks } from "../game/DodgeScene";



interface Props {
  callbacks: SceneCallbacks;
  best: number;
  onReady: (scene: DodgeScene) => void;
}

export default function NeonDodge(props: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    let game: import("phaser").Game | undefined;
    let cancelled = false;

    (async () => {
const [Phaser, sceneMod] = await Promise.all([
  import("phaser").then((m) => m.default ?? m),
  import("../game/DodgeScene"),
]);
      if (cancelled || !containerRef.current) return (
  <div
    ref={containerRef}
    style={{
      width: "100%",
      height: "100%",
    }}
  />
);

      const scene = new sceneMod.DodgeScene({
        onScore: (...args) => propsRef.current.callbacks.onScore(...args),
        onGameOver: (...args) => propsRef.current.callbacks.onGameOver(...args),
        onStart: () => propsRef.current.callbacks.onStart(),
        onCharges: (...args) => propsRef.current.callbacks.onCharges(...args),
        onWave: (...args) => propsRef.current.callbacks.onWave(...args),
      });
      scene.setBest(propsRef.current.best);

      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: containerRef.current,
        width: sceneMod.GAME_W,
        height: sceneMod.GAME_H,
        transparent: true,
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        scene,
      });

      propsRef.current.onReady(scene);
    })();

    return () => {
      cancelled = true;
      game?.destroy(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={containerRef} className="h-full w-full" />;
}
