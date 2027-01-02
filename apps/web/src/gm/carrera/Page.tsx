import raceArt from "virtual:race-art";
import { flightModel } from "@falconess/race-view";
import { CURRENT_RULESET } from "@falconess/sim";
import { useCallback, useMemo, useState } from "react";
import { simContext } from "../../content/load";
import mobile from "../../mobile/Mobile.module.css";
import { held, MOTION } from "../../mobile/motion";
import { ResultCard } from "../../mobile/RaceScreens";
import { usePace } from "../../mobile/usePace";
import { PlayerAdviceNote } from "../../race/AdviceNote";
import { looksOf } from "../../race/art/look";
import { FullRace } from "../../race/full/FullRace";
import type { TrackProps } from "../../race/full/track";
import { PixelTrack, useArt, useGpu } from "../../race/pixel/PixelTrack";
import { pageLabels } from "../../race/RaceReplay";
import { cx } from "../../ui/cx";
import { useFlowTimer } from "../../ui/flowTimer";
import { sprintDemo } from "../demo";
import { liveryOf, SimpleFace } from "./Face";
import { SimpleTrack } from "./SimpleTrack";

/**
 * The full-screen race on a page of its own, `#carrera` (`?carrera=19028` picks the seed): the race
 * is real, Pixi draws the track, and the runners and the faces are stand-ins; the private build
 * brings the runners' art (`scripts/race-art-plugin.ts`). What the race screen of
 * the game will do, its flow does here: the stage, the time her place holds and the result card.
 */
export function RacePage() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get("carrera")) || undefined;
  const { log, player } = useMemo(() => sprintDemo(seed), [seed]);
  const labels = useMemo(pageLabels, []);
  const pace = usePace();
  const [stage, setStage] = useState<"race" | "finish" | "result">("race");
  const [round, setRound] = useState(0);
  const face = useCallback(
    (lane: number, px: number) => (
      <SimpleFace lane={lane} px={px} livery={liveryOf(log, labels, lane)} />
    ),
    [log, labels],
  );
  const gpu = useGpu();
  const art = useMemo(() => {
    if (raceArt === null) return undefined;
    const { frames } = simContext(CURRENT_RULESET.version).content;
    return { pack: raceArt, looks: looksOf(raceArt.sheets, log, frames) };
  }, [log]);
  const sheet = useArt(gpu, art?.pack);
  const waits = gpu === "starting" || (gpu !== "none" && art !== undefined && sheet === undefined);
  const track = useMemo(() => {
    const colours = (lane: number) => liveryOf(log, labels, lane);
    return (props: TrackProps) => (
      <PixelTrack {...props} fallback={SimpleTrack} liveryOf={colours} art={art} />
    );
  }, [log, labels, art]);
  useFlowTimer(
    stage === "finish" ? held(MOTION.finishHold, pace, MOTION.finishHoldMin) : undefined,
    () => setStage("result"),
    `finish:${round}`,
  );
  const again = () => {
    setStage("race");
    setRound(round + 1);
  };
  const hers = log.results.find((r) => r.lane === player);
  if (flightModel(log) === null || hers === undefined) return null;
  return (
    <main className={cx(mobile.app, mobile.appContents)}>
      <h1 className="visually-hidden">{labels.courseName(log.courseId)}</h1>
      <div style={{ position: "fixed", inset: 0 }}>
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
          onContinue={again}
        />
      </div>
    </main>
  );
}
