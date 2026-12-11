export type GameScreen =
  | 'title'
  | 'character_select'
  | 'narrative'
  | 'loading'
  | 'game'
  | 'boat_escape';

export type CharacterId = 'iara' | 'taina';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type TouchControlsMode = 'auto' | 'always' | 'hidden';

export type AnimationStateName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'crouch'
  | 'stealth'
  | 'jump'
  | 'land'
  | 'dodge'
  | 'defend'
  | 'bow_shoot'
  | 'skill'
  | 'hit'
  | 'death'
  | 'victory';

export type FacialExpression =
  | 'neutro'
  | 'medo'
  | 'cansaco'
  | 'dor'
  | 'concentracao'
  | 'coragem'
  | 'alivio'
  | 'determinacao'
  | 'raiva'
  | 'vitoria';

export type MapinguariState =
  | 'dormindo'
  | 'patrulhando'
  | 'investigando_ruidos'
  | 'farejando'
  | 'detectando'
  | 'perseguindo'
  | 'atacando'
  | 'atordoada'
  | 'recuando'
  | 'retornando_patrulha';

export type DangerLevel = 'seguro' | 'alerta' | 'perigo' | 'perseguicao';

export type EncounterPhase =
  | 'dormant'
  | 'silence'
  | 'fog_thickening'
  | 'tracks_found'
  | 'stalking'
  | 'revealed'
  | 'chase'
  | 'escaped';

export type ItemCategory =
  | 'arma'
  | 'municao'
  | 'planta_medicinal'
  | 'alimento'
  | 'material'
  | 'missao';

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6;

export type Chapter1MissionId =
  | 'c1_m1_vestigios_floresta'
  | 'c1_m2_rugido_mata'
  | 'c1_m3_ultima_travessia';

export type MissionId =
  | 'm1_vozes_rio'
  | 'm2_igarape_esquecidos'
  | 'm3_cativeiro_borracha'
  | 'm4_segredo_aguas'
  | 'm5_despertar_cobra';

export type Chapter3MissionId =
  | 'c3_m0_trilha_ancestral'
  | 'c3_m1_selos_encante'
  | 'c3_m2_sabotagem_raiz'
  | 'c3_m3_coracao_mata';

export type Chapter4MissionId =
  | 'c4_m1_cidade_contrastes'
  | 'c4_m2_documentos_coronel'
  | 'c4_m3_resistencia'
  | 'c4_m4_fuga_porto';

export type Chapter5MissionId =
  | 'c5_m1_chegada'
  | 'c5_m2_rio_subterraneo'
  | 'c5_m3_pedras_memoria'
  | 'c5_m4_guardiao_antigo'
  | 'c5_m5_ultimo_encante';

export type Chapter6MissionId =
  | 'c6_m1_chegada'
  | 'c6_m2_ultimos_guardioes'
  | 'c6_m3_exercito_coronel'
  | 'c6_m4_ultima_defesa'
  | 'c6_m5_coracao_encante';

export type EndingId =
  | 'equilibrio_restaurado'
  | 'sacrificio_floresta'
  | 'encante_perdido';

export type ConfrontationStage =
  | 'inactive'
  | 'etapa_a_invasao'
  | 'etapa_b_floresta_desperta'
  | 'etapa_c_decisao'
  | 'concluido';

export type CobraGrandeState =
  | 'dormente'
  | 'patrulha_submersa'
  | 'emergindo'
  | 'observando'
  | 'agitada'
  | 'atacando'
  | 'apaziguada';

export type CapatazState =
  | 'patrulhando'
  | 'alerta'
  | 'perseguindo'
  | 'atordoado';

export type EscapeVesselType = 'canoa' | 'barco_madeira' | 'barco_transporte';
export type EscapeDifficulty = 'normal' | 'desafiador';

