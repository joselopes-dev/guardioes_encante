import { hasLineOfSight, NoiseEvent, ObstacleCircle } from './mapinguariAI';
import { CapatazState, CobraGrandeState } from '../types/game';

export interface CapatazInput {
  delta: number;
  elapsed: number;
  playerX: number;
  playerZ: number;
  playerMoving: boolean;
  playerSprinting: boolean;
  playerCrouching: boolean;
  lanternOn: boolean;
  smokeActive: boolean;
  inCanoe: boolean;
  obstacles: ObstacleCircle[];
  recentNoise: NoiseEvent | null;
}

export interface CapatazStepResult {
  moved: boolean;
  speed: number;
  spottedPlayer: boolean;
  attackLanded: boolean;
  distanceToPlayer: number;
}

export class CapatazAIController {
  public id: string;
  public x: number;
  public z: number;
  public yaw = 0;
  public state: CapatazState = 'patrulhando';
  public stateTimer = 0;
  public stunTimer = 0;
  public alertLevel = 0; // 0..100
  public attackCooldown = 0;
  private waypoints: [number, number][];
  private wpIdx = 0;
  private investigateX: number;
  private investigateZ: number;
  private lastNoiseTime = 0;
  private bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  private requireEastBank: boolean;

  constructor(
    id: string,
    waypoints: [number, number][],
    options?: {
      bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
      requireEastBank?: boolean;
    }
  ) {
    this.id = id;
    this.waypoints = waypoints;
    this.bounds = options?.bounds ?? { minX: 13.8, maxX: 28.5, minZ: -6.5, maxZ: 18.5 };
    this.requireEastBank = options?.requireEastBank ?? true;
    this.x = waypoints[0][0];
    this.z = waypoints[0][1];
    this.investigateX = this.x;
    this.investigateZ = this.z;
  }

  public stun(durationSec: number): void {
    this.state = 'atordoado';
    this.stunTimer = Math.max(this.stunTimer, durationSec);
    this.stateTimer = 0;
    this.alertLevel = 0;
  }

  private moveToward(
    tx: number,
    tz: number,
    speed: number,
    delta: number,
    obstacles: ObstacleCircle[]
  ): boolean {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.25) return false;

