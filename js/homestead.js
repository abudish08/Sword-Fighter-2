/**
 * Horses, old-house building, diamond apples, and the final boss.
 * Mixed onto Game like the other method bags.
 * Art uses staged Sunnyside sheets (tileset cottages, fences, beds, crates,
 * Human NPCs). The horse uses original CC0 strips in the Sunnyside palette.
 * Procedural fillRect is only the fallback when a sheet is missing.
 */

import { sfx, assets } from './assets.js';
import { TILE, T_WOOD_FLOOR, T_WALL } from './world.js';

/** Pixel stamps on spr_tileset_sunnysideworld_16px.png (hand-picked). */
export const SUNNYSIDE_STAMPS = {
    houseBlue: { sx: 520, sy: 149, sw: 32, sh: 75 },
    houseGreen: { sx: 520, sy: 277, sw: 32, sh: 75 },
    houseOrange: { sx: 520, sy: 405, sw: 32, sh: 75 },
    bed: { sx: 624, sy: 536, sw: 16, sh: 40 },
};

const HOUSE_STAMP_BY_ID = {
    old_meadow: 'houseOrange',
    old_coral: 'houseBlue',
    old_lake: 'houseGreen',
    old_east: 'houseOrange',
    old_north: 'houseBlue',
};

export const HORSE_PRICE = 800;
export const FENCE_PRICE = 50;
export const BED_PRICE = 80;
export const CHEST_PRICE = 40;
export const HORSE_SPEED_MULT = 8;
export const DIAMOND_APPLE_DROP_CHANCE = 0.07;

export const OLD_HOUSE_DEFS = [
    { id: 'old_meadow', name: 'Meadow Ruin', x: 86, y: 78 },
    { id: 'old_coral', name: 'Coral Shore Ruin', x: 48, y: 80 },
    { id: 'old_lake', name: 'Lakeside Ruin', x: 126, y: 50 },
    { id: 'old_east', name: 'East Road Ruin', x: 158, y: 72 },
    { id: 'old_north', name: 'North Path Ruin', x: 100, y: 40 }
];

function emptyHouseState() {
    return { built: false, fences: false, bed: false, chest: false, chestPork: 0, chestGolden: 0, chestDiamond: 0 };
}

export function defaultHomesteadProgress() {
    const houses = {};
    for (const def of OLD_HOUSE_DEFS) houses[def.id] = emptyHouseState();
    return {
        horseOwned: false,
        horseSongLearned: false,
        builderFollowing: false,
        houses,
        bedHouseId: null,
        discount: false,
        finalBossDefeated: false,
        horseX: 64 * TILE,
        horseY: 80 * TILE,
        horseHousedAt: null
    };
}

