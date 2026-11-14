import { createFirebaseEngine, readFirebaseConfig } from "./firebase-engine";
import { createStandInEngine } from "./standin";
import type { Engine } from "../types";

export function createEngine(): Engine {
  const config = readFirebaseConfig();
  if (config) return createFirebaseEngine(config);
  return createStandInEngine();
}