    let dirX = dx / dist;
    let dirZ = dz / dist;

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const ox = this.x - obs.x;
      const oz = this.z - obs.z;
      const od = Math.hypot(ox, oz);
      const minR = obs.r + 0.9;
      if (od < minR && od > 0.001) {
        const push = (minR - od) / minR;
        dirX += (ox / od) * push * 1.5;
        dirZ += (oz / od) * push * 1.5;
      }
    }

    const len = Math.hypot(dirX, dirZ) || 1;
    dirX /= len;
    dirZ /= len;

    this.x = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, this.x + dirX * speed * delta));
    this.z = Math.max(this.bounds.minZ, Math.min(this.bounds.maxZ, this.z + dirZ * speed * delta));

    const targetYaw = Math.atan2(dirX, dirZ);
    let diff = targetYaw - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.yaw += diff * (1 - Math.exp(-7 * delta));
    return true;
  }

  public update(input: CapatazInput): CapatazStepResult {
    const {
      delta,
      elapsed,
      playerX,
      playerZ,
      playerMoving,
      playerSprinting,
      playerCrouching,
      lanternOn,
      smokeActive,
      inCanoe,
      obstacles,
      recentNoise,
    } = input;

    this.stateTimer += delta;
    this.attackCooldown = Math.max(0, this.attackCooldown - delta);

    const dx = playerX - this.x;
    const dz = playerZ - this.z;
    const distance = Math.hypot(dx, dz);

    if (
      recentNoise &&
      recentNoise.timestamp > this.lastNoiseTime &&
      Math.hypot(recentNoise.x - this.x, recentNoise.z - this.z) <= recentNoise.radius &&
      this.state !== 'atordoado'
    ) {
      this.lastNoiseTime = recentNoise.timestamp;
      this.investigateX = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, recentNoise.x));
      this.investigateZ = Math.max(this.bounds.minZ, Math.min(this.bounds.maxZ, recentNoise.z));
      if (this.state === 'patrulhando') {
        this.state = 'alerta';
        this.stateTimer = 0;
        this.alertLevel = Math.max(this.alertLevel, 45);
      }
    }

    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    const dot = distance > 0.001 ? (fx * dx + fz * dz) / distance : 1;
    const inFov = dot > 0.42 || distance < 3.0;

    const stealthFactor = playerCrouching ? 0.52 : 1.0;
    const sightRange = (smokeActive ? 2.2 : lanternOn ? 12.8 : 8.2) * stealthFactor;
    const playerInValidZone = !this.requireEastBank || playerX >= 11.8;
    const canSee =
      !inCanoe &&
      !smokeActive &&
      playerInValidZone &&
      distance <= sightRange &&
      inFov &&
      hasLineOfSight(this.x, this.z, playerX, playerZ, obstacles);

    const noiseDist = playerSprinting ? 10.5 : playerMoving && !playerCrouching ? 4.4 : 0;
    const hears = !inCanoe && (!this.requireEastBank || playerX >= 12.0) && distance <= noiseDist;

    let moved = false;
    let speed = 0;
    let spottedPlayer = false;
    let attackLanded = false;

    switch (this.state) {
      case 'atordoado': {
        this.stunTimer -= delta;
        if (this.stunTimer <= 0) {
          this.state = 'patrulhando';
          this.stateTimer = 0;
        }
        break;
      }
      case 'patrulhando': {
        const [wx, wz] = this.waypoints[this.wpIdx];
        speed = 1.95;
        moved = this.moveToward(wx, wz, speed, delta, obstacles);
        if (Math.hypot(wx - this.x, wz - this.z) < 0.7) {
          this.wpIdx = (this.wpIdx + 1) % this.waypoints.length;
        }
        if (canSee) {
          this.state = 'alerta';
          this.stateTimer = 0;
          this.investigateX = playerX;
          this.investigateZ = playerZ;
          this.alertLevel = 55;
          spottedPlayer = true;
        } else if (hears) {
          this.state = 'alerta';
          this.stateTimer = 0;
          this.investigateX = playerX;
          this.investigateZ = playerZ;
          this.alertLevel = 35;
        }
        break;
      }
      case 'alerta': {
        speed = 2.4;
        moved = this.moveToward(this.investigateX, this.investigateZ, speed, delta, obstacles);
        if (canSee) {
          this.investigateX = playerX;
          this.investigateZ = playerZ;
          this.alertLevel = Math.min(100, this.alertLevel + 65 * delta);
          if (this.alertLevel >= 100 || distance < 4.5) {
            this.state = 'perseguindo';
            this.stateTimer = 0;
            spottedPlayer = true;
          }
        } else {
          this.yaw += Math.sin(elapsed * 2.5) * 0.6 * delta;
          this.alertLevel = Math.max(0, this.alertLevel - 18 * delta);
          if (this.stateTimer > 5.5 || this.alertLevel <= 5) {
            this.state = 'patrulhando';
            this.stateTimer = 0;
          }
        }
        break;
      }
      case 'perseguindo': {
        if (inCanoe || (this.requireEastBank && playerX < 12.2) || smokeActive) {
          this.state = 'alerta';
          this.stateTimer = 0;
          this.alertLevel = 45;
          break;
        }
        speed = 3.85;
        moved = this.moveToward(playerX, playerZ, speed, delta, obstacles);
        if (distance <= 2.0 && this.attackCooldown <= 0) {
          attackLanded = true;
          this.attackCooldown = 1.9;
        }
        if (!canSee && distance > 13.5 && this.stateTimer > 4.5) {
          this.state = 'alerta';
          this.stateTimer = 0;
          this.alertLevel = 40;
        }
        break;
      }
    }

    return {
      moved,
      speed,
      spottedPlayer,
      attackLanded,
      distanceToPlayer: distance,
    };
  }
}

