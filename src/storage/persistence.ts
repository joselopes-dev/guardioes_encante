import {
  CHAPTER2_LOCATION_NAME,
  createInitialChapter2Progress,
} from '../data/chapter2Data';
import {
  CHAPTER3_LOCATION_NAME,
  createInitialChapter3Progress,
} from '../data/chapter3Data';
import {
  CHAPTER4_LOCATION_NAME,
  createInitialChapter4Progress,
} from '../data/chapter4Data';
import {
  CHAPTER5_LOCATION_NAME,
  createInitialChapter5Progress,
} from '../data/chapter5Data';
import {
  CHAPTER6_LOCATION_NAME,
  createInitialChapter6Progress,
} from '../data/chapter6Data';
import {
  createInitialCampaignContinuity,
  createInitialChapter1Progress,
  createInitialInventory,
  createInitialStats,
  DEFAULT_SETTINGS,
} from '../data/gameData';
import {
  CampaignContinuity,
  ChapterId,
  EndingId,
  GameSettings,
  SaveGameData,
} from '../types/game';

const SETTINGS_STORAGE_KEY = 'guardioes_do_encante_settings_v1';
const SAVE_STORAGE_KEY = 'guardioes_do_encante_save_v1';
const SAVE_BACKUP_KEY = 'guardioes_do_encante_save_backup_v1';
const ARCHIVE_STORAGE_KEY = 'guardioes_do_encante_archive_v1';

export interface CampaignArchive {
  unlockedEndings: EndingId[];
  lastCompletedAt?: string;
}

export function loadCampaignArchive(): CampaignArchive {
  try {
    const raw = window.localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return { unlockedEndings: [] };
    const parsed = JSON.parse(raw) as Partial<CampaignArchive> | null;
    if (!parsed || typeof parsed !== 'object') return { unlockedEndings: [] };
    const valid: EndingId[] = Array.isArray(parsed.unlockedEndings)
      ? parsed.unlockedEndings.filter(
          (e): e is EndingId =>
            e === 'equilibrio_restaurado' ||
            e === 'sacrificio_floresta' ||
            e === 'encante_perdido'
        )
      : [];
    return {
      unlockedEndings: Array.from(new Set(valid)),
      lastCompletedAt:
        typeof parsed.lastCompletedAt === 'string' ? parsed.lastCompletedAt : undefined,
    };
  } catch {
    return { unlockedEndings: [] };
  }
}

export function saveUnlockedEnding(endingId: EndingId): CampaignArchive {
  const current = loadCampaignArchive();
  const nextSet = new Set<EndingId>(current.unlockedEndings);
  nextSet.add(endingId);
  const next: CampaignArchive = {
    unlockedEndings: Array.from(nextSet),
    lastCompletedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings> | null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };
    return {
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.masterVolume))
          : DEFAULT_SETTINGS.masterVolume,
      ambientVolume:
        typeof parsed.ambientVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.ambientVolume))
          : DEFAULT_SETTINGS.ambientVolume,
      muted:
        typeof parsed.muted === 'boolean'
          ? parsed.muted
          : DEFAULT_SETTINGS.muted,
      graphicsQuality:
        parsed.graphicsQuality === 'low' ||
        parsed.graphicsQuality === 'medium' ||
        parsed.graphicsQuality === 'high'
          ? parsed.graphicsQuality
          : DEFAULT_SETTINGS.graphicsQuality,
      rainEnabled:
        typeof parsed.rainEnabled === 'boolean'
          ? parsed.rainEnabled
          : DEFAULT_SETTINGS.rainEnabled,
      fogDensity:
        typeof parsed.fogDensity === 'number'
          ? Math.min(1.5, Math.max(0.5, parsed.fogDensity))
          : DEFAULT_SETTINGS.fogDensity,
      cameraSensitivity:
        typeof parsed.cameraSensitivity === 'number'
          ? Math.min(2.0, Math.max(0.4, parsed.cameraSensitivity))
          : DEFAULT_SETTINGS.cameraSensitivity,
      touchControlsMode:
        parsed.touchControlsMode === 'auto' ||
        parsed.touchControlsMode === 'always' ||
        parsed.touchControlsMode === 'hidden'
          ? parsed.touchControlsMode
          : DEFAULT_SETTINGS.touchControlsMode,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

