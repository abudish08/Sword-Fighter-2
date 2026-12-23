# Misc CC0 HUD / companion art

## `hearts.png`

- **Source:** [Hearts](https://opengameart.org/content/hearts) by firehawk on OpenGameArt
- **License:** CC0 1.0
- Heart strip used for HUD life pips when Sunnyside `expression_love` is not preferred as a single glyph.

## `bow.png` / `shield.png`

- **Source:** Original 16×16 pixel glyphs authored for Sword Fighter 2 HUD slots
- **License:** CC0 1.0
- Palette matched to Sunnyside World UI tools (`sword.png` / `axe.png` / `rod.png`).
- Used because neither the staged Sunnyside UI pack nor Kenney Game Icons includes a true bow or shield glyph.

## `rabbit_strip4.png`

- **Source:** Original 4-frame (32×32) side-view hop strip authored for Sword Fighter 2
- **License:** CC0 1.0
- Sunnyside World V2.1 `Elements/Animals/` has cow/pig/sheep/chicken/duck/bird only — no rabbit sheet.
- Drawn at the same frame size as the farm-animal strips so `AssetLoader.drawAnimalSprite` can treat it like the others.

## Horse strips (`horse_*_strip4.png`)

- **Source:** Original 4-frame (32×32) side-view strips authored for Sword Fighter 2
- **License:** CC0 1.0
- Sunnyside World V2.1 `Elements/Animals/` has cow/pig/sheep/chicken/duck/bird only. Kenney staged files are UI and SFX. No horse or mount sheet was in the staged packs.
- Palette and dark outline (`#262b44`) matched to the Sunnyside farm animals and fence browns.
- Files:
  - `horse_idle_strip4.png` — standing horse
  - `horse_walk_strip4.png` — walk cycle
  - `horse_ridden_strip4.png` — same walk with a saddle blanket
- Loaded with `assetUrl()` in `CURATED_ASSETS`. Missing sheets fall back to the old block horse.

## Boss idle strips (`boss_*_idle_strip4.png`)

- **Source:** Original idle strips authored for Sword Fighter 2
- **License:** CC0 1.0
- Sunnyside World V2.1 ships Goblin + Skeleton + Human only — no dedicated boss sheets.
- Files:
  - `boss_temple_idle_strip4.png` — purple horned roof golem (Temple 1)
  - `boss_temple2_idle_strip4.png` — cyan crystal sanctum guardian (Temple 2)
  - `boss_fire_idle_strip4.png` — living fireball elemental (Volcano)
  - `boss_water_idle_strip4.png` — abyssal water guardian (Water Temple)
  - `boss_gorilla_idle_strip4.png` — jungle gorilla, 32×32, horse outline `#262b44`
  - `boss_mummy_idle_strip4.png` — pyramid mummy with staff, 32×32, same outline
- Wired via `BOSS_SPRITES` / `drawBossSprite` with thematic aura layers; missing sheets fall back to tinted goblin/skeleton stand-ins, then the old block drawing.

## `snake_strip4.png`

- **Source:** Original 4-frame 32×32 snake strip for the jungle temple and desert pyramid
- **License:** CC0 1.0
- Sunnyside has no snake sheet. Palette and outline match the horse strips. Overworld snakes still use the skeleton stand-in. Missing strip falls back to that stand-in, then the old block snake.

## `laser_sword.png`

- **Source:** Sunnyside `UI/sword.png` with the steel blade recolored cyan
- **License:** CC0 1.0 (derived glyph; Sunnyside sword remains under the pack license)
- Used for the Laser Sword HUD slot and the in-hand swing. Missing icon falls back to the old block blade.

## `fire_arrow.png` / `ice_arrow.png`

- **Source:** Original 16×16 arrow glyphs in the horse/Sunnyside outline
- **License:** CC0 1.0
- Shown on the bow slot and on flying fire/ice arrows. Missing icons fall back to the old colored rectangles.