export interface EscapeSequenceConfig {
  id: 'escape_ch1' | 'escape_ch2' | 'escape_ch4' | 'escape_ch5';
  fromChapter: ChapterId;
  toChapter: ChapterId | 'finale';
  vesselType: EscapeVesselType;
  vesselName: string;
  title: string;
  subtitle: string;
  passengerNames: string[];
  distanceGoal: number;
  threatKind:
    | 'mapinguari_margem'
    | 'cobra_e_capatazes'
    | 'guardas_porto'
    | 'espiritos_e_rochas';
}

export interface MissionObjective {
  id: string;
  label: string;
}

export interface MissionDef {
  id: MissionId;
  number: number;
  title: string;
  summary: string;
  objectives: MissionObjective[];
}

export interface GenericMissionDef {
  id: string;
  number: number;
  title: string;
  summary: string;
  objectives: MissionObjective[];
}

export interface ChoiceFlags {
  helpedVillagers: boolean;
  freedWorkers: boolean;
  campApproach: 'undecided' | 'stealth' | 'confront';
  cobraApproach: 'undecided' | 'pacify' | 'defend_attack';
  usedMairaLore: boolean;
  rescuedWorkersCount: number;
  sabotageStopped: boolean;
}

export interface DialogueChoice {
  id: string;
  label: string;
  hint?: string;
  nextNodeId: string | null;
  requiresItemId?: string;
  effectTag?: string;
}

export interface DialogueNode {
  id: string;
  speakerName: string;
  speakerRole: string;
  speakerAccent: string;
  paragraphs: string[];
  choices: DialogueChoice[];
}

export interface InventoryItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  weight: number;
  maxStack: number;
  usable: boolean;
  discardable: boolean;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export interface CraftingRecipe {
  id: string;
  outputItemId: string;
  outputQty: number;
  title: string;
  description: string;
  ingredients: { itemId: string; quantity: number }[];
  characterOnly?: CharacterId;
}

export interface AbilityDef {
  id: string;
  keyHint: string;
  name: string;
  shortName: string;
  description: string;
  cooldownSec: number;
  costItemId?: string;
  costQty?: number;
  costItems?: { itemId: string; quantity: number }[];
  sanityCost?: number;
}

export interface CharacterAttributes {
  vigor: number;
  botany: number;
  agility: number;
  spirit: number;
}

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  title: string;
  origin: string;
  portraitUrl: string;
  accentColor: string;
  shortDescription: string;
  backstory: string;
  signatureSkillName: string;
  signatureSkillDesc: string;
  startingTool: string;
  attributes: CharacterAttributes;
  baseStats: {
    maxHealth: number;
    maxStamina: number;
    maxHydration: number;
    maxSanity: number;
    moveSpeed: number;
  };
}

export interface GameSettings {
  masterVolume: number;
  ambientVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  rainEnabled: boolean;
  fogDensity: number;
  cameraSensitivity: number;
  touchControlsMode: TouchControlsMode;
}

export interface SurvivalStats {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  hydration: number;
  maxHydration: number;
  sanity: number;
  maxSanity: number;
  nourishment?: number;
  maxNourishment?: number;
  lanternOil: number;
  lanternOn: boolean;
  cluesFound: number;
  totalClues: number;
  elapsedSeconds: number;
}

export interface WorldPoint {
  id: string;
  name: string;
  category:
    | 'resource'
    | 'shelter'
    | 'water'
    | 'clue'
    | 'shrine'
    | 'mission'
    | 'npc'
    | 'canoe'
    | 'rescue'
    | 'submerged'
    | 'passage';
  actionLabel: string;
  description: string;
  position: [number, number];
  radius: number;
  repeatable: boolean;
  passageTo?: ChapterId;
  rewards?: { itemId: string; quantity: number }[];
}

export interface EnvironmentalTarget {
  id: string;
  name: string;
  kind: 'hive' | 'resin_pot' | 'tin_cup';
  position: [number, number, number];
  radius: number;
  effectRadius: number;
}

