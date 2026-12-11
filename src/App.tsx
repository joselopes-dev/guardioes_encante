import { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from './audio/ambientAudio';
import { BoatEscapeHUD } from './components/BoatEscapeHUD';
import { CampaignEndingModal } from './components/CampaignEndingModal';
import {
  Chapter1CompleteModal,
  Chapter2FinaleModal,
  Chapter3FinaleModal,
  Chapter4FinaleModal,
  Chapter5FinaleModal,
  IntelReaderModal,
} from './components/ChapterModal';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { DialogueModal } from './components/DialogueModal';
import { InventoryModal } from './components/InventoryModal';
import { LoadingScreen } from './components/LoadingScreen';
import { NarrativeIntroScreen } from './components/NarrativeIntroScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsModal } from './components/SettingsModal';
import { PassageModal, StageMapModal } from './components/StageMapModal';
import { SurvivalHUD } from './components/SurvivalHUD';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import {
  CHAPTER2_DIALOGUES,
  CHAPTER2_LOCATION_NAME,
  CHAPTER2_MISSIONS,
  createInitialChapter2Progress,
} from './data/chapter2Data';
import {
  CHAPTER3_DIALOGUES,
  CHAPTER3_HEART_DIALOGUE,
  CHAPTER3_LOCATION_NAME,
  CHAPTER3_MISSIONS,
  createInitialChapter3Progress,
} from './data/chapter3Data';
import {
  CHAPTER4_DIALOGUES,
  CHAPTER4_LOCATION_NAME,
  CHAPTER4_MISSIONS,
  createInitialChapter4Progress,
} from './data/chapter4Data';
import {
  CHAPTER5_DIALOGUES,
  CHAPTER5_LOCATION_NAME,
  CHAPTER5_MISSIONS,
  createInitialChapter5Progress,
} from './data/chapter5Data';
import {
  buildAnselmoReunionDialogue,
  buildCoracaoFinalDialogue,
  buildFirminoFinalDialogue,
  buildIaraTainaReflectionDialogue,
  buildMairaAruaCouncilDialogue,
  CHAPTER6_LOCATION_NAME,
  CHAPTER6_MISSIONS,
  createInitialChapter6Progress,
  ENDING_CATALOG,
  evaluateCampaignEnding,
} from './data/chapter6Data';
import {
  CHAPTER1_DIALOGUES,
  CHAPTER1_MISSIONS,
  CHARACTERS,
  CRAFTING_RECIPES,
  createInitialCampaignContinuity,
  createInitialChapter1Progress,
  createInitialInventory,
  createInitialStats,
  ESCAPE_SEQUENCES,
  IARA_ABILITIES,
  INVENTORY_ITEMS,
  TAINA_ABILITIES,
} from './data/gameData';
import {
  addItemToInventory,
  craftRecipeInInventory,
  getItemCount,
  removeItemFromInventory,
} from './storage/inventoryLogic';
import {
  backupCurrentSave,
  clearSavedGame,
  loadBackupSave,
  loadCampaignArchive,
  loadSavedGame,
  loadSettings,
  restoreBackupSave,
  saveGameProgress,
  saveSettings,
  saveUnlockedEnding,
} from './storage/persistence';
import {
  AmazonScene,
  SceneControlBridge,
  VirtualInputState,
} from './three/AmazonScene';
import { EnchantedLandScene, EnchantedSceneBridge } from './three/EnchantedLandScene';
import { FinalEnchantBridge, FinalEnchantScene } from './three/FinalEnchantScene';
import { HeartScene } from './three/HeartScene';
import {
  BoatEscapeControlRef,
  BoatEscapeTelemetry,
  RiverEscapeScene,
} from './three/RiverEscapeScene';
import { RiverScene, RiverSceneBridge } from './three/RiverScene';
import { RubberCityScene } from './three/RubberCityScene';
import {
  ActivityLogEntry,
  AnimationStateName,
  CampaignContinuity,
  Chapter1MissionId,
  Chapter1Progress,
  Chapter2Progress,
  Chapter3MissionId,
  Chapter3Progress,
  Chapter4MissionId,
  Chapter4Progress,
  Chapter5MissionId,
  Chapter5Progress,
  Chapter6MissionId,
  Chapter6Progress,
  ChapterId,
  CharacterId,
  DialogueChoice,
  DialogueNode,
  EncounterPhase,
  EndingId,
  EscapeDifficulty,
  EscapeSequenceConfig,
  FacialExpression,
  GameScreen,
  GameSettings,
  InventorySlot,
  MissionId,
  SaveGameData,
  SurvivalStats,
  ThreatTelemetry,
  WorldPoint,
} from './types/game';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('title');
  const [chapter, setChapter] = useState<ChapterId>(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedGame, setSavedGame] = useState<SaveGameData | null>(() => loadSavedGame());

  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>('iara');
  const [selectedStartChapter, setSelectedStartChapter] = useState<ChapterId>(1);
  const [stats, setStats] = useState<SurvivalStats>(() => createInitialStats('iara'));
  const [inventory, setInventory] = useState<InventorySlot[]>(() =>
    createInitialInventory('iara')
  );
  const [playerPosition, setPlayerPosition] = useState<[number, number, number]>([0, 0, 2.5]);
  const [playerYaw, setPlayerYaw] = useState<number>(0);
  const [interactedIds, setInteractedIds] = useState<string[]>([]);
  const [encounterPhase, setEncounterPhase] = useState<EncounterPhase>('dormant');
  const [chapter1Progress, setChapter1Progress] = useState<Chapter1Progress>(() =>
    createInitialChapter1Progress()
  );
  const [chapter2Progress, setChapter2Progress] = useState<Chapter2Progress>(() =>
    createInitialChapter2Progress()
  );
  const [chapter3Progress, setChapter3Progress] = useState<Chapter3Progress>(() =>
    createInitialChapter3Progress()
  );
  const [chapter4Progress, setChapter4Progress] = useState<Chapter4Progress>(() =>
    createInitialChapter4Progress()
  );
  const [chapter5Progress, setChapter5Progress] = useState<Chapter5Progress>(() =>
    createInitialChapter5Progress()
  );
  const [chapter6Progress, setChapter6Progress] = useState<Chapter6Progress>(() =>
    createInitialChapter6Progress()
  );
  const [continuity, setContinuity] = useState<CampaignContinuity>(() =>
    createInitialCampaignContinuity()
  );
  const [unlockedEndings, setUnlockedEndings] = useState<EndingId[]>(
    () => loadCampaignArchive().unlockedEndings
  );
  const [hasBackupSave, setHasBackupSave] = useState<boolean>(() => Boolean(loadBackupSave()));

  const [nearbyPoint, setNearbyPoint] = useState<WorldPoint | null>(null);
  const [paused, setPaused] = useState(false);
  const [stageMapOpen, setStageMapOpen] = useState(false);
  const [pendingPassage, setPendingPassage] = useState<{
    from: ChapterId;
    to: ChapterId;
    title: string;
    description: string;
    blockedReason?: string | null;
    readinessNote?: string;
  } | null>(null);
  const [aiming, setAiming] = useState(false);
  const [characterExpr, setCharacterExpr] = useState<FacialExpression>('neutro');
  const [characterAnim, setCharacterAnim] = useState<AnimationStateName>('idle');
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [threat, setThreat] = useState<ThreatTelemetry>({
    state: 'dormindo',
    dangerLevel: 'seguro',
    distance: 25,
    showDistance: false,
    angleRad: 0,
  });
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);

  const [activeDialogue, setActiveDialogue] = useState<DialogueNode | null>(null);
  const [intelReader, setIntelReader] = useState<
    | 'mapa_fluvial'
    | 'documentos_seringal'
    | 'planos_firmino_cidade'
    | 'manifesto_porto'
    | 'registros_encante'
    | 'planos_finais_firmino'
    | 'selo_ultimo_encante'
    | null
  >(null);
  const [chapter1CompletePrompt, setChapter1CompletePrompt] = useState(false);
  const [chapter1PromptShown, setChapter1PromptShown] = useState(false);
  const [chapter2FinaleOpen, setChapter2FinaleOpen] = useState(false);
  const [chapter3FinaleOutcome, setChapter3FinaleOutcome] = useState<'harmony' | 'guardian' | null>(
    null
  );
  const [chapter4FinaleOpen, setChapter4FinaleOpen] = useState(false);
  const [chapter5FinaleOpen, setChapter5FinaleOpen] = useState(false);
  const [campaignEndingOpen, setCampaignEndingOpen] = useState(false);
  const [titleEndingArchiveOpen, setTitleEndingArchiveOpen] = useState(false);
  const [newGameConfirmOpen, setNewGameConfirmOpen] = useState(false);
  const [activeEscape, setActiveEscape] = useState<EscapeSequenceConfig | null>(null);
  const [boatEscapeTelemetry, setBoatEscapeTelemetry] = useState<BoatEscapeTelemetry>({
    distanceMeters: 0,
    distanceGoal: 420,
    hull: 100,
    maxHull: 100,
    speedKnots: 12,
    checkpointReached: false,
    failed: false,
    bannerText: null,
  });

  const [isTouchViewport, setIsTouchViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth < 960
    );
  });

  const movementStateRef = useRef<{ isMoving: boolean; isSprinting: boolean }>({
    isMoving: false,
    isSprinting: false,
  });

  const virtualInputRef = useRef<VirtualInputState>({
    moveX: 0,
    moveY: 0,
    sprinting: false,
    aiming: false,
    defending: false,
    crouching: false,
    jumpRequested: false,
  });

  const boatControlRef = useRef<BoatEscapeControlRef>({
    steer: 0,
    throttle: 0,
    repairRequested: false,
    restartFromCheckpoint: false,
  });

  const sceneBridgeRef = useRef<SceneControlBridge | null>(null);
  const riverBridgeRef = useRef<RiverSceneBridge | null>(null);
  const heartBridgeRef = useRef<SceneControlBridge | null>(null);
  const cityBridgeRef = useRef<SceneControlBridge | null>(null);
  const enchantedBridgeRef = useRef<EnchantedSceneBridge | null>(null);
  const finalBridgeRef = useRef<FinalEnchantBridge | null>(null);
  const observedShadowIdsRef = useRef<Set<string>>(new Set());
  const pendingAutoSaveRef = useRef(false);

  const getActiveBridge = useCallback((): SceneControlBridge | null => {
    if (chapter === 6) return finalBridgeRef.current;
    if (chapter === 5) return enchantedBridgeRef.current;
    if (chapter === 4) return cityBridgeRef.current;
    if (chapter === 3) return heartBridgeRef.current;
    if (chapter === 2) return riverBridgeRef.current;
    return sceneBridgeRef.current;
  }, [chapter]);

  const pushLog = useCallback(
    (text: string, tone: ActivityLogEntry['tone'] = 'neutral') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setActivityLog((prev) => [{ id, text, tone }, ...prev.slice(0, 4)]);
      window.setTimeout(() => {
        setActivityLog((prev) => prev.filter((item) => item.id !== id));
      }, 4800);
    },
    []
  );

  useEffect(() => {
    audioEngine.updateSettings(settings);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    const checkTouch = () => {
      const hasTouch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 960;
      setIsTouchViewport(hasTouch);
    };
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    audioEngine.unlock();
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const unlockChapter = useCallback((target: ChapterId) => {
    setContinuity((prev) => {
      if (prev.unlockedChapters.includes(target)) return prev;
      const next = [...prev.unlockedChapters, target].sort((a, b) => a - b) as ChapterId[];
      return { ...prev, unlockedChapters: next };
    });
  }, []);

  const recordDecision = useCallback((tag: string) => {
    setContinuity((prev) =>
      prev.decisions.includes(tag) ? prev : { ...prev, decisions: [...prev.decisions, tag] }
    );
  }, []);

  const addRescuedCharacters = useCallback((names: string[]) => {
    setContinuity((prev) => {
      const nextSet = new Set(prev.rescuedCharacters);
      names.forEach((n) => nextSet.add(n));
      return { ...prev, rescuedCharacters: Array.from(nextSet) };
    });
  }, []);

  const grantEvolutionBonus = useCallback(
    (title: string) => {
      setContinuity((prev) => ({
        ...prev,
        evolutionLevel: prev.evolutionLevel + 1,
        attributeBonuses: {
          vigor: prev.attributeBonuses.vigor + 3,
          botany: prev.attributeBonuses.botany + 3,
          agility: prev.attributeBonuses.agility + 3,
          spirit: prev.attributeBonuses.spirit + 3,
        },
      }));
      setStats((prev) => ({
        ...prev,
        maxHealth: prev.maxHealth + 5,
        maxStamina: prev.maxStamina + 5,
        maxSanity: prev.maxSanity + 5,
        health: Math.min(prev.maxHealth + 5, prev.health + 18),
        sanity: Math.min(prev.maxSanity + 5, prev.sanity + 18),
      }));
      pushLog(`Evolução da Guardiã (${title}): +3 atributos e +5 vigor máximo!`, 'positive');
    },
    [pushLog]
  );

  const getChapterBlockReason = useCallback(
    (targetChapter: ChapterId): string | null => {
      if (chapter6Progress.postGameExploring || chapter6Progress.chapter6Completed) {
        return null;
      }
      if (targetChapter === 6) {
        if (
          continuity.unlockedChapters.includes(6) ||
          chapter5Progress.chapter6PassageUnlocked ||
          chapter5Progress.subterraneanEscapeCompleted ||
          chapter5Progress.chapter5Completed ||
          chapter5Progress.completedObjectives.includes('c5_rota_ultimo_encante')
        ) {
          return null;
        }
        return 'PASSAGEM BLOQUEADA — DESVENDE AS 3 PEDRAS DA MEMÓRIA, COMPREENDA O GUARDIÃO ANTIGO, RECOLHA OS REGISTROS E CONCLUA A FUGA SUBTERRÂNEA.';
      }
      if (targetChapter <= 1 || continuity.unlockedChapters.includes(targetChapter)) {
        return null;
      }
      if (targetChapter === 2) {
        return 'PASSAGEM BLOQUEADA — INVESTIGUE OS VESTÍGIOS DO SERINGAL, PREPARE A CANOA NO CAIS E CONCLUA A ÚLTIMA TRAVESSIA.';
      }
      if (targetChapter === 3) {
        return 'PASSAGEM BLOQUEADA — LIBERTE OS TRABALHADORES DO CATIVEIRO E CONCLUA A FUGA PELO RIO.';
      }
      if (targetChapter === 4) {
        return 'PASSAGEM BLOQUEADA — HARMONIZE OS 3 SELOS, DESARME AS CARGAS E DESVENDE A ROTA DE FIRMINO NO ALTAR.';
      }
      return 'PASSAGEM BLOQUEADA — RECUPERE OS PLANOS DE FIRMINO E CONCLUA A FUGA DO PORTO.';
    },
    [
      continuity.unlockedChapters,
      chapter5Progress.chapter6PassageUnlocked,
      chapter5Progress.subterraneanEscapeCompleted,
      chapter5Progress.chapter5Completed,
      chapter5Progress.completedObjectives,
      chapter6Progress.postGameExploring,
      chapter6Progress.chapter6Completed,
    ]
  );

  const completeChapter1Objectives = useCallback(
    (
      objIds: string[],
      sideIds?: string[],
      extraUpdater?: (prev: Chapter1Progress) => Partial<Chapter1Progress>
    ) => {
      if (sideIds && sideIds.length > 0) {
        setContinuity((c) => ({
          ...c,
          completedSideMissions: Array.from(new Set([...c.completedSideMissions, ...sideIds])),
        }));
      }
      setChapter1Progress((prev) => {
        const objSet = new Set(prev.completedObjectives);
        let added = false;
        objIds.forEach((id) => {
          if (!objSet.has(id)) {
            objSet.add(id);
            added = true;
          }
        });
        const sideSet = new Set(prev.sideObjectives);
        sideIds?.forEach((id) => sideSet.add(id));

        const extra = extraUpdater ? extraUpdater(prev) : {};
        let activeMissionId: Chapter1MissionId = 'c1_m3_ultima_travessia';
        for (const m of CHAPTER1_MISSIONS) {
          const allDone = m.objectives.every((o) => objSet.has(o.id));
          if (!allDone) {
            activeMissionId = m.id as Chapter1MissionId;
            break;
          }
        }
        if (added && activeMissionId !== prev.activeMissionId) {
          const nextDef = CHAPTER1_MISSIONS.find((m) => m.id === activeMissionId);
          if (nextDef) pushLog(`Nova missão: ${nextDef.title}`, 'positive');
        }
        return {
          ...prev,
          ...extra,
          completedObjectives: Array.from(objSet),
          sideObjectives: Array.from(sideSet),
          activeMissionId,
        };
      });
    },
    [pushLog]
  );

  const completeChapter2Objectives = useCallback(
    (
      objIds: string[],
      extraUpdater?: (prev: Chapter2Progress) => Partial<Chapter2Progress>,
      sideIds?: string[]
    ) => {
      if (sideIds && sideIds.length > 0) {
        setContinuity((c) => ({
          ...c,
          completedSideMissions: Array.from(new Set([...c.completedSideMissions, ...sideIds])),
        }));
      }
      setChapter2Progress((prev) => {
        const objSet = new Set(prev.completedObjectives);
        let added = false;
        objIds.forEach((id) => {
          if (!objSet.has(id)) {
            objSet.add(id);
            added = true;
          }
        });
        const sideSet = new Set(prev.sideObjectives ?? []);
        sideIds?.forEach((id) => sideSet.add(id));

        const extra = extraUpdater ? extraUpdater(prev) : {};
        const merged: Chapter2Progress = {
          ...prev,
          ...extra,
          completedObjectives: Array.from(objSet),
          sideObjectives: Array.from(sideSet),
        };

        const completedMissions: MissionId[] = [];
        let activeMissionId: MissionId = 'm5_despertar_cobra';
        for (const m of CHAPTER2_MISSIONS) {
          const allDone = m.objectives.every((o) => objSet.has(o.id));
          if (allDone) {
            completedMissions.push(m.id);
          } else {
            activeMissionId = m.id;
            break;
          }
        }

        if (added && activeMissionId !== prev.activeMissionId) {
          const nextDef = CHAPTER2_MISSIONS.find((m) => m.id === activeMissionId);
          if (nextDef) {
            pushLog(`Nova missão: ${nextDef.title}`, 'positive');
          }
        }

        return {
          ...merged,
          completedMissions,
          activeMissionId,
        };
      });
    },
    [pushLog]
  );

  const completeChapter3Objectives = useCallback(
    (
      objIds: string[],
      extraUpdater?: (prev: Chapter3Progress) => Partial<Chapter3Progress>,
      sideIds?: string[]
    ) => {
      if (sideIds && sideIds.length > 0) {
        setContinuity((c) => ({
          ...c,
          completedSideMissions: Array.from(new Set([...c.completedSideMissions, ...sideIds])),
        }));
      }
      setChapter3Progress((prev) => {
        const objSet = new Set(prev.completedObjectives);
        let added = false;
        objIds.forEach((id) => {
          if (!objSet.has(id)) {
            objSet.add(id);
            added = true;
          }
        });
        const sideSet = new Set(prev.sideObjectives ?? []);
        sideIds?.forEach((id) => sideSet.add(id));

        const extra = extraUpdater ? extraUpdater(prev) : {};
        const completedObjectives = Array.from(objSet);
        const sealsHarmonized = ['c3_selo_norte', 'c3_selo_sul', 'c3_selo_leste'].filter((id) =>
          objSet.has(id)
        ).length;
        const chargesDisarmed = ['c3_carga_1', 'c3_carga_2'].filter((id) => objSet.has(id)).length;

        let activeMissionId: Chapter3MissionId = 'c3_m3_coracao_mata';
        for (const m of CHAPTER3_MISSIONS) {
          const allDone = m.objectives.every((o) => objSet.has(o.id));
          if (!allDone) {
            activeMissionId = m.id;
            break;
          }
        }

        if (added && activeMissionId !== prev.activeMissionId) {
          const nextDef = CHAPTER3_MISSIONS.find((m) => m.id === activeMissionId);
          if (nextDef) {
            pushLog(`Nova missão: ${nextDef.title}`, 'positive');
          }
        }

        return {
          ...prev,
          ...extra,
          completedObjectives,
          sideObjectives: Array.from(sideSet),
          sealsHarmonized,
          chargesDisarmed,
          guardianPacified:
            extra.guardianPacified ?? (sealsHarmonized >= 3 || prev.chapter3Completed),
          activeMissionId,
        };
      });
    },
    [pushLog]
  );

  const completeChapter4Objectives = useCallback(
    (
      objIds: string[],
      extraUpdater?: (prev: Chapter4Progress) => Partial<Chapter4Progress>,
      sideIds?: string[]
    ) => {
      if (sideIds && sideIds.length > 0) {
        setContinuity((c) => ({
          ...c,
          completedSideMissions: Array.from(new Set([...c.completedSideMissions, ...sideIds])),
        }));
      }
      setChapter4Progress((prev) => {
        const objSet = new Set(prev.completedObjectives);
        let added = false;
        objIds.forEach((id) => {
          if (!objSet.has(id)) {
            objSet.add(id);
            added = true;
          }
        });
        const sideSet = new Set(prev.sideObjectives);
        sideIds?.forEach((id) => sideSet.add(id));
        const extra = extraUpdater ? extraUpdater(prev) : {};

        let activeMissionId: Chapter4MissionId = 'c4_m4_fuga_porto';
        for (const m of CHAPTER4_MISSIONS) {
          const allDone = m.objectives.every((o) => objSet.has(o.id));
          if (!allDone) {
            activeMissionId = m.id;
            break;
          }
        }

        if (added && activeMissionId !== prev.activeMissionId) {
          const nextDef = CHAPTER4_MISSIONS.find((m) => m.id === activeMissionId);
          if (nextDef) {
            pushLog(`Nova missão: ${nextDef.title}`, 'positive');
          }
        }

        return {
          ...prev,
          ...extra,
          completedObjectives: Array.from(objSet),
          sideObjectives: Array.from(sideSet),
          activeMissionId,
        };
      });
    },
    [pushLog]
  );

  const completeChapter5Objectives = useCallback(
    (
      objIds: string[],
      extraUpdater?: (prev: Chapter5Progress) => Partial<Chapter5Progress>,
      sideIds?: string[]
    ) => {
      if (sideIds && sideIds.length > 0) {
        setContinuity((c) => ({
          ...c,
          completedSideMissions: Array.from(new Set([...c.completedSideMissions, ...sideIds])),
        }));
      }
      setChapter5Progress((prev) => {
        const objSet = new Set(prev.completedObjectives);
        let added = false;
        objIds.forEach((id) => {
          if (!objSet.has(id)) {
            objSet.add(id);
            added = true;
          }
        });
        const sideSet = new Set(prev.sideObjectives);
        sideIds?.forEach((id) => sideSet.add(id));
        const extra = extraUpdater ? extraUpdater(prev) : {};

        const memoryStonesInvestigated = ['c5_pedra_1', 'c5_pedra_2', 'c5_pedra_3'].filter((id) =>
          objSet.has(id)
        ).length;

        let activeMissionId: Chapter5MissionId = 'c5_m5_ultimo_encante';
        for (const m of CHAPTER5_MISSIONS) {
          const allDone = m.objectives.every((o) => objSet.has(o.id));
          if (!allDone) {
            activeMissionId = m.id;
            break;
          }
        }

        if (added && activeMissionId !== prev.activeMissionId) {
          const nextDef = CHAPTER5_MISSIONS.find((m) => m.id === activeMissionId);
          if (nextDef) {
            pushLog(`Nova missão: ${nextDef.title}`, 'positive');
          }
        }

        return {
          ...prev,
          ...extra,
          memoryStonesInvestigated,
          completedObjectives: Array.from(objSet),
          sideObjectives: Array.from(sideSet),
          activeMissionId,
        };
      });
    },
    [pushLog]
  );

  const completeChapter6Objectives = useCallback(
    (
      objIds: string[],
      extraUpdater?: (prev: Chapter6Progress) => Partial<Chapter6Progress>,
      sideIds?: string[]
    ) => {
      if (sideIds && sideIds.length > 0) {
        setContinuity((c) => ({
          ...c,
          completedSideMissions: Array.from(new Set([...c.completedSideMissions, ...sideIds])),
        }));
      }
      setChapter6Progress((prev) => {
        const objSet = new Set(prev.completedObjectives);
        let added = false;
        objIds.forEach((id) => {
          if (!objSet.has(id)) {
            objSet.add(id);
            added = true;
          }
        });
        const sideSet = new Set(prev.sideObjectives);
        sideIds?.forEach((id) => sideSet.add(id));
        const extra = extraUpdater ? extraUpdater(prev) : {};

        const protectionSitesRestored = [
          'c6_protecao_oeste',
          'c6_protecao_norte',
          'c6_protecao_leste',
        ].filter((id) => objSet.has(id)).length;

        let activeMissionId: Chapter6MissionId = 'c6_m5_coracao_encante';
        for (const m of CHAPTER6_MISSIONS) {
          const allDone = m.objectives.every((o) => objSet.has(o.id));
          if (!allDone) {
            activeMissionId = m.id;
            break;
          }
        }

        if (added && activeMissionId !== prev.activeMissionId) {
          const nextDef = CHAPTER6_MISSIONS.find((m) => m.id === activeMissionId);
          if (nextDef) {
            pushLog(`Nova missão: ${nextDef.title}`, 'positive');
          }
        }

        return {
          ...prev,
          ...extra,
          protectionSitesRestored,
          completedObjectives: Array.from(objSet),
          sideObjectives: Array.from(sideSet),
          activeMissionId,
        };
      });
    },
    [pushLog]
  );

  const confirmResetForNewCampaign = useCallback(() => {
    if (loadSavedGame()) {
      backupCurrentSave();
      setHasBackupSave(true);
    }
    clearSavedGame();
    setSavedGame(null);
    setNewGameConfirmOpen(false);
    setCampaignEndingOpen(false);
    const archive = loadCampaignArchive();
    setUnlockedEndings(archive.unlockedEndings);
    audioEngine.playUiClick();
    audioEngine.startAmbient();
    setScreen('character_select');
  }, []);

  const handleNewGame = useCallback(() => {
    audioEngine.playUiClick();
    if (loadSavedGame()) {
      setNewGameConfirmOpen(true);
      return;
    }
    audioEngine.startAmbient();
    setScreen('character_select');
  }, []);

  const applySavedGameState = useCallback((existing: SaveGameData) => {
    const targetChapter: ChapterId =
      existing.chapter === 6
        ? 6
        : existing.chapter === 5
        ? 5
        : existing.chapter === 4
        ? 4
        : existing.chapter === 3
        ? 3
        : existing.chapter === 2
        ? 2
        : 1;
    setChapter(targetChapter);
    setSelectedStartChapter(targetChapter);
    setSelectedCharacter(existing.characterId);
    setStats({
      ...existing.stats,
      nourishment: existing.stats.nourishment ?? 100,
      maxNourishment: existing.stats.maxNourishment ?? 100,
    });
    setInventory(existing.inventory);
    setPlayerPosition(existing.playerPosition);
    setPlayerYaw(existing.playerYaw);
    setInteractedIds(existing.interactedIds);
    setEncounterPhase(existing.encounterPhase ?? 'dormant');
    setChapter1Progress(existing.chapter1Progress ?? createInitialChapter1Progress());
    setChapter2Progress(existing.chapter2Progress ?? createInitialChapter2Progress());
    setChapter3Progress(existing.chapter3Progress ?? createInitialChapter3Progress());
    setChapter4Progress(existing.chapter4Progress ?? createInitialChapter4Progress());
    setChapter5Progress(existing.chapter5Progress ?? createInitialChapter5Progress());
    setChapter6Progress(existing.chapter6Progress ?? createInitialChapter6Progress());
    const archive = loadCampaignArchive();
    const mergedEndings = Array.from(
      new Set<EndingId>([
        ...(existing.continuity?.unlockedEndings ?? []),
        ...archive.unlockedEndings,
      ])
    );
    setUnlockedEndings(mergedEndings);
    setContinuity({
      ...(existing.continuity ?? createInitialCampaignContinuity()),
      unlockedEndings: mergedEndings,
    });
    observedShadowIdsRef.current = new Set();
    setCooldowns({});
    setPaused(false);
    setStageMapOpen(false);
    setPendingPassage(null);
    setInventoryOpen(false);
    setActiveDialogue(null);
    setIntelReader(null);
    setChapter1CompletePrompt(false);
    setChapter2FinaleOpen(false);
    setChapter3FinaleOutcome(null);
    setChapter4FinaleOpen(false);
    setChapter5FinaleOpen(false);
    setCampaignEndingOpen(false);
    setActiveEscape(null);
    setNearbyPoint(null);
    setScreen('loading');
  }, []);

  const handleContinueGame = useCallback(() => {
    const existing = loadSavedGame();
    if (!existing) return;
    audioEngine.playUiClick();
    audioEngine.startAmbient();
    applySavedGameState(existing);
  }, [applySavedGameState]);

  const handleRestoreBackup = useCallback(() => {
    const restored = restoreBackupSave();
    if (!restored) return;
    setSavedGame(restored);
    audioEngine.playUiClick();
    audioEngine.startAmbient();
    applySavedGameState(restored);
  }, [applySavedGameState]);

  const startNewExpedition = useCallback(
    (charId: CharacterId, targetChapter: ChapterId, carryInventory?: InventorySlot[]) => {
      audioEngine.playUiClick();
      audioEngine.startAmbient();
      audioEngine.setWildlifeSuppressed(false);
      audioEngine.setChaseIntensity(0);
      setChapter(targetChapter);
      setSelectedCharacter(charId);

      const initStats = createInitialStats(charId);
      setStats(initStats);

      let nextInv = carryInventory ?? createInitialInventory(charId);
      if (targetChapter >= 2 && !carryInventory) {
        if (getItemCount(nextInv, 'farinha_mandioca') <= 0) {
          nextInv = addItemToInventory(nextInv, 'farinha_mandioca', 1).nextInventory;
        }
        if (getItemCount(nextInv, 'corda') <= 0) {
          nextInv = addItemToInventory(nextInv, 'corda', 1).nextInventory;
        }
        if (getItemCount(nextInv, 'madeira_calafeto') <= 0) {
          nextInv = addItemToInventory(nextInv, 'madeira_calafeto', 2).nextInventory;
        }
      }
      if (targetChapter >= 3 && !carryInventory) {
        if (getItemCount(nextInv, 'ervas_medicinais') < 2) {
          nextInv = addItemToInventory(nextInv, 'ervas_medicinais', 2).nextInventory;
        }
      }
      if (targetChapter >= 5 && !carryInventory) {
        if (getItemCount(nextInv, 'oleo_querosene') <= 0) {
          nextInv = addItemToInventory(nextInv, 'oleo_querosene', 1).nextInventory;
        }
      }
      if (targetChapter === 6 && !carryInventory) {
        nextInv = addItemToInventory(nextInv, 'erva_santuario', 1).nextInventory;
        if (getItemCount(nextInv, 'flecha_taquara') < 10) {
          nextInv = addItemToInventory(nextInv, 'flecha_taquara', 6).nextInventory;
        }
      }
      setInventory(nextInv);

      const initCh1 = createInitialChapter1Progress();
      const initCh2 = createInitialChapter2Progress();
      const initCh3 = createInitialChapter3Progress();
      const initCh4 = createInitialChapter4Progress();
      const initCh5 = createInitialChapter5Progress();
      const initCh6 = createInitialChapter6Progress();
      const archive = loadCampaignArchive();
      const initCont = createInitialCampaignContinuity();
      const unlocked: ChapterId[] = [];
      for (let c = 1; c <= targetChapter; c++) {
        unlocked.push(c as ChapterId);
      }
      initCont.unlockedChapters = unlocked;
      initCont.unlockedEndings = archive.unlockedEndings;
      setUnlockedEndings(archive.unlockedEndings);
      setContinuity(initCont);
      setChapter1Progress(initCh1);
      setChapter2Progress(initCh2);
      setChapter3Progress(initCh3);
      setChapter4Progress(initCh4);
      setChapter5Progress(initCh5);
      setChapter6Progress(initCh6);
      observedShadowIdsRef.current = new Set();

      if (targetChapter === 6) {
        setPlayerPosition([-25.5, 0.4, 2.0]);
        setPlayerYaw(Math.PI * 0.48);
        setThreat({
          state: 'dormindo',
          dangerLevel: 'seguro',
          distance: 25,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'O Último Encante',
        });
      } else if (targetChapter === 5) {
        setPlayerPosition([-22.0, 0.3, 12.0]);
        setPlayerYaw(Math.PI * 0.45);
        setThreat({
          state: 'dormindo',
          dangerLevel: 'seguro',
          distance: 25,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'Terra dos Encantados',
        });
      } else if (targetChapter === 4) {
        setPlayerPosition([-18.5, 0, -2.0]);
        setPlayerYaw(Math.PI * 0.5);
        setThreat({
          state: 'patrulhando' as unknown as ThreatTelemetry['state'],
          dangerLevel: 'seguro',
          distance: 22,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'Vila Esperança',
        });
      } else if (targetChapter === 3) {
        setPlayerPosition([-16.8, 0, 0]);
        setPlayerYaw(Math.PI * 0.5);
        setThreat({
          state: 'dormindo',
          dangerLevel: 'seguro',
          distance: 22,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'Coração da Mata',
        });
      } else if (targetChapter === 2) {
        setPlayerPosition([-11.0, 0.35, -1.5]);
        setPlayerYaw(Math.PI * 0.48);
        setThreat({
          state: 'patrulha_submersa',
          dangerLevel: 'seguro',
          distance: 18,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'Rio das Almas',
        });
      } else {
        setPlayerPosition([0, 0, 2.5]);
        setPlayerYaw(0);
        setThreat({
          state: 'dormindo',
          dangerLevel: 'seguro',
          distance: 25,
          showDistance: false,
          angleRad: 0,
        });
      }

      setInteractedIds([]);
      setEncounterPhase('dormant');
      setCooldowns({});
      setPaused(false);
      setStageMapOpen(false);
      setPendingPassage(null);
      setInventoryOpen(false);
      setActiveDialogue(null);
      setIntelReader(null);
      setChapter1CompletePrompt(false);
      setChapter1PromptShown(false);
      setChapter2FinaleOpen(false);
      setChapter3FinaleOutcome(null);
      setChapter4FinaleOpen(false);
      setChapter5FinaleOpen(false);
      setCampaignEndingOpen(false);
      setActiveEscape(null);
      setNearbyPoint(null);
      setScreen('narrative');
    },
    []
  );

  const travelToChapter = useCallback(
    (targetChapter: ChapterId, fromChapter?: ChapterId) => {
      audioEngine.playInteract();
      audioEngine.setChaseIntensity(0);
      audioEngine.setWildlifeSuppressed(false);
      const origin = fromChapter ?? chapter;
      setChapter(targetChapter);
      setSelectedStartChapter(targetChapter);

      setStats((prev) => ({
        ...prev,
        health: Math.max(prev.health, Math.round(prev.maxHealth * 0.72)),
        stamina: prev.maxStamina,
        sanity: Math.max(prev.sanity, Math.round(prev.maxSanity * 0.72)),
        lanternOil: Math.max(prev.lanternOil, 38),
      }));

      setInventory((prev) => {
        let next = prev;
        if (targetChapter >= 2 && getItemCount(next, 'farinha_mandioca') <= 0) {
          next = addItemToInventory(next, 'farinha_mandioca', 1).nextInventory;
        }
        return next;
      });

      if (targetChapter === 6) {
        setPlayerPosition([-25.5, 0.4, 2.0]);
        setPlayerYaw(Math.PI * 0.48);
        setThreat({
          state: 'dormindo',
          dangerLevel: 'seguro',
          distance: 25,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'O Último Encante',
        });
      } else if (targetChapter === 5) {
        if (origin === 6) {
          setPlayerPosition([21.2, 0.3, 4.0]);
          setPlayerYaw(-Math.PI * 0.65);
        } else {
          setPlayerPosition([-22.0, 0.3, 12.0]);
          setPlayerYaw(Math.PI * 0.45);
        }
        setChapter5Progress((p) => ({ ...p, inSubBoat: false }));
        setThreat({
          state: 'dormindo',
          dangerLevel: 'seguro',
          distance: 25,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'Terra dos Encantados',
        });
      } else if (targetChapter === 4) {
        if (origin === 5) {
          setPlayerPosition([19.5, 0, 12.0]);
          setPlayerYaw(-Math.PI * 0.75);
        } else {
          setPlayerPosition([-18.8, 0, 0]);
          setPlayerYaw(Math.PI * 0.5);
        }
        setThreat({
          state: 'dormindo',
          dangerLevel: 'seguro',
          distance: 22,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'Vila Esperança',
        });
      } else if (targetChapter === 3) {
        if (origin === 4) {
          setPlayerPosition([17.5, 0, 10.5]);
          setPlayerYaw(-Math.PI * 0.75);
        } else {
          setPlayerPosition([-16.8, 0, 0]);
          setPlayerYaw(Math.PI * 0.5);
        }
        setThreat({
          state: 'dormindo',
          dangerLevel: 'seguro',
          distance: 22,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'Coração da Mata',
        });
      } else if (targetChapter === 2) {
        if (origin === 3) {
          setPlayerPosition([22.5, 0.4, 15.0]);
          setPlayerYaw(-Math.PI * 0.75);
          setChapter2Progress((p) => ({ ...p, inCanoe: false }));
        } else {
          setPlayerPosition([-11.0, 0.35, -1.5]);
          setPlayerYaw(Math.PI * 0.48);
          setChapter2Progress((p) => ({ ...p, inCanoe: false }));
        }
        setThreat({
          state: 'patrulha_submersa',
          dangerLevel: 'seguro',
          distance: 18,
          showDistance: false,
          angleRad: 0,
          sourceLabel: 'Rio das Almas',
        });
      } else {
        if (origin === 2) {
          setPlayerPosition([13.2, 0, 8.2]);
          setPlayerYaw(-Math.PI * 0.65);
        } else {
          setPlayerPosition([0, 0, 2.5]);
          setPlayerYaw(0);
        }
        setThreat({
          state: 'dormindo',
          dangerLevel: 'seguro',
          distance: 25,
          showDistance: false,
          angleRad: 0,
        });
      }

      setCooldowns({});
      setPaused(false);
      setStageMapOpen(false);
      setPendingPassage(null);
      setInventoryOpen(false);
      setActiveDialogue(null);
      setIntelReader(null);
      setChapter1CompletePrompt(false);
      setChapter2FinaleOpen(false);
      setChapter3FinaleOutcome(null);
      setChapter4FinaleOpen(false);
      setChapter5FinaleOpen(false);
      setCampaignEndingOpen(false);
      setActiveEscape(null);
      setNearbyPoint(null);
      setScreen('loading');
    },
    [chapter]
  );

  const handleConfirmCharacter = useCallback(
    (charId: CharacterId, targetChapter?: ChapterId) => {
      startNewExpedition(charId, targetChapter ?? selectedStartChapter);
    },
    [selectedStartChapter, startNewExpedition]
  );

  const handleNarrativeComplete = useCallback(() => {
    audioEngine.playUiClick();
    setScreen('loading');
  }, []);

  const handleLoadingFinished = useCallback(() => {
    setScreen('game');
    if (chapter === 6) {
      audioEngine.playRiverWhisper();
      pushLog(
        'Você chegou ao Último Encante! Examine o limiar devastado (-23, 1), consulte Maíra e Aruã (-9, 4) e restaure os 3 Sítios de Proteção.',
        'neutral'
      );
    } else if (chapter === 5) {
      audioEngine.playRiverWhisper();
      pushLog(
        'Você chegou à Terra dos Encantados! Explore a margem luminosa, leia os sinais nas raízes e converse com Aruã.',
        'neutral'
      );
    } else if (chapter === 4) {
      audioEngine.playRiverWhisper();
      pushLog(
        'Você chegou à Cidade da Borracha! Converse com Dona Rosa, infiltre-se no Armazém e ajude Bento no porto.',
        'neutral'
      );
    } else if (chapter === 3) {
      audioEngine.playRiverWhisper();
      pushLog(
        'Você alcançou o Coração da Mata! Siga a Trilha Ancestral, encontre Maíra e harmonize os 3 Selos do Encante.',
        'neutral'
      );
    } else if (chapter === 2) {
      audioEngine.playRiverWhisper();
      pushLog(
        'Você chegou a São Miguel das Águas. Fale com Anselmo no trapiche e vigie o Rio das Almas.',
        'neutral'
      );
    } else {
      pushLog(
        'Você entrou na Clareira do Seringal Velho. Investigue os vestígios e vigie a neblina.',
        'neutral'
      );
    }
  }, [chapter, pushLog]);

  const handleSaveGame = useCallback(
    (silent = false) => {
      const data: SaveGameData = {
        version: 7,
        chapter,
        characterId: selectedCharacter,
        stats,
        inventory,
        playerPosition,
        playerYaw,
        interactedIds,
        encounterPhase,
        chapter1Progress,
        chapter2Progress,
        chapter3Progress,
        chapter4Progress,
        chapter5Progress,
        chapter6Progress,
        continuity: {
          ...continuity,
          unlockedEndings,
        },
        locationName:
          chapter === 6
            ? CHAPTER6_LOCATION_NAME
            : chapter === 5
            ? CHAPTER5_LOCATION_NAME
            : chapter === 4
            ? CHAPTER4_LOCATION_NAME
            : chapter === 3
            ? CHAPTER3_LOCATION_NAME
            : chapter === 2
            ? CHAPTER2_LOCATION_NAME
            : 'Clareira do Seringal Velho',
        savedAt: new Date().toISOString(),
      };
      const ok = saveGameProgress(data);
      if (ok) {
        setSavedGame(data);
        if (!silent) {
          audioEngine.playInteract();
          pushLog('Progresso, evolução e inventário salvos neste dispositivo.', 'positive');
        }
      }
    },
    [
      chapter,
      selectedCharacter,
      stats,
      inventory,
      playerPosition,
      playerYaw,
      interactedIds,
      encounterPhase,
      chapter1Progress,
      chapter2Progress,
      chapter3Progress,
      chapter4Progress,
      chapter5Progress,
      chapter6Progress,
      continuity,
      unlockedEndings,
      pushLog,
    ]
  );

  const startBoatEscape = useCallback(
    (seqId: 'escape_ch1' | 'escape_ch2' | 'escape_ch4' | 'escape_ch5') => {
      const seq = ESCAPE_SEQUENCES[seqId];
      audioEngine.playInteract();
      audioEngine.setChaseIntensity(0.45);
      boatControlRef.current = {
        steer: 0,
        throttle: 0,
        repairRequested: false,
        restartFromCheckpoint: false,
      };
      setBoatEscapeTelemetry({
        distanceMeters: 0,
        distanceGoal: seq.distanceGoal,
        hull: 100,
        maxHull: 100,
        speedKnots: 12,
        checkpointReached: false,
        failed: false,
        bannerText: seq.subtitle,
      });
      setChapter1CompletePrompt(false);
      setChapter2FinaleOpen(false);
      setChapter5FinaleOpen(false);
      setActiveDialogue(null);
      setPendingPassage(null);
      setActiveEscape(seq);
      setScreen('boat_escape');
    },
    []
  );

  const handleBoatRepairConsumed = useCallback(() => {
    setInventory((prev) => {
      if (getItemCount(prev, 'madeira_calafeto') > 0) {
        pushLog('Casco vedado com Madeira e Breu de Calafeto (+32% casco).', 'positive');
        return removeItemFromInventory(prev, 'madeira_calafeto', 1).nextInventory;
      }
      if (getItemCount(prev, 'cipo_madeira') > 0) {
        pushLog('Casco amarrado com Cipó e Taquara (+32% casco).', 'positive');
        return removeItemFromInventory(prev, 'cipo_madeira', 1).nextInventory;
      }
      if (getItemCount(prev, 'latex_bruto') > 0) {
        pushLog('Fenda selada com Látex Bruto (+32% casco).', 'positive');
        return removeItemFromInventory(prev, 'latex_bruto', 1).nextInventory;
      }
      pushLog('Reparo de emergência realizado pela tripulação (+32% casco).', 'neutral');
      return prev;
    });
  }, [pushLog]);

  const handleBoatEscapeComplete = useCallback(() => {
    if (!activeEscape) return;
    audioEngine.playRescueBell();
    audioEngine.setChaseIntensity(0);

    if (activeEscape.id === 'escape_ch1') {
      completeChapter1Objectives(['c1_prepare_canoe', 'c1_escape_creek'], undefined, () => ({
        canoePrepared: true,
        escapeCompleted: true,
        chapter1Completed: true,
      }));
      unlockChapter(2);
      grantEvolutionBonus('Fuga do Seringal Velho');
      setActiveEscape(null);
      pendingAutoSaveRef.current = true;
      travelToChapter(2, 1);
    } else if (activeEscape.id === 'escape_ch2') {
      completeChapter2Objectives(['m4_river_escape'], () => ({
        riverEscapeCompleted: true,
        chapter2Completed: true,
      }));
      unlockChapter(3);
      addRescuedCharacters(['Mateus', 'Trabalhadores de São Miguel']);
      grantEvolutionBonus('Travessia do Rio das Almas');
      setActiveEscape(null);
      pendingAutoSaveRef.current = true;
      travelToChapter(3, 2);
    } else if (activeEscape.id === 'escape_ch4') {
      completeChapter4Objectives(['c4_port_escape'], () => ({
        portEscapeCompleted: true,
        chapter4Completed: true,
      }));
      unlockChapter(5);
      addRescuedCharacters(['Bento', 'Trabalhadores da Cidade da Borracha']);
      grantEvolutionBonus('Libertação do Porto');
      setActiveEscape(null);
      pendingAutoSaveRef.current = true;
      setScreen('game');
      setChapter4FinaleOpen(true);
    } else if (activeEscape.id === 'escape_ch5') {
      completeChapter5Objectives(['c5_fuga_rio_subterraneo', 'c5_rota_ultimo_encante'], () => ({
        subterraneanEscapeCompleted: true,
        chapter6PassageUnlocked: true,
        chapter5Completed: true,
      }));
      unlockChapter(6);
      grantEvolutionBonus('Rio Subterrâneo dos Encantados');
      setActiveEscape(null);
      pendingAutoSaveRef.current = true;
      setScreen('game');
      setChapter5FinaleOpen(true);
    }
  }, [
    activeEscape,
    completeChapter1Objectives,
    completeChapter2Objectives,
    completeChapter4Objectives,
    completeChapter5Objectives,
    unlockChapter,
    grantEvolutionBonus,
    addRescuedCharacters,
    travelToChapter,
  ]);

  const handleTransitionToChapter3 = useCallback(() => {
    setChapter2FinaleOpen(false);
    unlockChapter(3);
    travelToChapter(3, 2);
  }, [unlockChapter, travelToChapter]);

  const handleTransitionToChapter4 = useCallback(() => {
    setChapter3FinaleOutcome(null);
    unlockChapter(4);
    travelToChapter(4, 3);
  }, [unlockChapter, travelToChapter]);

  const handleTransitionToChapter5 = useCallback(() => {
    setChapter4FinaleOpen(false);
    unlockChapter(5);
    travelToChapter(5, 4);
  }, [unlockChapter, travelToChapter]);

  const handleTransitionToChapter6 = useCallback(() => {
    setChapter5FinaleOpen(false);
    unlockChapter(6);
    travelToChapter(6, 5);
  }, [unlockChapter, travelToChapter]);

  const isOverlayPaused =
    paused ||
    settingsOpen ||
    inventoryOpen ||
    stageMapOpen ||
    pendingPassage !== null ||
    activeDialogue !== null ||
    intelReader !== null ||
    chapter1CompletePrompt ||
    chapter2FinaleOpen ||
    chapter3FinaleOutcome !== null ||
    chapter4FinaleOpen ||
    chapter5FinaleOpen ||
    campaignEndingOpen ||
    newGameConfirmOpen;

  // Survival & Cooldown Tick
  useEffect(() => {
    if (screen !== 'game' || isOverlayPaused) return;

    const timer = window.setInterval(() => {
      const { isMoving, isSprinting } = movementStateRef.current;

      setCooldowns((prev) => {
        const next: Record<string, number> = {};
        let changed = false;
        for (const [k, v] of Object.entries(prev)) {
          if (v > 0) {
            next[k] = Math.max(0, v - 1);
            changed = true;
          }
        }
        return changed ? next : prev;
      });

      setStats((prev) => {
        let nextStamina = prev.stamina;
        if (isMoving && isSprinting) {
          nextStamina = Math.max(0, prev.stamina - 4.0);
        } else {
          nextStamina = Math.min(prev.maxStamina, prev.stamina + (isMoving ? 1.8 : 4.5));
        }

        const nextHydration = Math.max(0, prev.hydration - (isSprinting ? 0.32 : 0.15));
        const nextNourishment =
          chapter === 2
            ? Math.max(0, (prev.nourishment ?? 100) - (isSprinting ? 0.25 : 0.1))
            : prev.nourishment;

        const nextOil = prev.lanternOn
          ? Math.max(0, prev.lanternOil - 0.18)
          : prev.lanternOil;
        const nextLanternOn = prev.lanternOn && nextOil > 0;

        const nearFire =
          chapter === 6
            ? Math.hypot(playerPosition[0] + 14.5, playerPosition[2] - 9.5) < 4.5 ||
              Math.hypot(playerPosition[0], playerPosition[2]) < 4.5
            : chapter === 5
            ? Math.hypot(playerPosition[0] + 13.0, playerPosition[2] + 1.5) < 4.5
            : chapter === 4
            ? Math.hypot(playerPosition[0] + 15.8, playerPosition[2] + 12.0) < 4.5
            : chapter === 3
            ? Math.hypot(playerPosition[0] + 12.5, playerPosition[2] + 6.5) < 4.5
            : chapter === 2
            ? Math.hypot(playerPosition[0] + 13.5, playerPosition[2] - 2.8) < 4.5
            : Math.hypot(playerPosition[0] + 5.5, playerPosition[2] + 4.5) < 4.5;

        let nextSanity = prev.sanity;
        if (nearFire) {
          nextSanity = Math.min(prev.maxSanity, prev.sanity + 0.65);
        } else if (!nextLanternOn) {
          nextSanity = Math.max(0, prev.sanity - 0.4);
        } else {
          nextSanity = Math.max(0, prev.sanity - 0.05);
        }

        let nextHealth = prev.health;
        if (
          nextHydration <= 0 ||
          nextSanity <= 0 ||
          (chapter === 2 && (nextNourishment ?? 100) <= 0)
        ) {
          nextHealth = Math.max(15, prev.health - 0.5);
        }

        return {
          ...prev,
          stamina: nextStamina,
          hydration: nextHydration,
          nourishment: nextNourishment,
          lanternOil: nextOil,
          lanternOn: nextLanternOn,
          sanity: nextSanity,
          health: nextHealth,
          elapsedSeconds: prev.elapsedSeconds + 1,
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [screen, chapter, isOverlayPaused, playerPosition]);

  // Chapter I Dynamic Mapinguari Encounter Controller
  useEffect(() => {
    if (screen !== 'game' || chapter !== 1 || isOverlayPaused) return;

    const elapsed = stats.elapsedSeconds;
    const distNorth = Math.hypot(playerPosition[0] - 2.8, playerPosition[2] + 14.8);

    if (encounterPhase === 'dormant' && (elapsed >= 10 || distNorth < 9.5)) {
      setEncounterPhase('silence');
      audioEngine.setWildlifeSuppressed(true);
      pushLog('A floresta fica subitamente silenciosa... os pássaros param de cantar.', 'warning');
    } else if (encounterPhase === 'silence' && (elapsed >= 18 || distNorth < 7.0)) {
      setEncounterPhase('fog_thickening');
      pushLog('Uma neblina fria e densa começa a engolir as copas das árvores.', 'warning');
    } else if (
      encounterPhase === 'fog_thickening' &&
      (elapsed >= 26 || interactedIds.includes('rastro_mapinguari'))
    ) {
      setEncounterPhase('stalking');
      sceneBridgeRef.current?.awakenMapinguari(false);
      pushLog('Respiração pesada e estalos de galhos ecoam entre os troncos...', 'warning');
    } else if (
      (encounterPhase === 'stalking' || encounterPhase === 'tracks_found') &&
      threat.state === 'detectando'
    ) {
      setEncounterPhase('revealed');
      pushLog('Uma silhueta colossal surge na neblina! O Mapinguari fareja sua presença!', 'warning');
    } else if (
      (encounterPhase === 'revealed' || encounterPhase === 'stalking') &&
      threat.state === 'perseguindo'
    ) {
      setEncounterPhase('chase');
      pushLog('O Mapinguari iniciou a perseguição! Use troncos, distrações ou rituais para escapar.', 'warning');
    } else if (
      encounterPhase === 'chase' &&
      (threat.state === 'recuando' || threat.state === 'retornando_patrulha' || threat.state === 'atordoada')
    ) {
      setEncounterPhase('escaped');
      pushLog('Você rompeu o cerco da criatura! Mantenha-se alerta na mata.', 'positive');
    }
  }, [
    screen,
    chapter,
    isOverlayPaused,
    stats.elapsedSeconds,
    playerPosition,
    encounterPhase,
    interactedIds,
    threat.state,
    pushLog,
  ]);

  // Trigger Chapter I -> Chapter II Prompt once all 3 Chapter I clues are found
  useEffect(() => {
    if (
      screen === 'game' &&
      chapter === 1 &&
      !chapter1PromptShown &&
      stats.cluesFound >= stats.totalClues
    ) {
      const t = window.setTimeout(() => {
        setChapter1PromptShown(true);
        setChapter1CompletePrompt(true);
      }, 1500);
      return () => window.clearTimeout(t);
    }
  }, [screen, chapter, chapter1PromptShown, stats.cluesFound, stats.totalClues]);

  // Auto-save every 25s
  useEffect(() => {
    if (screen !== 'game') return;
    const autoSaveId = window.setInterval(() => {
      handleSaveGame(true);
    }, 25000);
    return () => window.clearInterval(autoSaveId);
  }, [screen, handleSaveGame]);

  // Immediate save flush after boat escapes, chapter transitions, or campaign endings
  useEffect(() => {
    if (screen === 'game' && pendingAutoSaveRef.current) {
      pendingAutoSaveRef.current = false;
      handleSaveGame(true);
    }
  }, [
    screen,
    chapter,
    chapter4FinaleOpen,
    chapter5FinaleOpen,
    chapter6Progress.endingReached,
    handleSaveGame,
  ]);

  const handleUseInventoryItem = useCallback(
    (itemId: string) => {
      const def = INVENTORY_ITEMS[itemId];
      if (!def || !def.usable) return;

      if (
        itemId === 'mapa_fluvial' ||
        itemId === 'documentos_seringal' ||
        itemId === 'planos_firmino_cidade' ||
        itemId === 'manifesto_porto' ||
        itemId === 'registros_encante' ||
        itemId === 'planos_finais_firmino' ||
        itemId === 'selo_ultimo_encante'
      ) {
        audioEngine.playUiClick();
        setInventoryOpen(false);
        setIntelReader(itemId);
        return;
      }

      if (itemId === 'coracao_encante') {
        audioEngine.playRescueBell();
        setStats((p) => ({
          ...p,
          sanity: p.maxSanity,
          stamina: p.maxStamina,
        }));
        pushLog('O Coração do Encante aquece o espírito (+Lucidez e Fôlego máximos).', 'positive');
        return;
      }

      if (itemId === 'amuletos_aguas') {
        audioEngine.playRescueBell();
        setStats((p) => ({ ...p, sanity: p.maxSanity }));
        if (chapter === 2) {
          riverBridgeRef.current?.calmCobra();
        }
        pushLog('O Amuleto das Águas irradia calma e apazigua a correnteza.', 'positive');
        return;
      }

      const rem = removeItemFromInventory(inventory, itemId, 1);
      if (!rem.removed) return;

      setInventory(rem.nextInventory);
      if (itemId === 'ervas_medicinais' || itemId === 'copaiba') {
        audioEngine.playHeal();
        const bonus = itemId === 'copaiba' ? 42 : selectedCharacter === 'iara' ? 38 : 26;
        setStats((p) => ({
          ...p,
          health: Math.min(p.maxHealth, p.health + bonus),
          sanity: Math.min(p.maxSanity, p.sanity + 12),
        }));
        pushLog(`${def.name} aplicada: saúde restaurada.`, 'positive');
      } else if (itemId === 'jambu') {
        audioEngine.playHeal();
        setStats((p) => ({
          ...p,
          stamina: p.maxStamina,
          sanity: Math.min(p.maxSanity, p.sanity + 18),
        }));
        pushLog('Folhas de jambu restauram seu fôlego e lucidez.', 'positive');
      } else if (itemId === 'andiroba') {
        audioEngine.playHeal();
        setStats((p) => ({
          ...p,
          health: Math.min(p.maxHealth, p.health + 16),
          hydration: Math.min(p.maxHydration, p.hydration + 10),
        }));
        pushLog('Óleo de andiroba aplicado contra picadas e fadiga.', 'positive');
      } else if (itemId === 'oleo_querosene') {
        audioEngine.playInteract();
        setStats((p) => ({
          ...p,
          lanternOil: Math.min(100, p.lanternOil + 45),
        }));
        pushLog('Lamparina reabastecida com óleo de querosene (+45%).', 'positive');
      } else if (itemId === 'farinha_mandioca') {
        audioEngine.playHeal();
        setStats((p) => ({
          ...p,
          nourishment: Math.min(p.maxNourishment ?? 100, (p.nourishment ?? 100) + 36),
          stamina: Math.min(p.maxStamina, p.stamina + 28),
        }));
        pushLog('Farinha de mandioca consumida (+Sustento e Fôlego).', 'positive');
      } else if (itemId === 'peixe_seco') {
        audioEngine.playHeal();
        setStats((p) => ({
          ...p,
          health: Math.min(p.maxHealth, p.health + 24),
          nourishment: Math.min(p.maxNourishment ?? 100, (p.nourishment ?? 100) + 48),
          stamina: p.maxStamina,
        }));
        pushLog('Peixe seco da várzea consumido (+Saúde, Sustento e Fôlego).', 'positive');
      } else if (itemId === 'frutas_varzea') {
        audioEngine.playHeal();
        setStats((p) => ({
          ...p,
          hydration: Math.min(p.maxHydration, p.hydration + 32),
          nourishment: Math.min(p.maxNourishment ?? 100, (p.nourishment ?? 100) + 25),
          stamina: Math.min(p.maxStamina, p.stamina + 20),
        }));
        pushLog('Cupuaçu e açaí restauram Água e Sustento.', 'positive');
      } else if (itemId === 'erva_santuario') {
        audioEngine.playHeal();
        setStats((p) => ({
          ...p,
          health: Math.min(p.maxHealth, p.health + 45),
          sanity: Math.min(p.maxSanity, p.sanity + 35),
          stamina: Math.min(p.maxStamina, p.stamina + 30),
        }));
        pushLog('Unguento e Folha do Santuário usados (+45 Saúde, +35 Lucidez).', 'positive');
      } else if (itemId === 'seiva_luminosa') {
        audioEngine.playHeal();
        setStats((p) => ({
          ...p,
          health: Math.min(p.maxHealth, p.health + 22),
          sanity: Math.min(p.maxSanity, p.sanity + 28),
          lanternOil: Math.min(100, p.lanternOil + 25),
        }));
        pushLog('Seiva Luminosa aplicada (+Saúde, +Lucidez e +25% Óleo).', 'positive');
      }
    },
    [inventory, selectedCharacter, chapter, pushLog]
  );

  const handleDiscardInventoryItem = useCallback(
    (itemId: string) => {
      const def = INVENTORY_ITEMS[itemId];
      if (!def || !def.discardable) return;
      const rem = removeItemFromInventory(inventory, itemId, 1);
      if (rem.removed) {
        audioEngine.playUiClick();
        setInventory(rem.nextInventory);
        pushLog(`1x ${def.name} descartado da mochila.`, 'neutral');
      }
    },
    [inventory, pushLog]
  );

  const handleCraftRecipe = useCallback(
    (recipeId: string) => {
      const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
      if (!recipe) return;
      const res = craftRecipeInInventory(inventory, recipe);
      if (res.ok) {
        audioEngine.playInteract();
        setInventory(res.nextInventory);
        pushLog(`Fabricado: ${recipe.title} (+${recipe.outputQty}).`, 'positive');
      } else {
        pushLog(res.reason ?? 'Não foi possível fabricar este item.', 'warning');
      }
    },
    [inventory, pushLog]
  );

  const handleToggleLantern = useCallback(() => {
    audioEngine.playUiClick();
    setStats((prev) => {
      if (!prev.lanternOn && prev.lanternOil <= 0) {
        pushLog('A lamparina está sem óleo. Use querosene ou descanse junto ao fogo.', 'warning');
        return prev;
      }
      return { ...prev, lanternOn: !prev.lanternOn };
    });
  }, [pushLog]);

  const handleArrowFired = useCallback(() => {
    setInventory((prev) => removeItemFromInventory(prev, 'flecha_taquara', 1).nextInventory);
    setCooldowns((prev) => ({ ...prev, taina_atirar: 0.7 }));
  }, []);

  const handleTriggerAbility = useCallback(
    (abilityId: string) => {
      if ((cooldowns[abilityId] ?? 0) > 0) return;
      const bridge = getActiveBridge();

      if (selectedCharacter === 'taina') {
        const ab = TAINA_ABILITIES.find((a) => a.id === abilityId);
        if (!ab) return;

        if (abilityId === 'taina_mirar') {
          virtualInputRef.current.aiming = !virtualInputRef.current.aiming;
          setAiming(virtualInputRef.current.aiming);
          return;
        }
        if (abilityId === 'taina_atirar') {
          const arrows = getItemCount(inventory, 'flecha_taquara');
          if (arrows <= 0) {
            pushLog('Sem flechas! Colete ou fabrique flechas no Inventário.', 'warning');
            return;
          }
          bridge?.fireArrow();
          return;
        }
        if (abilityId === 'taina_esquiva') {
          if (stats.stamina < 15) {
            pushLog('Fôlego insuficiente para esquivar.', 'warning');
            return;
          }
          if (bridge?.triggerDodge()) {
            setStats((p) => ({ ...p, stamina: Math.max(0, p.stamina - 18) }));
            setCooldowns((p) => ({ ...p, taina_esquiva: ab.cooldownSec }));
          }
          return;
        }
        if (abilityId === 'taina_defesa') {
          virtualInputRef.current.defending = !virtualInputRef.current.defending;
          pushLog(
            virtualInputRef.current.defending
              ? 'Postura de defesa com arco ativada.'
              : 'Postura de defesa desativada.',
            'neutral'
          );
          return;
        }
      } else {
        const ab = IARA_ABILITIES.find((a) => a.id === abilityId);
        if (!ab) return;

        if (ab.sanityCost && stats.sanity < ab.sanityCost) {
          pushLog('Lucidez insuficiente para canalizar este ritual.', 'warning');
          return;
        }

        let workingInv = inventory;
        if (ab.costItems) {
          for (const ci of ab.costItems) {
            const rem = removeItemFromInventory(workingInv, ci.itemId, ci.quantity);
            if (!rem.removed) {
              pushLog('Recursos botânicos insuficientes para este ritual.', 'warning');
              return;
            }
            workingInv = rem.nextInventory;
          }
        } else if (ab.costItemId) {
          const rem = removeItemFromInventory(workingInv, ab.costItemId, ab.costQty ?? 1);
          if (!rem.removed) {
            pushLog('Ervas medicinais insuficientes.', 'warning');
            return;
          }
          workingInv = rem.nextInventory;
        }

        setInventory(workingInv);
        setCooldowns((p) => ({ ...p, [abilityId]: ab.cooldownSec }));
        if (ab.sanityCost) {
          setStats((p) => ({ ...p, sanity: Math.max(0, p.sanity - ab.sanityCost!) }));
        }

        if (abilityId === 'iara_cura') {
          audioEngine.playHeal();
          bridge?.triggerSkill();
          setStats((p) => ({
            ...p,
            health: Math.min(p.maxHealth, p.health + 38),
            sanity: Math.min(p.maxSanity, p.sanity + 12),
          }));
          pushLog('Cura com Ervas aplicada (+38 Saúde, +12 Lucidez).', 'positive');
        } else if (abilityId === 'iara_fumaca') {
          bridge?.activateSmoke();
          pushLog('Fumaça Protetora liberada: oculta seu rastro por 8s.', 'positive');
        } else if (abilityId === 'iara_barreira') {
          bridge?.activateBarrier();
          pushLog('Barreira Mística erguida para repelir ameaças próximas.', 'positive');
        } else if (abilityId === 'iara_visao') {
          bridge?.activateVision();
          pushLog('Visão de Rastros ativa: você sente a presença sobrenatural.', 'positive');
        }
      }
    },
    [cooldowns, getActiveBridge, selectedCharacter, inventory, stats.stamina, stats.sanity, pushLog]
  );

  const handleDialogueChoice = useCallback(
    (choice: DialogueChoice) => {
      audioEngine.playUiClick();

      if (choice.effectTag === 'anselmo_accept_help' || choice.effectTag === 'anselmo_accept_direct') {
        let nextInv = inventory;
        if (getItemCount(nextInv, 'remo') <= 0) {
          nextInv = addItemToInventory(nextInv, 'remo', 1).nextInventory;
        }
        if (getItemCount(nextInv, 'mapa_fluvial') <= 0) {
          nextInv = addItemToInventory(nextInv, 'mapa_fluvial', 1).nextInventory;
        }
        setInventory(nextInv);
        recordDecision(choice.effectTag);
        completeChapter2Objectives(['m1_talk_anselmo'], (prev) => ({
          choices: {
            ...prev.choices,
            helpedVillagers:
              choice.effectTag === 'anselmo_accept_help' ? true : prev.choices.helpedVillagers,
          },
        }));
        pushLog('Anselmo entregou o Remo de Itaúba e o Mapa Fluvial!', 'positive');
      } else if (choice.effectTag === 'maira_lore_heard') {
        recordDecision('ouviu_maira_rio');
        completeChapter2Objectives(['m1_talk_maira'], (prev) => ({
          choices: { ...prev.choices, usedMairaLore: true },
        }));
        pushLog('Maíra revelou a ligação espiritual entre a Cobra Grande e o Mapinguari.', 'positive');
      } else if (choice.effectTag === 'maira_decode_symbols') {
        let nextInv = removeItemFromInventory(inventory, 'fragmentos_simbolos', 1).nextInventory;
        nextInv = addItemToInventory(nextInv, 'amuletos_aguas', 1).nextInventory;
        setInventory(nextInv);
        audioEngine.playRescueBell();
        recordDecision('decifrou_simbolos_maira');
        completeChapter2Objectives(['m1_talk_maira', 'm4_decode_maira'], (prev) => ({
          choices: { ...prev.choices, usedMairaLore: true },
        }));
        pushLog('Maíra decifrou os símbolos e entregou o Amuleto das Águas!', 'positive');
      } else if (choice.effectTag === 'firmino_confronted' || choice.effectTag === 'firmino_intimidated') {
        recordDecision(choice.effectTag);
        completeChapter2Objectives(['m3_reach_camp'], (prev) => ({
          choices: {
            ...prev.choices,
            campApproach:
              prev.choices.campApproach === 'undecided' ? 'stealth' : prev.choices.campApproach,
          },
        }));
        pushLog('Coronel Firmino recuou diante das provas de seus crimes no rio.', 'warning');
      } else if (choice.effectTag === 'cobra_pacify' || choice.effectTag === 'cobra_observe_calm') {
        if (choice.effectTag === 'cobra_pacify') {
          setInventory((prev) => removeItemFromInventory(prev, 'amuletos_aguas', 1).nextInventory);
        }
        riverBridgeRef.current?.pacifyCobra();
        riverBridgeRef.current?.playFinaleSequence();
        recordDecision('cobra_apaziguada');
        completeChapter2Objectives(
          ['m5_resolve_cobra'],
          (prev) => ({
            cobraDisposition: 'apaziguada',
            choices: { ...prev.choices, cobraApproach: 'pacify' },
          }),
          choice.effectTag === 'cobra_pacify' ? ['c2_side_pacificar_cobra'] : undefined
        );
        setActiveDialogue(null);
        pushLog('A Cobra Grande reconheceu o respeito ao Encante e devolveu a calma ao rio.', 'positive');
        window.setTimeout(() => setChapter2FinaleOpen(true), 2000);
        return;
      } else if (choice.effectTag === 'cobra_attack_repel') {
        riverBridgeRef.current?.playFinaleSequence();
        recordDecision('cobra_repelida');
        completeChapter2Objectives(['m5_resolve_cobra'], (prev) => ({
          cobraDisposition: 'agitada',
          choices: { ...prev.choices, cobraApproach: 'defend_attack' },
        }));
        setActiveDialogue(null);
        pushLog('A Cobra Grande mergulhou nas profundezas após o embate direto.', 'warning');
        window.setTimeout(() => setChapter2FinaleOpen(true), 2000);
        return;
      } else if (choice.effectTag === 'c3_maira_talked') {
        recordDecision('ouviu_maira_santuario');
        completeChapter3Objectives(['c3_maira_memoria'], () => ({
          mairaCluesFound: true,
        }));
        pushLog('Maíra esclareceu o elo entre Mapinguari, Cobra Grande e a ganância de Firmino.', 'positive');
      } else if (choice.effectTag === 'c3_iara_taina_banter') {
        completeChapter3Objectives([], undefined, ['c3_side_dialogo_iara_taina']);
        pushLog('Iara e Tainá firmaram o compromisso de deter Coronel Firmino na Cidade da Borracha.', 'positive');
      } else if (
        choice.effectTag === 'c3_complete_harmony' ||
        choice.effectTag === 'c3_complete_guardian'
      ) {
        const outcome: 'harmony' | 'guardian' =
          choice.effectTag === 'c3_complete_harmony' ? 'harmony' : 'guardian';
        setInventory((prev) => {
          let next =
            outcome === 'harmony'
              ? removeItemFromInventory(prev, 'semente_sumauma', 3).nextInventory
              : prev;
          if (getItemCount(next, 'coracao_encante') <= 0) {
            next = addItemToInventory(next, 'coracao_encante', 1).nextInventory;
          }
          return next;
        });
        heartBridgeRef.current?.triggerVictory();
        audioEngine.playRescueBell();
        recordDecision(`ch3_${outcome}`);
        unlockChapter(4);
        grantEvolutionBonus('Santuário da Sumaúma-Mãe');
        completeChapter3Objectives(['c3_ritual_final', 'c3_passagem_cidade_encontrada'], () => ({
          chapter3Completed: true,
          guardianPacified: true,
          passageUnlocked: true,
        }));
        setActiveDialogue(null);
        pushLog(
          outcome === 'harmony'
            ? 'Pacto Vivo selado! Passagem Oculta (X: 20, Z: 12) para a Cidade da Borracha desbloqueada!'
            : 'Guarda eterna assumida! Passagem Oculta (X: 20, Z: 12) para a Cidade da Borracha aberta!',
          'positive'
        );
        window.setTimeout(() => setChapter3FinaleOutcome(outcome), 1400);
        return;
      } else if (choice.effectTag === 'c4_talked_rosa') {
        completeChapter4Objectives(['c4_talk_moradora', 'c4_info_firmino']);
        pushLog('Dona Rosa revelou o esquema do barracão e a localização da chave do armazém.', 'positive');
      } else if (choice.effectTag === 'c4_bento_joined') {
        completeChapter4Objectives(['c4_talk_bento'], () => ({
          resistanceJoined: true,
        }));
        pushLog('Bento e os estivadores se juntaram ao plano de fuga!', 'positive');
      } else if (choice.effectTag === 'c4_bento_secret_route') {
        completeChapter4Objectives(['c4_talk_bento', 'c4_secret_route'], () => ({
          resistanceJoined: true,
        }));
        recordDecision('rota_secreta_encantados_obtida');
        pushLog('Bento entregou a carta da rota secreta! Siga ao Barco de Transporte (X: 21, Z: 14).', 'positive');
      } else if (choice.effectTag === 'c4_firmino_confronted') {
        recordDecision('desmascarou_firmino_sede');
        completeChapter4Objectives([], undefined, ['c4_side_confronto_sede']);
        pushLog('Você enfrentou Coronel Firmino diante de sua Sede!', 'positive');
      } else if (choice.effectTag === 'c5_arua_met') {
        completeChapter5Objectives(['c5_conhecer_arua']);
        pushLog('Aruã revelou o alerta sobre a caverna ao norte e o pulso sob a terra.', 'positive');
      } else if (choice.effectTag === 'c5_arua_totem') {
        setInventory((prev) =>
          getItemCount(prev, 'totem_arua') > 0
            ? prev
            : addItemToInventory(prev, 'totem_arua', 1).nextInventory
        );
        recordDecision('recebeu_totem_arua');
        completeChapter5Objectives(['c5_conhecer_arua']);
        pushLog('Aruã confiou a você o Sinal de Aruã para dialogar com os guardiões antigos!', 'positive');
      } else if (choice.effectTag === 'c5_maira_talked') {
        recordDecision('ouviu_maira_encantados');
        completeChapter5Objectives(['c5_conversar_maira_ch5']);
        pushLog('Maíra explicou a rede espiritual entre o Mapinguari e a Cobra Grande.', 'positive');
      } else if (choice.effectTag === 'c5_guardiao_found') {
        completeChapter5Objectives(['c5_encontrar_guardiao']);
        pushLog('O Guardião Antigo aguarda provas de respeito às 3 Pedras da Memória.', 'neutral');
      } else if (
        choice.effectTag === 'c5_guardiao_paz' ||
        choice.effectTag === 'c5_guardiao_seiva'
      ) {
        if (choice.effectTag === 'c5_guardiao_seiva') {
          setInventory((prev) => removeItemFromInventory(prev, 'seiva_luminosa', 1).nextInventory);
        }
        audioEngine.playRescueBell();
        recordDecision(choice.effectTag);
        completeChapter5Objectives(['c5_encontrar_guardiao', 'c5_resolver_guardiao'], () => ({
          ancientGuardianResolved: true,
        }));
        pushLog(
          'O Guardião Antigo compreendeu seu propósito em paz e liberou o caminho para os Registros e o Último Encante!',
          'positive'
        );
      } else if (choice.effectTag === 'c6_anselmo_met') {
        completeChapter6Objectives([], undefined, ['c6_side_reencontro_anselmo']);
        pushLog('Anselmo e os aliados reunidos vigiam o refúgio oeste.', 'positive');
      } else if (choice.effectTag === 'c6_council_talked') {
        setInventory((prev) =>
          getItemCount(prev, 'selo_ultimo_encante') > 0
            ? prev
            : addItemToInventory(prev, 'selo_ultimo_encante', 1).nextInventory
        );
        recordDecision('recebeu_selo_ultimo_encante');
        completeChapter6Objectives(['c6_falar_maira_arua']);
        pushLog('Maíra e Aruã entregaram o Selo Vivo do Último Encante!', 'positive');
      } else if (choice.effectTag === 'c6_iara_taina_reflected') {
        completeChapter6Objectives([], undefined, ['c6_side_reflexao_iara_taina']);
        pushLog('Memória da jornada fortalecida entre Iara e Tainá (+Lucidez).', 'positive');
      } else if (
        choice.effectTag === 'c6_firmino_exposed' ||
        choice.effectTag === 'c6_firmino_banished' ||
        choice.effectTag === 'c6_firmino_repelled'
      ) {
        audioEngine.playRescueBell();
        recordDecision(choice.effectTag);
        completeChapter6Objectives(['c6_confrontar_firmino'], () => ({
          firminoConfronted: true,
          confrontationStage: 'etapa_c_decisao',
        }));
        setActiveDialogue(null);
        pushLog(
          'Coronel Firmino foi vencido e afastado do santuário! Aproxime-se do Coração do Encante (0, 0) para a decisão final.',
          'positive'
        );
        return;
      } else if (
        choice.effectTag === 'c6_decide_harmony' ||
        choice.effectTag === 'c6_decide_sacrifice' ||
        choice.effectTag === 'c6_decide_rupture'
      ) {
        const finalChoice =
          choice.effectTag === 'c6_decide_harmony'
            ? 'harmony'
            : choice.effectTag === 'c6_decide_sacrifice'
            ? 'sacrifice'
            : 'rupture';

        const ending = evaluateCampaignEnding({
          finalChoice,
          continuity,
          ch2: chapter2Progress,
          ch3: chapter3Progress,
          ch4: chapter4Progress,
          ch5: chapter5Progress,
          ch6: chapter6Progress,
        });

        finalBridgeRef.current?.triggerVictory();
        audioEngine.playRescueBell();
        audioEngine.setChaseIntensity(0);
        recordDecision(`ending_${ending}`);

        const nextArchive = saveUnlockedEnding(ending);
        setUnlockedEndings(nextArchive.unlockedEndings);
        setContinuity((prev) => ({
          ...prev,
          unlockedChapters: [1, 2, 3, 4, 5, 6],
          unlockedEndings: nextArchive.unlockedEndings,
          campaignCompletedAt: new Date().toISOString(),
        }));
        completeChapter6Objectives(['c6_localizar_coracao', 'c6_decisao_final'], () => ({
          confrontationStage: 'concluido',
          endingReached: ending,
          postGameExploring: true,
          chapter6Completed: true,
        }));
        setActiveDialogue(null);
        pendingAutoSaveRef.current = true;
        pushLog(
          `Desfecho alcançado: ${ENDING_CATALOG[ending].title}!`,
          ending === 'encante_perdido' ? 'warning' : 'positive'
        );
        window.setTimeout(() => setCampaignEndingOpen(true), 1200);
        return;
      }

      const allDialogues: Record<string, DialogueNode> = {
        ...CHAPTER1_DIALOGUES,
        ...CHAPTER2_DIALOGUES,
        ...CHAPTER3_DIALOGUES,
        ...CHAPTER4_DIALOGUES,
        ...CHAPTER5_DIALOGUES,
      };
      if (choice.nextNodeId && allDialogues[choice.nextNodeId]) {
        setActiveDialogue(allDialogues[choice.nextNodeId]);
      } else {
        setActiveDialogue(null);
      }
    },
    [
      inventory,
      continuity,
      chapter2Progress,
      chapter3Progress,
      chapter4Progress,
      chapter5Progress,
      chapter6Progress,
      recordDecision,
      unlockChapter,
      grantEvolutionBonus,
      completeChapter2Objectives,
      completeChapter3Objectives,
      completeChapter4Objectives,
      completeChapter5Objectives,
      completeChapter6Objectives,
      pushLog,
    ]
  );

  const handleInteract = useCallback(
    (point: WorldPoint) => {
      // Physical 3D Passages between stages (gated for locked forward chapters)
      if (point.category === 'passage' && point.passageTo) {
        audioEngine.playInteract();
        const blockedReason = getChapterBlockReason(point.passageTo);
        let readinessNote: string | undefined;
        if (!blockedReason) {
          readinessNote =
            point.passageTo === 6
              ? 'PASSAGEM DESBLOQUEADA — O ÚLTIMO ENCANTE AGUARDA.'
              : 'PASSAGEM DESBLOQUEADA — PREPARE-SE PARA A PRÓXIMA REGIÃO.';
        }
        setPendingPassage({
          from: chapter,
          to: point.passageTo,
          title: point.name,
          description: point.description,
          blockedReason,
          readinessNote,
        });
        return;
      }

      // Chapter I Canoe Escape sequence
      if (chapter === 1 && point.id === 'canoa_igarape') {
        if (stats.cluesFound < 2 && !chapter1Progress.canoePrepared) {
          pushLog(
            'Investigue antes os vestígios e o rastro do Mapinguari no seringal para descobrir o que ocorreu aqui.',
            'warning'
          );
          return;
        }
        if (!chapter1Progress.canoePrepared) {
          const hasCalafeto = getItemCount(inventory, 'madeira_calafeto') > 0;
          const hasCipoLatex =
            getItemCount(inventory, 'cipo_madeira') > 0 && getItemCount(inventory, 'latex_bruto') > 0;
          if (!hasCalafeto && !hasCipoLatex) {
            pushLog(
              'Falta material para vedar a canoa! Colete Látex na Seringueira Sangrada (X: 8, Z: -7) e Cipó na Aljava (X: 6, Z: 8) ou Tronco Partido.',
              'warning'
            );
            return;
          }
          setInventory((prev) => {
            if (getItemCount(prev, 'madeira_calafeto') > 0) {
              return removeItemFromInventory(prev, 'madeira_calafeto', 1).nextInventory;
            }
            const step1 = removeItemFromInventory(prev, 'cipo_madeira', 1).nextInventory;
            return removeItemFromInventory(step1, 'latex_bruto', 1).nextInventory;
          });
          completeChapter1Objectives(['c1_prepare_canoe'], undefined, () => ({
            canoePrepared: true,
          }));
          pushLog('Canoa calafetada e preparada no Cais do Igarapé! Iniciando a travessia...', 'positive');
        }
        startBoatEscape('escape_ch1');
        return;
      }

      // Chapter II Interactions
      if (chapter === 2) {
        if (point.id === 'anselmo_canoe') {
          audioEngine.playInteract();
          const hasOar = getItemCount(inventory, 'remo') > 0;
          setActiveDialogue(
            CHAPTER2_DIALOGUES[hasOar ? 'anselmo_canoe_tip' : 'anselmo_intro']
          );
          return;
        }
        if (point.id === 'maira_palafita') {
          audioEngine.playInteract();
          setActiveDialogue(CHAPTER2_DIALOGUES.maira_intro);
          return;
        }
        if (point.id === 'coronel_firmino_npc') {
          audioEngine.playInteract();
          setActiveDialogue(CHAPTER2_DIALOGUES.firmino_confront);
          return;
        }
        if (point.id === 'altar_aguas_ritual') {
          audioEngine.playRiverWhisper();
          setActiveDialogue(CHAPTER2_DIALOGUES.cobra_finale_choice);
          return;
        }
        if (point.id === 'canoa_trapiche') {
          if (getItemCount(inventory, 'remo') <= 0) {
            pushLog('Você precisa do Remo de Itaúba de Anselmo para conduzir a canoa.', 'warning');
            return;
          }
          const toggled = riverBridgeRef.current?.toggleCanoe();
          if (toggled) {
            completeChapter2Objectives(['m2_board_canoe']);
            pushLog(
              chapter2Progress.inCanoe
                ? 'Você desembarcou na margem.'
                : 'Embarcou na canoa! Use WASD ou o analógico para remar pelo Rio das Almas.',
              'positive'
            );
          } else {
            pushLog('Aproxime-se do trapiche oeste ou da barranca leste para desembarcar.', 'warning');
          }
          return;
        }
        if (point.id === 'barco_fuga_rio') {
          if (!chapter2Progress.choices.freedWorkers) {
            pushLog(
              'Liberte os trabalhadores cativos no acampamento de Firmino (X: 22, Z: 6) antes de iniciar a fuga pelo rio!',
              'warning'
            );
            return;
          }
          startBoatEscape('escape_ch2');
          return;
        }
      }

      // Chapter III NPC & Dialogue Points
      if (chapter === 3) {
        if (point.id === 'c3_maira_santuario') {
          audioEngine.playInteract();
          setActiveDialogue(CHAPTER3_DIALOGUES.maira_santuario_lore);
          return;
        }
        if (point.id === 'c3_altar_coracao') {
          const sealsLeft = Math.max(0, 3 - chapter3Progress.sealsHarmonized);
          const chargesLeft = Math.max(0, 2 - chapter3Progress.chargesDisarmed);
          if (sealsLeft > 0 || chargesLeft > 0) {
            pushLog(
              `Altar ainda bloqueado: faltam ${sealsLeft} Selo(s) do Encante e ${chargesLeft} carga(s) de pólvora para desarmar.`,
              'warning'
            );
            return;
          }
          audioEngine.playRiverWhisper();
          setActiveDialogue(CHAPTER3_HEART_DIALOGUE);
          return;
        }
      }

      // Chapter IV NPCs & Boat Escape
      if (chapter === 4) {
        if (point.id === 'c4_moradora_rosa') {
          audioEngine.playInteract();
          setActiveDialogue(CHAPTER4_DIALOGUES.rosa_comercio);
          return;
        }
        if (point.id === 'c4_bento_resistencia') {
          audioEngine.playInteract();
          setActiveDialogue(CHAPTER4_DIALOGUES.bento_resistencia);
          return;
        }
        if (point.id === 'c4_coronel_firmino_sede') {
          audioEngine.playInteract();
          setActiveDialogue(CHAPTER4_DIALOGUES.firmino_cidade_sede);
          return;
        }
        if (point.id === 'c4_barco_transporte_porto') {
          if (!chapter4Progress.warehouseDocsFound) {
            pushLog('Recupere primeiro os Planos de Firmino no Armazém Central (X: 6, Z: -12).', 'warning');
            return;
          }
          if (chapter4Progress.workersFreed <= 0) {
            pushLog('Liberte os trabalhadores vigiados no Pátio de Borracha (X: -14, Z: 11) antes da fuga.', 'warning');
            return;
          }
          if (!chapter4Progress.completedObjectives.includes('c4_secret_route')) {
            pushLog('Leve os Planos do Armazém para Bento no trapiche (X: 13, Z: 12) para receber a rota secreta!', 'warning');
            return;
          }
          startBoatEscape('escape_ch4');
          return;
        }
      }

      // Chapter V NPCs, Subterranean Boat & Ancient Guardian
      if (chapter === 5) {
        if (point.id === 'c5_arua_guardiao') {
          audioEngine.playInteract();
          const advanced =
            chapter5Progress.memoryStonesInvestigated >= 3 ||
            chapter5Progress.completedObjectives.includes('c5_simbolos_caverna');
          setActiveDialogue(
            CHAPTER5_DIALOGUES[advanced ? 'arua_retorno_avancado' : 'arua_encontro_1']
          );
          return;
        }
        if (point.id === 'c5_maira_territorio') {
          audioEngine.playInteract();
          setActiveDialogue(CHAPTER5_DIALOGUES.maira_terra_encantados);
          return;
        }
        if (point.id === 'c5_guardiao_antigo') {
          audioEngine.playRiverWhisper();
          if (chapter5Progress.ancientGuardianResolved) {
            setActiveDialogue(CHAPTER5_DIALOGUES.guardiao_antigo_resolvido);
          } else {
            completeChapter5Objectives(['c5_encontrar_guardiao']);
            setActiveDialogue(CHAPTER5_DIALOGUES.guardiao_antigo_encontro);
          }
          return;
        }
        if (point.id === 'c5_barco_subterraneo') {
          const toggled = enchantedBridgeRef.current?.toggleSubBoat();
          if (toggled) {
            completeChapter5Objectives(['c5_navegar_barco_sub']);
            pushLog(
              chapter5Progress.inSubBoat
                ? 'Você desembarcou na margem subterrânea.'
                : 'Embarcou no pequeno barco do Rio Subterrâneo! Explore a câmara inundada (X: 7, Z: -17).',
              'positive'
            );
          } else {
            pushLog('Aproxime-se de uma margem firme na caverna para desembarcar.', 'warning');
          }
          return;
        }
        if (point.id === 'c5_barco_fuga_subterranea') {
          const guardianReady =
            chapter5Progress.ancientGuardianResolved ||
            chapter5Progress.completedObjectives.includes('c5_resolver_guardiao');
          const recordsReady =
            chapter5Progress.ancientRecordsFound ||
            chapter5Progress.completedObjectives.includes('c5_registros_antigos') ||
            getItemCount(inventory, 'registros_encante') > 0;
          if (!guardianReady) {
            pushLog(
              'Compreenda antes o Guardião Antigo no limiar leste (X: 18, Z: 4) para abrir a saída do vale.',
              'warning'
            );
            return;
          }
          if (!recordsReady) {
            pushLog(
              'Recolha os Registros Antigos na Galeria Leste da caverna (X: 16, Z: -13) antes da fuga!',
              'warning'
            );
            return;
          }
          startBoatEscape('escape_ch5');
          return;
        }
      }

      // Chapter VI Special Interactions (NPCs, Bridge Defense, Confrontation & Coração)
      if (chapter === 6) {
        if (point.id === 'c6_refugio_anselmo') {
          audioEngine.playInteract();
          setActiveDialogue(
            buildAnselmoReunionDialogue(
              continuity,
              chapter2Progress,
              chapter4Progress,
              chapter6Progress
            )
          );
          return;
        }
        if (point.id === 'c6_conselho_maira_arua') {
          audioEngine.playInteract();
          setActiveDialogue(
            buildMairaAruaCouncilDialogue(chapter5Progress, chapter6Progress)
          );
          return;
        }
        if (point.id === 'c6_mirante_iara_taina') {
          audioEngine.playHeal();
          setStats((p) => ({
            ...p,
            health: Math.min(p.maxHealth, p.health + 24),
            sanity: Math.min(p.maxSanity, p.sanity + 30),
            stamina: p.maxStamina,
            lanternOil: Math.min(100, p.lanternOil + 40),
          }));
          if (!chapter6Progress.sideObjectives.includes('c6_side_reflexao_iara_taina')) {
            setActiveDialogue(
              buildIaraTainaReflectionDialogue(interactedIds.length, continuity)
            );
          } else {
            pushLog(point.description, 'positive');
          }
          return;
        }
        if (point.id === 'c6_posto_defesa_ponte') {
          if (chapter6Progress.confrontationStage === 'inactive') {
            audioEngine.playGuardWhistle();
            audioEngine.setChaseIntensity(0.45);
            setChapter6Progress((p) => ({
              ...p,
              confrontationStage: 'etapa_a_invasao',
              defenseWave: 1,
            }));
            finalBridgeRef.current?.startDefenseWave(1);
            pushLog(
              'Etapa A · Onda 1/3 na Ponte do Santuário (6, -1)! Use [E] na Barricada, flechas [F] ou a Barreira Mística.',
              'warning'
            );
          } else if (chapter6Progress.confrontationStage === 'etapa_a_invasao') {
            audioEngine.playInteract();
            const res = finalBridgeRef.current?.fortifyBridgeDefense();
            if (res && res.remaining > 0) {
              pushLog(
                `Barricada reforçada! Onda ${res.wave}/3 · Restam ${res.remaining} invasor${res.remaining === 1 ? '' : 'es'} na Ponte!`,
                'positive'
              );
            } else if (!res || (res.hits === 0 && res.remaining === 0)) {
              const resumeWave = Math.max(1, chapter6Progress.defenseWave || 1);
              finalBridgeRef.current?.startDefenseWave(resumeWave);
              pushLog(
                `Etapa A · Onda ${resumeWave}/3 retomada na Ponte do Santuário!`,
                'warning'
              );
            }
          } else {
            pushLog(
              'A Ponte do Santuário permanece protegida pelos guardiões. Siga para Coronel Firmino (X: 11, Z: 2).',
              'positive'
            );
          }
          return;
        }
        if (point.id === 'c6_coronel_firmino_final') {
          if (
            chapter6Progress.confrontationStage === 'inactive' ||
            chapter6Progress.confrontationStage === 'etapa_a_invasao'
          ) {
            pushLog(
              'Repila primeiro a invasão armada na Ponte Natural (X: 6, Z: -1) antes do confronto final com Coronel Firmino!',
              'warning'
            );
            return;
          }
          audioEngine.playInteract();
          setActiveDialogue(
            buildFirminoFinalDialogue(chapter4Progress, chapter6Progress, continuity)
          );
          return;
        }
        if (point.id === 'c6_coracao_ultimo_encante') {
          completeChapter6Objectives(['c6_localizar_coracao']);
          if (chapter6Progress.chapter6Completed && chapter6Progress.endingReached) {
            audioEngine.playRescueBell();
            setCampaignEndingOpen(true);
            return;
          }
          if (
            chapter6Progress.confrontationStage === 'inactive' ||
            chapter6Progress.confrontationStage === 'etapa_a_invasao'
          ) {
            audioEngine.playRiverWhisper();
            pushLog(
              'Coração do Encante localizado! Restaure os Sítios de Proteção, neutralize o acampamento leste e defenda a Ponte (6, -1).',
              'positive'
            );
            return;
          }
          if (!chapter6Progress.firminoConfronted) {
            pushLog(
              'Confronte Coronel Firmino diante do santuário (X: 11, Z: 2) antes de selar a Decisão Final!',
              'warning'
            );
            return;
          }
          audioEngine.playRiverWhisper();
          setActiveDialogue(
            buildCoracaoFinalDialogue(
              chapter2Progress,
              chapter3Progress,
              chapter5Progress,
              chapter6Progress,
              continuity
            )
          );
          return;
        }
      }

      const isUncollectedArmazemDocs =
        chapter === 4 &&
        point.id === 'c4_armazem_docs' &&
        (!chapter4Progress.warehouseDocsFound ||
          !chapter4Progress.completedObjectives.includes('c4_warehouse_docs'));
      if (!point.repeatable && interactedIds.includes(point.id) && !isUncollectedArmazemDocs) return;
      audioEngine.playInteract();

      let nextInv = inventory;
      const gainedText: string[] = [];
      if (point.rewards) {
        for (const r of point.rewards) {
          const res = addItemToInventory(nextInv, r.itemId, r.quantity);
          nextInv = res.nextInventory;
          if (res.added > 0) {
            const name = INVENTORY_ITEMS[r.itemId]?.name ?? r.itemId;
            gainedText.push(`+${res.added} ${name}`);
          } else if (res.reason) {
            pushLog(res.reason, 'warning');
          }
        }
        setInventory(nextInv);
      }

      if (!point.repeatable) {
        setInteractedIds((prev) => (prev.includes(point.id) ? prev : [...prev, point.id]));
      }

      // Chapter II World Points
      if (chapter === 2) {
        if (point.id === 'pano_crianca_margem') {
          audioEngine.playRiverWhisper();
          completeChapter2Objectives(['m1_investigate_cloth']);
          pushLog(point.description, 'warning');
        } else if (point.id === 'cesto_provisoes_aldeia' || point.id === 'alforje_ribeirinho') {
          const otherId =
            point.id === 'cesto_provisoes_aldeia'
              ? 'alforje_ribeirinho'
              : 'cesto_provisoes_aldeia';
          const bothCollected = interactedIds.includes(otherId);
          completeChapter2Objectives(
            ['m1_gather_supplies'],
            (prev) => ({
              choices: { ...prev.choices, helpedVillagers: true },
            }),
            bothCollected ? ['c2_side_provisoes_completas'] : undefined
          );
          pushLog(`${point.description} (${gainedText.join(', ')})`, 'positive');
        } else if (point.id === 'pertences_igarape') {
          completeChapter2Objectives(['m2_reach_igarape', 'm2_survive_cobra']);
          pushLog(`${point.description} (${gainedText.join(', ')})`, 'positive');
        } else if (point.id === 'trabalhadores_cativos') {
          const hasRope = getItemCount(nextInv, 'corda') > 0;
          if (hasRope) {
            setInventory((prev) => removeItemFromInventory(prev, 'corda', 1).nextInventory);
          }
          audioEngine.playRescueBell();
          addRescuedCharacters(['Mateus', 'Trabalhadores de São Miguel']);
          completeChapter2Objectives(['m3_reach_camp', 'm3_rescue_workers'], (prev) => ({
            choices: {
              ...prev.choices,
              freedWorkers: true,
              rescuedWorkersCount: 2,
              campApproach:
                prev.choices.campApproach === 'undecided' ? 'stealth' : prev.choices.campApproach,
            },
          }));
          setActiveDialogue(CHAPTER2_DIALOGUES.trabalhadores_resgatados_dialogo);
          pushLog(
            'Você libertou os trabalhadores do cativeiro de Firmino!',
            'positive'
          );
        } else if (point.id === 'acampamento_firmino_docs') {
          completeChapter2Objectives(
            ['m3_reach_camp', 'm3_recover_docs'],
            (prev) => ({
              choices: { ...prev.choices, sabotageStopped: true },
            })
          );
          pushLog(
            'Documentos de Coronel Firmino apreendidos e cargas de pólvora desarmadas!',
            'positive'
          );
        } else if (point.id === 'ruinas_submersas') {
          completeChapter2Objectives(['m4_submerged_symbols']);
          pushLog(
            `Símbolos recolhidos na bacia submersa (${gainedText.join(', ')}). Mostre a Maíra!`,
            'positive'
          );
        } else if (point.id === 'fogueira_comunidade') {
          setStats((p) => ({
            ...p,
            health: Math.min(p.maxHealth, p.health + 22),
            sanity: Math.min(p.maxSanity, p.sanity + 28),
            lanternOil: Math.min(100, p.lanternOil + 35),
          }));
          pushLog(point.description, 'positive');
        } else if (point.id === 'desembarque_seringal_leste') {
          setStats((p) => ({
            ...p,
            hydration: p.maxHydration,
            stamina: Math.min(p.maxStamina, p.stamina + 24),
          }));
          pushLog(point.description, 'positive');
        }
        return;
      }

      // Chapter III World Points
      if (chapter === 3) {
        if (point.id === 'fogueira_santuario') {
          setStats((p) => ({
            ...p,
            health: Math.min(p.maxHealth, p.health + 28),
            sanity: Math.min(p.maxSanity, p.sanity + 32),
            lanternOil: Math.min(100, p.lanternOil + 40),
          }));
          if (!(chapter3Progress.sideObjectives ?? []).includes('c3_side_dialogo_iara_taina')) {
            setActiveDialogue(CHAPTER3_DIALOGUES.iara_taina_braseiro);
          } else {
            pushLog(point.description, 'positive');
          }
        } else if (point.id === 'nascente_espelho') {
          setStats((p) => ({
            ...p,
            hydration: p.maxHydration,
            stamina: p.maxStamina,
          }));
          completeChapter3Objectives(['c3_espelho_agua']);
          pushLog(point.description, 'positive');
        } else if (point.id === 'c3_sinais_trilha') {
          completeChapter3Objectives(['c3_sinais_trilha']);
          pushLog(
            `Sinais da Trilha Ancestral decifrados! (${gainedText.join(', ')})`,
            'positive'
          );
        } else if (point.id === 'c3_ervas_sagradas') {
          completeChapter3Objectives([], undefined, ['c3_side_jardim_sagrado']);
          pushLog(
            `${point.description} (${gainedText.join(', ')})`,
            'positive'
          );
        } else if (point.id === 'c3_rota_capatazes') {
          completeChapter3Objectives(['c3_rota_capatazes'], () => ({
            firminoCityIntelFound: true,
          }));
          pushLog(
            'Despachos encontrados: Coronel Firmino prepara uma expedição na Cidade da Borracha!',
            'warning'
          );
        } else if (
          point.id === 'c3_selo_norte' ||
          point.id === 'c3_selo_sul' ||
          point.id === 'c3_selo_leste'
        ) {
          audioEngine.playRescueBell();
          completeChapter3Objectives([point.id]);
          pushLog(
            `${point.name} harmonizado! (${gainedText.join(', ')})`,
            'positive'
          );
        } else if (point.id === 'c3_carga_1' || point.id === 'c3_carga_2') {
          completeChapter3Objectives([point.id]);
          pushLog(
            `${point.name} desarmado! (${gainedText.join(', ')})`,
            'positive'
          );
        } else {
          pushLog(
            `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        }
        return;
      }

      // Chapter IV World Points
      if (chapter === 4) {
        if (point.id === 'c4_fonte_praca') {
          setStats((p) => ({
            ...p,
            health: Math.min(p.maxHealth, p.health + 24),
            hydration: p.maxHydration,
            sanity: Math.min(p.maxSanity, p.sanity + 28),
            lanternOil: Math.min(100, p.lanternOil + 35),
          }));
          pushLog(point.description, 'positive');
        } else if (point.id === 'c4_porto_inspecao') {
          completeChapter4Objectives(['c4_inspect_port']);
          pushLog(
            `Cais do Porto investigado! (${gainedText.join(', ')})`,
            'warning'
          );
        } else if (point.id === 'c4_chave_cabine') {
          completeChapter4Objectives(['c4_get_warehouse_key']);
          pushLog(
            `Chave do Armazém Central obtida! (${gainedText.join(', ')})`,
            'positive'
          );
        } else if (point.id === 'c4_armazem_docs') {
          completeChapter4Objectives(['c4_get_warehouse_key', 'c4_warehouse_docs'], () => ({
            warehouseDocsFound: true,
          }));
          pushLog(
            'Planos de Firmino recuperados! Leia no Inventário ou leve a Bento no trapiche.',
            'positive'
          );
        } else if (point.id === 'c4_trabalhador_jonas') {
          audioEngine.playRescueBell();
          addRescuedCharacters(['Jonas', 'Trabalhadores da Cidade da Borracha']);
          completeChapter4Objectives(['c4_free_city_workers'], () => ({
            workersFreed: 4,
          }));
          pushLog(
            'Trabalhadores libertados do Pátio de Borracha! Eles seguem rumo ao barco de Bento.',
            'positive'
          );
        } else if (point.id === 'c4_suprimentos_mercado') {
          completeChapter4Objectives([], undefined, ['c4_side_suprimentos_barco']);
          pushLog(
            `${point.description} (${gainedText.join(', ')})`,
            'positive'
          );
        } else {
          pushLog(
            `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        }
        return;
      }

      // Chapter V World Points
      if (chapter === 5) {
        if (point.id === 'c5_atracadouro_inicial') {
          completeChapter5Objectives(['c5_desembarcar_explorar']);
          pushLog(
            `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        } else if (point.id === 'c5_sinais_raiz') {
          completeChapter5Objectives(['c5_sinais_antigos']);
          pushLog(
            `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        } else if (point.id === 'c5_fonte_luminosa') {
          setStats((p) => ({
            ...p,
            health: Math.min(p.maxHealth, p.health + 26),
            hydration: p.maxHydration,
            sanity: Math.min(p.maxSanity, p.sanity + 30),
            lanternOil: Math.min(100, p.lanternOil + 40),
          }));
          pushLog(point.description, 'positive');
        } else if (point.id === 'c5_seiva_planalto') {
          completeChapter5Objectives([], undefined, ['c5_side_cristais_seiva']);
          pushLog(
            `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        } else if (point.id === 'c5_entrada_caverna') {
          completeChapter5Objectives(['c5_entrar_caverna']);
          pushLog(point.description, 'positive');
        } else if (point.id === 'c5_simbolos_subterraneos') {
          audioEngine.playRescueBell();
          completeChapter5Objectives(['c5_simbolos_caverna']);
          pushLog(
            `Símbolos do Rio Subterrâneo investigados! (${gainedText.join(', ')})`,
            'positive'
          );
        } else if (point.id === 'c5_registros_antigos') {
          completeChapter5Objectives(['c5_registros_antigos'], () => ({
            ancientRecordsFound: true,
          }));
          pushLog(
            'Registros Antigos recuperados! Leia no Inventário e siga para a Embarcação de Fuga (X: 19, Z: -17).',
            'positive'
          );
        } else if (
          point.id === 'c5_pedra_memoria_1' ||
          point.id === 'c5_pedra_memoria_2' ||
          point.id === 'c5_pedra_memoria_3'
        ) {
          audioEngine.playRescueBell();
          const objId =
            point.id === 'c5_pedra_memoria_1'
              ? 'c5_pedra_1'
              : point.id === 'c5_pedra_memoria_2'
              ? 'c5_pedra_2'
              : 'c5_pedra_3';
          completeChapter5Objectives([objId]);
          pushLog(
            `${point.name} investigada!${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        } else {
          pushLog(
            `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        }
        return;
      }

      // Chapter VI Collectible & World Points
      if (chapter === 6) {
        if (point.id === 'c6_limiar_destruicao') {
          completeChapter6Objectives(['c6_examinar_destruicao']);
          pushLog(
            `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'warning'
          );
        } else if (point.id === 'c6_trilha_mapinguari') {
          audioEngine.playMapinguariGrowl();
          completeChapter6Objectives(['c6_sinais_mapinguari']);
          pushLog(
            `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        } else if (point.id === 'c6_lago_cobra_grande') {
          audioEngine.playCobraRumble();
          setStats((p) => ({
            ...p,
            hydration: p.maxHydration,
            stamina: p.maxStamina,
          }));
          completeChapter6Objectives(['c6_lago_cobra_grande']);
          pushLog(point.description, 'positive');
        } else if (
          point.id === 'c6_sitio_protecao_oeste' ||
          point.id === 'c6_sitio_protecao_norte' ||
          point.id === 'c6_sitio_protecao_leste'
        ) {
          audioEngine.playRescueBell();
          const objId =
            point.id === 'c6_sitio_protecao_oeste'
              ? 'c6_protecao_oeste'
              : point.id === 'c6_sitio_protecao_norte'
              ? 'c6_protecao_norte'
              : 'c6_protecao_leste';
          completeChapter6Objectives([objId]);
          pushLog(
            `${point.name} restaurado! A vegetação ao redor volta a brilhar.${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        } else if (point.id === 'c6_sabotagem_ferro_norte') {
          completeChapter6Objectives(
            [],
            () => ({ sabotageStopped: true }),
            ['c6_side_sabotagem_santuario']
          );
          pushLog(
            `Estacas e pólvora da Gruta Norte desativadas! (${gainedText.join(', ')})`,
            'positive'
          );
        } else if (point.id === 'c6_acampamento_firmino_sul') {
          completeChapter6Objectives(['c6_acampamento_firmino']);
          pushLog(
            `Acampamento avançado de Firmino reconhecido! (${gainedText.join(', ')})`,
            'positive'
          );
        } else if (point.id === 'c6_trabalhadores_c6') {
          audioEngine.playRescueBell();
          addRescuedCharacters(['Trabalhadores do Último Encante']);
          completeChapter6Objectives(['c6_libertar_cativos_c6'], () => ({
            workersFreed: 4,
          }));
          pushLog(
            'Trabalhadores libertados e encaminhados ao Refúgio Oeste com Anselmo!',
            'positive'
          );
        } else if (point.id === 'c6_planos_finais') {
          completeChapter6Objectives(['c6_planos_finais_firmino'], () => ({
            firminoPlansRecovered: true,
          }));
          pushLog(
            'Ordens Finais de Coronel Firmino recuperadas! Leia no Inventário ou use contra ele no confronto.',
            'positive'
          );
        } else {
          pushLog(
            `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
            'positive'
          );
        }
        return;
      }

      // Chapter I World Points (preserved coordinates & core clue logic + structured missions)
      if (point.id === 'tapiri_abrigo') {
        setStats((prev) => ({
          ...prev,
          health: Math.min(prev.maxHealth, prev.health + 18),
          sanity: Math.min(prev.maxSanity, prev.sanity + 25),
          lanternOil: Math.min(100, prev.lanternOil + 35),
        }));
        if (chapter1Progress.completedObjectives.length === 0) {
          setActiveDialogue(CHAPTER1_DIALOGUES.c1_iara_taina_inicio);
        } else {
          pushLog(point.description, 'positive');
        }
      } else if (point.id === 'igarape_margem') {
        setStats((prev) => ({
          ...prev,
          hydration: prev.maxHydration,
          stamina: Math.min(prev.maxStamina, prev.stamina + 20),
        }));
        pushLog(point.description, 'positive');
      } else if (point.id === 'caderno_capataz') {
        completeChapter1Objectives(['c1_investigate_camp']);
        pushLog(
          `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
          'positive'
        );
      } else if (point.id === 'seringueira_norte') {
        completeChapter1Objectives(['c1_inspect_rubber']);
        pushLog(
          `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
          'positive'
        );
      } else if (point.id === 'ervas_copaiba') {
        completeChapter1Objectives([], ['c1_side_plantas']);
        pushLog(
          `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
          'positive'
        );
      } else if (point.id === 'feixe_flechas_aljava') {
        completeChapter1Objectives([], ['c1_side_aljava']);
        pushLog(
          `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
          'positive'
        );
      } else if (point.id === 'rastro_mapinguari' || point.id === 'arvore_estilhacada') {
        const otherTrack =
          point.id === 'rastro_mapinguari' ? 'arvore_estilhacada' : 'rastro_mapinguari';
        if (interactedIds.includes(otherTrack)) {
          completeChapter1Objectives(['c1_find_tracks']);
        }
        setStats((prev) => {
          const nextClues = Math.min(prev.totalClues, prev.cluesFound + 1);
          if (nextClues >= prev.totalClues) {
            sceneBridgeRef.current?.triggerVictory();
          }
          return {
            ...prev,
            cluesFound: nextClues,
            sanity: Math.max(0, prev.sanity - 6),
          };
        });
        if (point.id === 'rastro_mapinguari') {
          sceneBridgeRef.current?.awakenMapinguari(false);
        }
        pushLog(
          `Pista descoberta: ${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
          'warning'
        );
      } else if (point.id === 'marco_encante') {
        completeChapter1Objectives(['c1_survive_mapinguari']);
        setStats((prev) => {
          const nextClues = Math.min(prev.totalClues, prev.cluesFound + 1);
          if (nextClues >= prev.totalClues) {
            sceneBridgeRef.current?.triggerVictory();
          }
          return {
            ...prev,
            cluesFound: nextClues,
            sanity: prev.maxSanity,
          };
        });
        pushLog(
          `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
          'positive'
        );
      } else {
        pushLog(
          `${point.description}${gainedText.length ? ` (${gainedText.join(', ')})` : ''}`,
          'positive'
        );
      }
    },
    [
      chapter,
      stats.cluesFound,
      inventory,
      interactedIds,
      chapter1Progress.canoePrepared,
      chapter1Progress.completedObjectives.length,
      chapter2Progress,
      chapter3Progress,
      chapter4Progress,
      chapter5Progress,
      chapter6Progress,
      continuity,
      getChapterBlockReason,
      startBoatEscape,
      addRescuedCharacters,
      completeChapter1Objectives,
      completeChapter2Objectives,
      completeChapter3Objectives,
      completeChapter4Objectives,
      completeChapter5Objectives,
      completeChapter6Objectives,
      pushLog,
    ]
  );

  const handleEnvironmentalHit = useCallback(
    (_targetId: string, kind: 'hive' | 'resin_pot' | 'tin_cup', stunned: boolean) => {
      if (kind === 'tin_cup') {
        pushLog('A flecha atingiu a tigelinha metálica! O som ecoou e atraiu a criatura.', 'positive');
      } else if (stunned) {
        pushLog(
          kind === 'hive'
            ? 'Colmeia derrubada! Os marimbondos atordoaram o Mapinguari!'
            : 'Pote de resina incendiado! O clarão atordoou o Mapinguari!',
          'positive'
        );
      } else {
        pushLog(
          'Alvo ambiental atingido! O barulho chamou a atenção do Mapinguari.',
          'neutral'
        );
      }
    },
    [pushLog]
  );

  const handlePlayerDamaged = useCallback(
    (damage: number, blocked: boolean, dodged: boolean) => {
      if (dodged) {
        pushLog('Esquiva perfeita! Você evitou a investida do Mapinguari.', 'positive');
        return;
      }
      if (blocked) {
        pushLog(`Golpe aparado com o arco! Dano reduzido (-${damage} Saúde).`, 'warning');
      } else {
        pushLog(`O Mapinguari atingiu você! (-${damage} Saúde)`, 'warning');
      }
      setStats((prev) => {
        const nextHp = prev.health - damage;
        if (nextHp <= 0) {
          pushLog(
            'Você desmaiou sob o ataque e recobrou a consciência junto às brasas do Tapiri.',
            'warning'
          );
          setPlayerPosition([-5.5, 0, -2.2]);
          return {
            ...prev,
            health: Math.round(prev.maxHealth * 0.65),
            sanity: Math.round(prev.maxSanity * 0.7),
            stamina: prev.maxStamina,
          };
        }
        return { ...prev, health: nextHp };
      });
    },
    [pushLog]
  );

  const handleChapter2PlayerDamaged = useCallback(
    (damage: number, source: 'capataz' | 'cobra', dodged: boolean, blocked: boolean) => {
      if (dodged) {
        pushLog('Esquiva ágil evitou o golpe!', 'positive');
        return;
      }
      if (source === 'capataz') {
        setChapter2Progress((p) => ({
          ...p,
          choices: { ...p.choices, campApproach: 'confront' },
        }));
      }
      pushLog(
        source === 'cobra'
          ? `A onda da Cobra Grande abalou a embarcação (-${damage} Saúde).`
          : blocked
          ? `Você aparou o golpe do capataz (-${damage} Saúde).`
          : `O capataz atingiu você (-${damage} Saúde)!`,
        'warning'
      );
      setStats((prev) => {
        const nextHp = prev.health - damage;
        if (nextHp <= 0) {
          pushLog(
            'Ferido, você recuou até a fogueira de São Miguel das Águas para se recuperar.',
            'warning'
          );
          setPlayerPosition([-13.0, 0.5, 2.0]);
          return {
            ...prev,
            health: Math.round(prev.maxHealth * 0.7),
            sanity: Math.round(prev.maxSanity * 0.75),
            stamina: prev.maxStamina,
          };
        }
        return { ...prev, health: nextHp };
      });
    },
    [pushLog]
  );

  const handleChapter3PlayerDamaged = useCallback(
    (damage: number, blocked: boolean, dodged: boolean) => {
      if (dodged) {
        pushLog('Esquiva ágil evitou o golpe!', 'positive');
        return;
      }
      pushLog(
        blocked
          ? `Golpe aparado com o arco (-${damage} Saúde).`
          : `Você foi atingido no Santuário (-${damage} Saúde)!`,
        'warning'
      );
      setStats((prev) => {
        const nextHp = prev.health - damage;
        if (nextHp <= 0) {
          pushLog(
            'Você recuou para o Braseiro dos Antigos (-12, -6) para recuperar as forças.',
            'warning'
          );
          setPlayerPosition([-12.5, 0.3, -5.0]);
          return {
            ...prev,
            health: Math.round(prev.maxHealth * 0.7),
            sanity: Math.round(prev.maxSanity * 0.75),
            stamina: prev.maxStamina,
          };
        }
        return { ...prev, health: nextHp };
      });
    },
    [pushLog]
  );

  const handleChapter4PlayerDamaged = useCallback(
    (damage: number, blocked: boolean, dodged: boolean) => {
      if (dodged) {
        pushLog('Esquiva ágil evitou o guarda!', 'positive');
        return;
      }
      pushLog(
        blocked
          ? `Golpe aparado com o arco (-${damage} Saúde).`
          : `Um guarda de Coronel Firmino atingiu você (-${damage} Saúde)!`,
        'warning'
      );
      setStats((prev) => {
        const nextHp = prev.health - damage;
        if (nextHp <= 0) {
          pushLog(
            'Você recuou até o chafariz da travessa (-16, -12) fora da vista dos guardas.',
            'warning'
          );
          setPlayerPosition([-15.8, 0.2, -10.5]);
          return {
            ...prev,
            health: Math.round(prev.maxHealth * 0.7),
            sanity: Math.round(prev.maxSanity * 0.75),
            stamina: prev.maxStamina,
          };
        }
        return { ...prev, health: nextHp };
      });
    },
    [pushLog]
  );

  const handleChapter5PlayerDamaged = useCallback(
    (damage: number, dodged: boolean, blocked: boolean) => {
      if (dodged) {
        pushLog('Esquiva serena evitou o pulso da pedra encantada!', 'positive');
        return;
      }
      pushLog(
        blocked
          ? `O arco absorveu parte da vibração da pedra (-${damage} Saúde).`
          : `Um Guardião das Pedras reagiu aos passos apressados (-${damage} Saúde)!`,
        'warning'
      );
      setStats((prev) => {
        const nextHp = prev.health - damage;
        if (nextHp <= 0) {
          pushLog(
            'Você recobrou o fôlego junto à Nascente dos Antigos (-13, -1).',
            'warning'
          );
          setPlayerPosition([-13.0, 0.2, -1.5]);
          return {
            ...prev,
            health: Math.round(prev.maxHealth * 0.72),
            sanity: Math.round(prev.maxSanity * 0.78),
            stamina: prev.maxStamina,
          };
        }
        return { ...prev, health: nextHp };
      });
    },
    [pushLog]
  );

  const handleChapter5ShadowObserved = useCallback(
    (shadowId: string) => {
      if (observedShadowIdsRef.current.has(shadowId)) return;
      observedShadowIdsRef.current.add(shadowId);
      const count = observedShadowIdsRef.current.size;
      setStats((prev) => ({
        ...prev,
        sanity: Math.min(prev.maxSanity, prev.sanity + 8),
      }));
      completeChapter5Objectives(
        [],
        () => ({ shadowsObserved: count }),
        count >= 2 ? ['c5_side_sombras_observadas'] : undefined
      );
      pushLog(
        count >= 2
          ? 'Sombras da Floresta dissipadas sob seu olhar atento! (+Lucidez e Secundária concluída)'
          : 'Uma Sombra da Floresta recuou ao ser observada com a luz serena! (+8 Lucidez)',
        'positive'
      );
    },
    [completeChapter5Objectives, pushLog]
  );

  const handleChapter5CrystalHit = useCallback(
    (_stoneId: string) => {
      audioEngine.playRescueBell();
      pushLog(
        'A flecha ressoou no cristal da Pedra da Memória! Aproxime-se para ler a inscrição.',
        'positive'
      );
    },
    [pushLog]
  );

  const handleChapter6DefenseWaveChange = useCallback(
    (wave: number, allCleared: boolean) => {
      if (allCleared) {
        audioEngine.playMapinguariGrowl();
        audioEngine.playCobraRumble();
        audioEngine.setChaseIntensity(0);
        completeChapter6Objectives(
          ['c6_defender_ponte', 'c6_proteger_aliados_despertar'],
          () => ({
            confrontationStage: 'etapa_b_floresta_desperta',
            defenseWave: wave,
          })
        );
        pushLog(
          'Etapa B · Invasão repelida! Mapinguari e Cobra Grande despertaram juntos — confronte Coronel Firmino (X: 11, Z: 2)!',
          'positive'
        );
      } else if (wave > 0) {
        setChapter6Progress((p) => ({
          ...p,
          defenseWave: wave,
          confrontationStage:
            p.confrontationStage === 'inactive' ? 'etapa_a_invasao' : p.confrontationStage,
        }));
        pushLog(
          `Etapa A · Onda ${wave}/3 de invasores avançando pela Ponte do Santuário!`,
          'warning'
        );
      }
    },
    [completeChapter6Objectives, pushLog]
  );

  const handleChapter6PlayerDamaged = useCallback(
    (damage: number, dodged: boolean, blocked: boolean) => {
      if (dodged) {
        pushLog('Esquiva ágil evitou o ataque inimigo!', 'positive');
        return;
      }
      pushLog(
        blocked
          ? `Golpe aparado com o arco (-${damage} Saúde).`
          : `Um guarda de Coronel Firmino feriu você (-${damage} Saúde)!`,
        'warning'
      );
      setStats((prev) => {
        const nextHp = prev.health - damage;
        if (nextHp <= 0) {
          pushLog(
            'Você recobrou as forças junto ao braseiro do Mirante Ancestral (-14, 9).',
            'warning'
          );
          setPlayerPosition([-14.5, 0.4, 8.0]);
          return {
            ...prev,
            health: Math.round(prev.maxHealth * 0.72),
            sanity: Math.round(prev.maxSanity * 0.78),
            stamina: prev.maxStamina,
          };
        }
        return { ...prev, health: nextHp };
      });
    },
    [pushLog]
  );

  // Silence chase audio when any overlay/pause screen is open
  useEffect(() => {
    if (screen === 'game' && isOverlayPaused) {
      audioEngine.setChaseIntensity(0);
    }
  }, [screen, isOverlayPaused]);

  // Global Keyboard Shortcuts (title modals + in-game shortcuts)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') {
        if (newGameConfirmOpen) {
          setNewGameConfirmOpen(false);
        } else if (titleEndingArchiveOpen) {
          setTitleEndingArchiveOpen(false);
        } else if (campaignEndingOpen) {
          setCampaignEndingOpen(false);
        } else if (chapter5FinaleOpen) {
          setChapter5FinaleOpen(false);
        } else if (chapter4FinaleOpen) {
          setChapter4FinaleOpen(false);
        } else if (chapter3FinaleOutcome !== null) {
          setChapter3FinaleOutcome(null);
        } else if (chapter2FinaleOpen) {
          setChapter2FinaleOpen(false);
        } else if (chapter1CompletePrompt) {
          setChapter1CompletePrompt(false);
        } else if (pendingPassage) {
          setPendingPassage(null);
        } else if (stageMapOpen) {
          setStageMapOpen(false);
        } else if (activeDialogue) {
          setActiveDialogue(null);
        } else if (intelReader) {
          setIntelReader(null);
        } else if (settingsOpen) {
          setSettingsOpen(false);
        } else if (inventoryOpen) {
          setInventoryOpen(false);
        } else if (screen === 'game') {
          setPaused((p) => !p);
        }
        return;
      }
      if (screen !== 'game') return;
      const canToggleInventory =
        !paused &&
        !settingsOpen &&
        !stageMapOpen &&
        !pendingPassage &&
        !activeDialogue &&
        !intelReader &&
        !chapter1CompletePrompt &&
        !chapter2FinaleOpen &&
        chapter3FinaleOutcome === null &&
        !chapter4FinaleOpen &&
        !chapter5FinaleOpen &&
        !campaignEndingOpen &&
        !newGameConfirmOpen;

      if (e.code === 'KeyI' && canToggleInventory) {
        audioEngine.playUiClick();
        setInventoryOpen((o) => !o);
      } else if (!isOverlayPaused) {
        if (e.code === 'KeyL') {
          handleToggleLantern();
        } else if (e.code === 'KeyQ' && selectedCharacter === 'iara') {
          handleTriggerAbility('iara_cura');
        } else if (e.code === 'Digit1' && selectedCharacter === 'iara') {
          handleTriggerAbility('iara_cura');
        } else if (e.code === 'Digit2' && selectedCharacter === 'iara') {
          handleTriggerAbility('iara_fumaca');
        } else if (e.code === 'Digit3' && selectedCharacter === 'iara') {
          handleTriggerAbility('iara_barreira');
        } else if (e.code === 'Digit4' && selectedCharacter === 'iara') {
          handleTriggerAbility('iara_visao');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    paused,
    settingsOpen,
    inventoryOpen,
    stageMapOpen,
    pendingPassage,
    activeDialogue,
    intelReader,
    chapter1CompletePrompt,
    chapter2FinaleOpen,
    chapter3FinaleOutcome,
    chapter4FinaleOpen,
    chapter5FinaleOpen,
    campaignEndingOpen,
    titleEndingArchiveOpen,
    newGameConfirmOpen,
    isOverlayPaused,
    selectedCharacter,
    handleToggleLantern,
    handleTriggerAbility,
  ]);

  const handlePlayerMove = useCallback(
    (
      pos: [number, number, number],
      yaw: number,
      isMoving: boolean,
      isSprinting: boolean
    ) => {
      movementStateRef.current = { isMoving, isSprinting };
      setPlayerPosition(pos);
      setPlayerYaw(yaw);
    },
    []
  );

  const handleRiverPlayerMove = useCallback(
    (
      pos: [number, number, number],
      yaw: number,
      isMoving: boolean,
      isSprinting: boolean,
      inCanoe: boolean,
      canoePos: [number, number]
    ) => {
      movementStateRef.current = { isMoving, isSprinting };
      setPlayerPosition(pos);
      setPlayerYaw(yaw);
      setChapter2Progress((prev) =>
        prev.inCanoe === inCanoe &&
        Math.abs(prev.canoePosition[0] - canoePos[0]) < 0.1 &&
        Math.abs(prev.canoePosition[1] - canoePos[1]) < 0.1
          ? prev
          : { ...prev, inCanoe, canoePosition: canoePos }
      );
    },
    []
  );

  const handleChapter5PlayerMove = useCallback(
    (
      pos: [number, number, number],
      yaw: number,
      isMoving: boolean,
      isSprinting: boolean,
      inSubBoat: boolean,
      subBoatPos: [number, number]
    ) => {
      movementStateRef.current = { isMoving, isSprinting };
      setPlayerPosition(pos);
      setPlayerYaw(yaw);
      setChapter5Progress((prev) =>
        prev.inSubBoat === inSubBoat &&
        Math.abs(prev.subBoatPosition[0] - subBoatPos[0]) < 0.1 &&
        Math.abs(prev.subBoatPosition[1] - subBoatPos[1]) < 0.1
          ? prev
          : { ...prev, inSubBoat, subBoatPosition: subBoatPos }
      );
    },
    []
  );

  const handleExitToTitle = useCallback(() => {
    handleSaveGame(true);
    audioEngine.setChaseIntensity(0);
    audioEngine.setWildlifeSuppressed(false);
    setPaused(false);
    setStageMapOpen(false);
    setPendingPassage(null);
    setInventoryOpen(false);
    setActiveDialogue(null);
    setIntelReader(null);
    setChapter2FinaleOpen(false);
    setChapter3FinaleOutcome(null);
    setChapter4FinaleOpen(false);
    setChapter5FinaleOpen(false);
    setCampaignEndingOpen(false);
    setNewGameConfirmOpen(false);
    setActiveEscape(null);
    setScreen('title');
  }, [handleSaveGame]);

  const showTouchControls =
    screen === 'game' &&
    !isOverlayPaused &&
    (settings.touchControlsMode === 'always' ||
      (settings.touchControlsMode === 'auto' && isTouchViewport));

  const boatRepairStock =
    getItemCount(inventory, 'madeira_calafeto') +
    getItemCount(inventory, 'cipo_madeira') +
    getItemCount(inventory, 'latex_bruto');

  return (
    <div className="w-full h-full min-h-screen bg-[#090d0b]">
      {screen === 'title' && (
        <TitleScreen
          savedGame={savedGame}
          unlockedEndings={unlockedEndings}
          hasBackupSave={hasBackupSave}
          muted={settings.muted}
          onNewGame={handleNewGame}
          onContinueGame={handleContinueGame}
          onRestoreBackup={handleRestoreBackup}
          onOpenEndingsArchive={() => {
            audioEngine.playUiClick();
            setTitleEndingArchiveOpen(true);
          }}
          onOpenStages={() => {
            audioEngine.playUiClick();
            setStageMapOpen(true);
          }}
          onOpenSettings={() => {
            audioEngine.playUiClick();
            setSettingsOpen(true);
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'character_select' && (
        <CharacterSelectScreen
          selectedId={selectedCharacter}
          selectedChapter={selectedStartChapter}
          onSelect={(id) => {
            audioEngine.playUiClick();
            setSelectedCharacter(id);
          }}
          onSelectChapter={(ch) => {
            audioEngine.playUiClick();
            setSelectedStartChapter(ch);
          }}
          onConfirm={handleConfirmCharacter}
          onBack={() => {
            audioEngine.playUiClick();
            setScreen('title');
          }}
        />
      )}

      {screen === 'narrative' && (
        <NarrativeIntroScreen
          characterId={selectedCharacter}
          chapter={chapter}
          onComplete={handleNarrativeComplete}
          onBack={() => {
            audioEngine.playUiClick();
            setScreen('character_select');
          }}
        />
      )}

      {screen === 'loading' && (
        <LoadingScreen
          characterId={selectedCharacter}
          chapter={chapter}
          locationName={
            chapter === 6
              ? CHAPTER6_LOCATION_NAME
              : chapter === 5
              ? CHAPTER5_LOCATION_NAME
              : chapter === 4
              ? CHAPTER4_LOCATION_NAME
              : chapter === 3
              ? CHAPTER3_LOCATION_NAME
              : chapter === 2
              ? CHAPTER2_LOCATION_NAME
              : 'Clareira do Seringal Velho'
          }
          onFinished={handleLoadingFinished}
        />
      )}

      {screen === 'boat_escape' && activeEscape && (
        <div className="relative w-screen h-screen overflow-hidden">
          <RiverEscapeScene
            config={activeEscape}
            characterId={selectedCharacter}
            difficulty={continuity.escapeDifficulty}
            settings={settings}
            paused={settingsOpen}
            controlRef={boatControlRef}
            onTelemetry={setBoatEscapeTelemetry}
            onRepairConsumed={handleBoatRepairConsumed}
            onEscapeComplete={handleBoatEscapeComplete}
          />
          <BoatEscapeHUD
            config={activeEscape}
            telemetry={boatEscapeTelemetry}
            difficulty={continuity.escapeDifficulty}
            repairStock={boatRepairStock}
            controlRef={boatControlRef}
            onChangeDifficulty={(d: EscapeDifficulty) =>
              setContinuity((c) => ({ ...c, escapeDifficulty: d }))
            }
            onRequestRepair={() => {
              boatControlRef.current.repairRequested = true;
            }}
            onRestartCheckpoint={() => {
              boatControlRef.current.restartFromCheckpoint = true;
            }}
            onAbortToStage={() => {
              audioEngine.setChaseIntensity(0);
              setActiveEscape(null);
              setScreen('game');
            }}
          />
        </div>
      )}

      {screen === 'game' && (
        <div className="relative w-screen h-screen overflow-hidden">
          {chapter === 1 ? (
            <AmazonScene
              characterId={selectedCharacter}
              initialPosition={playerPosition}
              initialYaw={playerYaw}
              moveSpeed={CHARACTERS[selectedCharacter].baseStats.moveSpeed}
              settings={settings}
              lanternOn={stats.lanternOn}
              lanternOil={stats.lanternOil}
              arrowCount={getItemCount(inventory, 'flecha_taquara')}
              playerHealthRatio={stats.health / Math.max(1, stats.maxHealth)}
              playerStaminaRatio={stats.stamina / Math.max(1, stats.maxStamina)}
              playerSanityRatio={stats.sanity / Math.max(1, stats.maxSanity)}
              interactedIds={interactedIds}
              encounterPhase={encounterPhase}
              paused={isOverlayPaused}
              virtualInputRef={virtualInputRef}
              bridgeRef={sceneBridgeRef}
              onPlayerMove={handlePlayerMove}
              onNearbyPointChange={setNearbyPoint}
              onInteractRequest={handleInteract}
              onArrowFired={handleArrowFired}
              onEnvironmentalHit={handleEnvironmentalHit}
              onPlayerDamaged={handlePlayerDamaged}
              onThreatUpdate={setThreat}
              onAimStateChange={setAiming}
              onCharacterExpressionChange={(expr, anim) => {
                setCharacterExpr(expr);
                setCharacterAnim(anim);
              }}
            />
          ) : chapter === 2 ? (
            <RiverScene
              characterId={selectedCharacter}
              initialPosition={playerPosition}
              initialYaw={playerYaw}
              initialInCanoe={chapter2Progress.inCanoe}
              initialCanoePosition={chapter2Progress.canoePosition}
              hasOar={getItemCount(inventory, 'remo') > 0}
              workersFreed={chapter2Progress.choices.freedWorkers}
              sabotageStopped={chapter2Progress.choices.sabotageStopped}
              cobraPacified={chapter2Progress.cobraDisposition === 'apaziguada'}
              moveSpeed={CHARACTERS[selectedCharacter].baseStats.moveSpeed}
              settings={settings}
              lanternOn={stats.lanternOn}
              lanternOil={stats.lanternOil}
              arrowCount={getItemCount(inventory, 'flecha_taquara')}
              playerHealthRatio={stats.health / Math.max(1, stats.maxHealth)}
              playerStaminaRatio={stats.stamina / Math.max(1, stats.maxStamina)}
              playerSanityRatio={stats.sanity / Math.max(1, stats.maxSanity)}
              interactedIds={interactedIds}
              paused={isOverlayPaused}
              virtualInputRef={virtualInputRef}
              bridgeRef={riverBridgeRef}
              onPlayerMove={handleRiverPlayerMove}
              onCanoeStateChange={(inCanoe, canoePos) =>
                setChapter2Progress((p) => ({
                  ...p,
                  inCanoe,
                  canoePosition: canoePos,
                }))
              }
              onNearbyPointChange={setNearbyPoint}
              onInteractRequest={handleInteract}
              onArrowFired={handleArrowFired}
              onCapatazStunned={() => {
                setChapter2Progress((p) => ({
                  ...p,
                  choices: { ...p.choices, campApproach: 'confront' },
                }));
                pushLog('Capataz imobilizado temporariamente!', 'positive');
              }}
              onPlayerDamaged={handleChapter2PlayerDamaged}
              onThreatUpdate={setThreat}
              onAimStateChange={setAiming}
              onCobraSighted={() => {
                completeChapter2Objectives(['m2_survive_cobra']);
                pushLog(
                  'A Cobra Grande emergiu das águas escuras! Observe seus movimentos com cautela.',
                  'warning'
                );
              }}
              onCobraProvoked={() => {
                setChapter2Progress((p) => ({ ...p, cobraDisposition: 'agitada' }));
                pushLog('O disparo agitou a Cobra Grande sob o rio!', 'warning');
              }}
              onCharacterExpressionChange={(expr, anim) => {
                setCharacterExpr(expr);
                setCharacterAnim(anim);
              }}
            />
          ) : chapter === 3 ? (
            <HeartScene
              characterId={selectedCharacter}
              initialPosition={playerPosition}
              initialYaw={playerYaw}
              chapter3Progress={chapter3Progress}
              moveSpeed={CHARACTERS[selectedCharacter].baseStats.moveSpeed}
              settings={settings}
              lanternOn={stats.lanternOn}
              lanternOil={stats.lanternOil}
              arrowCount={getItemCount(inventory, 'flecha_taquara')}
              playerHealthRatio={stats.health / Math.max(1, stats.maxHealth)}
              playerStaminaRatio={stats.stamina / Math.max(1, stats.maxStamina)}
              playerSanityRatio={stats.sanity / Math.max(1, stats.maxSanity)}
              interactedIds={interactedIds}
              paused={isOverlayPaused}
              virtualInputRef={virtualInputRef}
              bridgeRef={heartBridgeRef}
              onPlayerMove={handlePlayerMove}
              onNearbyPointChange={setNearbyPoint}
              onInteractRequest={handleInteract}
              onArrowFired={handleArrowFired}
              onCapatazStunned={() => {
                pushLog('Capataz imobilizado por flecha no santuário!', 'positive');
              }}
              onPlayerDamaged={handleChapter3PlayerDamaged}
              onThreatUpdate={setThreat}
              onAimStateChange={setAiming}
              onCharacterExpressionChange={(expr, anim) => {
                setCharacterExpr(expr);
                setCharacterAnim(anim);
              }}
            />
          ) : chapter === 4 ? (
            <RubberCityScene
              characterId={selectedCharacter}
              initialPosition={playerPosition}
              initialYaw={playerYaw}
              chapter4Progress={chapter4Progress}
              moveSpeed={CHARACTERS[selectedCharacter].baseStats.moveSpeed}
              settings={settings}
              lanternOn={stats.lanternOn}
              lanternOil={stats.lanternOil}
              arrowCount={getItemCount(inventory, 'flecha_taquara')}
              playerHealthRatio={stats.health / Math.max(1, stats.maxHealth)}
              playerStaminaRatio={stats.stamina / Math.max(1, stats.maxStamina)}
              playerSanityRatio={stats.sanity / Math.max(1, stats.maxSanity)}
              interactedIds={interactedIds}
              paused={isOverlayPaused}
              virtualInputRef={virtualInputRef}
              bridgeRef={cityBridgeRef}
              onPlayerMove={handlePlayerMove}
              onNearbyPointChange={setNearbyPoint}
              onInteractRequest={handleInteract}
              onArrowFired={handleArrowFired}
              onGuardStunned={() => {
                pushLog('Guarda do porto imobilizado temporariamente!', 'positive');
              }}
              onPlayerDamaged={handleChapter4PlayerDamaged}
              onThreatUpdate={setThreat}
              onAimStateChange={setAiming}
              onCharacterExpressionChange={(expr, anim) => {
                setCharacterExpr(expr);
                setCharacterAnim(anim);
              }}
            />
          ) : chapter === 5 ? (
            <EnchantedLandScene
              characterId={selectedCharacter}
              initialPosition={playerPosition}
              initialYaw={playerYaw}
              chapter5Progress={chapter5Progress}
              moveSpeed={CHARACTERS[selectedCharacter].baseStats.moveSpeed}
              settings={settings}
              lanternOn={stats.lanternOn}
              lanternOil={stats.lanternOil}
              arrowCount={getItemCount(inventory, 'flecha_taquara')}
              playerHealthRatio={stats.health / Math.max(1, stats.maxHealth)}
              playerStaminaRatio={stats.stamina / Math.max(1, stats.maxStamina)}
              playerSanityRatio={stats.sanity / Math.max(1, stats.maxSanity)}
              interactedIds={interactedIds}
              paused={isOverlayPaused}
              virtualInputRef={virtualInputRef}
              bridgeRef={enchantedBridgeRef}
              onPlayerMove={handleChapter5PlayerMove}
              onSubBoatStateChange={(inSubBoat, subBoatPos) =>
                setChapter5Progress((p) => ({
                  ...p,
                  inSubBoat,
                  subBoatPosition: subBoatPos,
                }))
              }
              onNearbyPointChange={setNearbyPoint}
              onInteractRequest={handleInteract}
              onArrowFired={handleArrowFired}
              onStoneGuardianPulse={handleChapter5PlayerDamaged}
              onShadowObserved={handleChapter5ShadowObserved}
              onMemoryCrystalHit={handleChapter5CrystalHit}
              onThreatUpdate={setThreat}
              onAimStateChange={setAiming}
              onCharacterExpressionChange={(expr, anim) => {
                setCharacterExpr(expr);
                setCharacterAnim(anim);
              }}
            />
          ) : (
            <FinalEnchantScene
              characterId={selectedCharacter}
              initialPosition={playerPosition}
              initialYaw={playerYaw}
              chapter6Progress={chapter6Progress}
              rescuedCharacters={continuity.rescuedCharacters}
              helpedVillagers={chapter2Progress.choices.helpedVillagers}
              moveSpeed={CHARACTERS[selectedCharacter].baseStats.moveSpeed}
              settings={settings}
              lanternOn={stats.lanternOn}
              lanternOil={stats.lanternOil}
              arrowCount={getItemCount(inventory, 'flecha_taquara')}
              playerHealthRatio={stats.health / Math.max(1, stats.maxHealth)}
              playerStaminaRatio={stats.stamina / Math.max(1, stats.maxStamina)}
              playerSanityRatio={stats.sanity / Math.max(1, stats.maxSanity)}
              interactedIds={interactedIds}
              paused={isOverlayPaused}
              virtualInputRef={virtualInputRef}
              bridgeRef={finalBridgeRef}
              onPlayerMove={handlePlayerMove}
              onNearbyPointChange={setNearbyPoint}
              onInteractRequest={handleInteract}
              onArrowFired={handleArrowFired}
              onGuardStunned={() => {
                pushLog('Guarda da expedição imobilizado!', 'positive');
              }}
              onDefenseWaveChange={handleChapter6DefenseWaveChange}
              onPlayerDamaged={handleChapter6PlayerDamaged}
              onThreatUpdate={setThreat}
              onAimStateChange={setAiming}
              onCharacterExpressionChange={(expr, anim) => {
                setCharacterExpr(expr);
                setCharacterAnim(anim);
              }}
            />
          )}

          <SurvivalHUD
            chapter={chapter}
            characterId={selectedCharacter}
            stats={stats}
            inventory={inventory}
            playerPosition={playerPosition}
            nearbyPoint={nearbyPoint}
            interactedIds={interactedIds}
            chapter1Progress={chapter === 1 ? chapter1Progress : undefined}
            chapter2Progress={chapter === 2 ? chapter2Progress : undefined}
            chapter3Progress={chapter === 3 ? chapter3Progress : undefined}
            chapter4Progress={chapter === 4 ? chapter4Progress : undefined}
            chapter5Progress={chapter === 5 ? chapter5Progress : undefined}
            chapter6Progress={chapter === 6 ? chapter6Progress : undefined}
            continuity={continuity}
            activityLog={activityLog}
            threat={threat}
            cooldowns={cooldowns}
            aiming={aiming}
            expression={characterExpr}
            animState={characterAnim}
            muted={settings.muted}
            paused={paused}
            touchControlsActive={showTouchControls}
            onInteract={handleInteract}
            onTriggerAbility={handleTriggerAbility}
            onOpenInventory={() => {
              audioEngine.playUiClick();
              setInventoryOpen(true);
            }}
            onOpenStages={() => {
              audioEngine.playUiClick();
              setPaused(false);
              setStageMapOpen(true);
            }}
            onOpenEndingModal={() => {
              audioEngine.playUiClick();
              setCampaignEndingOpen(true);
            }}
            onToggleLantern={handleToggleLantern}
            onToggleMute={handleToggleMute}
            onSaveGame={() => handleSaveGame(false)}
            onOpenSettings={() => {
              audioEngine.playUiClick();
              setSettingsOpen(true);
            }}
            onTogglePause={() => {
              audioEngine.playUiClick();
              setPaused((p) => !p);
            }}
            onExitToTitle={handleExitToTitle}
          />

          <TouchControls
            visible={showTouchControls}
            characterId={selectedCharacter}
            virtualInputRef={virtualInputRef}
            nearbyActionLabel={
              nearbyPoint && nearbyPoint.id !== 'c5_barco_subterraneo'
                ? nearbyPoint.actionLabel
                : chapter === 2 && chapter2Progress.inCanoe
                ? 'Desembarcar da canoa'
                : chapter === 5 && chapter5Progress.inSubBoat
                ? 'Desembarcar do barco'
                : nearbyPoint
                ? nearbyPoint.actionLabel
                : null
            }
            arrowCount={getItemCount(inventory, 'flecha_taquara')}
            onInteract={() => {
              if (chapter === 2 && chapter2Progress.inCanoe) {
                riverBridgeRef.current?.toggleCanoe();
              } else if (
                chapter === 5 &&
                nearbyPoint &&
                nearbyPoint.id !== 'c5_barco_subterraneo'
              ) {
                handleInteract(nearbyPoint);
              } else if (
                chapter === 5 &&
                (chapter5Progress.inSubBoat || nearbyPoint?.id === 'c5_barco_subterraneo')
              ) {
                enchantedBridgeRef.current?.toggleSubBoat();
              } else if (nearbyPoint) {
                handleInteract(nearbyPoint);
              }
            }}
            onShootArrow={() => handleTriggerAbility('taina_atirar')}
            onDodge={() => handleTriggerAbility('taina_esquiva')}
            onTriggerAbility={handleTriggerAbility}
          />
        </div>
      )}

      {activeDialogue && (
        <DialogueModal
          node={activeDialogue}
          inventory={inventory}
          onSelectChoice={handleDialogueChoice}
          onClose={() => setActiveDialogue(null)}
        />
      )}

      {intelReader && (
        <IntelReaderModal kind={intelReader} onClose={() => setIntelReader(null)} />
      )}

      {chapter1CompletePrompt && (
        <Chapter1CompleteModal
          onStartBoatEscape={() => startBoatEscape('escape_ch1')}
          onStayInChapter1={() => setChapter1CompletePrompt(false)}
        />
      )}

      {chapter2FinaleOpen && (
        <Chapter2FinaleModal
          choices={chapter2Progress.choices}
          escapeAlreadyDone={Boolean(chapter2Progress.riverEscapeCompleted)}
          onStartBoatEscape={() => startBoatEscape('escape_ch2')}
          onContinueChapter3={handleTransitionToChapter3}
          onKeepExploring={() => setChapter2FinaleOpen(false)}
          onSaveAndReturn={() => {
            handleSaveGame(false);
            setChapter2FinaleOpen(false);
            handleExitToTitle();
          }}
        />
      )}

      {chapter3FinaleOutcome && (
        <Chapter3FinaleModal
          outcome={chapter3FinaleOutcome}
          onContinueChapter4={handleTransitionToChapter4}
          onKeepExploring={() => setChapter3FinaleOutcome(null)}
          onSaveAndReturn={() => {
            handleSaveGame(false);
            setChapter3FinaleOutcome(null);
            handleExitToTitle();
          }}
        />
      )}

      {chapter4FinaleOpen && (
        <Chapter4FinaleModal
          rescuedCount={continuity.rescuedCharacters.length}
          sideCompletedCount={continuity.completedSideMissions.length}
          onContinueChapter5={handleTransitionToChapter5}
          onKeepExploring={() => setChapter4FinaleOpen(false)}
          onSaveAndReturn={() => {
            handleSaveGame(false);
            setChapter4FinaleOpen(false);
            handleExitToTitle();
          }}
        />
      )}

      {chapter5FinaleOpen && (
        <Chapter5FinaleModal
          memoryStonesCount={chapter5Progress.memoryStonesInvestigated}
          shadowsObserved={chapter5Progress.shadowsObserved}
          sideCompletedCount={continuity.completedSideMissions.length}
          onContinueChapter6={handleTransitionToChapter6}
          onKeepExploring={() => setChapter5FinaleOpen(false)}
          onSaveAndReturn={() => {
            handleSaveGame(false);
            setChapter5FinaleOpen(false);
            handleExitToTitle();
          }}
        />
      )}

      {campaignEndingOpen && chapter6Progress.endingReached && (
        <CampaignEndingModal
          endingId={chapter6Progress.endingReached}
          characterId={selectedCharacter}
          stats={stats}
          continuity={continuity}
          chapter6Progress={chapter6Progress}
          unlockedEndings={unlockedEndings}
          inGame={true}
          onExplorePostGame={() => {
            setCampaignEndingOpen(false);
            pushLog(
              'Modo Pós-Jogo ativo: explore livremente todas as 6 regiões através dos portais ou do mapa!',
              'positive'
            );
          }}
          onStartNewCampaignRequest={() => setNewGameConfirmOpen(true)}
          onSaveAndReturnTitle={() => {
            handleSaveGame(false);
            setCampaignEndingOpen(false);
            handleExitToTitle();
          }}
        />
      )}

      {titleEndingArchiveOpen && unlockedEndings.length > 0 && (
        <CampaignEndingModal
          endingId={unlockedEndings[unlockedEndings.length - 1]}
          characterId={selectedCharacter}
          stats={savedGame?.stats ?? stats}
          continuity={savedGame?.continuity ?? continuity}
          chapter6Progress={savedGame?.chapter6Progress ?? chapter6Progress}
          unlockedEndings={unlockedEndings}
          inGame={false}
          initialTab="finais"
          onExplorePostGame={() => setTitleEndingArchiveOpen(false)}
          onStartNewCampaignRequest={() => {
            setTitleEndingArchiveOpen(false);
            handleNewGame();
          }}
          onSaveAndReturnTitle={() => setTitleEndingArchiveOpen(false)}
        />
      )}

      {newGameConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-game-confirm-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#c89b4b]/50 bg-[#0d1410] p-6 space-y-4 shadow-2xl">
            <h2 id="new-game-confirm-title" className="font-display text-xl text-[#f4efe2]">
              Iniciar Nova Campanha?
            </h2>
            <p className="text-xs sm:text-sm text-[#cfc8b6] leading-relaxed">
              Seu salvamento atual será preservado em uma cópia de segurança (acessível no menu principal) e todos os finais já desbloqueados permanecerão registrados.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setNewGameConfirmOpen(false)}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-lg border border-white/15 bg-[#141d18] hover:bg-[#1c2821] text-xs sm:text-sm font-medium text-[#e7e2d4] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmResetForNewCampaign}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Confirmar Nova Campanha
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingPassage && (
        <PassageModal
          fromChapter={pendingPassage.from}
          toChapter={pendingPassage.to}
          passageTitle={pendingPassage.title}
          passageDescription={pendingPassage.description}
          blockedReason={pendingPassage.blockedReason}
          readinessNote={pendingPassage.readinessNote}
          onConfirmTravel={(target) => travelToChapter(target, pendingPassage.from)}
          onStay={() => setPendingPassage(null)}
        />
      )}

      {stageMapOpen && (
        <StageMapModal
          currentChapter={screen === 'game' ? chapter : undefined}
          unlockedChapters={continuity.unlockedChapters}
          getBlockReason={getChapterBlockReason}
          inGame={screen === 'game'}
          onSelectStage={(target) => {
            audioEngine.playUiClick();
            setStageMapOpen(false);
            if (screen === 'game') {
              travelToChapter(target, chapter);
            } else {
              setSelectedStartChapter(target);
              setScreen('character_select');
            }
          }}
          onClose={() => {
            audioEngine.playUiClick();
            setStageMapOpen(false);
          }}
        />
      )}

      {inventoryOpen && (
        <InventoryModal
          inventory={inventory}
          onUseItem={handleUseInventoryItem}
          onDiscardItem={handleDiscardInventoryItem}
          onCraftRecipe={handleCraftRecipe}
          onClose={() => {
            audioEngine.playUiClick();
            setInventoryOpen(false);
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => {
            audioEngine.playUiClick();
            setSettingsOpen(false);
          }}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
