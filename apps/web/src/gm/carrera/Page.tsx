import { flightModel } from "@falconess/race-view";
import { useMemo, useState } from "react";
import mobile from "../../mobile/Mobile.module.css";
import { held, MOTION } from "../../mobile/motion";
import { ResultCard } from "../../mobile/RaceScreens";
import { usePace } from "../../mobile/usePace";
import { PlayerAdviceNote } from "../../race/AdviceNote";
import { FullRace } from "../../race/full/FullRace";
import { pageLabels } from "../../race/RaceReplay";
import { cx } from "../../ui/cx";
import { useFlowTimer } from "../../ui/flowTimer";
import { sprintDemo } from "../demo";
import { usePixelRace } from "./pixelRace";

/**
 * The full-screen race on a page of its own, `#carrera` (`?carrera=19028` picks the one it opens
 * with): the Demo's two races, recorded, and «Continuar» goes from one to the other. Pixi draws the
 * track, and the runners and the faces are stand-ins; the private build brings the runners' art
 * (`scripts/race-art-plugin.ts`). What the race screen of the game will do, its flow does here: the
 * stage, the time her place holds and the result card.
 */
export function RacePage() {
  const params = new URLSearchParams(window.location.search);
  const [seed, setSeed] = useState(() => Number(params.get("carrera")) || 7100);
  const { log, player } = useMemo(() => sprintDemo(seed), [seed]);
  const labels = useMemo(pageLabels, []);
  const pace = usePace();
  const [stage, setStage] = useState<"race" | "finish" | "result">("race");
  const [round, setRound] = useState(0);
  const { track, face, waits } = usePixelRace(log, labels);
  useFlowTimer(
    stage === "finish" ? held(MOTION.finishHold, pace, MOTION.finishHoldMin) : undefined,
    () => setStage("result"),
    `finish:${round}`,
  );
  const again = () => {
    setStage("race");
    setRound(round + 1);
  };
  const other = () => {
    setSeed(seed === 7100 ? 19028 : 7100);
    again();
  };
  const hers = log.results.find((r) => r.lane === player);
  if (flightModel(log) === null || hers === undefined) return null;
  return (
    <main className={cx(mobile.app, mobile.appContents)}>
      <h1 className="visually-hidden">{labels.courseName(log.courseId)}</h1>
      {/* the private page puts a strip above it until the race starts */}
      <div style={{ position: "fixed", inset: "var(--above, 0px) 0 0" }}>
        <FullRace
          key={round}
          log={log}
          labels={labels}
          idPrefix="c7"
          track={track}
          face={face}
          ready={!waits && !params.has("espera")}
          pace={pace}
          stage={stage}
          onEnd={() => setStage("finish")}
          onSkip={() => setStage("result")}
          result={
            <ResultCard
              met={hers.place === 1}
              place={hers.place}
              field={log.results.length}
              time={hers.timeTicks ?? log.ticks}
              position={log.entries[player]?.position}
              prize={undefined}
              taught={undefined}
              advice={
                <PlayerAdviceNote
                  log={log}
                  labels={labels}
                  id="c7-consejo"
                  className={mobile.resultAdvice}
                />
              }
            />
          }
          onAgain={again}
          onContinue={other}
        />
      </div>
    </main>
  );
}
