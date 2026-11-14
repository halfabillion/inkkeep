export type UserMode = "prefer_on_device" | "only_on_device" | "ask_before_cloud";

export type ActionId = "rewrite" | "shorten" | "formalise" | "risk" | "summarise";

export type RouteAction = "on_device" | "in_cloud" | "blocked" | "ask";

export interface RouteDecision {
  action: RouteAction;
  reason: string;
  sdkMode: "PREFER_ON_DEVICE" | "ONLY_ON_DEVICE" | "ONLY_IN_CLOUD" | null;
}

export type InferenceSource = "ON_DEVICE" | "IN_CLOUD";

export type Lamp = "ON_DEVICE" | "IN_CLOUD" | "LOCKED" | "WAITING" | "ERROR";

export interface SensitivityHit {
  id: string;
  label: string;
  excerpt: string;
}

export interface SensitivityReport {
  sensitive: boolean;
  hits: SensitivityHit[];
}

export interface GenerateRequest {
  action: ActionId;
  text: string;
  mode: UserMode;
  onDeviceAvailable: boolean;
  cloudConsent: boolean;
}

export interface GenerateSuccess {
  ok: true;
  text: string;
  source: InferenceSource;
  decision: RouteDecision;
  durationMs: number;
  standIn: boolean;
}

export interface GenerateHold {
  ok: false;
  kind: "blocked" | "ask" | "error";
  message: string;
  decision: RouteDecision;
  lamp: Lamp;
}

export type GenerateResult = GenerateSuccess | GenerateHold;

export interface Engine {
  readonly kind: "firebase" | "stand-in";
  readonly label: string;
  generate(req: GenerateRequest): Promise<GenerateResult>;
}
