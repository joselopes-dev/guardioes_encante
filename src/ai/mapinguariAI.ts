import { MapinguariState } from '../types/game';

export interface ObstacleCircle {
  x: number;
  z: number;
  r: number;
}

export interface NoiseEvent {
  x: number;
  z: number;
  radius: number;
  timestamp: number;
}

export interface MapinguariPerceptionInput {
  delta: number;
  elapsed: number;
  playerX: number;
  playerZ: number;
  playerMoving: boolean;
  playerSprinting: boolean;
  playerCrouching?: boolean;
  lanternOn: boolean;
  smokeActive: boolean;
  barrierActive: boolean;
  barrierCenterX: number;
  barrierCenterZ: number;
  barrierRadius: number;
  obstacles: ObstacleCircle[];
  recentNoise: NoiseEvent | null;
  encounterAwakened: boolean;
}

export interface MapinguariStepResult {
  moved: boolean;
  speed: number;
  attackLanded: boolean;
  roared: boolean;
  stateChanged: boolean;
  newState: MapinguariState;
  distanceToPlayer: number;
  losClear: boolean;
}

const PATROL_WAYPOINTS: [number, number][] = [
  [-6.5, -17.0],
  [8.5, -15.5],
  [12.0, -5.0],
  [2.5, -10.5],
  [-12.5, -8.5],
];

/**
 * Exact 2D segment vs circle intersection to check whether tree trunks or
 * the Tapiri shelter block the Mapinguari's line of sight.
 */
export function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  obstacles: ObstacleCircle[]
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 0.0001) return true;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const t = Math.max(
      0,
      Math.min(1, ((obs.x - ax) * dx + (obs.z - az) * dz) / lenSq)
    );
    const closestX = ax + t * dx;
    const closestZ = az + t * dz;
    const distSq = (obs.x - closestX) ** 2 + (obs.z - closestZ) ** 2;
    if (distSq < obs.r * obs.r * 0.88) {
      return false;
    }
  }
  return true;
}

export class MapinguariAIController {
  public x = 0;
  public z = -22.8;
  public yaw = 0;
  public state: MapinguariState = 'dormindo';
  public stateTimer = 0;
  public suspicion = 0; // 0..100
  public attackCooldown = 0;
  public stunTimer = 0;
  public waypointIndex = 0;
  public investigateX = 0;
  public investigateZ = -14;
  private lastProcessedNoiseTime = 0;

  public reset(startDormant = true): void {
    this.x = 0;
    this.z = -22.8;
    this.yaw = 0;
    this.state = startDormant ? 'dormindo' : 'patrulhando';
    this.stateTimer = 0;
    this.suspicion = 0;
    this.attackCooldown = 0;
    this.stunTimer = 0;
    this.waypointIndex = 0;
    this.lastProcessedNoiseTime = 0;
  }

  public stun(durationSec: number): void {
    this.state = 'atordoada';
    this.stunTimer = Math.max(this.stunTimer, durationSec);
    this.stateTimer = 0;
  }

  public alertToNoise(nx: number, nz: number, time: number): void {
    if (this.state === 'atordoada' || this.state === 'atacando') return;
    this.lastProcessedNoiseTime = time;
    this.investigateX = nx;
    this.investigateZ = nz;
    if (this.state !== 'perseguindo') {
      this.state = 'investigando_ruidos';
      this.stateTimer = 0;
    }
  }

  public forceChase(): void {
    if (this.state === 'atordoada') return;
    this.suspicion = 100;
    this.state = 'perseguindo';
    this.stateTimer = 0;
  }

  private steerToward(
    targetX: number,
    targetZ: number,
    speed: number,
    delta: number,
    obstacles: ObstacleCircle[]
  ): boolean {
    const dx = targetX - this.x;
    const dz = targetZ - this.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.2) return false;

    let dirX = dx / dist;
    let dirZ = dz / dist;

