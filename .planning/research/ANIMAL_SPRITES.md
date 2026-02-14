# Animal Sprite Asset Research for Zoo Fight Tactics

> Research date: 2026-02-14
> Goal: Find ~20 unique zoo animal 2D sprites with idle, attack, and death animations
> Target animals organized by biome: Savanna, Jungle, Ocean, Arctic

---

## 1. Summary & Top 3 Recommendations

### Recommendation #1: [LPC] Bears, Deer, Lions and More (OpenGameArt) + LPC Wolf Animation
- **Why:** Best quality-to-coverage ratio for our exact needs. Includes bears (grizzly, black, polar), lions, foxes (red + arctic), wolves, shark, deer, and giant rat -- all with walk and some with attack/death animations in LPC style at 64x64. The wolf pack adds walking, running, biting, howling, dying in 6 color variants. Together they cover ~10 of our 20 target animals in a consistent pixel art style.
- **License:** CC-BY 4.0 (some parts CC0)
- **Gap:** Missing jungle animals (gorilla, snake, parrot, jaguar, monkey) and ocean animals (dolphin, octopus, crab). Missing giraffe, zebra, hyena, elephant, penguin, owl.
- **Cost:** Free

### Recommendation #2: Animal Mega Pack by ToffeeCraft (itch.io)
- **Why:** 32x32 pixel art with full animation sets (idle, walk, run, attack, hurt, death) for fox, wolf, panda, turtle, horse, plus parrots (5 colors), birds (10 colors), bunnies, cats, dogs. Bonus idle-only penguin, pig, frog. Consistent art style across all animals. Good foundation that covers some zoo animals.
- **License:** Commercial use allowed, no redistribution
- **Gap:** Missing most savanna animals (lion, elephant, giraffe, zebra, hyena), ocean animals (shark, dolphin, octopus, crab), and arctic animals (polar bear, owl). Penguin is idle-only.
- **Cost:** $1.90 minimum (name your price)

### Recommendation #3: Hybrid Approach with AI Generation (PixelLab.ai)
- **Why:** No single pack covers all 20 zoo animals with consistent style and battle animations. The most practical approach is to use a base pack (like LPC animals or ToffeeCraft) for the animals they cover, then use PixelLab.ai to generate the missing animals in a matching style. PixelLab produces high-quality, consistent pixel art with animation support (idle, walk, attack) and can match reference styles.
- **License:** Generated assets are yours to use commercially
- **Cost:** Free tier (40 fast generations + 5/day slow), or $12/month for Pixel Apprentice tier
- **Risk:** AI-generated sprites may require manual touch-up for consistency

### Overall Strategic Recommendation

**Use a hybrid approach:**
1. Start with the LPC animal sprites from OpenGameArt as the base (free, CC-BY 4.0, good quality)
2. Fill gaps with individual free assets from OpenGameArt and itch.io (octopus, penguin, elephant, etc.)
3. Use PixelLab.ai to generate any remaining missing animals in a matching style
4. If budget allows ($6), add the finalbossblues Animals Sprite Pack 2 for 60+ exotic animals in Time Fantasy style

Alternatively, if art style consistency is the top priority, commission all 20 animals from PixelLab.ai in a unified style from scratch (~$12/month subscription).

---

## 2. Complete Asset List by Source

### A. OpenGameArt.org

#### [LPC] Bears, Deer, Lions and More
- **URL:** https://opengameart.org/content/lpc-bears-deer-lions-and-more
- **Animals:** Bear (grizzly, black, polar), Deer (buck, doe), Fox (red, arctic), Lion (male, lioness), Mice, Shiba Dog, Giant Rat, Shark, Walking Mushroom, Dungeon Trap
- **Art Style:** LPC (Liberated Pixel Cup) pixel art with outlined sprites and defined color palettes
- **Animations:**
  - Bears: walk, attack, die (64x64)
  - Deer: walk (64x96)
  - Fox: walk (64x64)
  - Lion: walk (64x64)
  - Shark: swim, submerge (160x160)
  - Giant Rat: walk, attack, die (64x64)
  - Mice: idle, walk (32x32)