export interface CobraGrandeInput {
  delta: number;
  elapsed: number;
  playerX: number;
  playerZ: number;
  inCanoe: boolean;
  playerSpeed: number;
  lanternOn: boolean;
  pacified: boolean;
  forcedAwaken: boolean;
}

export interface CobraGrandeStepResult {
  emerged: boolean;
  attacked: boolean;
  calmPulse: boolean;
  distanceToPlayer: number;
  surfaceVisibility: number; // 0 = deep submerged, 1 = arched above water
}

const RIVER_WAYPOINTS: [number, number][] = [
  [3.5, -14.0],
  [7.8, -16.2],
  [4.0, -4.5],
  [2.5, 6.5],
  [6.0, 15.5],
  [1.0, 11.0],
];

export class CobraGrandeAIController {
  public x = 5.0;
  public z = -12.0;
  public yaw = 0;
  public state: CobraGrandeState = 'patrulha_submersa';
  public stateTimer = 0;
  public agitation = 15; // 0..100
  public attackCooldown = 0;
  private wpIndex = 0;

  public reset(): void {
    this.x = 5.0;
    this.z = -12.0;
    this.yaw = 0;
    this.state = 'patrulha_submersa';
    this.stateTimer = 0;
    this.agitation = 15;
    this.attackCooldown = 0;
    this.wpIndex = 0;
  }

  public registerProvocation(amount: number): void {
    if (this.state === 'apaziguada') return;
    this.agitation = Math.min(100, this.agitation + amount);
    if (this.agitation >= 65 && this.state !== 'atacando') {
      this.state = 'agitada';
      this.stateTimer = 0;
    }
  }

  public registerCalming(amount: number, fullPacify = false): void {
    this.agitation = Math.max(0, this.agitation - amount);
    if (fullPacify) {
      this.state = 'apaziguada';
      this.stateTimer = 0;
      this.agitation = 0;
    } else if (this.state === 'agitada' && this.agitation < 35) {
      this.state = 'observando';
      this.stateTimer = 0;
    }
  }

  private glideToward(tx: number, tz: number, speed: number, delta: number): void {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.3) return;
    const dirX = dx / dist;
    const dirZ = dz / dist;

    // Keep Cobra Grande inside river & igarapé bounds (-3.5..12.2, z -20..20)
    const nx = Math.max(-3.2, Math.min(11.8, this.x + dirX * speed * delta));
    const nz = Math.max(-20.0, Math.min(20.0, this.z + dirZ * speed * delta));
    this.x = nx;
    this.z = nz;

