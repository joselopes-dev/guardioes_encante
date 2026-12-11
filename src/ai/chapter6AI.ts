import { CapatazAIController } from '../ai/chapter2AI';
import { CapatazState } from '../types/game';

export interface DefenseGuardUnit {
  id: string;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  stunTimer: number;
  attackCooldown: number;
  defeated: boolean;
  speed: number;
}

export interface DefenseWaveStepResult {
  waveCompleted: boolean;
  allWavesCleared: boolean;
  damageToPlayer: number;
  sanctuaryBreached: boolean;
}

export class DefenseWaveController {
  public active = false;
  public currentWave = 0; // 1..3
  public totalWaves = 3;
  public units: DefenseGuardUnit[] = [];
  public sanctuaryIntegrity = 100;

  public startWave(waveNumber: number): void {
    this.active = true;
    this.currentWave = waveNumber;
    const count = waveNumber === 1 ? 2 : waveNumber === 2 ? 2 : 3;
    const baseHp = 1;
    const spawnOffsets: [number, number][] = [
      [10.8, -1.4],
      [12.2, -0.3],
      [13.4, -1.1],
    ];

    this.units = Array.from({ length: count }).map((_, idx) => ({
      id: `wave_${waveNumber}_guard_${idx}`,
      x: spawnOffsets[idx][0],
      z: spawnOffsets[idx][1],
      yaw: -Math.PI * 0.5,
      hp: waveNumber === 3 && idx === 2 ? 2 : baseHp,
      maxHp: waveNumber === 3 && idx === 2 ? 2 : baseHp,
      stunTimer: 0,
      attackCooldown: 1.0 + idx * 0.4,
      defeated: false,
      speed: 2.35 + waveNumber * 0.22,
    }));
  }

  public stop(): void {
    this.active = false;
    this.units = [];
  }

  public damageUnit(index: number, amount: number): boolean {
    const unit = this.units[index];
    if (!unit || unit.defeated) return false;
    unit.hp -= amount;
    unit.stunTimer = 1.4;
    if (unit.hp <= 0) {
      unit.defeated = true;
      return true;
    }
    return false;
  }

  public repelNearPlayer(px: number, pz: number, radius: number): number {
    let hitCount = 0;
    this.units.forEach((u, idx) => {
      if (u.defeated) return;
      const d = Math.hypot(u.x - px, u.z - pz);
      if (d <= radius) {
        u.x += 2.2;
        this.damageUnit(idx, 1);
        hitCount += 1;
      }
    });
    return hitCount;
  }

  public getAliveCount(): number {
    return this.units.filter((u) => !u.defeated).length;
  }

  public repelWaveUnits(px: number, pz: number, radius = 9.5, maxFallbackHits = 2): { hits: number; remaining: number } {
    let hits = this.repelNearPlayer(px, pz, radius);
    if (hits === 0) {
      for (let i = 0; i < this.units.length && hits < maxFallbackHits; i++) {
        if (!this.units[i].defeated) {
          this.units[i].x += 1.8;
          this.damageUnit(i, 1);
          hits += 1;
        }
      }
    }
    return { hits, remaining: this.getAliveCount() };
  }

  public update(
    delta: number,
    playerX: number,
    playerZ: number,
    smokeActive: boolean
  ): DefenseWaveStepResult {
    if (!this.active) {
      return {
        waveCompleted: false,
        allWavesCleared: false,
        damageToPlayer: 0,
        sanctuaryBreached: false,
      };
    }

    let damageToPlayer = 0;
    let sanctuaryBreached = false;
    let aliveCount = 0;

    for (const u of this.units) {
      if (u.defeated) continue;
      aliveCount += 1;
      u.attackCooldown = Math.max(0, u.attackCooldown - delta);

      if (u.stunTimer > 0) {
        u.stunTimer -= delta;
        continue;
      }

      // Target player if close, otherwise push across the Sanctuary Bridge toward (2.2, -1.0)
      const distToPlayer = Math.hypot(playerX - u.x, playerZ - u.z);
      const tx = !smokeActive && distToPlayer < 6.5 ? playerX : 2.2;
      const tz = !smokeActive && distToPlayer < 6.5 ? playerZ : -1.0;

      const dx = tx - u.x;
      const dz = tz - u.z;
      const dist = Math.hypot(dx, dz) || 1;
      u.x += (dx / dist) * u.speed * delta;
      u.z += (dz / dist) * u.speed * delta;
      u.yaw = Math.atan2(dx, dz);

      if (!smokeActive && distToPlayer < 1.85 && u.attackCooldown <= 0) {
        damageToPlayer += 11;
        u.attackCooldown = 2.0;
      }

      // If a guard slips far across the bridge, lightly pressure integrity and push back
      if (u.x < 2.3) {
        sanctuaryBreached = true;
        this.sanctuaryIntegrity = Math.max(20, this.sanctuaryIntegrity - 6 * delta);
      }
    }

    if (aliveCount === 0) {
      const finishedAll = this.currentWave >= this.totalWaves;
      if (finishedAll) {
        this.active = false;
      }
      return {
        waveCompleted: true,
        allWavesCleared: finishedAll,
        damageToPlayer,
        sanctuaryBreached,
      };
    }

    return {
      waveCompleted: false,
      allWavesCleared: false,
      damageToPlayer,
      sanctuaryBreached,
    };
  }
}

export function createChapter6CampGuards(): CapatazAIController[] {
  return [
    new CapatazAIController(
      'c6_guard_camp_1',
      [
        [18.5, -13.0],
        [23.5, -13.0],
        [23.5, -17.5],
        [18.5, -17.5],
      ],
      {
        bounds: { minX: 15.0, maxX: 27.5, minZ: -21.0, maxZ: -7.5 },
        requireEastBank: false,
      }
    ),
    new CapatazAIController(
      'c6_guard_camp_2',
      [
        [14.5, 4.5],
        [15.5, 11.5],
        [11.5, 12.5],
        [12.5, 5.5],
      ],
      {
        bounds: { minX: 9.8, maxX: 20.0, minZ: 1.0, maxZ: 15.5 },
        requireEastBank: false,
      }
    ),
  ];
}

export type FirminoPosture = CapatazState | 'acuado';