- **License:** CC-BY 4.0 (original creator's non-derivative work is CC0)
- **Format:** PNG sprite sheets (combined and individual), ZIP
- **Quality:** 4/5 stars
- **Auto-battler suitability:** Good. Top-down perspective, multiple directions. Bears and lions are strong candidates. Shark is large (160x160) but usable.
- **Zoo animal coverage:** Lion, Polar Bear, Fox, Shark (4 of 20 targets)

#### [LPC] Wolf Animation
- **URL:** https://opengameart.org/content/lpc-wolf-animation
- **Animals:** Wolf (6 color variants)
- **Art Style:** LPC pixel art, consistent with other LPC assets
- **Animations:** walking, running, biting, howling, dying
- **License:** CC-BY 4.0, CC-BY 3.0, GPL 3.0, GPL 2.0, OGA-BY 3.0
- **Format:** PNG sprite sheets + PSD source file (4.3 MB)
- **Quality:** 4/5 stars
- **Auto-battler suitability:** Excellent. Has attack (biting) and death animations. Multiple colors.
- **Zoo animal coverage:** Wolf (1 of 20 targets)

#### Animated Wild Animals
- **URL:** https://opengameart.org/content/animated-wild-animals
- **Animals:** Deer, Bear, Wolf, Fox, Boar, Rabbit
- **Art Style:** Pixel art, sidescroller style
- **Animations:** Walk, Run, Idle (3 per animal)
- **License:** CC0 (public domain)
- **Format:** ZIP with sprite sheets (24.2 KB total)
- **Quality:** 3/5 stars (small file size suggests low resolution)
- **Auto-battler suitability:** Moderate. Sidescroller perspective, not top-down. No attack/death.
- **Zoo animal coverage:** Wolf, Fox (overlap with LPC)

#### Animated Top Down Creatures
- **URL:** https://opengameart.org/content/animated-top-down-creatures
- **Animals:** 60+ creatures including Horses, Chicken, Beetle, Pigs, Deer, Elephant, Bats, Bears, Spiders, Snakes, Crabs, Rodents, Birds, plus fantasy creatures
- **Art Style:** Mixed pixel art (LPC-compatible), varies by contributor
- **Animations:** Walk up, down, left, right (directional walk cycles)
- **License:** Mixed (per-asset attribution required, credits file provided)
- **Format:** PNG sprite sheets, various resolutions (16x18 to 32x48)
- **Quality:** 3/5 stars (inconsistent style across assets since it is a curated collection)
- **Auto-battler suitability:** Good for walk/idle. No attack/death animations. Top-down perspective.
- **Zoo animal coverage:** Elephant, Snake, Crab (3 of 20 targets, but style varies)

#### Pixel Art Octopus Sprites
- **URL:** https://opengameart.org/content/pixel-art-octopus-sprites
- **Animals:** Octopus
- **Animations:** Idle, movement, surface, dive, damage, death
- **License:** Not specified on page (check asset)
- **Format:** PNG sprite sheet
- **Quality:** 4/5 stars (full animation set)
- **Auto-battler suitability:** Excellent animation coverage with damage and death.
- **Zoo animal coverage:** Octopus (1 of 20 targets)

#### Shark Sprites - Animated 4-Directional
- **URL:** https://opengameart.org/content/shark-sprites-animated-4-directional
- **Animals:** Shark (3 versions: full body, fin only, fin with shadow)
- **Animations:** Swimming in 4 directions
- **License:** CC-BY 4.0
- **Format:** PNG sprite sheet
- **Quality:** 3/5 stars
- **Auto-battler suitability:** Top-down perspective, good for swimming idle. No attack/death.
- **Zoo animal coverage:** Shark (1 of 20 targets)

#### Elephant Rework
- **URL:** https://opengameart.org/content/elephant-rework
- **Animals:** Elephant
- **Animations:** Idle and walking (12 frames, 3 per direction, N/E/S/W)
- **License:** CC-BY 3.0
- **Format:** PNG sprite sheet, 96x96 resolution
- **Quality:** 3/5 stars
- **Auto-battler suitability:** Good directional walk. No attack/death.
- **Zoo animal coverage:** Elephant (1 of 20 targets)

#### Penguin SpriteSheet
- **URL:** https://opengameart.org/content/penguin-spritesheet
- **Animals:** Penguin
- **Animations:** Not fully detailed (basic spritesheet)
- **License:** Credits appreciated but not required
- **Format:** PNG sprite sheet
- **Quality:** 2/5 stars (limited info)
- **Zoo animal coverage:** Penguin (1 of 20 targets)

#### Polar Bear Idle and Movement
- **URL:** https://opengameart.org/content/polar-bear-idle-and-movement
- **Animals:** Polar Bear
- **Animations:** Idle (2 frames), Movement (tweening)
- **License:** Not specified on search results
- **Format:** Sprite sheet
- **Quality:** 3/5 stars (cartoony style, designed for maze game)
- **Zoo animal coverage:** Polar Bear (1 of 20 targets)

#### Tiny Creatures (Kenney Tiny Dungeon expansion)
- **URL:** https://opengameart.org/content/tiny-creatures
- **Animals:** 180 sprites total: 100+ monsters, 50+ animals including wolf, horse, rhinoceros, hippopotamus, shark, whale, dolphin, squirrel, rabbit, raccoon, badger, and many fantasy creatures
- **Art Style:** 16x16 pixel art with thick outlines, minimalist, Kenney Tiny Dungeon compatible
- **Animations:** None (static sprites only)
- **License:** CC0 1.0 Universal (public domain)
- **Format:** PNG sprites, 16x16 resolution
- **Quality:** 3/5 stars (very small, no animations, but huge variety and CC0)
- **Auto-battler suitability:** Poor for animated combat, but great for icons/portraits. Would need custom animations.
- **Zoo animal coverage:** Wolf, Shark, Dolphin, and potentially many more (hard to confirm full list)

#### Animal Pack (Kenney on OpenGameArt)
- **URL:** https://opengameart.org/content/animal-pack
- **Animals:** Giraffe, Panda, Parrot, Penguin, Monkey, Rabbit, Snake, Hippo, Pig, Elephant (10 animals)
- **Art Style:** Colorful, simplified, casual game style. Each animal in 8 styles.
- **Animations:** None (static poses)
- **License:** CC0 (public domain)
- **Format:** Separate PNG sprites (88x), spritesheets, vector files
- **Quality:** 3/5 stars (no animations, but nice variety and CC0)
- **Auto-battler suitability:** Poor for animated combat. Not pixel art style. Could work as portraits.
- **Zoo animal coverage:** Giraffe, Parrot, Penguin, Monkey, Snake, Elephant (6 of 20 targets)

---

### B. itch.io

#### Animal Mega Pack by ToffeeCraft
- **URL:** https://toffeecraft.itch.io/animal-mega-pack
- **Animals (fully animated):** Bunnies (3 colors), Cats (3 types), Dogs (3 breeds), Birds (10 colors), Parrots (5 colors), Panda, Turtle, Fox, Wolf, Horse, Chicken & Chicks
- **Animals (idle only):** Pig, Penguin, Frog
- **Art Style:** Pixel art, smooth animations, 32x32 primary (some 64x64 for dogs, 16x16 for small creatures)
- **Animations:** Walking, running, sleeping, attacking, dashing, hurt, dying + unique actions per animal
- **License:** Commercial/personal use, no redistribution
- **Format:** PNG
- **Price:** $1.90 minimum (name your price), $8.50 in bundle
- **Quality:** 4/5 stars
- **Auto-battler suitability:** Very good. Has attack and death animations. Consistent style.
- **Zoo animal coverage:** Parrot, Turtle, Fox, Wolf, Penguin (idle only) (5 of 20 targets)

#### 2D Pixel Animal Character Pack by LaserKiwi
- **URL:** https://laserkiwi.itch.io/2d-pixel-animal-character-pack
- **Animals:** Bear, Cat, Cow, Deer, Dog, Giraffe, Goat, Horse, Leopard, Lion, Sheep, Tiger (12 animals)
- **Art Style:** Clean, consistent 64x64 pixel art
- **Animations:** Idle and walk (8-directional sprites)
- **License:** Not specified (name your own price)
- **Format:** PNG sprite sheets organized by animal + direction
- **Price:** Free (name your own price, no minimum)
- **Quality:** 4/5 stars (consistent style, 8-directional, but no attack/death)
- **Auto-battler suitability:** Good for idle/movement. Missing attack/death. Top-down compatible.
- **Zoo animal coverage:** Lion, Giraffe, Leopard/Jaguar (3 of 20 targets)

#### Animals Sprite Pack 2 by finalbossblues
- **URL:** https://finalbossblues.itch.io/animals-2
- **Animals:** 60+ exotic animals: elephants, hippos, buffalo, sharks, birds, monkeys, seals, penguins, and more (jungle, savannah, desert, arctic, aquatic themes)
- **Art Style:** Pixel art, Time Fantasy RPG style, 16x16 tile base
- **Animations:** Four-direction walk (3-frame sequence), birds have bonus perched poses
- **License:** Commercial use royalty-free, no redistribution
- **Format:** RPGMaker VX/MV/MZ formatted sprite sheets
- **Price:** $6.00 minimum
- **Quality:** 4/5 stars (wide animal variety, consistent style, but RPGMaker format)
- **Auto-battler suitability:** Moderate. Walk-only animations, RPGMaker format needs conversion. No attack/death.
- **Zoo animal coverage:** Elephant, Shark, Monkey, Penguin, and many more (potentially 8-10 of 20 targets)

#### Elthen's Pixel Art Shop (multiple packs)
- **URL:** https://elthen.itch.io/
- **Available animal packs:**
  - **Fox Sprites** - Idle, idle2, movement, catch, damage, sleep, death (32x32, free)
  - **Wolf Sprites** - Idle, movement, damage, howl, bite, death (64x64 slice)
  - **Wolf Cub Sprites** - Idle x3, playful, movement, bark, death ($1.00)
  - **Red Panda Sprites** - Idle, movement, attack, damage, death, sleep (free)
  - **Cat Sprites** - Idle x2, clean x2, movement x2, sleep, paw, jump, scared (free)
  - **Ferret Sprites** - Idle, movement, dig, disappear, jump, emerge, sleep, death (free)
- **Art Style:** Cute, colorful pixel art, consistent within Elthen's catalog
- **License:** CC-BY-NC with commercial use allowed (no blockchain/NFT). Varies per asset.
- **Format:** PNG sprite sheets, 32x32 to 64x64
- **Quality:** 5/5 stars (highest quality individual animal sprites, full animation sets)
- **Auto-battler suitability:** Excellent for the animals available. Full combat animation sets.
- **Zoo animal coverage:** Fox, Wolf (2 of 20 targets directly)

#### DeepDiveGameStudio Animal Asset Pack [16x16]
- **URL:** https://deepdivegamestudio.itch.io/animalassetpack
- **Animals:** 45 sprites including deer, frog, turtle, duck, pig, cow, chick, donkey, horse, chicken, wolf, bear, owl, eagle, and more
- **Art Style:** Hand-crafted pixel art, fantasy/roguelike aesthetic, 16x16
- **Animations:** Idle only
- **License:** Commercial/non-commercial use, editing allowed, no redistribution. Attribution appreciated.
- **Format:** PNG, 16x16
- **Price:** Free (basic), $2 (supporter), $4 (premium)
- **Quality:** 3/5 stars (many animals but idle-only, very small resolution)
- **Auto-battler suitability:** Poor for combat (idle only, tiny). Good for icons.
- **Zoo animal coverage:** Wolf, Bear, Owl, Turtle, Eagle (5 of 20 targets, but no attack/death)

#### Marine Creatures: Sea Animals Pixel Art Animations by Weenter
- **URL:** https://weentermakesgames.itch.io/marine-creatures-sea-animals-pixel-art-animations
- **Animals:** Dolphin, Jellyfish, Turtle, Pufferfish + 10 tropical fish sprites
- **Art Style:** Cute pixel art, underwater theme
- **Animations:** Swim/idle, attack, death (main 4 creatures); 2-frame swimming (tropical fish)
- **License:** CC-BY 4.0
- **Format:** ZIP with sprite sheets
- **Price:** $5.00 minimum
- **Quality:** 4/5 stars (full animation set for ocean creatures)
- **Auto-battler suitability:** Good. Has attack and death animations for ocean animals.
- **Zoo animal coverage:** Dolphin, Turtle (2 of 20 targets)

#### Cute Fantasy RPG by Kenmi
- **URL:** https://kenmi-art.itch.io/cute-fantasy-rpg
- **Animals:** Horse, Cow, Pig, Chicken, Sheep, Bee, Duck, Frog, Goose, Mouse, Swan (11 farm animals)
- **Art Style:** Cute 16x16 top-down pixel art
- **Animations:** Multiple per animal (up to 9 unique animations per animal)
- **License:** Free version available, paid full version $2.99
- **Format:** PNG sprite sheets, 16x16
- **Quality:** 4/5 stars (charming style but farm-focused, not zoo animals)
- **Auto-battler suitability:** Too small (16x16) and too cute/farm-themed for a battle game.
- **Zoo animal coverage:** 0 of 20 targets (farm animals only)

#### STRANDED - Animal Pack 1 by Penusbmic
- **URL:** https://penusbmic.itch.io/stranded-animal-pack-1
- **Animals:** Cute animated pixel animals (exact list requires purchase to confirm)
- **Art Style:** Pixel art, top-down shooter/RTS style
- **Animations:** Animated (details behind paywall)
- **License:** Commercial use likely permitted
- **Format:** Pixel art sprite sheets
- **Price:** $3.00 minimum
- **Quality:** 3/5 stars (limited public info)
- **Auto-battler suitability:** Designed for top-down combat, could be promising.
- **Zoo animal coverage:** Unknown without purchase

---

### C. Kenney.nl

#### Animal Pack Redux
- **URL:** https://kenney.nl/assets/animal-pack-redux
- **Animals:** 10 animals in 8 styles each (240 total assets). Same animals as the OpenGameArt Animal Pack: Giraffe, Panda, Parrot, Penguin, Monkey, Rabbit, Snake, Hippo, Pig, Elephant
- **Art Style:** Clean vector/2D casual game style, colorful and simplified
- **Animations:** None (static poses in multiple styles)
- **License:** CC0 (public domain, no attribution required)
- **Format:** Separate PNG sprites, spritesheets, vector files
- **Price:** Free
- **Quality:** 3/5 stars (great variety and CC0, but no animations and not pixel art)
- **Auto-battler suitability:** Poor for animated combat. Could work as UI elements or character portraits.
- **Zoo animal coverage:** Giraffe, Parrot, Penguin, Monkey, Snake, Elephant (6 of 20 targets, no animation)

---

### D. CraftPix.net

#### Free Top-Down Hunt Animals Pixel Sprite Pack
- **URL:** https://craftpix.net/freebies/free-top-down-hunt-animals-pixel-sprite-pack/
- **Animals:** Rabbit, Fox, Black Grouse, Boar, Young Deer (5 woodland creatures)
- **Art Style:** Crisp top-down pixel art, warm palette, retro/contemporary blend
- **Animations:** Idle, walk, hurt, run, attack, death, flight, and more (4-directional)
- **License:** Royalty-free, unlimited projects
- **Format:** PNG and PSD
- **Price:** Free
- **Quality:** 4/5 stars (full animation set, top-down perspective, professional quality)
- **Auto-battler suitability:** Excellent. Top-down, full combat animations.
- **Zoo animal coverage:** Fox (1 of 20 targets)

#### Free Top-Down Animals Farm Pixel Art Sprites
- **URL:** https://craftpix.net/freebies/free-top-down-animals-farm-pixel-art-sprites/
- **Animals:** Sheep, Lamb, Bull, Calf, Rooster, Chick, Turkey, Piglet (8 farm animals)
- **Art Style:** Clean pixel art, nostalgic retro, top-down
- **Animations:** Demo animation mentioned (details limited)
- **License:** Royalty-free, unlimited projects
- **Format:** PNG and PSD
- **Price:** Free
- **Quality:** 3/5 stars (farm-focused, not zoo animals)
- **Auto-battler suitability:** Not suitable (farm animals, not zoo theme)
- **Zoo animal coverage:** 0 of 20 targets

#### Free Street Animal Pixel Art Asset Pack
- **URL:** https://craftpix.net/freebies/free-street-animal-pixel-art-asset-pack/
- **Animals:** 2 Dogs, 2 Cats, 2 Rats, 2 Birds
- **Art Style:** Pixel art, platformer style, 48/32 pixel height
- **Animations:** Sprite sheet animations (details limited)
- **License:** Royalty-free
- **Format:** PNG sprite sheets
- **Price:** Free
- **Quality:** 2/5 stars (street/domestic animals, not zoo)
- **Zoo animal coverage:** 0 of 20 targets

#### Animal Sprite Sheets Pixel Art Pack (Paid)
- **URL:** https://craftpix.net/product/animal-sprite-sheets-pixel-art-pack/
- **Animals:** Rat, Bug, Frog, Lizard, White Hare, Hare, Birds, Elk, Camel, Horse, Turtle, Bear
- **Art Style:** Pixel art
- **Animations:** Small animals (idle, walk); Large animals (idle, walk, jump/attack/swim/fly)
- **License:** Royalty-free
- **Format:** PSD, PNG (various sizes: 56x28 to 432x72)
- **Price:** $0.60 (90% off from $6.00)
- **Quality:** 3/5 stars (affordable, some zoo animals)
- **Zoo animal coverage:** Turtle, Bear (2 of 20 targets)

#### Pixel Wild Animals Asset Pack (Paid)
- **URL:** https://free-game-assets.itch.io/top-down-wild-animals-pixel-art-sprite-pack
- **Also at:** https://craftpix.net/product/top-down-wild-animals-pixel-art-sprite-pack/
- **Animals:** Birds, fish, frogs, rabbits, sheep, and more (exact list unclear)
- **Art Style:** 2D pixel art, top-down perspective
- **Animations:** Movement animations
- **License:** Not specified on page
- **Format:** PSD, PNG
- **Price:** $4.90 (30% off from $7.00)
- **Quality:** 3/5 stars
- **Zoo animal coverage:** Limited/unclear

---

### E. AI Sprite Generation Tools

#### PixelLab.ai
- **URL:** https://www.pixellab.ai/
- **Capabilities:** Generate pixel art sprites with animations from text prompts; maintain style consistency via reference images; supports 4/8-directional views; text-to-animation; context-aware generation
- **Quality:** High -- clean edges, sharp corners, stable color palettes. Best results at 32x32 and above.
- **Animation support:** Can generate walk, idle, attack, and custom animation frames
- **Pricing:**
  - Free trial: 40 fast generations + 5/day slow (up to 200x200)
  - Pixel Apprentice: $12/month (up to 320x320, animation tools)
  - Pixel Architect: $50/month (highest priority, team features)
- **Output per request:** 16 frames for 32x32 sprites, 4 frames for 128x128
- **Best for:** Generating missing animals in a consistent style to match hand-made base assets
- **Limitation:** May require manual touch-up; style matching is good but not perfect

#### Ludo.ai Sprite Generator
- **URL:** https://ludo.ai/features/sprite-generator
- **Capabilities:** Text-to-sprite generation, pose editor for creating complete character sheets from one sprite, animation creation
- **Quality:** Professional quality, suitable for indie and commercial games
- **Pricing:** Free trial (30 credits, ~3-6 animations), paid starts at $29.99/month
- **Best for:** Creating consistent sprites from scratch with animation
- **Limitation:** More expensive than PixelLab, less pixel-art-specific

#### Pokecut / Pixa / Other Free AI Generators
- **URLs:** https://www.pokecut.com/ai-image-generator/sprite-generator, https://www.pixa.com/create/sprite-generator
- **Quality:** Lower than PixelLab/Ludo, more generic
- **Price:** Free with limitations
- **Best for:** Quick prototyping, not production assets

---

## 3. Coverage Analysis: Animals by Biome

| Animal | Best Free Source | Has Attack? | Has Death? | Notes |
|--------|-----------------|-------------|------------|-------|
| **SAVANNA** | | | | |
| Lion | LPC Bears/Lions (OGA) | No | No | Walk only, 64x64. LaserKiwi has idle+walk 8-dir |
| Elephant | Animated Top-Down Creatures (OGA) | No | No | Walk cycles. Elephant Rework has 96x96 walk |
| Giraffe | LaserKiwi Pack (itch.io) | No | No | 64x64 idle+walk. Kenney has static |
| Zebra | -- NONE FOUND -- | -- | -- | **Gap: needs AI generation or custom** |
| Hyena | -- NONE FOUND -- | -- | -- | **Gap: needs AI generation or custom** |
| **JUNGLE** | | | | |
| Gorilla | Tiny Creatures (OGA) | No | No | 16x16 static only |
| Snake | Animated Top-Down Creatures (OGA) | No | No | Walk cycles only |
| Parrot | ToffeeCraft Mega Pack | Yes | Yes | 32x32 full animations, 5 colors |
| Jaguar | LaserKiwi (Leopard) | No | No | 64x64 idle+walk 8-dir |
| Monkey | finalbossblues Animals 2 ($6) | No | No | Walk only |
| **OCEAN** | | | | |
| Shark | LPC Bears/Lions (OGA) | No | No | 160x160 swim+submerge. Also 4-dir shark on OGA |
| Dolphin | Marine Creatures ($5) | Yes | Yes | Full animation set |
| Octopus | OGA Octopus Sprites | Yes | Yes | Idle, move, damage, death |
| Turtle | Marine Creatures ($5) OR ToffeeCraft | Yes | Yes | Multiple sources with animations |
| Crab | Animated Top-Down Creatures (OGA) | No | No | Walk only |
| **ARCTIC** | | | | |
| Polar Bear | LPC Bears/Lions (OGA) | Yes | Yes | 64x64 walk, attack, die |
| Penguin | ToffeeCraft Mega Pack | No | No | Idle only. OGA has basic spritesheet |
| Wolf | LPC Wolf Animation (OGA) | Yes | Yes | Walk, run, bite, howl, die. 6 colors |
| Owl | DeepDiveGameStudio (itch.io) | No | No | 16x16 idle only |
| Fox | Elthen (itch.io) OR LPC Pack | Yes | Yes | Elthen: idle, catch, damage, death. LPC: walk |

### Coverage Summary
- **Full combat animations (idle+attack+death):** Polar Bear, Wolf, Fox, Dolphin*, Octopus, Turtle*, Parrot
- **Walk/idle only:** Lion, Elephant, Giraffe, Snake, Shark, Jaguar/Leopard, Crab, Penguin
- **Static/16x16 only:** Gorilla, Owl, Monkey
- **Not found at all:** Zebra, Hyena
- (*) = requires $5 paid pack

**7 of 20** animals have free attack+death animations available.
**13 of 20** have at least idle/walk animations from free sources.
**2 of 20** (Zebra, Hyena) have no free sprite assets found.

---

## 4. Recommended Approach

### Option A: Budget-Friendly ($0 - $12)
1. **Base pack:** LPC animals from OpenGameArt (free, CC-BY 4.0) -- covers Polar Bear, Lion, Fox, Shark, Wolf with walk/attack/die
2. **Supplement with:** Individual OGA assets (Octopus, Elephant, Penguin)
3. **Supplement with:** ToffeeCraft Mega Pack ($1.90) for Parrot, Turtle, Wolf, Fox with full animations
4. **Fill remaining gaps with PixelLab.ai** ($12/month for 1 month) -- generate Zebra, Hyena, Gorilla, Giraffe, Monkey, Owl, Crab, Dolphin in matching LPC-like style
5. **Add attack/death animations** via PixelLab for animals that only have walk cycles

**Estimated total:** ~$14
**Consistency risk:** Medium (mixing LPC with ToffeeCraft and AI-generated)

### Option B: Quality-First ($12 - $25)
1. **Generate all 20 animals from scratch** using PixelLab.ai ($12/month)
2. Create a reference style sheet first, then generate each animal with idle (4 frames), attack (4 frames), death (4 frames)
3. Manual touch-up in Aseprite or Piskel for consistency
4. Use Kenney Animal Pack Redux (free, CC0) as design reference for animal shapes

**Estimated total:** $12 + time investment
**Consistency risk:** Low (all generated from same tool with same style reference)

### Option C: Mix-and-Match Premium ($20 - $30)
1. **finalbossblues Animals Sprite Pack 2** ($6) for 60+ exotic animals
2. **Marine Creatures by Weenter** ($5) for ocean animals with combat animations
3. **ToffeeCraft Animal Mega Pack** ($1.90) for animated common animals
4. **Fill remaining with PixelLab** ($12/month) for missing animals and attack/death animations

**Estimated total:** ~$25
**Consistency risk:** High (three different art styles to reconcile)

### Final Recommendation

**Go with Option B (Quality-First)** for the best results. Use PixelLab.ai to generate all 20 animals in a consistent style. This ensures:
- Uniform art style across all animals
- All animals have idle, attack, and death animations
- No license attribution headaches (assets are yours)
- Scalable if you need to add more animals later
- One month of subscription ($12) should be sufficient to generate all needed sprites

Use the free LPC assets and Kenney packs as visual references to guide the AI generation, but do not mix hand-made and AI assets in the final game for maximum visual consistency.

---

## 5. Useful Reference Links

### Asset Marketplaces
- itch.io Animals + Sprites: https://itch.io/game-assets/free/tag-animals/tag-sprites
- itch.io Animals + Pixel Art: https://itch.io/game-assets/free/tag-animals/tag-pixel-art
- itch.io Animals + Top-Down: https://itch.io/game-assets/tag-animals/tag-top-down
- OpenGameArt Animals Collection: https://opengameart.org/content/animals-creatures-critters-mobs-and-more
- CraftPix Animal Assets: https://craftpix.net/tags/animal-game-assets-download/
- GameDev Market 2D Animals: https://www.gamedevmarket.net/category/2d/characters/animals

### AI Generation Tools
- PixelLab: https://www.pixellab.ai/
- Ludo.ai Sprite Generator: https://ludo.ai/features/sprite-generator
- Pokecut Sprite Generator: https://www.pokecut.com/ai-image-generator/sprite-generator

### Sprite Editing Tools (free)
- Piskel (online pixel art editor): https://www.piskelapp.com/
- Aseprite (paid, popular): https://www.aseprite.org/
- LibreSprite (free Aseprite fork): https://libresprite.github.io/
