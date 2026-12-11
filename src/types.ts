export type NavTab = 'home' | 'camera' | 'theory' | 'portfolio';

export type TheorySubTab = 'lessons' | 'explore' | 'quiz';

export type ModuleId = 'camera-sim' | 'lighting' | 'directing' | 'audio';

export type SceneId = 'studio' | 'night-street' | 'campus-action' | 'chiaroscuro';

export type GridOverlay = 'thirds' | 'golden' | 'crosshair' | 'none';

export type CameraAngleId = 'picado' | 'nivel' | 'contrapicado';

export type ShotTypeId = 'gpg' | 'pg' | 'pm' | 'pp';

export interface CameraSettings {
  isoIndex: number; // 0..6 -> 100..6400
  apertureIndex: number; // 0..8 -> f/1.4..f/22
  shutterIndex: number; // 0..7 -> 1/15..1/2000
  mode: 'manual' | 'auto';
  grid: GridOverlay;
  showHistogram: boolean;
  flashAssist: boolean;
}

export interface CameraScene {
  id: SceneId;
  name: string;
  shortName: string;
  lightingCondition: string;
  targetEV: number; // Ambient EV at ISO 100
  description: string;
  colorTempK: number;
  hasFastMotion: boolean;
  motionLabel: string;
}

export interface CameraMission {
  id: string;
  title: string;
  sceneId: SceneId;
  objective: string;
  hint: string;
  check: (params: {
    iso: number;
    aperture: number;
    shutterDenom: number;
    evDelta: number;
  }) => {
    passed: boolean;
    checks: { label: string; ok: boolean; detail: string }[];
  };
}

export interface LessonItem {
  id: string;
  moduleId: ModuleId;
  moduleTitle: string;
  number: number;
  totalInCourse: number;
  title: string;
  duration: string;
  interactiveType: 'framing-angles' | 'exposure-triangle' | 'lighting-3pt' | 'audio-post';
  summary: string;
  keyTakeaways: string[];
  narrationCue: string;
}

export interface VisualIdChallenge {
  id: string;
  clipTitle: string;
  context: string;
  visualPreset: 'dolly-hero' | 'high-solitude' | 'closeup-tension' | 'pan-chase' | 'establishing-city';
  correctShot: string;
  correctAngle: string;
  correctMovement: string;
  shotOptions: string[];
  angleOptions: string[];
  movementOptions: string[];
  feedback: string;
}

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CapturedPhoto {
  id: string;
  timestamp: string;
  sceneId: SceneId;
  sceneName: string;
  lightingCondition: string;
  iso: number;
  aperture: number;
  shutterLabel: string;
  evDelta: number;
  exposureStatus: 'Óptima' | 'Subexpuesta' | 'Sobreexpuesta';
  missionId?: string;
  missionPassed?: boolean;
  dataUrl: string;
}

export interface MicroScenePlan {
  id: string;
  title: string;
  shotType: string;
  angle: string;
  movement: string;
  lighting: string;
  iso: number;
  aperture: string;
  shutter: string;
  narrativeGoal: string;
  createdAt: string;
}

export interface StudentProgress {
  completedLessons: string[];
  completedMissions: string[];
  completedVisualIds: string[];
  quizScore: number | null;
  quizTotal: number;
  streakDays: boolean[]; // L M X J V S D
  captures: CapturedPhoto[];
  microScenes: MicroScenePlan[];
}