    const targetYaw = Math.atan2(dirX, dirZ);
    let diff = targetYaw - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.yaw += diff * (1 - Math.exp(-3.6 * delta));
  }

  public update(input: CobraGrandeInput): CobraGrandeStepResult {
    const {
      delta,
      elapsed,
      playerX,
      playerZ,
      inCanoe,
      playerSpeed,
      lanternOn,
      pacified,
      forcedAwaken,
    } = input;

    this.stateTimer += delta;
    this.attackCooldown = Math.max(0, this.attackCooldown - delta);

    const distance = Math.hypot(playerX - this.x, playerZ - this.z);
    const playerInRiver = inCanoe || (playerX > -4.2 && playerX < 13.0);

    if (pacified && this.state !== 'apaziguada') {
      this.state = 'apaziguada';
      this.stateTimer = 0;
      this.agitation = 0;
    }

    // Dynamic reaction to player's behavior on the water
    if (this.state !== 'apaziguada') {
      if (playerInRiver) {
        const fastPaddle = playerSpeed > 4.2 ? 7.5 : playerSpeed > 1.2 ? 1.8 : -2.5;
        const lanternDelta = lanternOn && distance < 14 ? 2.2 : -1.2;
        this.agitation = Math.max(
          5,
          Math.min(100, this.agitation + (fastPaddle + lanternDelta) * delta)
        );
      } else {
        this.agitation = Math.max(10, this.agitation - 3.0 * delta);
      }
    }

    let emerged = false;
    let attacked = false;
    let calmPulse = false;
    let surfaceVisibility = 0.25;

    switch (this.state) {
      case 'dormente':
      case 'patrulha_submersa': {
        const [wx, wz] = RIVER_WAYPOINTS[this.wpIndex];
        this.glideToward(wx, wz, 2.7, delta);
        if (Math.hypot(wx - this.x, wz - this.z) < 1.5) {
          this.wpIndex = (this.wpIndex + 1) % RIVER_WAYPOINTS.length;
        }
        surfaceVisibility = 0.28 + Math.sin(elapsed * 1.4) * 0.08;

        if (forcedAwaken || (playerInRiver && distance < 14.5)) {
          this.state = 'emergindo';
          this.stateTimer = 0;
          emerged = true;
        }
        break;
      }

      case 'emergindo': {
        // Circle slowly near player and rise gracefully above the surface
        const orbitAngle = elapsed * 0.55;
        const targetX = Math.max(-2.5, Math.min(10.5, playerX + Math.cos(orbitAngle) * 6.5));
        const targetZ = Math.max(-18.5, Math.min(18.5, playerZ + Math.sin(orbitAngle) * 6.5));
        this.glideToward(targetX, targetZ, 3.3, delta);
        surfaceVisibility = Math.min(0.95, 0.35 + this.stateTimer * 0.35);

        if (this.stateTimer > 2.2) {
          this.state = this.agitation >= 62 ? 'agitada' : 'observando';
          this.stateTimer = 0;
        }
        break;
      }

      case 'observando': {
        // Watch player silently along the water; if player remains calm, stays observational
        const orbitAngle = elapsed * 0.42;
        const targetX = Math.max(-2.5, Math.min(10.5, playerX + Math.cos(orbitAngle) * 7.2));
        const targetZ = Math.max(-18.5, Math.min(18.5, playerZ + Math.sin(orbitAngle) * 7.2));
        this.glideToward(targetX, targetZ, 2.5, delta);
        surfaceVisibility = 0.85;

        if (this.agitation >= 68) {
          this.state = 'agitada';
          this.stateTimer = 0;
        } else if (!playerInRiver && distance > 18 && this.stateTimer > 7) {
          this.state = 'patrulha_submersa';
          this.stateTimer = 0;
        }
        break;
      }

      case 'agitada': {
        this.glideToward(
          Math.max(-2.5, Math.min(10.8, playerX)),
          Math.max(-18.5, Math.min(18.5, playerZ)),
          4.4,
          delta
        );
        surfaceVisibility = 1.0;

        if (distance < 5.6 && playerInRiver && this.attackCooldown <= 0) {
          this.state = 'atacando';
          this.stateTimer = 0;
        } else if (this.agitation < 36) {
          this.state = 'observando';
          this.stateTimer = 0;
          calmPulse = true;
        }
        break;
      }

      case 'atacando': {
        this.glideToward(
          Math.max(-2.5, Math.min(10.8, playerX)),
          Math.max(-18.5, Math.min(18.5, playerZ)),
          5.3,
          delta
        );
        surfaceVisibility = 1.0;

        if (this.stateTimer >= 0.65 && this.attackCooldown <= 0) {
          if (distance < 5.2 && playerInRiver) {
            attacked = true;
          }
          this.attackCooldown = 3.2;
        }
        if (this.stateTimer >= 1.5) {
          this.state = this.agitation >= 50 ? 'agitada' : 'observando';
          this.stateTimer = 0;
        }
        break;
      }

      case 'apaziguada': {
        // Gentle slow figure-eight deep in the basin, tranquil water
        const tx = 3.5 + Math.sin(elapsed * 0.25) * 4.2;
        const tz = 4.0 + Math.cos(elapsed * 0.18) * 9.0;
        this.glideToward(tx, tz, 1.8, delta);
        surfaceVisibility = 0.52;
        break;
      }
    }

    return {
      emerged,
      attacked,
      calmPulse,
      distanceToPlayer: distance,
      surfaceVisibility,
    };
  }
}