export interface ThreatTelemetry {
  state: MapinguariState | CobraGrandeState;
  dangerLevel: DangerLevel;
  distance: number;
  showDistance: boolean;
  angleRad: number; // relative to player/camera
  sourceLabel?: string;
}

export interface Chapter1Progress {
  activeMissionId: Chapter1MissionId;
  completedObjectives: string[];
  sideObjectives: string[];
  canoePrepared: boolean;
  escapeCompleted: boolean;
  chapter1Completed: boolean;
}

export interface Chapter2Progress {
  activeMissionId: MissionId;
  completedMissions: MissionId[];
  completedObjectives: string[];
  sideObjectives?: string[];
  choices: ChoiceFlags;
  inCanoe: boolean;
  canoePosition: [number, number];
  cobraDisposition: 'observando' | 'agitada' | 'apaziguada';
  riverEscapeCompleted?: boolean;
  chapter2Completed: boolean;
}

export interface Chapter3Progress {
  activeMissionId: Chapter3MissionId;
  completedObjectives: string[];
  sideObjectives?: string[];
  sealsHarmonized: number;
  chargesDisarmed: number;
  mairaCluesFound?: boolean;
  firminoCityIntelFound?: boolean;
  guardianPacified: boolean;
  passageUnlocked?: boolean;
  chapter3Completed: boolean;
}

export interface Chapter4Progress {
  activeMissionId: Chapter4MissionId;
  completedObjectives: string[];
  sideObjectives: string[];
  warehouseDocsFound: boolean;
  workersFreed: number;
  resistanceJoined: boolean;
  portEscapeCompleted: boolean;
  chapter4Completed: boolean;
}

export interface Chapter5Progress {
  activeMissionId: Chapter5MissionId;
  completedObjectives: string[];
  sideObjectives: string[];
  inSubBoat: boolean;
  subBoatPosition: [number, number];
  memoryStonesInvestigated: number;
  shadowsObserved: number;
  ancientGuardianResolved: boolean;
  ancientRecordsFound: boolean;
  subterraneanEscapeCompleted: boolean;
  chapter6PassageUnlocked: boolean;
  chapter5Completed: boolean;
}

export interface Chapter6Progress {
  activeMissionId: Chapter6MissionId;
  completedObjectives: string[];
  sideObjectives: string[];
  protectionSitesRestored: number;
  sabotageStopped: boolean;
  workersFreed: number;
  firminoPlansRecovered: boolean;
  firminoConfronted: boolean;
  confrontationStage: ConfrontationStage;
  defenseWave: number;
  endingReached: EndingId | null;
  postGameExploring: boolean;
  chapter6Completed: boolean;
}

export interface CampaignContinuity {
  unlockedChapters: ChapterId[];
  rescuedCharacters: string[];
  completedSideMissions: string[];
  decisions: string[];
  evolutionLevel: number;
  attributeBonuses: CharacterAttributes;
  escapeDifficulty: EscapeDifficulty;
  unlockedEndings?: EndingId[];
  campaignCompletedAt?: string;
}

export interface SaveGameData {
  version: number;
  chapter?: ChapterId;
  characterId: CharacterId;
  stats: SurvivalStats;
  inventory: InventorySlot[];
  playerPosition: [number, number, number];
  playerYaw: number;
  interactedIds: string[];
  encounterPhase: EncounterPhase;
  chapter1Progress?: Chapter1Progress;
  chapter2Progress?: Chapter2Progress;
  chapter3Progress?: Chapter3Progress;
  chapter4Progress?: Chapter4Progress;
  chapter5Progress?: Chapter5Progress;
  chapter6Progress?: Chapter6Progress;
  continuity?: CampaignContinuity;
  locationName: string;
  savedAt: string;
}

export interface NarrativeBeat {
  id: string;
  chapterLabel: string;
  title: string;
  paragraphs: string[];
  imageUrl: string;
  imageAlt: string;
}

export interface ActivityLogEntry {
  id: string;
  text: string;
  tone: 'neutral' | 'positive' | 'warning';
}
