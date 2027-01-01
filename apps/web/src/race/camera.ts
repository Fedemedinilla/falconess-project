/** The camera of the full-screen race, kept between races in this browser. */
import { CAMERA_MODES, type CameraMode } from "@falconess/race-view";
import { browserStore, readKey, writeKey } from "../game/storage";

const CAMERA_KEY = "falconess.juego.camara";

/** The last one chosen; the first time, the one that follows her. */
export function startCamera(): CameraMode {
  const kept = readKey(browserStore(), CAMERA_KEY);
  return CAMERA_MODES.find((m) => m === kept) ?? "follow";
}

export function rememberCamera(mode: CameraMode): void {
  writeKey(browserStore(), CAMERA_KEY, mode);
}
