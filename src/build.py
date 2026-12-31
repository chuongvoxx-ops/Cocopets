#!/usr/bin/env python3
"""Concatenate head.html + styles.css + body.html + js/*.js into one page.

Writes ../pocket-pet.html (production) and ../test.html (adds the window.__pp test hook).
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)

def rd(p):
    with open(os.path.join(HERE, p), encoding='utf-8') as f:
        return f.read()

HOOK = ("window.__pp = { get PETPAINT() { return PETPAINT; }, get PETSTORE() { return PETSTORE; }, get PetReady() { return PetReady; }, get PTH() { return PTH; }, get PetPics() { return PetPics; }, get BODY_SHAPES() { return BODY_SHAPES; }, get GLM() { return typeof GLM !== 'undefined' ? GLM : null; }, get PetGL() { return typeof PetGL !== 'undefined' ? PetGL : null; }, get st() { return st; }, get reduceMotion() { return reduceMotion; }, set reduceMotion(v) { reduceMotion = !!v; }, arc, beginPlay, closeArcade, togglePause, openMap, closeMap, arcFinish, GAMES, "
        "gem: { gemDrops, bankGems, gemRoll, gemNeeded, gemEvoHint, gemSourceText, GEM_DROP, bossStarChance }, "  # v480 MG: (startStage, WORLDS gone with the mini-games)
        "get mapOpen() { return mapOpen; }, GFX, shadeC, DunArt, DunWorld, get RiftEvil() { return typeof RiftEvil !== 'undefined' ? RiftEvil : null; }, DunAI, DunBoss, genFloor, floorDef, switchPet, "
        "AnimaArt, AnimaPortrait, ANIMAS, ANIMA_ORDER, DunFiend, FiendBeast, FiendToon, FIENDS, FIEND_DEFS, fiendFor, resonanceOf, animaKitFor, openRunTeam, pairResonance, animaSecond, ascendCinematic, RESONANCE_STAGE, openEggShop, startAdopt, BIOMES, BIOME_ORDER, HIGH_MON, HIGH_ACT_ORDER, TOWER_TOP, MON, BOSSES, POWERS, STAGES, petSVG, makeGenome, newPetFields, evolveLine, cleanForm, fuseChild, openFusion, openCrystalShop, fusePets, buyCrystals, buyFusionStone, fusePick, fuseRoll, openCard, closeSheet, openDev, fuseUpChance, fuseAll, sameKindGroups, pityLeft, PITY_N, get sheetKind() { return sheetKind; }, get fuseSel() { return fuseSel; }, packPet, unpackPet, mulberry32, evolveForm, legRange, legLayout, legScale, petRigHTML, startRift, startGate, riftDef, RIFTS, RIFT_BY_ID, RIFT_PLAN, riftState, RIFT_GATES, renderRift, riftOpen, gateOpen, dunFloorOpen, towerCap, ELEM_LIST, ELEM_MOVES, espikeName, ESPIKE, FK, TK, IK, makeGenome, abilityElement, e8Of, hex2hsl, DunWorld, PROP_EXT: window.PROP_EXT, BIOMES, innateAbility, petAbility, formOf, petElement, elemParse, elemAbility, elemLock, elemId, ELEM_IMPL, deckFits, rollFloorRules, DUN_CURSES, DUN_BOONS_M, DUN_BANES_M, DUN_BOONS_P, KEY_KINDS, loadRig, makeRig, loadSprites, petRaster, petSnap, legendStage, magicCircleSVG, makeLeg, legWing, petGeom, arm30Anchor, drawPetFull /* v596 AW */, ARM30_2D /* v608 AA (tests) */, drawPetSprite, drawPetRig, glowSprite, beamSprite, dun: { startDungeon, setMapTab, renderDungeon, openCards, openGiftShop, "
        "buyGift, playGiftCeremony, rollGiftBox, applyGiftBox, petKit, petCombat, floorDef, genFloor, CARDS, CARD_IDS, SLOTS, "
        "equipCard, get tab() { return mapTab; } }, partyPets, STAR_POOLS, starKit, get skillsK() { return typeof SKILLS_K !== 'undefined' ? SKILLS_K : null; }, DunStar, rollStars, summonGenome, starsOf, rarityOf, openSummon, doSummon, PROP_EL, DunResidue, renderWorld, TownArt, GAIA, saveLocalNow, fusePets, openFusion, openAnimas, openPocket, petsChanged, togglePartyPet, petElement, E8, E8_ORDER, REACTIONS, DunReact, "
        "quickStart(name) { st = newState(name || 'Pip', makeGenome()); st.welcome = 1; st.login = { m: dayKey(Date.now()).slice(0, 7), n: 0, last: dayKey(Date.now()), seen: dayKey(Date.now()) }; hatchedThisSession = true; awayMs = 0; loadedSavedAt = st.savedAt; st.lastGiftDay = dayKey(Date.now()); introEl.hidden = true; splashEl.hidden = true; startGame(true); return st; }, "
        "anima: { animaRecognise, unsealAnima, equipAnima, animaK, renderAnimas }, "
        "team: { openTeam, renderTeam, teamPet, teamToggleParty, teamLead, cardsPet, accPet, get teamUid() { return teamUid; }, get stage() { return typeof teamStage !== 'undefined' ? teamStage : null; } }, "
        # v460 META: twins, the hub and double-tap, the packs and the checkout, the fusion chance
        "meta: { twinResolve, TWIN_CHANCE, TWIN_MSG, TWIN_RNG, eggTwinCheck, twinOwedCheck, doSummon, playGiftCeremony, STONE_PACKS, CRYSTAL_PACKS, STORE_CFG, storePrice, buyStonePack, Checkout, crystalPackTap, mockPay, crystalTestBuy, testBuy, openMockCheckout, openCrystalShop, fuseUpChance, fuseUpFull, fusePets, fuseAll, fuseAllToggle, fuseAllList, sameKindGroups, fuseWith, openFusion, renderFusion, get fuseSel() { return fuseSel; }, set fuseSel(v) { fuseSel = v; }, openHub, hubSetArea, hubPlayAs, runPlayAs, HUB_DBL, get hubArea() { return hubArea; }, openCard, openPocket, sheetEl, switchPet, petCount, inParty, get runLeadUid() { return runLeadUid; } }, "
        "acc: { rollAccessory, accStats, accBank, accRarityWeights, accName, accLines, accSVG, ACC_R, ACC_TYPES, ACC_MAIN, ACC_BAG /* v591 AR (tests/_armour.js) */, openAccs, renderAccs, accEquip, accTakeOff, accScrap, accScrapLow, accWearer, accRowHTML }, sanitize, serialize, "
        "shop: { openShop, renderShop, shopBuy, SHOP_ITEMS, feedPet, foodXP, foodEffect, bondFoodXP, bondInfo, SNACKS, SPECIAL_FOODS, FOOD_DROPS, BOSS_FOOD, dunXpNeed, fuseStonesFor }, "
        "get retro() { return typeof retro !== 'undefined' ? retro : null; }, get music() { return typeof music !== 'undefined' ? music : null; }, get nidhogg() { return typeof NIDHOGG_MODEL !== 'undefined' ? NIDHOGG_MODEL : null; }, nidhoggPreview: (o) => (typeof NIDHOGG_MODEL !== 'undefined' ? NIDHOGG_MODEL.preview(o) : null), get susano() { return typeof SUSANO_MODEL !== 'undefined' ? SUSANO_MODEL : null; }, get fenrir() { return typeof FENRIR_MODEL !== 'undefined' ? FENRIR_MODEL : null; }, get belladonna() { return typeof BELLADONNA_MODEL !== 'undefined' ? BELLADONNA_MODEL : null; }, get jaws() { return typeof JAWS_MODEL !== 'undefined' ? JAWS_MODEL : null; }, __extra: (typeof __PP_EXTRA === 'function' ? __PP_EXTRA() : null) };")

def artifact_skip():
    """(v424) the files the Claude artifact build leaves out (src/artifact-skip.txt: Rifts 03-11, due to be rebuilt), to stay
    under the artifact's 16 MB limit; the website build and the test builds keep them all (a test build of the artifact's
    set: --test-only NAME.html --lite)"""
    p = os.path.join(HERE, 'artifact-skip.txt')
    if not os.path.isfile(p): return set()
    with open(p, encoding='utf-8') as f:
        names = {l.strip() for l in f if l.strip() and not l.lstrip().startswith('#')}
    # (v630 AF-stage) a line may be a pattern (30*.js: every Ancient Forest file, those there and those to come); a pattern
    # that matches nothing is no error, a plain name that does not exist still is
    import fnmatch
    pats = {n for n in names if any(ch in n for ch in '*?[')}
    files = [f for f in os.listdir(os.path.join(HERE, 'js')) if f.endswith('.js')]
    names = (names - pats) | {f for f in files for q in pats if fnmatch.fnmatchcase(f, q)}
    missing = [n for n in names if not os.path.isfile(os.path.join(HERE, 'js', n))]
    assert not missing, 'artifact-skip.txt names files that do not exist: %s' % missing
    return names

def build(test, web=False, lite=None):
    if lite is None: lite = not test and not web   # (the artifact build is the lite one)
    skip = artifact_skip() if lite else set()
    parts = [rd('head.html'), '<style>\n', rd('styles.css'), '</style>\n\n', rd('body.html'), '<script>\n(() => {\n\'use strict\';\n']
    # (v375) the Claude build carries the loading screens' pictures inside it: a page there cannot load files beside it
    # (v425) no longer: the artifact build now leaves the pictures out (about 2 MB as base64) and the page loads them from the
    # artifact's asset store (/_blob/..., LOAD_PICS.BLOB in 12b; the page declares the assets capability); set
    # EMBED_LOAD_PICS=1 in the environment to carry them inside the page again
    if not test and not web and os.environ.get('EMBED_LOAD_PICS') == '1':
        import base64
        ld = os.path.join(os.path.dirname(HERE), 'assets', 'loading')
        if os.path.isdir(ld):
            pics = {}
            for n in sorted(os.listdir(ld)):
                if n.endswith('.jpg'):
                    with open(os.path.join(ld, n), 'rb') as f:
                        pics[n[:-4]] = 'data:image/jpeg;base64,' + base64.b64encode(f.read()).decode('ascii')
            import json
            parts.append('/* ===== the loading pictures (Claude build) ===== */\nconst LOAD_PICS_DATA = ' + json.dumps(pics) + ';\n')
    # (the songs are left out of every build now: the website plays them from files beside the page, and the Claude
    #  build carries none at all, to stay well under the artifact size limit; an empty MUSIC_DATA keeps the player quiet)
    js = sorted(f for f in os.listdir(os.path.join(HERE, 'js')) if f.endswith('.js') and f != '05a-music-data.js' and f not in skip)
    for f in js:
        if f == '05b-music.js' and not web:
            parts.append('/* ===== no songs in this build ===== */\nconst MUSIC_DATA = {};\n')
        parts.append('/* ===== %s ===== */\n' % f)
        parts.append(paint_v(rd('js/' + f), js) if f == '02b4g-pet-store.js' else rd('js/' + f))
        parts.append('\n')
    if test:
        parts.append('/* ===== test hook ===== */\n' + HOOK + '\n\n')
    parts.append('})();\n</script>\n\n')
    html = ''.join(parts)
    if not test:
        assert '__pp' not in html, 'test hook leaked into production build'
    return html

def paint_v(src, js):
    """(v662) the mark a pet's kept paintings carry: made from the painter's own files, so paintings an older painter made are never shown"""
    import hashlib
    h = hashlib.sha1()
    for f in js:
        if f == '02-pet-art.js' or f.startswith('02b'):
            h.update(rd('js/' + f).encode('utf-8'))
    assert src.count("'__PAINT_V__'") == 1
    return src.replace("'__PAINT_V__'", "'" + h.hexdigest()[:10] + "'")

def minify(html):
    """(v375) the Claude build's script with its comments and spacing taken out (esbuild, when this machine has it; names and
    syntax untouched): about a third smaller, so the page loads faster and stays well inside the artifact size limit.
    (v474c) now also minifySyntax + minifyIdentifiers (locals renamed; top-level names kept, as the script is not a module;
    nothing in the code uses eval/with/new Function or function names): ~790 KB smaller again (16.02 -> 15.24 MB with v475's tree);
    _an-all, summon, _gg-walk and the Rift 05/06/07 smokes pass on a minified test build"""
    import subprocess, tempfile
    tool = os.environ.get('ESBUILD_JS', '/opt/npm-tools/node_modules/esbuild')
    if not os.path.isdir(tool):
        return html
    a = html.index('<script>\n') + len('<script>\n'); b = html.rindex('</script>')
    with tempfile.TemporaryDirectory() as d:
        src = os.path.join(d, 'in.js'); out = os.path.join(d, 'out.js')
        with open(src, 'w', encoding='utf-8') as f: f.write(html[a:b])
        js = "const e=require(%r),fs=require('fs');fs.writeFileSync(%r,e.transformSync(fs.readFileSync(%r,'utf8'),{minifyWhitespace:true,minifySyntax:true,minifyIdentifiers:true,legalComments:'none',target:'esnext',charset:'utf8'}).code)" % (tool, out, src)
        try:
            subprocess.run(['node', '-e', js], check=True, timeout=180)
        except Exception as e:
            print('minify skipped:', e); return html
        with open(out, encoding='utf-8') as f: code = f.read()
    return html[:a] + code + html[b:]

def webstrip(html):
    """(v627) the website's script without its comments and extra spacing (jsstrip.py, pure Python: the Pages build installs
    nothing): about 26% less to download (gzip 11.3 -> 8.4 MB at v626). Names and code are untouched. If the stripper can't
    read the script safely it keeps it whole. NOSTRIP=1 in the environment builds the full script."""
    if os.environ.get('NOSTRIP') == '1':
        return html
    import jsstrip
    a = html.index('<script>\n') + len('<script>\n'); b = html.rindex('</script>')
    try:
        code = jsstrip.strip(html[a:b])
    except ValueError as e:
        print('web strip skipped:', e); return html
    return html[:a] + code + '\n' + html[b:]

def build_web(dist):
    """The website build (GitHub Pages): no built-in songs; the full-quality songs are copied beside the page."""
    import shutil
    os.makedirs(os.path.join(dist, 'music'), exist_ok=True)
    # (the page's opening: in Claude, the artifact viewer wraps the page in this itself; on the web the page must bring it:
    # standards mode, the phone's width as the page's width, and the same small reset. (v376) No viewport-fit=cover: Chrome
    # on the iPhone reported the notch's and the home bar's insets inside an ordinary tab, below its own address bar, so the
    # page's padding for them pushed the town's HUD ~60 px down and left a band under it; without cover a tab's insets are 0)
    shell = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
             '<meta name="viewport" content="width=device-width,initial-scale=1">'
             '<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
             'html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}'
             'img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n')
    with open(os.path.join(dist, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(shell + webstrip(build(False, web=True)) + '\n</body></html>\n')
    if '--test' in sys.argv:   # (a copy with the test hooks, for checking the website build in a browser)
        with open(os.path.join(dist, 'test.html'), 'w', encoding='utf-8') as f:
            f.write(shell + build(True, web=True) + '\n</body></html>\n')
    src = os.path.join(os.path.dirname(HERE), 'assets', 'music')
    if os.path.isdir(src):
        for n in os.listdir(src):
            shutil.copy(os.path.join(src, n), os.path.join(dist, 'music', n))
    # (v372) the loading screens' pictures, beside the page (loading/*.jpg)
    lsrc = os.path.join(os.path.dirname(HERE), 'assets', 'loading')
    if os.path.isdir(lsrc):
        os.makedirs(os.path.join(dist, 'loading'), exist_ok=True)
        for n in os.listdir(lsrc):
            shutil.copy(os.path.join(lsrc, n), os.path.join(dist, 'loading', n))
    # (v591 AR) the wearable armour atlas, beside the page (armour/armour-atlas.webp and its PNG fallback: 03b2 ARM_ATLAS)
    asrc = os.path.join(os.path.dirname(HERE), 'assets', 'armour')
    if os.path.isdir(asrc):
        os.makedirs(os.path.join(dist, 'armour'), exist_ok=True)
        for n in os.listdir(asrc):
            shutil.copy(os.path.join(asrc, n), os.path.join(dist, 'armour', n))
    # (v593 HG) the headgear atlas, beside the page (headgear/headgear-atlas.webp and its PNG fallback: 03b3 HG_ATLAS)
    hsrc = os.path.join(os.path.dirname(HERE), 'assets', 'headgear')
    if os.path.isdir(hsrc):
        os.makedirs(os.path.join(dist, 'headgear'), exist_ok=True)
        for n in os.listdir(hsrc):
            shutil.copy(os.path.join(hsrc, n), os.path.join(dist, 'headgear', n))
    # (v604 AK) the Anklets' ring atlas and menu pictures, beside the page (anklets/anklets-atlas.webp + PNG, anklets/icon-ANxx.webp: 20b5b)
    ksrc = os.path.join(os.path.dirname(HERE), 'assets', 'anklets')
    if os.path.isdir(ksrc):
        os.makedirs(os.path.join(dist, 'anklets'), exist_ok=True)
        for n in os.listdir(ksrc):
            shutil.copy(os.path.join(ksrc, n), os.path.join(dist, 'anklets', n))
    # (v691) the boy Assassin's bodies and pictures, beside the page (hero/b1.js, hero/boy-a1.webp ...: 31y1 load, 31y3 pic)
    bsrc = os.path.join(os.path.dirname(HERE), 'assets', 'hero')
    if os.path.isdir(bsrc):
        os.makedirs(os.path.join(dist, 'hero'), exist_ok=True)
        for n in os.listdir(bsrc):
            shutil.copy(os.path.join(bsrc, n), os.path.join(dist, 'hero', n))
    # (v615) the Anima artworks used as their menu pictures (anima/<key>.webp: 02g AnimaPortrait.artURL)
    msrc = os.path.join(os.path.dirname(HERE), 'assets', 'anima')
    if os.path.isdir(msrc):
        os.makedirs(os.path.join(dist, 'anima'), exist_ok=True)
        for n in os.listdir(msrc):
            shutil.copy(os.path.join(msrc, n), os.path.join(dist, 'anima', n))
    # (v712) the world map's paintings (gaia/<name>.webp: 23c GAIA)
    gsrc = os.path.join(os.path.dirname(HERE), 'assets', 'gaia')
    if os.path.isdir(gsrc):
        os.makedirs(os.path.join(dist, 'gaia'), exist_ok=True)
        for n in os.listdir(gsrc):
            shutil.copy(os.path.join(gsrc, n), os.path.join(dist, 'gaia', n))
    # (forest-stream) the Ancient Forest's baked overview (forest/<ix>_<iy>.bin: 30d4 AF_OVER; tools/forest/over-pack.py)
    fsrc = os.path.join(os.path.dirname(HERE), 'assets', 'forest')
    if os.path.isdir(fsrc):
        os.makedirs(os.path.join(dist, 'forest'), exist_ok=True)
        for n in os.listdir(fsrc):
            shutil.copy(os.path.join(fsrc, n), os.path.join(dist, 'forest', n))
    # (v716) the Summon screen's two pictures and its lettering (summon/<name>: 22c)
    qsrc = os.path.join(os.path.dirname(HERE), 'assets', 'summon')
    if os.path.isdir(qsrc):
        os.makedirs(os.path.join(dist, 'summon'), exist_ok=True)
        for n in os.listdir(qsrc):
            shutil.copy(os.path.join(qsrc, n), os.path.join(dist, 'summon', n))
    # (v717) the shop's three pictures and its items (shop/<name>: 22d)
    qsrc = os.path.join(os.path.dirname(HERE), 'assets', 'shop')
    if os.path.isdir(qsrc):
        os.makedirs(os.path.join(dist, 'shop'), exist_ok=True)
        for n in os.listdir(qsrc):
            shutil.copy(os.path.join(qsrc, n), os.path.join(dist, 'shop', n))
    open(os.path.join(dist, '.nojekyll'), 'w').close()

if __name__ == '__main__':
    if '--web' in sys.argv:
        dist = os.path.join(OUT, 'dist')
        build_web(dist)
        print('dist/index.html %d bytes' % os.path.getsize(os.path.join(dist, 'index.html')))
        sys.exit(0)
    if '--test-only' in sys.argv:   # (only a test build, to a file of your own: --test-only NAME.html, for work beside other builds)
        name = sys.argv[sys.argv.index('--test-only') + 1]
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            T = build(True, lite='--lite' in sys.argv)
            f.write(minify(T) if '--min' in sys.argv else T)
        print('%s written' % name)
        sys.exit(0)
    prod = minify(build(False))
    with open(os.path.join(OUT, 'pocket-pet.html'), 'w', encoding='utf-8') as f:
        f.write(prod)
    with open(os.path.join(OUT, 'test.html'), 'w', encoding='utf-8') as f:
        f.write(build(True))
    print('pocket-pet.html %d bytes, %d lines' % (len(prod.encode('utf-8')), prod.count('\n')))