export const homesteadMethods = {
    shopPrice(base) {
        const n = Math.max(0, Number(base) || 0);
        if (this.homesteadProgress && this.homesteadProgress.discount) {
            return Math.max(1, Math.floor(n / 2));
        }
        return n;
    },

    allTemplesComplete() {
        const p = this.dungeonProgress || {};
        return !!(p.bossDefeated && p.temple2BossDefeated && p.fireBossDefeated && p.waterBossDefeated);
    },

    ensureHomesteadProgress() {
        if (!this.homesteadProgress || typeof this.homesteadProgress !== 'object') {
            this.homesteadProgress = defaultHomesteadProgress();
            return;
        }
        const base = defaultHomesteadProgress();
        for (const key of Object.keys(base)) {
            if (this.homesteadProgress[key] === undefined) this.homesteadProgress[key] = base[key];
        }
        if (!this.homesteadProgress.houses || typeof this.homesteadProgress.houses !== 'object') {
            this.homesteadProgress.houses = base.houses;
        }
        for (const def of OLD_HOUSE_DEFS) {
            const cur = this.homesteadProgress.houses[def.id];
            this.homesteadProgress.houses[def.id] = Object.assign(emptyHouseState(), cur && typeof cur === 'object' ? cur : {});
        }
        if (!Number.isFinite(this.player.diamondApples)) this.player.diamondApples = 0;
    },

    setupHomesteadWorld() {
        this.ensureHomesteadProgress();
        const hp = this.homesteadProgress;

        // Oakvale stable south of the market / west of the wheat field
        const stable = { name: 'STABLE', x1: 54, y1: 77, x2: 60, y2: 81, doorX: 57, roof: '#92400e' };
        for (let y = stable.y1; y <= stable.y2; y++) {
            for (let x = stable.x1; x <= stable.x2; x++) {
                if (y === stable.y1 || y === stable.y2 || x === stable.x1 || x === stable.x2) {
                    this.map[y][x] = T_WALL;
                } else {
                    this.map[y][x] = T_WOOD_FLOOR;
                }
            }
        }
        this.map[stable.y2][stable.doorX] = T_WOOD_FLOOR;
        this.buildings.push(stable);

        this.npcs.push({
            id: 'npc_stable',
            x: 57 * TILE,
            y: 82 * TILE,
            name: 'Stable Keeper Nell',
            role: 'Horse Stable',
            coatColor: '#92400e',
            hairColor: '#fbbf24',
            onTalk: () => this.talkStableKeeper()
        });

        const bram = this.npcs.find((n) => n.id === 'npc_carpenter');
        if (bram) {
            bram.role = 'House Builder';
            bram.anim = 'hammer';
            bram.coatColor = '#b45309';
            bram.onTalk = () => this.talkHouseBuilder();
        }

        for (const def of OLD_HOUSE_DEFS) {
            const state = hp.houses[def.id];
            this.interactables.push({
                id: def.id,
                x: def.x * TILE,
                y: def.y * TILE,
                type: 'old_house',
                houseId: def.id,
                label: state.built ? `Your House: ${def.name}` : `Old House: ${def.name}`,
                onInteract: () => this.interactOldHouse(def.id)
            });
        }

        // Final boss lair south of Starting Meadow
        const lair = { x1: 86, y1: 86, x2: 108, y2: 94 };
        for (let y = lair.y1; y <= lair.y2; y++) {
            for (let x = lair.x1; x <= lair.x2; x++) {
                const edge = y === lair.y1 || y === lair.y2 || x === lair.x1 || x === lair.x2;
                this.map[y][x] = edge ? T_WALL : T_WOOD_FLOOR;
            }
        }
        // Gate on the north wall stays sealed until every temple is done
        const gateOpen = this.allTemplesComplete() || hp.finalBossDefeated;
        this.map[lair.y1][97] = gateOpen ? T_WOOD_FLOOR : T_WALL;
        this.interactables.push({
            id: 'final_lair_gate',
            x: 97 * TILE,
            y: 86 * TILE,
            type: 'door',
            label: gateOpen ? 'Enter the Final Boss Lair' : 'Sealed Lair Gate (finish every temple first)',
            onInteract: () => this.tryEnterFinalLair()
        });

        this.finalBoss = {
            active: false,
            x: 97 * TILE,
            y: 90 * TILE,
            hp: 40,
            maxHp: 40,
            state: 'idle',
            timer: 1.4,
            invuln: 0,
            claymoreAngle: 0,
            spearAngle: 0,
            laserTargets: [],
            waveDirs: []
        };
        if (hp.finalBossDefeated) {
            this.finalBoss.active = false;
            this.finalBoss.hp = 0;
        }

        this.horse = {
            x: Number.isFinite(hp.horseX) ? hp.horseX : 64 * TILE,
            y: Number.isFinite(hp.horseY) ? hp.horseY : 80 * TILE,
            called: !!hp.horseOwned,
            dir: 'right',
            moving: false
        };
        if (hp.horseHousedAt && hp.houses[hp.horseHousedAt]) {
            const housed = OLD_HOUSE_DEFS.find((d) => d.id === hp.horseHousedAt);
            if (housed) {
                this.horse.x = (housed.x + 1) * TILE;
                this.horse.y = (housed.y + 1) * TILE;
            }
        }
    },

    talkStableKeeper() {
        this.ensureHomesteadProgress();
        const hp = this.homesteadProgress;
        const price = this.shopPrice(HORSE_PRICE);
        if (!hp.horseOwned) {
            if (this.player.coins < price) {
                sfx.hurt();
                this.showToast(`🐴 Stable Keeper Nell: "A fine horse costs ${price} coins. You have ${this.player.coins}."`);
                return;
            }
            this.player.coins -= price;
            hp.horseOwned = true;
            hp.horseSongLearned = true;
            this.horse.x = this.player.x + 28;
            this.horse.y = this.player.y;
            this.horse.called = true;
            hp.horseX = this.horse.x;
            hp.horseY = this.horse.y;
            sfx.coin();
            sfx.unlock();
            this.addFloatingText(this.player.x, this.player.y - 24, `-${price}🪙 HORSE`, '#facc15');
            this.showToast(`🐴 You bought a horse for ${price} coins! Nell taught you the Horse Song — press [H] to call your horse. Walk up and press [Q] to ride (8× faster!).`);
            this.saveCurrentWorld();
            this.updateHUD();
            return;
        }
        if (!hp.horseSongLearned) {
            hp.horseSongLearned = true;
            sfx.unlock();
            this.showToast('🎵 Nell taught you the Horse Song! Press [H] to call your horse.');
            this.saveCurrentWorld();
            return;
        }
        sfx.heal();
        this.showToast('🐴 Nell: "Press [H] to sing the Horse Song and call your horse. Ride with [Q]. Fences at your house can stable it."');
    },

    talkHouseBuilder() {
        this.ensureHomesteadProgress();
        const hp = this.homesteadProgress;
        const q = this.quests.repair;
        if (q && q.status === 'active' && q.current >= q.target) {
            this.completeQuest('repair', 20, 5, 1);
            return;
        }

        const nearRuin = this.nearestOldHouse(this.player, 70);
        if (hp.builderFollowing && nearRuin && !hp.houses[nearRuin.id].built) {
            this.buildHouseAt(nearRuin.id);
            return;
        }
        if (hp.builderFollowing) {
            hp.builderFollowing = false;
            sfx.heal();
            this.showToast('🔨 Builder Bram: "I\'ll wait in Oakvale. Bring me to an old house when you want a home built."');
            this.saveCurrentWorld();
            return;
        }
        if (q && q.status === 'active') {
            this.showToast(`💬 Builder Bram: "${q.desc} (Progress: ${q.current}/${q.target}) After that, I can follow you to old houses and build you a home."`);
            sfx.heal();
            return;
        }
        hp.builderFollowing = true;
        sfx.unlock();
        this.showToast('🔨 Builder Bram is following you! Walk to an old house ruin and press [Q] so he can build.');
        this.saveCurrentWorld();
    },

    nearestOldHouse(actor, maxDist = 70) {
        let best = null;
        let bestD = maxDist;
        for (const def of OLD_HOUSE_DEFS) {
            const d = Math.hypot(actor.x - def.x * TILE, actor.y - def.y * TILE);
            if (d < bestD) {
                bestD = d;
                best = def;
            }
        }
        return best;
    },

    interactOldHouse(houseId) {
        this.ensureHomesteadProgress();
        const hp = this.homesteadProgress;
        const def = OLD_HOUSE_DEFS.find((d) => d.id === houseId);
        const state = hp.houses[houseId];
        if (!def || !state) return;
        if (!state.built) {
            if (hp.builderFollowing) {
                this.buildHouseAt(houseId);
            } else {
                this.showToast(`🏚️ This is an old house (${def.name}). Find Builder Bram in Oakvale Village and bring him here.`);
            }
            return;
        }
        this.openHouseModal(houseId);
    },

    buildHouseAt(houseId) {
        const hp = this.homesteadProgress;
        const def = OLD_HOUSE_DEFS.find((d) => d.id === houseId);
        if (!def || hp.houses[houseId].built) return;
        hp.houses[houseId].built = true;
        hp.builderFollowing = false;
        const obj = this.interactables.find((o) => o.id === houseId);
        if (obj) obj.label = `Your House: ${def.name}`;
        sfx.unlock();
        this.addFloatingText(def.x * TILE, def.y * TILE - 20, 'HOUSE BUILT!', '#86efac');
        this.showToast(`🏡 Bram built your house at ${def.name}! Go inside to cook, buy a bed, chest, or fences, and fast travel.`);
        this.saveCurrentWorld();
        this.openHouseModal(houseId);
    },

    openHouseModal(houseId) {
        this.activeHouseId = houseId;
        const modal = document.getElementById('house-modal');
        if (!modal) return;
        this.refreshHouseModal();
        modal.classList.remove('hidden');
    },

    closeHouseModal() {
        const modal = document.getElementById('house-modal');
        if (modal) modal.classList.add('hidden');
        this.activeHouseId = null;
    },

    refreshHouseModal() {
        const houseId = this.activeHouseId;
        if (!houseId) return;
        this.ensureHomesteadProgress();
        const hp = this.homesteadProgress;
        const def = OLD_HOUSE_DEFS.find((d) => d.id === houseId);
        const st = hp.houses[houseId];
        const title = document.getElementById('house-modal-title');
        const body = document.getElementById('house-modal-body');
        if (title) title.textContent = `🏡 ${def ? def.name : 'Your House'}`;
        if (!body || !st) return;
        const fenceCost = this.shopPrice(FENCE_PRICE);
        const bedCost = this.shopPrice(BED_PRICE);
        const chestCost = this.shopPrice(CHEST_PRICE);
        const spawnNote = hp.bedHouseId === houseId ? 'This bed is your spawn point.' : (st.bed ? 'A bed is here. Set it as spawn?' : 'No bed yet.');
        body.innerHTML = `
            <p class="text-xs text-slate-300 mb-3">Coins: 🪙 ${this.player.coins}${hp.discount ? ' · <span class="text-emerald-300">Half-price hero discount</span>' : ''}</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button onclick="game.houseFastTravel('${houseId}')" class="hd-btn py-2 text-xs">⚡ Fast Travel Here</button>
                <button onclick="game.houseCookPork()" class="hd-btn py-2 text-xs">🍲 Cook Pork (+2❤️, 1 pork)</button>
                <button onclick="game.houseBuyFences('${houseId}')" class="hd-btn-secondary py-2 text-xs">${st.fences ? '🪵 Fences Built' : `🪵 Buy Fences (${fenceCost}🪙)`}</button>
                <button onclick="game.houseBuyBed('${houseId}')" class="hd-btn-secondary py-2 text-xs">${st.bed ? '🛏️ Set Bed as Spawn' : `🛏️ Buy Bed (${bedCost}🪙)`}</button>
                <button onclick="game.houseBuyChest('${houseId}')" class="hd-btn-secondary py-2 text-xs">${st.chest ? '📦 Chest Ready' : `📦 Buy Chest (${chestCost}🪙)`}</button>
                <button onclick="game.houseParkHorse('${houseId}')" class="hd-btn-secondary py-2 text-xs">🐴 House the Horse</button>
            </div>
            <p class="text-[11px] text-amber-200 mt-3">${spawnNote} Fences keep monsters out and give the horse a yard.</p>
            ${st.chest ? `
            <div class="mt-3 border-t border-slate-700 pt-3 text-xs text-slate-200 space-y-1">
                <div class="font-bold text-amber-300">Chest: 🥩 ${st.chestPork} · 🍎 ${st.chestGolden} · 💎 ${st.chestDiamond}</div>
                <div class="flex flex-wrap gap-1.5">
                    <button onclick="game.houseChestMove('pork', 1)" class="hd-btn-secondary px-2 py-1 text-[11px]">Store Pork</button>
                    <button onclick="game.houseChestMove('pork', -1)" class="hd-btn-secondary px-2 py-1 text-[11px]">Take Pork</button>
                    <button onclick="game.houseChestMove('golden', 1)" class="hd-btn-secondary px-2 py-1 text-[11px]">Store Apple</button>
                    <button onclick="game.houseChestMove('golden', -1)" class="hd-btn-secondary px-2 py-1 text-[11px]">Take Apple</button>
                    <button onclick="game.houseChestMove('diamond', 1)" class="hd-btn-secondary px-2 py-1 text-[11px]">Store Diamond</button>
                    <button onclick="game.houseChestMove('diamond', -1)" class="hd-btn-secondary px-2 py-1 text-[11px]">Take Diamond</button>
                </div>
            </div>` : ''}
        `;
    },

    trySpend(cost, failMsg) {
        if (this.player.coins < cost) {
            sfx.hurt();
            this.showToast(failMsg || `🪙 Not enough coins! You need ${cost}.`);
            return false;
        }
        this.player.coins -= cost;
        this.updateHUD();
        return true;
    },

    houseFastTravel(houseId) {
        const def = OLD_HOUSE_DEFS.find((d) => d.id === houseId);
        if (!def || !this.homesteadProgress.houses[houseId].built) return;
        this.player.x = def.x * TILE;
        this.player.y = (def.y + 1) * TILE;
        if (this.isMultiplayer) {
            this.player2.x = this.player.x - TILE;
            this.player2.y = this.player.y;
        }
        const cam = this.ensureCamState('P1');
        cam.x = null;
        cam.y = null;
        document.getElementById('map-modal')?.classList.add('hidden');
        this.closeHouseModal();
        sfx.unlock();
        this.showToast(`⚡ Fast-traveled to ${def.name}!`);
    },

    houseCookPork() {
        if (this.player.pork <= 0) {
            this.showToast('🥩 You need pork to cook a meal.');
            return;
        }
        const heroes = this.isMultiplayer ? [this.player, this.player2] : [this.player];
        const hungry = heroes.filter((h) => h.hp < h.maxHp);
        if (!hungry.length) {
            this.showToast('❤️ Everyone already has full Red Hearts!');
            return;
        }
        this.player.pork--;
        for (const h of hungry) {
            h.hp = Math.min(h.maxHp, h.hp + 2.0);
            this.addFloatingText(h.x, h.y - 20, '+2 ❤️ COOKED PORK', '#fb7185');
        }
        sfx.heal();
        this.updateHUD();
        this.refreshHouseModal();
        this.saveCurrentWorld();
        this.showToast('🍲 Cooked pork at home and restored 2 hearts!');
    },

    houseBuyFences(houseId) {
        const st = this.homesteadProgress.houses[houseId];
        if (st.fences) {
            this.showToast('🪵 Fences are already up. Monsters stay out, and the horse can live here.');
            return;
        }
        const cost = this.shopPrice(FENCE_PRICE);
        if (!this.trySpend(cost, `🪙 Fences cost ${cost} coins.`)) return;
        st.fences = true;
        sfx.coin();
        this.saveCurrentWorld();
        this.refreshHouseModal();
        this.showToast('🪵 Fences built! Monsters cannot enter the yard.');
    },

    houseBuyBed(houseId) {
        const st = this.homesteadProgress.houses[houseId];
        if (!st.bed) {
            const cost = this.shopPrice(BED_PRICE);
            if (!this.trySpend(cost, `🪙 A bed costs ${cost} coins.`)) return;
            st.bed = true;
            sfx.coin();
        }
        this.homesteadProgress.bedHouseId = houseId;
        this.saveCurrentWorld();
        this.refreshHouseModal();
        this.showToast('🛏️ Spawn point set to this bed. If you faint, you wake up here.');
    },

    houseBuyChest(houseId) {
        const st = this.homesteadProgress.houses[houseId];
        if (st.chest) {
            this.showToast('📦 Chest is ready. Store pork, golden apples, or diamond apples.');
            return;
        }
        const cost = this.shopPrice(CHEST_PRICE);
        if (!this.trySpend(cost, `🪙 A chest costs ${cost} coins.`)) return;
        st.chest = true;
        sfx.coin();
        this.saveCurrentWorld();
        this.refreshHouseModal();
        this.showToast('📦 Chest placed! Store pork and golden apples here.');
    },

    houseParkHorse(houseId) {
        const st = this.homesteadProgress.houses[houseId];
        if (!this.homesteadProgress.horseOwned) {
            this.showToast('🐴 Buy a horse at the Oakvale stable first.');
            return;
        }
        if (!st.fences) {
            this.showToast('🪵 Buy fences first so the horse has a safe yard.');
            return;
        }
        this.dismountAll();
        const def = OLD_HOUSE_DEFS.find((d) => d.id === houseId);
        this.horse.x = (def.x + 1.2) * TILE;
        this.horse.y = (def.y + 1.1) * TILE;
        this.horse.called = true;
        this.homesteadProgress.horseHousedAt = houseId;
        this.homesteadProgress.horseX = this.horse.x;
        this.homesteadProgress.horseY = this.horse.y;
        this.saveCurrentWorld();
        this.showToast('🐴 Your horse is housed in the fenced yard.');
    },

    houseChestMove(kind, dir) {
        const houseId = this.activeHouseId;
        const st = this.homesteadProgress.houses[houseId];
        if (!st || !st.chest) return;
        const store = dir > 0;
        if (kind === 'pork') {
            if (store) {
                if (this.player.pork <= 0) return this.showToast('🥩 No pork to store.');
                this.player.pork--;
                st.chestPork++;
            } else {
                if (st.chestPork <= 0) return this.showToast('📦 Chest has no pork.');
                st.chestPork--;
                this.player.pork++;
            }
        } else if (kind === 'golden') {
            if (store) {
                if (this.player.goldenApples <= 0) return this.showToast('🍎 No golden apples to store.');
                this.player.goldenApples--;
                st.chestGolden++;
            } else {
                if (st.chestGolden <= 0) return this.showToast('📦 Chest has no golden apples.');
                st.chestGolden--;
                this.player.goldenApples++;
            }
        } else if (kind === 'diamond') {
            if (!Number.isFinite(this.player.diamondApples)) this.player.diamondApples = 0;
            if (store) {
                if (this.player.diamondApples <= 0) return this.showToast('💎 No diamond apples to store.');
                this.player.diamondApples--;
                st.chestDiamond++;
            } else {
                if (st.chestDiamond <= 0) return this.showToast('📦 Chest has no diamond apples.');
                st.chestDiamond--;
                this.player.diamondApples++;
            }
        }
        sfx.heal();
        this.updateHUD();
        this.refreshHouseModal();
        this.saveCurrentWorld();
    },

    playHorseSong(actor = this.player) {
        this.ensureHomesteadProgress();
        const hp = this.homesteadProgress;
        if (actor.riding) {
            this.dismountHero(actor);
            return;
        }
        if (!hp.horseOwned) {
            this.showToast('🐴 You do not own a horse yet. Visit the stable in Oakvale Village.');
            return;
        }
        if (!hp.horseSongLearned) {
            this.showToast('🎵 Learn the Horse Song from Stable Keeper Nell first.');
            return;
        }
        this.horse.x = actor.x + 26;
        this.horse.y = actor.y + 8;
        this.horse.called = true;
        hp.horseHousedAt = null;
        hp.horseX = this.horse.x;
        hp.horseY = this.horse.y;
        sfx.unlock();
        this.addFloatingText(actor.x, actor.y - 28, '♪ HORSE SONG ♪', '#fde68a', { scale: 1.2 });
        this.showToast('🎵 You played the Horse Song! Your horse gallops over. Press [Q] nearby to ride.');
        this.saveCurrentWorld();
    },

    tryMountHorse(actor = this.player) {
        if (!this.homesteadProgress?.horseOwned || !this.horse) return false;
        if (actor.riding) {
            this.dismountHero(actor);
            return true;
        }
        if (Math.hypot(actor.x - this.horse.x, actor.y - this.horse.y) > 40) return false;
        const other = actor.id === 'P1' ? this.player2 : this.player;
        if (this.isMultiplayer && other.riding) {
            this.showToast('🐴 The horse already has a rider.');
            return true;
        }
        actor.riding = true;
        this.horse.called = true;
        this.homesteadProgress.horseHousedAt = null;
        sfx.unlock();
        this.showToast(`🐴 ${actor.id} mounted the horse! You ride 8× faster. Press [H] or [Q] to hop off.`);
        return true;
    },

    dismountHero(actor) {
        if (!actor.riding) return;
        actor.riding = false;
        if (this.horse) {
            this.horse.x = actor.x + 18;
            this.horse.y = actor.y + 10;
            this.homesteadProgress.horseX = this.horse.x;
            this.homesteadProgress.horseY = this.horse.y;
        }
        this.showToast(`🐴 ${actor.id} hopped off the horse.`);
    },

    dismountAll() {
        if (this.player?.riding) this.player.riding = false;
        if (this.player2?.riding) this.player2.riding = false;
    },

    maybeDropDiamondApple(x, y) {
        if (Math.random() >= DIAMOND_APPLE_DROP_CHANCE) return;
        this.lootDrops.push({ x, y, type: 'diamond_apple' });
        this.showToast('💎 A Diamond Apple dropped! Super rare — use it for +3 extra hearts.');
    },

    eatDiamondApple(actor = this.player) {
        if (!Number.isFinite(this.player.diamondApples) || this.player.diamondApples <= 0) {
            this.showToast('💎 No Diamond Apples. They rarely drop from bosses.');
            return;
        }
        this.player.diamondApples--;
        actor.maxHp += 3.0;
        actor.hp = Math.min(actor.maxHp, actor.hp + 3.0);
        if (actor.id === 'P1') {
            this.player2.maxHp = this.player.maxHp;
            this.player2.hp = Math.min(this.player2.maxHp, this.player2.hp + 3.0);
        }
        sfx.unlock();
        this.spawnPickupCue(actor.x, actor.y - 10, '#67e8f9');
        this.addFloatingText(actor.x, actor.y - 22, '+3 ❤️ DIAMOND APPLE', '#67e8f9', { scale: 1.25 });
        this.showToast(`💎 ${actor.id} ate a Diamond Apple and gained 3 extra hearts!`);
        this.saveCurrentWorld();
        this.updateHUD();
    },

    getRespawnPoint() {
        const id = this.homesteadProgress && this.homesteadProgress.bedHouseId;
        if (id && this.homesteadProgress.houses[id] && this.homesteadProgress.houses[id].bed) {
            const def = OLD_HOUSE_DEFS.find((d) => d.id === id);
            if (def) return { x: def.x * TILE, y: (def.y + 1) * TILE, label: def.name };
        }
        return { x: 92 * TILE, y: 66 * TILE, label: 'Starting Meadow' };
    },

    tryEnterFinalLair() {
        if (!this.allTemplesComplete()) {
            this.showToast('🔒 The lair stays sealed until every temple boss is defeated.');
            return;
        }
        if (this.map && this.map[86]) this.map[86][97] = T_WOOD_FLOOR;
        this.player.x = 97 * TILE;
        this.player.y = 88 * TILE;
        if (this.isMultiplayer) {
            this.player2.x = 96 * TILE;
            this.player2.y = 88 * TILE;
        }
        this.showToast('⚔️ The Final Boss waits inside. Watch for waves, a giant spear, lasers, and a giant sword!');
    },

    maybeStartFinalBoss(tx, ty) {
        if (this.homesteadProgress?.finalBossDefeated) return;
        if (!this.allTemplesComplete()) return;
        if (this.map && this.map[86]) this.map[86][97] = T_WOOD_FLOOR;
        if (tx >= 87 && tx <= 107 && ty >= 87 && ty <= 93 && this.finalBoss && !this.finalBoss.active) {
            this.finalBoss.active = true;
            this.finalBoss.hp = this.finalBoss.maxHp;
            this.player.hp = this.player.maxHp;
            this.player2.hp = this.player2.maxHp;
            sfx.bossDrop();
            document.getElementById('boss-hud')?.classList.remove('hidden');
            this.updateBossHUD('👑 FINAL BOSS', this.finalBoss.hp, this.finalBoss.maxHp);
            this.showToast('👑 The Final Boss appears — much larger than the temple guardians!');
            this.updateHUD();
        }
    },

    updateHomestead(dt) {
        this.ensureHomesteadProgress();
        const hp = this.homesteadProgress;
        const heroes = this.isMultiplayer ? [this.player, this.player2] : [this.player];

        const bram = this.npcs.find((n) => n.id === 'npc_carpenter');
        if (bram) {
            if (hp.builderFollowing) {
                const tx = this.player.x - 22;
                const ty = this.player.y + 10;
                bram.x += (tx - bram.x) * Math.min(1, 4 * dt);
                bram.y += (ty - bram.y) * Math.min(1, 4 * dt);
            } else {
                bram.x = 66 * TILE;
                bram.y = 72 * TILE;
            }
        }

        const rider = heroes.find((h) => h.riding);
        if (this.horse && hp.horseOwned) {
            if (rider) {
                this.horse.x = rider.x;
                this.horse.y = rider.y + 8;
                this.horse.dir = rider.dir;
                this.horse.moving = !!rider.moving;
            } else if (this.horse.called && !hp.horseHousedAt) {
                const target = this.player;
                const d = Math.hypot(target.x - this.horse.x, target.y - this.horse.y);
                this.horse.moving = d > 36;
                if (d > 36) {
                    const ang = Math.atan2(target.y - this.horse.y, target.x - this.horse.x);
                    const spd = 220;
                    const nx = this.horse.x + Math.cos(ang) * spd * dt;
                    const ny = this.horse.y + Math.sin(ang) * spd * dt;
                    if (this.canWalk(nx, this.horse.y)) this.horse.x = nx;
                    if (this.canWalk(this.horse.x, ny)) this.horse.y = ny;
                    this.horse.dir = Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang))
                        ? (Math.cos(ang) > 0 ? 'right' : 'left')
                        : (Math.sin(ang) > 0 ? 'down' : 'up');
                }
            }
            hp.horseX = this.horse.x;
            hp.horseY = this.horse.y;
        }

        // Fences keep monsters out of built yards
        for (const def of OLD_HOUSE_DEFS) {
            const st = hp.houses[def.id];
            if (!st.built || !st.fences) continue;
            const cx = def.x * TILE + TILE / 2;
            const cy = def.y * TILE + TILE / 2;
            const radius = TILE * 3.2;
            for (const e of this.enemies) {
                const d = Math.hypot(e.x - cx, e.y - cy);
                if (d < radius && d > 0.1) {
                    const push = (radius - d) + 2;
                    e.x += ((e.x - cx) / d) * push;
                    e.y += ((e.y - cy) / d) * push;
                }
            }
        }

        for (const h of heroes) {
            const tx = Math.floor(h.x / TILE);
            const ty = Math.floor(h.y / TILE);
            this.maybeStartFinalBoss(tx, ty);
        }

        if (this.finalBoss && this.finalBoss.active && !hp.finalBossDefeated) {
            this.updateFinalBoss(dt, heroes);
        }
    },

    updateFinalBoss(dt, activeHeroes) {
        const b = this.finalBoss;
        if (b.invuln > 0) b.invuln -= dt;
        let target = activeHeroes[0];
        let minD = Infinity;
        for (const h of activeHeroes) {
            const d = Math.hypot(h.x - b.x, h.y - b.y);
            if (d < minD) {
                minD = d;
                target = h;
            }
        }
        const ang = Math.atan2(target.y - b.y, target.x - b.x);
        if (b.state === 'idle') {
            b.x += Math.cos(ang) * 42 * dt;
            b.y += Math.sin(ang) * 42 * dt;
            b.x = Math.max(88 * TILE, Math.min(106 * TILE, b.x));
            b.y = Math.max(88 * TILE, Math.min(92 * TILE, b.y));
        }
        b.timer -= dt;
        if (b.timer <= 0) {
            if (b.state === 'idle') {
                const roll = Math.random();
                if (roll < 0.28) {
                    b.state = 'waves';
                    b.timer = 0.2;
                    b.waveDirs = [0, 1, 2, 3, 4, 5].map((i) => ang + (i * Math.PI) / 3);
                    sfx.splash();
                } else if (roll < 0.52) {
                    b.state = 'spear_windup';
                    b.timer = 0.85;
                    b.spearAngle = ang;
                } else if (roll < 0.76) {
                    b.state = 'laser_windup';
                    b.timer = 0.9;
                    b.laserTargets = [
                        { x: target.x, y: target.y },
                        { x: target.x - TILE * 2, y: target.y + TILE },
                        { x: target.x + TILE * 2, y: target.y + TILE }
                    ];
                } else {
                    b.state = 'sword_windup';
                    b.timer = 0.8;
                    b.claymoreAngle = ang - 1.4;
                }
            } else if (b.state === 'waves') {
                for (const a of b.waveDirs) {
                    this.projectiles.push({
                        x: b.x, y: b.y,
                        vx: Math.cos(a) * 240, vy: Math.sin(a) * 240,
                        angle: a, dmg: 0.5, fromPlayer: false,
                        projType: 'final_wave', life: 2.2
                    });
                }
                b.state = 'idle';
                b.timer = 1.35;
            } else if (b.state === 'spear_windup') {
                b.state = 'spear_thrust';
                b.timer = 0.45;
                sfx.slash();
            } else if (b.state === 'spear_thrust') {
                b.state = 'idle';
                b.timer = 1.3;
            } else if (b.state === 'laser_windup') {
                b.state = 'laser_fire';
                b.timer = 0.55;
                sfx.laser();
            } else if (b.state === 'laser_fire') {
                b.state = 'idle';
                b.timer = 1.4;
            } else if (b.state === 'sword_windup') {
                b.state = 'sword_swing';
                b.timer = 0.5;
                sfx.slash();
            } else if (b.state === 'sword_swing') {
                b.state = 'idle';
                b.timer = 1.35;
            }
        }

        if (b.state === 'spear_thrust') {
            const reach = 150;
            const sx = b.x + Math.cos(b.spearAngle) * reach;
            const sy = b.y + Math.sin(b.spearAngle) * reach;
            for (const h of activeHeroes) {
                if (this.pointToSegmentDist(h.x, h.y, b.x, b.y, sx, sy) < 26) {
                    this.damagePlayer(1.0, 'Final Boss Giant Spear', h);
                }
            }
        } else if (b.state === 'laser_fire') {
            for (const t of b.laserTargets) {
                for (const h of activeHeroes) {
                    if (this.pointToSegmentDist(h.x, h.y, b.x, b.y, t.x, t.y) < 20) {
                        this.damagePlayer(0.5, 'Final Boss Laser', h);
                    }
                }
            }
        } else if (b.state === 'sword_swing') {
            b.claymoreAngle += 6.4 * dt;
            for (const h of activeHeroes) {
                if (Math.hypot(h.x - b.x, h.y - b.y) < 128) {
                    this.damagePlayer(0.5, 'Final Boss Giant Sword', h);
                }
            }
        }

        document.getElementById('boss-hud')?.classList.remove('hidden');
        this.updateBossHUD('👑 FINAL BOSS', b.hp, b.maxHp);
    },

    damageFinalBoss(hx, hy, radius, isArrow, attacker) {
        const b = this.finalBoss;
        if (!b || !b.active || this.homesteadProgress.finalBossDefeated || b.invuln > 0) return false;
        if (Math.hypot(b.x - hx, b.y - hy) > radius + 52) return false;
        b.hp -= 1;
        b.invuln = 0.28;
        sfx.hit();
        this.addCameraPunch(attacker?.id || 'P1', 8);
        this.addFloatingText(b.x, b.y - 48, `HIT! (${b.hp}/40)`, '#facc15');
        this.updateBossHUD('👑 FINAL BOSS', b.hp, b.maxHp);
        if (b.hp <= 0) {
            this.handleFinalBossVictory();
        }
        return !!isArrow;
    },

    handleFinalBossVictory() {
        const b = this.finalBoss;
        b.active = false;
        this.homesteadProgress.finalBossDefeated = true;
        this.homesteadProgress.discount = true;
        document.getElementById('boss-hud')?.classList.add('hidden');
        this.spawnKillPop(b.x, b.y);
        this.maybeDropDiamondApple(b.x, b.y);
        const mult = this.isMultiplayer ? 2 : 1;
        this.player.coins += 200 * mult;
        this.player.maxHp += 1.0 * mult;
        this.player.hp = this.player.maxHp;
        this.player.hasLaserSword = true;
        this.player.activeMeleeSlot = 'laser_sword';
        if (typeof this.ensureLateGameUnlocks === 'function') this.ensureLateGameUnlocks();
        if (typeof this.openLateTempleGates === 'function') this.openLateTempleGates();
        this.syncPlayer2Equipment();
        this.player2.hp = this.player2.maxHp;
        this.player2.activeMeleeSlot = 'laser_sword';
        sfx.unlock();
        this.showToast(`🏆 FINAL BOSS DEFEATED! Laser Sword earned (14 DMG + 14 beam). Jungle Temple and Desert Pyramid are open. Shop prices are now half — a horse costs ${this.shopPrice(HORSE_PRICE)} coins. +${200 * mult} coins!`);
        this.saveCurrentWorld();
        this.updateHUD();
        this.updateQuestTracker();
    },

    stampSunnyside(ctx, stamp, dx, dy, dw, dh) {
        if (!stamp) return false;
        return assets.drawTilesetRect(ctx, stamp.sx, stamp.sy, stamp.sw, stamp.sh, dx, dy, dw, dh);
    },

    drawSunnysideFenceYard(ctx, x, y) {
        const left = x - TILE * 2.4;
        const top = y - TILE * 2.2;
        const width = TILE * 5.2;
        const height = TILE * 4.8;
        const cell = 28;
        let drew = false;
        for (let px = left; px < left + width - 8; px += cell - 4) {
            drew = assets.drawAtlasCell(ctx, 41, 2, px, top - 6, cell) || drew;
            drew = assets.drawAtlasCell(ctx, 41, 2, px, top + height - 16, cell) || drew;
        }
        for (let py = top; py < top + height - 8; py += cell - 6) {
            drew = assets.drawAtlasCell(ctx, 37, 2, left - 4, py, cell) || drew;
            drew = assets.drawAtlasCell(ctx, 37, 2, left + width - 18, py, cell) || drew;
        }
        return drew;
    },

    drawStableFront(ctx) {
        const stable = (this.buildings || []).find((b) => b.name === 'STABLE');
        if (!stable) return;
        const x1 = stable.x1 * TILE;
        const y1 = stable.y1 * TILE;
        const w = (stable.x2 - stable.x1 + 1) * TILE;
        const h = (stable.y2 - stable.y1 + 1) * TILE;
        // Cover the blocky stable shell with grass, then a Sunnyside cottage and fence.
        let covered = false;
        for (let ty = stable.y1 - 1; ty <= stable.y2; ty++) {
            for (let tx = stable.x1 - 1; tx <= stable.x2 + 1; tx++) {
                covered = assets.drawTile(ctx, 'grassA', tx * TILE, ty * TILE, TILE, tx + ty) || covered;
            }
        }
        const stamp = SUNNYSIDE_STAMPS.houseOrange;
        const dw = 118;
        const dh = Math.round(dw * stamp.sh / stamp.sw);
        const dx = x1 + w / 2 - dw / 2;
        const dy = y1 + h - dh + 8;
        if (!this.stampSunnyside(ctx, stamp, dx, dy, dw, dh)) {
            ctx.fillStyle = '#b45309';
            ctx.fillRect(x1 - 6, y1 - 10, w + 12, 34);
            ctx.fillStyle = '#7c2d12';
            ctx.fillRect(x1, y1 + 20, w, h - 20);
        }
        for (let px = x1 - 8; px < x1 + w; px += 26) {
            assets.drawAtlasCell(ctx, 41, 2, px, y1 + h - 10, 28);
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x1 + w / 2 - 58, y1 - 4, 116, 20);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.strokeRect(x1 + w / 2 - 58, y1 - 4, 116, 20);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 14px VT323';
        ctx.textAlign = 'center';
        ctx.fillText('STABLE', x1 + w / 2, y1 + 11);
        ctx.textAlign = 'left';
        if (!covered) {
            // Grass sheet missing: leave the procedural stable visible underneath.
        }
    },

    drawHomestead(ctx) {
        this.ensureHomesteadProgress();
        const hp = this.homesteadProgress;
        for (const def of OLD_HOUSE_DEFS) {
            const st = hp.houses[def.id];
            const x = def.x * TILE;
            const y = def.y * TILE;
            const stamp = SUNNYSIDE_STAMPS[HOUSE_STAMP_BY_ID[def.id] || 'houseOrange'];
            const dw = st.built ? 96 : 78;
            const dh = Math.round(dw * stamp.sh / stamp.sw);
            const dx = x + TILE / 2 - dw / 2;
            const dy = y + TILE - dh + 6;
            ctx.save();
            if (!st.built) {
                ctx.globalAlpha = 0.62;
                const ruined = this.stampSunnyside(ctx, stamp, dx, dy, dw, dh);
                ctx.globalAlpha = 1;
                if (!ruined) {
                    ctx.fillStyle = '#57534e';
                    ctx.fillRect(x - 8, y + 10, 60, 28);
                    ctx.fillStyle = '#44403c';
                    ctx.fillRect(x - 4, y - 6, 18, 22);
                    ctx.fillRect(x + 30, y - 2, 16, 18);
                    ctx.fillStyle = '#78716c';
                    ctx.fillRect(x + 8, y + 4, 28, 10);
                } else {
                    assets.drawAtlasCell(ctx, 37, 3, x - 18, y + 8, 26);
                    assets.drawCrate(ctx, x + 46, y + 28, false);
                }
                ctx.fillStyle = '#fbbf24';
                ctx.font = 'bold 12px VT323';
                ctx.fillText('OLD HOUSE', dx, dy - 4);
            } else {
                if (st.fences && !this.drawSunnysideFenceYard(ctx, x, y)) {
                    ctx.strokeStyle = '#d6d3d1';
                    ctx.lineWidth = 3;
                    ctx.strokeRect(x - TILE * 2.4, y - TILE * 2.2, TILE * 5.2, TILE * 4.8);
                    ctx.fillStyle = '#a8a29e';
                    for (let i = 0; i < 6; i++) {
                        ctx.fillRect(x - TILE * 2.4 + i * 18, y - TILE * 2.2, 4, 10);
                    }
                }
                if (!this.stampSunnyside(ctx, stamp, dx, dy, dw, dh)) {
                    ctx.fillStyle = '#7c2d12';
                    ctx.fillRect(x - 10, y + 8, 68, 32);
                    ctx.fillStyle = '#b45309';
                    ctx.fillRect(x - 14, y - 16, 76, 28);
                    ctx.fillStyle = '#fef3c7';
                    ctx.fillRect(x + 8, y + 16, 12, 12);
                    ctx.fillRect(x + 30, y + 16, 12, 12);
                    ctx.fillStyle = '#1c1917';
                    ctx.fillRect(x + 20, y + 24, 12, 16);
                }
                if (st.bed) {
                    const bed = SUNNYSIDE_STAMPS.bed;
                    if (!this.stampSunnyside(ctx, bed, x - 36, y + 18, 28, 52)) {
                        ctx.fillStyle = '#1d4ed8';
                        ctx.fillRect(x - 28, y + 28, 18, 10);
                        ctx.fillStyle = '#f8fafc';
                        ctx.fillRect(x - 28, y + 26, 8, 6);
                    }
                }
                if (st.chest && !assets.drawCrate(ctx, x + 62, y + 30, true)) {
                    ctx.fillStyle = '#a16207';
                    ctx.fillRect(x + 52, y + 26, 16, 12);
                    ctx.fillStyle = '#facc15';
                    ctx.fillRect(x + 58, y + 30, 4, 4);
                }
                ctx.fillStyle = '#86efac';
                ctx.font = 'bold 12px VT323';
                ctx.fillText(hp.bedHouseId === def.id ? 'HOME ★' : 'YOUR HOUSE', dx, dy - 6);
            }
            ctx.restore();
        }

        if (hp.horseOwned && this.horse) {
            this.drawHorse(ctx, this.horse);
        }

        if (this.finalBoss && this.finalBoss.active && !hp.finalBossDefeated) {
            this.drawFinalBoss(ctx);
        }
    },

    drawHorse(ctx, horse) {
        const ridden = !!(this.player?.riding || this.player2?.riding);
        ctx.save();
        ctx.translate(Math.floor(horse.x), Math.floor(horse.y));
        if (assets.drawHorseSprite(ctx, horse, ridden)) {
            ctx.restore();
            return;
        }
        // Procedural stand-in only when the horse sheets fail to load.
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(-26, 16, 52, 7);
        const bob = horse.moving ? Math.floor(Math.sin(performance.now() / 70) * 2) : 0;
        ctx.fillStyle = '#c47a3a';
        ctx.fillRect(-24, -6 + bob, 44, 20);
        ctx.fillStyle = '#8a4b24';
        ctx.fillRect(14, -20 + bob, 16, 20);
        ctx.fillRect(26, -12 + bob, 8, 8);
        ctx.fillRect(-28, -16 + bob, 10, 12);
        ctx.fillStyle = '#5c3314';
        ctx.fillRect(-20, -22 + bob, 16, 7);
        ctx.fillRect(-16, 14 + bob, 6, 12);
        ctx.fillRect(-4, 14 + bob, 6, 12);
        ctx.fillRect(8, 14 + bob, 6, 12);
        ctx.fillRect(18, 14 + bob, 6, 12);
        ctx.fillStyle = '#f4efe6';
        ctx.fillRect(24, -14 + bob, 4, 4);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 12px VT323';
        ctx.textAlign = 'center';
        ctx.fillText('HORSE', 0, -28);
        ctx.restore();
    },

    drawFinalBoss(ctx) {
        const b = this.finalBoss;
        ctx.save();
        ctx.translate(Math.floor(b.x), Math.floor(b.y));

        if (b.state === 'spear_windup' || b.state === 'spear_thrust') {
            ctx.save();
            ctx.rotate(b.spearAngle);
            ctx.fillStyle = b.state === 'spear_thrust' ? '#f8fafc' : 'rgba(248,250,252,0.45)';
            ctx.fillRect(20, -5, 140, 10);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(150, -10, 22, 20);
            ctx.restore();
        }
        if (b.state === 'laser_windup' || b.state === 'laser_fire') {
            for (const t of b.laserTargets || []) {
                ctx.strokeStyle = b.state === 'laser_fire' ? '#ef4444' : 'rgba(239,68,68,0.55)';
                ctx.lineWidth = b.state === 'laser_fire' ? 16 : 3;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(t.x - b.x, t.y - b.y);
                ctx.stroke();
            }
        }
        if (b.state === 'sword_windup' || b.state === 'sword_swing') {
            ctx.save();
            ctx.rotate(b.claymoreAngle);
            if (assets.has('ui_sword')) {
                ctx.drawImage(assets.getImage('ui_sword'), 24, -48, 36, 120);
            } else {
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(28, -10, 110, 20);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(20, -18, 14, 36);
            }
            ctx.restore();
        }

        const flash = b.invuln > 0 && Math.floor(performance.now() / 50) % 2 === 0;
        if (!flash && assets.drawFinalBossSprite(ctx, b)) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(-48, -176, 96, 8);
            ctx.fillStyle = '#fb7185';
            ctx.fillRect(-48, -176, Math.floor(96 * (b.hp / b.maxHp)), 8);
            ctx.restore();
            return;
        }

        ctx.fillStyle = flash ? '#ffffff' : '#1e1b4b';
        ctx.fillRect(-52, -58, 104, 96);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 4;
        ctx.strokeRect(-52, -58, 104, 96);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-28, -36, 16, 16);
        ctx.fillRect(12, -36, 16, 16);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(-18, -8, 36, 10);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-36, -74, 72, 8);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(-36, -74, Math.floor(72 * (b.hp / b.maxHp)), 8);
        ctx.restore();
    },

    refreshHouseMapButtons() {
        const grid = document.getElementById('flags-grid');
        if (!grid || !this.homesteadProgress) return;
        const extra = OLD_HOUSE_DEFS.filter((d) => this.homesteadProgress.houses[d.id]?.built).map((d) => `
            <div class="p-3.5 rounded-xl border bg-slate-900 border-amber-400 flex flex-col justify-between gap-2">
                <div>
                    <div class="text-sm font-bold text-amber-300">🏡 ${d.name}</div>
                    <div class="text-[11px] text-slate-400">Your built house</div>
                </div>
                <button onclick="game.houseFastTravel('${d.id}')" class="hd-btn py-1.5 text-xs w-full">⚡ Fast Travel Home</button>
            </div>
        `).join('');
        if (extra) grid.insertAdjacentHTML('beforeend', extra);
    }
};