const finiteOr = (val: unknown, fallback: number): number =>
  typeof val === 'number' && Number.isFinite(val) ? val : fallback;

const tuple2Or = (val: unknown, fallback: [number, number]): [number, number] =>
  Array.isArray(val) &&
  val.length >= 2 &&
  typeof val[0] === 'number' &&
  Number.isFinite(val[0]) &&
  typeof val[1] === 'number' &&
  Number.isFinite(val[1])
    ? [val[0], val[1]]
    : fallback;

function migrateSaveData(parsed: Partial<SaveGameData>): SaveGameData | null {
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    (parsed.characterId !== 'iara' && parsed.characterId !== 'taina') ||
    !parsed.stats ||
    typeof parsed.stats !== 'object' ||
    !Array.isArray(parsed.playerPosition) ||
    parsed.playerPosition.length !== 3
  ) {
    return null;
  }

  const baseStats = createInitialStats(parsed.characterId);
  const rawStats = parsed.stats;
  const stats = {
    health: finiteOr(rawStats.health, baseStats.health),
    maxHealth: Math.max(1, finiteOr(rawStats.maxHealth, baseStats.maxHealth)),
    stamina: finiteOr(rawStats.stamina, baseStats.stamina),
    maxStamina: Math.max(1, finiteOr(rawStats.maxStamina, baseStats.maxStamina)),
    hydration: finiteOr(rawStats.hydration, baseStats.hydration),
    maxHydration: Math.max(1, finiteOr(rawStats.maxHydration, baseStats.maxHydration)),
    sanity: finiteOr(rawStats.sanity, baseStats.sanity),
    maxSanity: Math.max(1, finiteOr(rawStats.maxSanity, baseStats.maxSanity)),
    nourishment: finiteOr(rawStats.nourishment, baseStats.nourishment ?? 100),
    maxNourishment: Math.max(1, finiteOr(rawStats.maxNourishment, baseStats.maxNourishment ?? 100)),
    lanternOil: finiteOr(rawStats.lanternOil, baseStats.lanternOil),
    lanternOn:
      typeof rawStats.lanternOn === 'boolean' ? rawStats.lanternOn : baseStats.lanternOn,
    cluesFound: finiteOr(rawStats.cluesFound, baseStats.cluesFound),
    totalClues: finiteOr(rawStats.totalClues, baseStats.totalClues),
    elapsedSeconds: finiteOr(rawStats.elapsedSeconds, baseStats.elapsedSeconds),
  };

  const playerPosition: [number, number, number] = [
    finiteOr(parsed.playerPosition[0], 0),
    finiteOr(parsed.playerPosition[1], 0),
    finiteOr(parsed.playerPosition[2], 3),
  ];

  const inventory = Array.isArray(parsed.inventory)
    ? parsed.inventory.filter(
        (slot) =>
          slot &&
          typeof slot.itemId === 'string' &&
          typeof slot.quantity === 'number' &&
          slot.quantity > 0
      )
    : createInitialInventory(parsed.characterId);

  const chapter: ChapterId =
    parsed.chapter === 6
      ? 6
      : parsed.chapter === 5
      ? 5
      : parsed.chapter === 4
      ? 4
      : parsed.chapter === 3
      ? 3
      : parsed.chapter === 2
      ? 2
      : 1;

  const defaultContinuity = createInitialCampaignContinuity();
  const rawCont: Partial<CampaignContinuity> =
    parsed.continuity && typeof parsed.continuity === 'object' ? parsed.continuity : {};
  const archive = loadCampaignArchive();
  const unlockedSet = new Set<ChapterId>(
    Array.isArray(rawCont.unlockedChapters)
      ? rawCont.unlockedChapters.filter(
          (c): c is ChapterId => c >= 1 && c <= 6
        )
      : [1]
  );
  // Safe backward compatibility: unlock chapters <= current + Ch6 if Ch5 passage unlocked
  for (let c = 1; c <= chapter; c++) {
    unlockedSet.add(c as ChapterId);
  }
  if (parsed.chapter5Progress?.chapter6PassageUnlocked) {
    unlockedSet.add(6);
  }

  const unlockedEndings = Array.from(
    new Set<EndingId>([
      ...(Array.isArray(rawCont.unlockedEndings) ? rawCont.unlockedEndings : []),
      ...archive.unlockedEndings,
      ...(parsed.chapter6Progress?.endingReached
        ? [parsed.chapter6Progress.endingReached]
        : []),
    ])
  );

  const defCh1 = createInitialChapter1Progress();
  const rawCh1 =
    parsed.chapter1Progress && typeof parsed.chapter1Progress === 'object'
      ? parsed.chapter1Progress
      : undefined;
  const chapter1Progress = {
    ...defCh1,
    ...rawCh1,
    completedObjectives: Array.isArray(rawCh1?.completedObjectives)
      ? rawCh1.completedObjectives
      : defCh1.completedObjectives,
    sideObjectives: Array.isArray(rawCh1?.sideObjectives)
      ? rawCh1.sideObjectives
      : defCh1.sideObjectives,
  };
  if (chapter >= 2 && !chapter1Progress.chapter1Completed) {
    chapter1Progress.chapter1Completed = true;
    chapter1Progress.escapeCompleted = true;
  }

  const defCh2 = createInitialChapter2Progress();
  const rawCh2 =
    parsed.chapter2Progress && typeof parsed.chapter2Progress === 'object'
      ? parsed.chapter2Progress
      : undefined;
  const chapter2Progress = rawCh2
    ? {
        ...defCh2,
        ...rawCh2,
        completedMissions: Array.isArray(rawCh2.completedMissions)
          ? rawCh2.completedMissions
          : defCh2.completedMissions,
        completedObjectives: Array.isArray(rawCh2.completedObjectives)
          ? rawCh2.completedObjectives
          : defCh2.completedObjectives,
        sideObjectives: Array.isArray(rawCh2.sideObjectives)
          ? rawCh2.sideObjectives
          : defCh2.sideObjectives,
        choices: {
          ...defCh2.choices,
          ...(rawCh2.choices && typeof rawCh2.choices === 'object' ? rawCh2.choices : {}),
        },
        canoePosition: tuple2Or(rawCh2.canoePosition, defCh2.canoePosition),
      }
    : undefined;

  const defCh3 = createInitialChapter3Progress();
  const rawCh3 =
    parsed.chapter3Progress && typeof parsed.chapter3Progress === 'object'
      ? parsed.chapter3Progress
      : undefined;
  const chapter3Progress = rawCh3
    ? {
        ...defCh3,
        ...rawCh3,
        completedObjectives: Array.isArray(rawCh3.completedObjectives)
          ? rawCh3.completedObjectives
          : defCh3.completedObjectives,
        sideObjectives: Array.isArray(rawCh3.sideObjectives)
          ? rawCh3.sideObjectives
          : defCh3.sideObjectives,
      }
    : undefined;

  const defCh4 = createInitialChapter4Progress();
  const rawCh4 =
    parsed.chapter4Progress && typeof parsed.chapter4Progress === 'object'
      ? parsed.chapter4Progress
      : undefined;
  const chapter4Progress = rawCh4
    ? {
        ...defCh4,
        ...rawCh4,
        completedObjectives: Array.isArray(rawCh4.completedObjectives)
          ? rawCh4.completedObjectives
          : defCh4.completedObjectives,
        sideObjectives: Array.isArray(rawCh4.sideObjectives)
          ? rawCh4.sideObjectives
          : defCh4.sideObjectives,
      }
    : undefined;

  const defCh5 = createInitialChapter5Progress();
  const rawCh5 =
    parsed.chapter5Progress && typeof parsed.chapter5Progress === 'object'
      ? parsed.chapter5Progress
      : undefined;
  const chapter5Progress = rawCh5
    ? {
        ...defCh5,
        ...rawCh5,
        completedObjectives: Array.isArray(rawCh5.completedObjectives)
          ? rawCh5.completedObjectives
          : defCh5.completedObjectives,
        sideObjectives: Array.isArray(rawCh5.sideObjectives)
          ? rawCh5.sideObjectives
          : defCh5.sideObjectives,
        subBoatPosition: tuple2Or(rawCh5.subBoatPosition, defCh5.subBoatPosition),
      }
    : undefined;

  const defCh6 = createInitialChapter6Progress();
  const rawCh6 =
    parsed.chapter6Progress && typeof parsed.chapter6Progress === 'object'
      ? parsed.chapter6Progress
      : undefined;
  const chapter6Progress = {
    ...defCh6,
    ...rawCh6,
    completedObjectives: Array.isArray(rawCh6?.completedObjectives)
      ? rawCh6.completedObjectives
      : defCh6.completedObjectives,
    sideObjectives: Array.isArray(rawCh6?.sideObjectives)
      ? rawCh6.sideObjectives
      : defCh6.sideObjectives,
  };

  return {
    version: 7,
    chapter,
    characterId: parsed.characterId,
    stats,
    inventory,
    playerPosition,
    playerYaw: finiteOr(parsed.playerYaw, 0),
    interactedIds: Array.isArray(parsed.interactedIds)
      ? parsed.interactedIds
      : [],
    encounterPhase: parsed.encounterPhase ?? 'dormant',
    chapter1Progress,
    chapter2Progress,
    chapter3Progress,
    chapter4Progress,
    chapter5Progress,
    chapter6Progress,
    continuity: {
      ...defaultContinuity,
      ...rawCont,
      rescuedCharacters: Array.isArray(rawCont.rescuedCharacters)
        ? rawCont.rescuedCharacters
        : defaultContinuity.rescuedCharacters,
      completedSideMissions: Array.isArray(rawCont.completedSideMissions)
        ? rawCont.completedSideMissions
        : defaultContinuity.completedSideMissions,
      decisions: Array.isArray(rawCont.decisions)
        ? rawCont.decisions
        : defaultContinuity.decisions,
      attributeBonuses: {
        ...defaultContinuity.attributeBonuses,
        ...(rawCont.attributeBonuses && typeof rawCont.attributeBonuses === 'object'
          ? rawCont.attributeBonuses
          : {}),
      },
      unlockedChapters: Array.from(unlockedSet).sort((a, b) => a - b) as ChapterId[],
      unlockedEndings,
    },
    locationName:
      parsed.locationName ??
      (chapter === 6
        ? CHAPTER6_LOCATION_NAME
        : chapter === 5
        ? CHAPTER5_LOCATION_NAME
        : chapter === 4
        ? CHAPTER4_LOCATION_NAME
        : chapter === 3
        ? CHAPTER3_LOCATION_NAME
        : chapter === 2
        ? CHAPTER2_LOCATION_NAME
        : 'Clareira do Seringal Velho'),
    savedAt: parsed.savedAt ?? new Date().toISOString(),
  };
}

export function loadSavedGame(): SaveGameData | null {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveGameData>;
    return migrateSaveData(parsed);
  } catch {
    return null;
  }
}

export function saveGameProgress(data: SaveGameData): boolean {
  try {
    const payload: SaveGameData = { ...data, version: 7 };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function backupCurrentSave(): boolean {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return false;
    window.localStorage.setItem(SAVE_BACKUP_KEY, raw);
    return true;
  } catch {
    return false;
  }
}

export function loadBackupSave(): SaveGameData | null {
  try {
    const raw = window.localStorage.getItem(SAVE_BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveGameData>;
    return migrateSaveData(parsed);
  } catch {
    return null;
  }
}

export function restoreBackupSave(): SaveGameData | null {
  const backup = loadBackupSave();
  if (!backup) return null;
  saveGameProgress(backup);
  return backup;
}

export function clearSavedGame(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
