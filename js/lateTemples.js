/**
 * Jungle temple, desert pyramid, laser sword, and fire arrows.
 * Unlocks after the final boss. Mixed onto Game like the other method bags.
 * Art: Sunnyside tiles, forest canopy, tools, and human-matched outline strips
 * when the pack has no gorilla, mummy, or snake. Block drawing is only the load-failure fallback.
 */

import { sfx, assets } from './assets.js';
import {
    TILE, T_WALL, T_TREE, T_PATH, T_GRASS,
    T_JUNGLE_FLOOR, T_DESERT_SAND, T_PYRAMID_FLOOR
} from './world.js';

export const LASER_SWORD_DAMAGE = 14;
export const ICE_ARROW_DAMAGE = 8;
export const FIRE_ARROW_DAMAGE = 8;
export const GORILLA_HP = 30;
export const MUMMY_HP = 30;

export const lateTempleMethods = {
    lateTemplesUnlocked() {
        return !!(this.homesteadProgress && this.homesteadProgress.finalBossDefeated);
    },

    openLateTempleGates() {
        if (!this.map) return;
        if (this.map[71]) {
            this.map[71][182] = T_JUNGLE_FLOOR;
            this.map[71][183] = T_JUNGLE_FLOOR;
            this.map[71][184] = T_JUNGLE_FLOOR;
        }
        if (this.map[42]) {
            this.map[42][59] = T_PYRAMID_FLOOR;
            this.map[42][60] = T_PYRAMID_FLOOR;
            this.map[42][61] = T_PYRAMID_FLOOR;
        }
        const jungleGate = this.interactables?.find((o) => o.id === 'jungle_gate');
        if (jungleGate) jungleGate.label = 'Enter the Jungle Temple';
        const pyramidGate = this.interactables?.find((o) => o.id === 'pyramid_gate');
        if (pyramidGate) pyramidGate.label = 'Enter the Desert Pyramid';
    },

    ensureLateGameUnlocks() {
        if (!this.player) return;
        if (this.homesteadProgress?.finalBossDefeated) {
            this.player.hasLaserSword = true;
        }
        if (this.dungeonProgress?.jungleCelebrationDone) {
            this.player.hasFireArrows = true;
        }
        if (!this.player.arrowType) {
            this.player.arrowType = this.player.hasIceTripleBow ? 'ice' : 'normal';
        }
        if (this.player.hasFireArrows && this.player.arrowType === 'normal' && this.player.hasIceTripleBow) {
            this.player.arrowType = 'ice';
        }
        if (typeof this.syncPlayer2Equipment === 'function') this.syncPlayer2Equipment();
    },

    setupLateTemplesWorld() {
        this.ensureLateGameUnlocks();
        const unlocked = this.lateTemplesUnlocked();

        const fillRect = (x1, y1, x2, y2, tile) => {
            for (let y = y1; y <= y2; y++) {
                for (let x = x1; x <= x2; x++) {
                    if (this.map[y] && this.map[y][x] !== undefined) this.map[y][x] = tile;
                }
            }
        };
        const wallRect = (x1, y1, x2, y2, floorTile) => {
            for (let y = y1; y <= y2; y++) {
                for (let x = x1; x <= x2; x++) {
                    const edge = y === y1 || y === y2 || x === x1 || x === x2;
                    this.map[y][x] = edge ? T_WALL : floorTile;
                }
            }
        };

        // --- Jungle south of Mount Ignis (x 168..198, y 71..94) ---
        fillRect(166, 70, 200, 94, T_TREE);
        fillRect(182, 62, 184, 71, T_PATH);
        fillRect(180, 70, 186, 72, T_JUNGLE_FLOOR);

        wallRect(170, 86, 196, 94, T_JUNGLE_FLOOR); // boss arena (south)
        wallRect(170, 77, 196, 86, T_JUNGLE_FLOOR); // snake + puzzle hall
        wallRect(174, 71, 192, 77, T_JUNGLE_FLOOR); // entrance hall
        this.map[77][183] = T_JUNGLE_FLOOR;
        this.map[86][183] = this.dungeonProgress.jungleDoorOpened ? T_JUNGLE_FLOOR : T_WALL;

        const jungleOpen = unlocked;
        this.map[71][182] = jungleOpen ? T_JUNGLE_FLOOR : T_WALL;
        this.map[71][183] = jungleOpen ? T_JUNGLE_FLOOR : T_WALL;
        this.map[71][184] = jungleOpen ? T_JUNGLE_FLOOR : T_WALL;

        // --- Desert pyramid north of Oakvale (x 48..72, y 5..42) ---
        fillRect(42, 4, 72, 44, T_DESERT_SAND);
        fillRect(57, 42, 59, 48, T_PATH);
        fillRect(56, 40, 60, 42, T_DESERT_SAND);

        wallRect(50, 6, 70, 22, T_PYRAMID_FLOOR); // mummy chamber
        wallRect(50, 22, 70, 36, T_PYRAMID_FLOOR); // puzzle hall
        wallRect(54, 36, 66, 42, T_PYRAMID_FLOOR); // entrance
        this.map[36][60] = T_PYRAMID_FLOOR;
        this.map[22][60] = this.dungeonProgress.pyramidDoorOpened ? T_PYRAMID_FLOOR : T_WALL;

        const pyramidOpen = unlocked;
        this.map[42][59] = pyramidOpen ? T_PYRAMID_FLOOR : T_WALL;
        this.map[42][60] = pyramidOpen ? T_PYRAMID_FLOOR : T_WALL;
        this.map[42][61] = pyramidOpen ? T_PYRAMID_FLOOR : T_WALL;

        const jc = this.codes.jungleClues;
        const pc = this.codes.pyramidClues;

        this.interactables.push(
            {
                id: 'jungle_gate',
                x: 183 * TILE,
                y: 71 * TILE,
                type: 'door',
                label: jungleOpen ? 'Enter the Jungle Temple' : 'Sealed Jungle Gate (defeat the Final Boss first)',
                onInteract: () => this.tryEnterJungleTemple()
            },
            {
                id: 'pyramid_gate',
                x: 60 * TILE,
                y: 42 * TILE,
                type: 'door',
                label: pyramidOpen ? 'Enter the Desert Pyramid' : 'Sealed Pyramid Gate (defeat the Final Boss first)',
                onInteract: () => this.tryEnterPyramidTemple()
            },
            {
                id: 'jungle_pillar_1',
                x: 173 * TILE,
                y: 84 * TILE,
                type: 'altar',
                label: 'Jungle Vine Tablet I',
                onInteract: () => {
                    sfx.heal();
                    this.showToast(`🌴 Vine Tablet I: "Canopy Alpha = ${jc.jA}. Root Beta = ${jc.jB}. The 1st Digit is (Alpha + Beta) mod 10."`);
                }
            },
            {
                id: 'jungle_pillar_2',
                x: 193 * TILE,
                y: 84 * TILE,
                type: 'altar',
                label: 'Jungle Vine Tablet II',
                onInteract: () => {
                    sfx.heal();
                    this.showToast(`🌴 Vine Tablet II: "Leaf Gamma = ${jc.jC}. Bark Delta = ${jc.jD}. The 2nd Digit is Gamma minus Delta."`);
                }
            },
            {
                id: 'jungle_pillar_3',
                x: 173 * TILE,
                y: 79 * TILE,
                type: 'altar',
                label: 'Jungle Vine Tablet III',
                onInteract: () => {
                    sfx.heal();
                    this.showToast(`🌴 Vine Tablet III: "Double Root Beta (${jc.jB} × 2) mod 10 for the 3rd Digit."`);
                }
            },
            {
                id: 'jungle_pillar_4',
                x: 193 * TILE,
                y: 79 * TILE,
                type: 'altar',
                label: 'Jungle Vine Tablet IV',
                onInteract: () => {
                    sfx.heal();
                    this.showToast(`🌴 Vine Tablet IV: "Add the 1st Digit and 2nd Digit (mod 10) for the 4th Digit."`);
                }
            },
            {
                id: 'jungle_boss_door',
                x: 183 * TILE,
                y: 86 * TILE,
                type: 'door',
                opened: this.dungeonProgress.jungleDoorOpened,
                label: 'Jungle Gorilla Gate (4-Digit Trial)',
                onInteract: (obj) => {
                    if (!this.lateTemplesUnlocked()) {
                        this.showToast('🔒 The Jungle Temple stays sealed until the Final Boss is defeated.');
                        return;
                    }
                    if (obj.opened) return;
                    this.openPuzzleModal({
                        title: 'JUNGLE TEMPLE GATE',
                        desc: 'Solve the 4 Vine Tablets in the snake hall to deduce the 4-digit code:',
                        hint: 'Clue: Read all 4 Vine Tablets and compute each digit from their formulas!',
                        expectedCode: this.codes.jungleTempleCode,
                        onSuccess: () => {
                            obj.opened = true;
                            this.dungeonProgress.jungleDoorOpened = true;
                            this.map[86][182] = T_JUNGLE_FLOOR;
                            this.map[86][183] = T_JUNGLE_FLOOR;
                            this.map[86][184] = T_JUNGLE_FLOOR;
                            sfx.unlock();
                            this.showToast('🦍 Jungle Boss Gate unlocked! Watch the gorilla’s landing shadow!');
                            this.saveCurrentWorld();
                        }
                    });
                }
            },
            {
                id: 'pyramid_pillar_1',
                x: 53 * TILE,
                y: 33 * TILE,
                type: 'altar',
                label: 'Pyramid Sand Tablet I',
                onInteract: () => {
                    sfx.heal();
                    this.showToast(`🏜️ Sand Tablet I: "Dune X = ${pc.pX}. Double X (${pc.pX} × 2) mod 10 for the 1st Digit."`);
                }
            },
            {
                id: 'pyramid_pillar_2',
                x: 67 * TILE,
                y: 33 * TILE,
                type: 'altar',
                label: 'Pyramid Sand Tablet II',
                onInteract: () => {
                    sfx.heal();
                    this.showToast(`🏜️ Sand Tablet II: "Sun Y = ${pc.pY}. Add 2 to Y (${pc.pY} + 2) mod 10 for the 2nd Digit."`);
                }
            },
            {
                id: 'pyramid_pillar_3',
                x: 53 * TILE,
                y: 25 * TILE,
                type: 'altar',
                label: 'Pyramid Sand Tablet III',
                onInteract: () => {
                    sfx.heal();
                    this.showToast(`🏜️ Sand Tablet III: "Find the difference between Y (${pc.pY}) and X (${pc.pX}) for the 3rd Digit."`);
                }
            },
            {
                id: 'pyramid_pillar_4',
                x: 67 * TILE,
                y: 25 * TILE,
                type: 'altar',
                label: 'Pyramid Sand Tablet IV',
                onInteract: () => {
                    sfx.heal();
                    this.showToast(`🏜️ Sand Tablet IV: "Add the 1st Digit and 3rd Digit (mod 10) for the 4th Digit."`);
                }
            },
            {
                id: 'pyramid_boss_door',
                x: 60 * TILE,
                y: 22 * TILE,
                type: 'door',
                opened: this.dungeonProgress.pyramidDoorOpened,
                label: 'Pyramid Mummy Gate (4-Digit Trial)',
                onInteract: (obj) => {
                    if (!this.lateTemplesUnlocked()) {
                        this.showToast('🔒 The Desert Pyramid stays sealed until the Final Boss is defeated.');
                        return;
                    }
                    if (obj.opened) return;
                    this.openPuzzleModal({
                        title: 'DESERT PYRAMID GATE',
                        desc: 'Decipher the 4 Sand Tablets in this pyramid to unlock the Mummy Chamber:',
                        hint: 'Clue: Read all 4 Sand Tablets and calculate each digit!',
                        expectedCode: this.codes.pyramidTempleCode,
                        onSuccess: () => {
                            obj.opened = true;
                            this.dungeonProgress.pyramidDoorOpened = true;
                            this.map[22][59] = T_PYRAMID_FLOOR;
                            this.map[22][60] = T_PYRAMID_FLOOR;
                            this.map[22][61] = T_PYRAMID_FLOOR;
                            sfx.unlock();
                            this.showToast('🪦 Mummy Chamber unlocked! Only the Laser Sword [3] / [K] breaks the ancient shield!');
                            this.saveCurrentWorld();
                        }
                    });
                }
            }
        );

        this.flags.push(
            { id: 'flag_jungle', name: 'Jungle Temple Flag', x: 183, y: 74, conquered: false },
            { id: 'flag_pyramid', name: 'Desert Pyramid Flag', x: 60, y: 39, conquered: false }
        );
        for (const f of this.flags.slice(-2)) {
            this.interactables.push({
                id: f.id,
                x: f.x * TILE,
                y: f.y * TILE,
                type: 'flag',
                flagRef: f,
                label: `Conquer Flag: ${f.name}`,
                onInteract: () => {
                    if (!f.conquered) {
                        f.conquered = true;
                        this.player.coins += 10;
                        sfx.unlock();
                        this.addFloatingText(f.x * TILE, f.y * TILE - 20, '🚩 FLAG CONQUERED! +10🪙', '#facc15');
                        this.showToast(`🚩 Conquered "${f.name}"! Fast-travel unlocked via [M]!`);
                        this.saveCurrentWorld();
                        this.updateHUD();
                    } else {
                        this.toggleWorldMapModal();
                    }
                }
            });
        }

        const jungleSnakes = [
            [174, 80], [178, 82], [183, 81], [188, 83], [192, 80],
            [175, 84], [190, 84], [180, 79], [186, 79], [177, 78],
            [189, 78], [183, 83]
        ];
        jungleSnakes.forEach(([sx, sy]) => this.spawnEnemy('snake', sx * TILE, sy * TILE, false));

        this.gorillaBoss = {
            active: false,
            x: 183 * TILE,
            y: 89 * TILE,
            hp: GORILLA_HP,
            maxHp: GORILLA_HP,
            state: 'idle',
            timer: 1.4,
            invuln: 0,
            jumpZ: 0,
            shadowX: 183 * TILE,
            shadowY: 90 * TILE,
            landX: 183 * TILE,
            landY: 90 * TILE
        };
        this.mummyBoss = {
            active: false,
            x: 60 * TILE,
            y: 10 * TILE,
            hp: MUMMY_HP,
            maxHp: MUMMY_HP,
            state: 'idle',
            timer: 1.5,
            invuln: 0,
            shieldUp: true,
            staffAngle: 0
        };
        if (this.dungeonProgress.jungleBossDefeated) {
            this.gorillaBoss.active = false;
            this.gorillaBoss.hp = 0;
        }
        if (this.dungeonProgress.mummyBossDefeated) {
            this.mummyBoss.active = false;
            this.mummyBoss.hp = 0;
            this.mummyBoss.shieldUp = false;
        }
    },

    tryEnterJungleTemple() {
        if (!this.lateTemplesUnlocked()) {
            this.showToast('🔒 The Jungle Temple stays sealed until you defeat the Final Boss.');
            return;
        }
        this.map[71][182] = T_JUNGLE_FLOOR;
        this.map[71][183] = T_JUNGLE_FLOOR;
        this.map[71][184] = T_JUNGLE_FLOOR;
        this.player.x = 183 * TILE;
        this.player.y = 74 * TILE;
        if (this.isMultiplayer) {
            this.player2.x = 182 * TILE;
            this.player2.y = 74 * TILE;
        }
        this.showToast('🌴 Jungle Temple: snakes everywhere. Read the Vine Tablets, then face the gorilla!');
    },

    tryEnterPyramidTemple() {
        if (!this.lateTemplesUnlocked()) {
            this.showToast('🔒 The Desert Pyramid stays sealed until you defeat the Final Boss.');
            return;
        }
        this.map[42][59] = T_PYRAMID_FLOOR;
        this.map[42][60] = T_PYRAMID_FLOOR;
        this.map[42][61] = T_PYRAMID_FLOOR;
        this.player.x = 60 * TILE;
        this.player.y = 39 * TILE;
        if (this.isMultiplayer) {
            this.player2.x = 59 * TILE;
            this.player2.y = 39 * TILE;
        }
        this.showToast('🏜️ Desert Pyramid: solve the Sand Tablets. The mummy’s shield yields only to the Laser Sword!');
    },

    maybeStartLateBosses(tx, ty) {
        if (!this.lateTemplesUnlocked()) return;
        if (this.dungeonProgress.jungleDoorOpened && !this.dungeonProgress.jungleBossDefeated
            && tx >= 171 && tx <= 195 && ty >= 87 && ty <= 93 && this.gorillaBoss && !this.gorillaBoss.active) {
            this.gorillaBoss.active = true;
            this.gorillaBoss.hp = this.gorillaBoss.maxHp;
            this.gorillaBoss.state = 'idle';
            this.gorillaBoss.jumpZ = 0;
            this.player.hp = this.player.maxHp;
            this.player2.hp = this.player2.maxHp;
            sfx.bossDrop();
            document.getElementById('boss-hud')?.classList.remove('hidden');
            this.updateBossHUD('🦍 JUNGLE GORILLA (30 HEARTS)', this.gorillaBoss.hp, this.gorillaBoss.maxHp);
            this.showToast('🦍 The gorilla leaps high off-screen! Follow the shadow to see where it will land!');
            this.updateHUD();
        }
        if (this.dungeonProgress.pyramidDoorOpened && !this.dungeonProgress.mummyBossDefeated
            && tx >= 51 && tx <= 69 && ty >= 7 && ty <= 21 && this.mummyBoss && !this.mummyBoss.active) {
            this.mummyBoss.active = true;
            this.mummyBoss.hp = this.mummyBoss.maxHp;
            this.mummyBoss.shieldUp = true;
            this.mummyBoss.state = 'idle';
            this.player.hp = this.player.maxHp;
            this.player2.hp = this.player2.maxHp;
            sfx.bossDrop();
            document.getElementById('boss-hud')?.classList.remove('hidden');
            this.updateBossHUD('🪦 PYRAMID MUMMY (30 HEARTS)', this.mummyBoss.hp, this.mummyBoss.maxHp);
            this.showToast('🪦 The mummy raises an ancient shield! Break it with the Laser Sword [3] / [K]!');
            this.updateHUD();
        }
    },

    updateLateTemples(dt) {
        if (!this.gorillaBoss) return;
        const heroes = this.isMultiplayer ? [this.player, this.player2] : [this.player];
        for (const h of heroes) {
            this.maybeStartLateBosses(Math.floor(h.x / TILE), Math.floor(h.y / TILE));
        }
        this.maybeCelebrateJungle();

        if (this.gorillaBoss.active && !this.dungeonProgress.jungleBossDefeated) {
            this.updateGorillaBoss(dt, heroes);
        }
        if (this.mummyBoss.active && !this.dungeonProgress.mummyBossDefeated) {
            this.updateMummyBoss(dt, heroes);
        }
    },

    updateGorillaBoss(dt, heroes) {
        const b = this.gorillaBoss;
        if (b.invuln > 0) b.invuln -= dt;
        let target = heroes[0];
        let minD = Infinity;
        for (const h of heroes) {
            const d = Math.hypot(h.x - b.x, h.y - b.y);
            if (d < minD) {
                minD = d;
                target = h;
            }
        }

        b.timer -= dt;
        if (b.state === 'idle') {
            const ang = Math.atan2(target.y - b.y, target.x - b.x);
            b.x += Math.cos(ang) * 38 * dt;
            b.y += Math.sin(ang) * 38 * dt;
            b.x = Math.max(173 * TILE, Math.min(193 * TILE, b.x));
            b.y = Math.max(88 * TILE, Math.min(92 * TILE, b.y));
            if (minD < 40) this.damagePlayer(0.5, 'Jungle Gorilla', target);
            if (b.timer <= 0) {
                b.state = 'jump_windup';
                b.timer = 0.55;
                b.landX = Math.max(174 * TILE, Math.min(192 * TILE, target.x));
                b.landY = Math.max(88 * TILE, Math.min(92 * TILE, target.y));
                b.shadowX = b.landX;
                b.shadowY = b.landY;
            }
        } else if (b.state === 'jump_windup') {
            if (b.timer <= 0) {
                b.state = 'airborne';
                b.timer = 1.15;
                b.jumpZ = 0;
                sfx.splash();
            }
        } else if (b.state === 'airborne') {
            const t = 1 - Math.max(0, b.timer) / 1.15;
            b.jumpZ = Math.sin(Math.min(1, t) * Math.PI) * 420;
            b.shadowX = b.landX;
            b.shadowY = b.landY;
            if (b.timer <= 0) {
                b.state = 'landing';
                b.timer = 0.35;
                b.jumpZ = 0;
                b.x = b.landX;
                b.y = b.landY;
                sfx.hit();
                for (const h of heroes) {
                    if (Math.hypot(h.x - b.landX, h.y - b.landY) < 46) {
                        this.damagePlayer(1.0, 'Gorilla Landing', h);
                    }
                }
            }
        } else if (b.state === 'landing') {
            if (b.timer <= 0) {
                b.state = 'idle';
                b.timer = 1.2;
            }
        }

        document.getElementById('boss-hud')?.classList.remove('hidden');
        this.updateBossHUD('🦍 JUNGLE GORILLA', b.hp, b.maxHp);
    },

    updateMummyBoss(dt, heroes) {
        const b = this.mummyBoss;
        if (b.invuln > 0) b.invuln -= dt;
        let target = heroes[0];
        let minD = Infinity;
        for (const h of heroes) {
            const d = Math.hypot(h.x - b.x, h.y - b.y);
            if (d < minD) {
                minD = d;
                target = h;
            }
        }
        const ang = Math.atan2(target.y - b.y, target.x - b.x);
        if (b.state === 'idle' || b.state === 'staff_windup') {
            b.x += Math.cos(ang) * 34 * dt;
            b.y += Math.sin(ang) * 34 * dt;
            b.x = Math.max(53 * TILE, Math.min(67 * TILE, b.x));
            b.y = Math.max(8 * TILE, Math.min(19 * TILE, b.y));
        }
        b.timer -= dt;
        if (b.timer <= 0) {
            if (b.state === 'idle') {
                b.state = 'staff_windup';
                b.timer = 0.7;
                b.staffAngle = ang;
            } else if (b.state === 'staff_windup') {
                b.state = 'staff_swing';
                b.timer = 0.4;
                sfx.slash();
            } else if (b.state === 'staff_swing') {
                b.state = 'idle';
                b.timer = 1.25;
            }
        }
        if (b.state === 'staff_swing') {
            const reach = 78;
            const sx = b.x + Math.cos(b.staffAngle) * reach;
            const sy = b.y + Math.sin(b.staffAngle) * reach;
            for (const h of heroes) {
                if (this.pointToSegmentDist(h.x, h.y, b.x, b.y, sx, sy) < 24) {
                    this.damagePlayer(1.0, 'Mummy Pharaoh Staff', h);
                }
            }
        } else if (minD < 36 && b.state === 'idle') {
            this.damagePlayer(0.5, 'Pyramid Mummy', target);
        }

        document.getElementById('boss-hud')?.classList.remove('hidden');
        this.updateBossHUD(b.shieldUp ? '🪦 PYRAMID MUMMY (SHIELD)' : '🪦 PYRAMID MUMMY', b.hp, b.maxHp);
    },

    damageLateBosses(hx, hy, radius, dmg, isArrow, attacker, attackKind) {
        const g = this.gorillaBoss;
        if (g && g.active && !this.dungeonProgress.jungleBossDefeated && g.invuln <= 0 && g.state !== 'airborne') {
            if (Math.hypot(g.x - hx, g.y - hy) <= radius + 34) {
                const dealt = Math.max(1, Number(dmg) || 1);
                g.hp = Math.max(0, g.hp - dealt);
                g.invuln = 0.18;
                sfx.hit();
                this.addCameraPunch(attacker?.id || 'P1', 7);
                this.addFloatingText(g.x, g.y - 36, `-${dealt} (${g.hp}/30)`, '#facc15');
                this.updateBossHUD('🦍 JUNGLE GORILLA', g.hp, g.maxHp);
                if (g.hp <= 0) this.handleGorillaVictory();
                return true;
            }
        }

        const m = this.mummyBoss;
        if (m && m.active && !this.dungeonProgress.mummyBossDefeated && m.invuln <= 0) {
            if (Math.hypot(m.x - hx, m.y - hy) <= radius + 32) {
                const laserHit = attackKind === 'laser_sword' || attackKind === 'laser_beam';
                if (m.shieldUp && !laserHit) {
                    m.invuln = 0.12;
                    this.addFloatingText(m.x, m.y - 34, 'SHIELD! USE LASER SWORD!', '#fde68a');
                    this.showToast('🛡️ The ancient shield blocks that hit! Only the Laser Sword gets through.');
                    return !!isArrow;
                }
                if (m.shieldUp && laserHit) {
                    m.shieldUp = false;
                    m.invuln = 0.2;
                    sfx.unlock();
                    this.addFloatingText(m.x, m.y - 34, 'SHIELD BROKEN!', '#7ee7ff');
                    this.showToast('⚡ The Laser Sword shattered the ancient shield! The mummy can be hurt normally now.');
                    this.updateBossHUD('🪦 PYRAMID MUMMY', m.hp, m.maxHp);
                    return true;
                }
                const dealt = Math.max(1, Number(dmg) || 1);
                m.hp = Math.max(0, m.hp - dealt);
                m.invuln = 0.18;
                sfx.hit();
                this.addCameraPunch(attacker?.id || 'P1', 7);
                this.addFloatingText(m.x, m.y - 34, `-${dealt} (${m.hp}/30)`, '#fde68a');
                this.updateBossHUD('🪦 PYRAMID MUMMY', m.hp, m.maxHp);
                if (m.hp <= 0) this.handleMummyVictory();
                return true;
            }
        }
        return false;
    },

    handleGorillaVictory() {
        const b = this.gorillaBoss;
        b.active = false;
        b.jumpZ = 0;
        this.dungeonProgress.jungleBossDefeated = true;
        document.getElementById('boss-hud')?.classList.add('hidden');
        this.spawnKillPop(b.x, b.y);
        if (typeof this.maybeDropDiamondApple === 'function') this.maybeDropDiamondApple(b.x, b.y);
        const mult = this.isMultiplayer ? 2 : 1;
        this.player.maxHp += 1.0 * mult;
        this.player.hp = this.player.maxHp;
        this.syncPlayer2Equipment();
        this.player2.hp = this.player2.maxHp;
        this.dungeonProgress.jungleCelebrationPending = true;
        sfx.unlock();
        this.showToast(`🏆 GORILLA DEFEATED! +${1 * mult} Max Heart! Return to Oakvale — the town is planning a celebration and Fire Arrows!`);
        this.saveCurrentWorld();
        this.updateHUD();
        this.updateQuestTracker();
    },

    handleMummyVictory() {
        const b = this.mummyBoss;
        b.active = false;
        b.shieldUp = false;
        this.dungeonProgress.mummyBossDefeated = true;
        document.getElementById('boss-hud')?.classList.add('hidden');
        this.spawnKillPop(b.x, b.y);
        if (typeof this.maybeDropDiamondApple === 'function') this.maybeDropDiamondApple(b.x, b.y);
        const mult = this.isMultiplayer ? 2 : 1;
        this.player.coins += 120 * mult;
        this.syncPlayer2Equipment();
        sfx.unlock();
        this.showToast(`🏆 PYRAMID MUMMY DEFEATED! +${120 * mult} Coins!`);
        this.saveCurrentWorld();
        this.updateHUD();
        this.updateQuestTracker();
    },

    maybeCelebrateJungle() {
        if (!this.dungeonProgress?.jungleCelebrationPending || this.dungeonProgress.jungleCelebrationDone) return;
        const inTown = (h) => {
            const tx = Math.floor(h.x / TILE);
            const ty = Math.floor(h.y / TILE);
            return tx >= 52 && tx <= 81 && ty >= 47 && ty <= 82;
        };
        if (!inTown(this.player) && !(this.isMultiplayer && inTown(this.player2))) return;

        this.dungeonProgress.jungleCelebrationPending = false;
        this.dungeonProgress.jungleCelebrationDone = true;
        this.player.hasFireArrows = true;
        this.player.hasBow = true;
        if (!this.player.hasIceTripleBow) {
            this.player.hasIceTripleBow = true;
        }
        this.player.arrowType = 'fire';
        this.player.arrows += 80;
        this.syncPlayer2Equipment();
        for (const npc of this.npcs || []) {
            this.addFloatingText(npc.x, npc.y - 28, '🎉 HOORAY!', '#facc15', { scale: 1.2, life: 2.2 });
        }
        sfx.unlock();
        this.showToast('🎉 Oakvale celebrates the gorilla victory! The town gives you FIRE ARROWS. Press [T] to switch Ice / Fire on the bow.');
        this.saveCurrentWorld();
        this.updateHUD();
        this.updateQuestTracker();
    },

    toggleArrowType() {
        if (!this.player.hasBow) {
            this.showToast('🏹 Unlock a bow first!');
            return;
        }
        if (!this.player.hasFireArrows) {
            this.showToast('🔥 Fire arrows come from the Oakvale celebration after the Jungle Gorilla. Ice arrows stay on the Triple-Shot Ice Bow.');
            return;
        }
        if (!this.player.hasIceTripleBow) this.player.hasIceTripleBow = true;
        this.player.arrowType = this.player.arrowType === 'fire' ? 'ice' : 'fire';
        this.syncPlayer2Equipment();
        sfx.heal();
        this.updateHUD();
        this.showToast(this.player.arrowType === 'fire'
            ? '🔥 Fire Arrows ready! They burn enemies for damage over time.'
            : '❄️ Ice Arrows ready! They freeze enemies that are not fire types.');
    },

    toggleEquipLaserSword(actor = this.player) {
        if (!this.player.hasLaserSword) {
            this.showToast('⚡ Defeat the Final Boss to earn the Laser Sword!');
            return;
        }
        const next = actor.activeMeleeSlot === 'laser_sword' ? 'sword' : 'laser_sword';
        this.player.activeMeleeSlot = next;
        this.player2.activeMeleeSlot = next;
        sfx.unlock();
        this.updateHUD();
        this.showToast(next === 'laser_sword'
            ? '⚡ Equipped Laser Sword (14 DMG + a 14 DMG laser beam)!'
            : '🗡️ Switched back to your Regular Sword slot!');
    },

    isFireTypeTarget(target) {
        if (!target) return false;
        if (target === this.fireBoss) return true;
        return !!target.fireType;
    },

    applyArrowStatus(target, attackKind) {
        if (!target || target.dying) return;
        if (attackKind === 'ice_arrow') {
            if (this.isFireTypeTarget(target)) {
                this.addFloatingText(target.x, target.y - 22, 'FIRE TYPE — NO FREEZE', '#fb923c');
                return;
            }
            target.freezeTimer = 2.6;
            this.addFloatingText(target.x, target.y - 22, '❄️ FROZEN!', '#7dd3fc');
        } else if (attackKind === 'fire_arrow') {
            target.burnTimer = 3.2;
            target.burnTick = 0.45;
            this.addFloatingText(target.x, target.y - 22, '🔥 BURNING!', '#fb923c');
        }
    },

    tickEnemyStatuses(e, dt) {
        if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);
        if (e.burnTimer > 0) {
            e.burnTimer = Math.max(0, e.burnTimer - dt);
            e.burnTick = (e.burnTick || 0) - dt;
            if (e.burnTick <= 0 && !e.dying) {
                e.burnTick = 0.55;
                e.hp -= 1;
                e.hurtTimer = 0.2;
                this.addFloatingText(e.x, e.y - 12, '-1 BURN', '#fb923c');
                if (e.hp <= 0 && !e.dying) {
                    e.dying = true;
                    e.deathDuration = 0.55;
                    e.deathTimer = e.deathDuration;
                    e.hp = 0;
                    this.player.coins += 4;
                    this.spawnKillPop(e.x, e.y);
                    if (this.quests?.monster?.status === 'active') this.quests.monster.current++;
                    if (Math.random() < 0.5) this.lootDrops.push({ x: e.x, y: e.y, type: 'pork' });
                    this.updateHUD();
                    this.updateQuestTracker();
                }
            }
        }
    },

    drawLateTemples(ctx) {
        const g = this.gorillaBoss;
        if (g && g.active && !this.dungeonProgress.jungleBossDefeated) {
            if (g.state === 'jump_windup' || g.state === 'airborne' || g.state === 'landing') {
                ctx.save();
                const sx = Math.floor(g.shadowX);
                const sy = Math.floor(g.shadowY);
                ctx.fillStyle = 'rgba(38, 43, 68, 0.62)';
                ctx.fillRect(sx - 22, sy + 8, 44, 12);
                ctx.fillRect(sx - 14, sy + 4, 28, 20);
                ctx.fillStyle = 'rgba(38, 43, 68, 0.32)';
                ctx.fillRect(sx - 28, sy + 12, 56, 8);
                assets.drawGlint(ctx, sx, sy + 10, 1);
                ctx.restore();
            }
            ctx.save();
            ctx.translate(Math.floor(g.x), Math.floor(g.y - (g.jumpZ || 0)));
            const flash = g.invuln > 0 && Math.floor(performance.now() / 50) % 2 === 0;
            if (!flash && assets.drawBossSprite(ctx, 'gorilla', g)) {
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-28, -62, 56, 6);
                ctx.fillStyle = '#fb7185';
                ctx.fillRect(-28, -62, Math.floor(56 * (g.hp / g.maxHp)), 6);
                ctx.restore();
            } else {
                ctx.fillStyle = flash ? '#ffffff' : '#6b3f24';
                ctx.fillRect(-22, -28, 44, 40);
                ctx.fillStyle = '#d4a574';
                ctx.fillRect(-10, -18, 20, 12);
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-24, -40, 48, 6);
                ctx.fillStyle = '#fb7185';
                ctx.fillRect(-24, -40, Math.floor(48 * (g.hp / g.maxHp)), 6);
                ctx.restore();
            }
        }

        const m = this.mummyBoss;
        if (m && m.active && !this.dungeonProgress.mummyBossDefeated) {
            ctx.save();
            ctx.translate(Math.floor(m.x), Math.floor(m.y));
            if (m.state === 'staff_windup' || m.state === 'staff_swing') {
                ctx.save();
                ctx.rotate(m.staffAngle || 0);
                const rod = assets.getImage('ui_rod');
                if (rod) {
                    ctx.globalAlpha = m.state === 'staff_swing' ? 1 : 0.7;
                    ctx.drawImage(rod, 18, -16, 36, 36);
                    assets.drawGlint(ctx, 52, 0, 0);
                } else {
                    ctx.fillStyle = m.state === 'staff_swing' ? '#e2b34a' : 'rgba(226,179,74,0.45)';
                    ctx.fillRect(16, -4, 64, 8);
                    ctx.fillStyle = '#fde68a';
                    ctx.fillRect(74, -10, 14, 20);
                }
                ctx.restore();
            }
            if (m.shieldUp) {
                const shield = assets.getImage('cc0_shield');
                if (shield) {
                    ctx.drawImage(shield, -22, -28, 44, 44);
                    assets.drawGlint(ctx, 0, -8, 1);
                } else {
                    ctx.fillStyle = 'rgba(226, 179, 74, 0.35)';
                    ctx.fillRect(-28, -36, 56, 56);
                    ctx.strokeStyle = '#e2b34a';
                    ctx.lineWidth = 3;
                    ctx.strokeRect(-28, -36, 56, 56);
                }
            }
            const flash = m.invuln > 0 && Math.floor(performance.now() / 50) % 2 === 0;
            if (!flash && assets.drawBossSprite(ctx, 'mummy', m)) {
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-28, -58, 56, 6);
                ctx.fillStyle = '#fde68a';
                ctx.fillRect(-28, -58, Math.floor(56 * (m.hp / m.maxHp)), 6);
            } else {
                ctx.fillStyle = flash ? '#ffffff' : '#e8d7b0';
                ctx.fillRect(-16, -28, 32, 40);
                ctx.fillStyle = '#e2b34a';
                ctx.fillRect(-14, -34, 28, 8);
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-22, -46, 44, 6);
                ctx.fillStyle = '#fde68a';
                ctx.fillRect(-22, -46, Math.floor(44 * (m.hp / m.maxHp)), 6);
            }
            ctx.restore();
        }
    }
};
