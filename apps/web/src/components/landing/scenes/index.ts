import type { SceneDef } from './Scene.js';
import { extractScene } from './ExtractScene.js';
import { reviewScene } from './ReviewScene.js';
import { conflictScene } from './ConflictScene.js';
import { decisionScene } from './DecisionScene.js';
import { corrigendumScene } from './CorrigendumScene.js';
import { evidenceScene } from './EvidenceScene.js';
import { chatScene } from './ChatScene.js';

export { Scene } from './Scene.js';

/** One scene per product-tour feature, keyed by `FEATURES[].id`. */
export const SCENES: Record<string, SceneDef> = {
  extract: extractScene,
  review: reviewScene,
  conflicts: conflictScene,
  decision: decisionScene,
  corrigendum: corrigendumScene,
  evidence: evidenceScene,
  chat: chatScene,
};