    // Obstacle avoidance steering so the beast walks smoothly around trees
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const ox = this.x - obs.x;
      const oz = this.z - obs.z;
      const oDist = Math.hypot(ox, oz);
      const avoidRadius = obs.r + 1.45;
      if (oDist < avoidRadius && oDist > 0.001) {
        const push = (avoidRadius - oDist) / avoidRadius;
        dirX += (ox / oDist) * push * 1.9;
        dirZ += (oz / oDist) * push * 1.9;
      }
    }

    const dirLen = Math.hypot(dirX, dirZ) || 1;
    dirX /= dirLen;
    dirZ /= dirLen;

    let nextX = this.x + dirX * speed * delta;
    let nextZ = this.z + dirZ * speed * delta;

    // Keep within outer forest perimeter
    nextX = Math.min(16.0, nextX);
    const r = Math.hypot(nextX, nextZ);
    if (r > 23.5) {
      nextX *= 23.5 / r;
      nextZ *= 23.5 / r;
    }

    // Hard collision resolve with obstacles
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const cx = nextX - obs.x;
      const cz = nextZ - obs.z;
      const cd = Math.hypot(cx, cz);
      const minD = obs.r + 0.85;
      if (cd < minD && cd > 0.001) {
        nextX = obs.x + (cx / cd) * minD;
        nextZ = obs.z + (cz / cd) * minD;
      }
    }

    this.x = nextX;
    this.z = nextZ;

    const targetYaw = Math.atan2(dirX, dirZ);
    let diff = targetYaw - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.yaw += diff * (1 - Math.exp(-6.5 * delta));
    return true;
  }

  public update(input: MapinguariPerceptionInput): MapinguariStepResult {
    const {
      delta,
      elapsed,
      playerX,
      playerZ,
      playerMoving,
      playerSprinting,
      playerCrouching = false,
      lanternOn,
      smokeActive,
      barrierActive,
      barrierCenterX,
      barrierCenterZ,
      barrierRadius,
      obstacles,
      recentNoise,
      encounterAwakened,
    } = input;

    const prevState = this.state;
    this.stateTimer += delta;
    this.attackCooldown = Math.max(0, this.attackCooldown - delta);

    const dx = playerX - this.x;
    const dz = playerZ - this.z;
    const distance = Math.hypot(dx, dz);

    // Process explicit noise events (arrow clangs, footsteps, snapping branches)
    if (
      recentNoise &&
      recentNoise.timestamp > this.lastProcessedNoiseTime &&
      Math.hypot(recentNoise.x - this.x, recentNoise.z - this.z) <=
        recentNoise.radius
    ) {
      this.alertToNoise(recentNoise.x, recentNoise.z, recentNoise.timestamp);
    }

    // Field of View check (130 degree forward cone)
    const forwardX = Math.sin(this.yaw);
    const forwardZ = Math.cos(this.yaw);
    const toPlayerX = distance > 0.001 ? dx / distance : 0;
    const toPlayerZ = distance > 0.001 ? dz / distance : 1;
    const dot = forwardX * toPlayerX + forwardZ * toPlayerZ;
    const inFov = dot > 0.38 || distance < 4.2;

    // Visual range depends on lantern lighting, stealth crouch posture, and Iara's protective smoke
    const stealthMult = playerCrouching ? 0.58 : 1.0;
    const visualRange = (smokeActive ? 3.2 : lanternOn ? 18.5 : 11.2) * stealthMult;
    const losClear =
      distance <= visualRange &&
      hasLineOfSight(this.x, this.z, playerX, playerZ, obstacles);
    const canSeePlayer = inFov && losClear && !smokeActive;

    // Noise & scent detection
    const playerNoiseRadius = playerSprinting
      ? 14.5
      : playerMoving
      ? playerCrouching
        ? 2.2
        : 5.2
      : 0;
    const hearsPlayer = distance <= playerNoiseRadius;
    const scentRange = smokeActive ? 0 : 7.8;
    const smellsPlayer = distance <= scentRange;

    // Mystic Barrier Collision Check (Iara's Ritual)
    if (barrierActive && this.state !== 'atordoada' && this.state !== 'recuando') {
      const bDist = Math.hypot(this.x - barrierCenterX, this.z - barrierCenterZ);
      if (bDist < barrierRadius + 1.2) {
        // Push back & stun the Mapinguari
        const pushX = (this.x - barrierCenterX) / Math.max(0.01, bDist);
        const pushZ = (this.z - barrierCenterZ) / Math.max(0.01, bDist);
        this.x = barrierCenterX + pushX * (barrierRadius + 1.8);
        this.z = barrierCenterZ + pushZ * (barrierRadius + 1.8);
        this.stun(3.2);
      }
    }

    let moved = false;
    let speed = 0;
    let attackLanded = false;
    let roared = false;

    // State Machine Transitions & Execution
    switch (this.state) {
      case 'dormindo': {
        if (encounterAwakened || hearsPlayer || distance < 10.5) {
          this.state = 'farejando';
          this.stateTimer = 0;
        }
        break;
      }

      case 'patrulhando': {
        const [wx, wz] = PATROL_WAYPOINTS[this.waypointIndex];
        speed = 2.3;
        moved = this.steerToward(wx, wz, speed, delta, obstacles);
        if (Math.hypot(wx - this.x, wz - this.z) < 1.3) {
          this.waypointIndex = (this.waypointIndex + 1) % PATROL_WAYPOINTS.length;
          if (this.waypointIndex % 2 === 0) {
            this.state = 'farejando';
            this.stateTimer = 0;
          }
        }
        if (canSeePlayer || smellsPlayer) {
          this.state = 'detectando';
          this.stateTimer = 0;
          this.suspicion = Math.max(this.suspicion, 35);
        } else if (hearsPlayer) {
          this.investigateX = playerX;
          this.investigateZ = playerZ;
          this.state = 'investigando_ruidos';
          this.stateTimer = 0;
        }
        break;
      }

      case 'investigando_ruidos': {
        speed = 3.2;
        moved = this.steerToward(
          this.investigateX,
          this.investigateZ,
          speed,
          delta,
          obstacles
        );
        if (canSeePlayer) {
          this.state = 'detectando';
          this.stateTimer = 0;
        } else if (
          Math.hypot(this.investigateX - this.x, this.investigateZ - this.z) < 1.5 ||
          this.stateTimer > 6.5
        ) {
          this.state = 'farejando';
          this.stateTimer = 0;
        }
        break;
      }

      case 'farejando': {
        // Slowly sweep head/yaw left & right while sniffing the air
        this.yaw += Math.sin(elapsed * 2.2) * 0.9 * delta;
        if (canSeePlayer) {
          this.state = 'detectando';
          this.stateTimer = 0;
        } else if (hearsPlayer || smellsPlayer) {
          this.suspicion = Math.min(100, this.suspicion + 45 * delta);
          if (this.suspicion >= 65) {
            this.state = 'detectando';
            this.stateTimer = 0;
          }
        } else if (this.stateTimer > 3.6) {
          this.state = 'retornando_patrulha';
          this.stateTimer = 0;
        }
        break;
      }

      case 'detectando': {
        // Turn toward player while suspicion rises
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * (1 - Math.exp(-5 * delta));

        if (canSeePlayer || smellsPlayer || hearsPlayer) {
          this.suspicion = Math.min(100, this.suspicion + 72 * delta);
          if (this.suspicion >= 100 || distance < 7.5) {
            this.state = 'perseguindo';
            this.stateTimer = 0;
            roared = true;
          }
        } else {
          this.suspicion = Math.max(0, this.suspicion - 35 * delta);
          if (this.suspicion <= 10 || this.stateTimer > 3.2) {
            this.state = 'farejando';
            this.stateTimer = 0;
          }
        }
        break;
      }

      case 'perseguindo': {
        // Mapinguari chases faster than walking, slower than full Tainá sprint
        speed = 5.05;
        moved = this.steerToward(playerX, playerZ, speed, delta, obstacles);

        if (distance <= 2.35 && this.attackCooldown <= 0 && !smokeActive) {
          this.state = 'atacando';
          this.stateTimer = 0;
          roared = true;
        } else if (smokeActive) {
          this.suspicion = Math.max(0, this.suspicion - 42 * delta);
          if (this.suspicion <= 20) {
            this.state = 'farejando';
            this.stateTimer = 0;
          }
        } else if (!canSeePlayer && distance > 17.5 && this.stateTimer > 5.0) {
          // Player successfully broke LOS & escaped far enough
          this.state = 'farejando';
          this.stateTimer = 0;
          this.suspicion = 45;
        }
        break;
      }

      case 'atacando': {
        // Windup 0.45s, then deal strike once, then recover
        const targetYaw = Math.atan2(dx, dz);
        this.yaw = targetYaw;
        if (this.stateTimer >= 0.45 && this.attackCooldown <= 0) {
          if (distance <= 2.95) {
            attackLanded = true;
          }
          this.attackCooldown = 2.0;
        }
        if (this.stateTimer >= 0.95) {
          this.state = distance < 14 ? 'perseguindo' : 'farejando';
          this.stateTimer = 0;
        }
        break;
      }

      case 'atordoada': {
        this.stunTimer -= delta;
        if (this.stunTimer <= 0) {
          this.state = 'recuando';
          this.stateTimer = 0;
        }
        break;
      }

      case 'recuando': {
        // Retreat toward deep northern forest perimeter
        speed = 3.8;
        moved = this.steerToward(0, -21.5, speed, delta, obstacles);
        if (this.stateTimer > 4.2 || Math.hypot(this.x, this.z + 21.5) < 2.2) {
          this.suspicion = 25;
          this.state = 'retornando_patrulha';
          this.stateTimer = 0;
        }
        break;
      }

      case 'retornando_patrulha': {
        const [wx, wz] = PATROL_WAYPOINTS[this.waypointIndex];
        speed = 2.4;
        moved = this.steerToward(wx, wz, speed, delta, obstacles);
        if (canSeePlayer) {
          this.state = 'detectando';
          this.stateTimer = 0;
        } else if (hearsPlayer) {
          this.investigateX = playerX;
          this.investigateZ = playerZ;
          this.state = 'investigando_ruidos';
          this.stateTimer = 0;
        } else if (Math.hypot(wx - this.x, wz - this.z) < 2.0 || this.stateTimer > 5) {
          this.state = 'patrulhando';
          this.stateTimer = 0;
        }
        break;
      }
    }

    return {
      moved,
      speed,
      attackLanded,
      roared,
      stateChanged: prevState !== this.state,
      newState: this.state,
      distanceToPlayer: distance,
      losClear,
    };
  }
}
