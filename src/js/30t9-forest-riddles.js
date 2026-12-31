/* ---------- AF_RIDDLE: the owl's ten riddles (docs/FOREST-TRIALS.md, part B) ----------
     DATA   Q: [step band 1..3, 'r' a riddle | 'w' about the game's own world, the question, the right answer, three wrong ones]. The right one stands first here
            and never on the page: the four are laid out anew each time. Every fact about the world is one the game itself tells (tests/_forest-riddles.js names
            where). Steps 1..3 ask of band 1, 4..6 of 1 and 2, 7..8 of 2 and 3, 9..10 of band 3; one question of three is about the world; what was asked
            lately is not asked again while others are left.
     PAGE   the statue speaks: a sheet of dark glass, its three eyes over the words, four large answers. From step 6 a gentle clock of 30 s.
     GAME   a wrong answer (or no answer in time) calls thirty beasts of the land; when they have fallen the owl asks its next. After three questions and
            every fight won the relic is cleared. ---------- */
const AF_RIDDLE = (() => {
  'use strict';
  const Q = [
    /* ---- band 1 ---- */
    [1, 'r', 'I follow you all through a sunny day, yet I never make a sound. When a cloud comes over I am gone. What am I?', 'Your shadow', 'Your name', 'A bee', 'The wind'],
    [1, 'r', 'I have a face but no eyes, and two hands but no fingers. I run all day and never leave the wall. What am I?', 'A clock', 'A painting', 'A door', 'A spider'],
    [1, 'r', 'Call across the valley and I will answer, always with your own words. What am I?', 'An echo', 'A parrot', 'A letter', 'A bell'],
    [1, 'r', 'I stand tall when I am young and short when I am old. A breath can end me. What am I?', 'A candle', 'A tree', 'A snowman', 'A king'],
    [1, 'r', 'The more of me you take, the more of me you leave behind you on the path. What am I?', 'Footsteps', 'Pebbles', 'Berries', 'Coins'],
    [1, 'r', 'I have a bed but never sleep, and a mouth but never eat. What am I?', 'A river', 'A bear', 'A tent', 'A cave'],
    [1, 'r', 'I am full of holes from end to end, and still I can carry water. What am I?', 'A sponge', 'A bucket', 'A net', 'A cup'],
    [1, 'r', 'I grow wetter and wetter the more I dry you. What am I?', 'A towel', 'The sun', 'A fire', 'A cloud'],
    [1, 'r', 'I have many teeth and never bite. I only want to tidy your fur. What am I?', 'A comb', 'A saw', 'A wolf', 'A zip'],
    [1, 'r', 'I am a little round house with no door and no window. One day someone will knock from the inside. What am I?', 'An egg', 'A tent', 'A shell', 'A box'],
    [1, 'r', 'I fall from the sky and I never get hurt. The flowers thank me for it. What am I?', 'Rain', 'A star', 'A leaf', 'A feather'],
    [1, 'r', 'White I came down in the night. The children gave me a nose and a hat. By spring I will be a puddle. What am I?', 'A snowman', 'A cloud', 'A lamb', 'A ghost'],
    [1, 'r', 'I have pages but I am no king. I have a spine but no bones. Open me and I will take you far away. What am I?', 'A book', 'A map', 'A ship', 'A tree'],
    [1, 'r', 'I have one eye and a long thread for a tail. I mend what is torn. What am I?', 'A needle', 'A snake', 'A kite', 'A hook'],
    [1, 'r', 'By day you will not find us, though we have not moved. At night we are all over the sky. What are we?', 'The stars', 'Bats', 'Clouds', 'Moths'],
    [1, 'r', 'It has a neck but no head, and it wears a cork for a hat. What is it?', 'A bottle', 'A swan', 'A shirt', 'A drum'],
    [1, 'r', 'I walk on my belly and carry my house on my back. Where I have been I leave a silver road. What am I?', 'A snail', 'A turtle', 'A worm', 'A crab'],
    [1, 'r', 'I have wings, though I am no bird. I drink from flowers, and I was once a caterpillar. What am I?', 'A butterfly', 'A bee', 'A bat', 'A gecko'],
    [1, 'r', 'It goes up when the rain comes down. You carry it, and it keeps you dry. What is it?', 'An umbrella', 'A river', 'A boat', 'A snail'],
    [1, 'r', 'You throw away my outside, you eat my inside, and then you throw away my middle. What am I?', 'An ear of corn', 'A cake', 'An egg', 'A nut'],
    [1, 'w', 'Red coral grows upon my brow. I scrape the ground twice before I charge. Which beast of the Ancient Forest am I?', 'Brinebuck', 'Lockclaw', 'Reedvolt', 'Veilwing'],
    [1, 'w', 'I carry one great claw and one small one. Come round to the small side if you dare. Which beast am I?', 'Lockclaw', 'Capback', 'Saltstilt', 'Cinderquill'],
    [1, 'w', 'Three mushrooms ride on my back, and you should not stand behind me when they swell. Which beast am I?', 'Capback', 'Brinebuck', 'Reedvolt', 'Lockclaw'],
    [1, 'w', 'My tail is a fan of charcoal, and five hot quills fly out of it. Which beast am I?', 'Cinderquill', 'Veilwing', 'Capback', 'Saltstilt'],
    [1, 'w', 'I stand on long legs in the shallows and strike twice with an orange bill. Which beast am I?', 'Saltstilt', 'Brinebuck', 'Lockclaw', 'Cinderquill'],
    [1, 'w', 'Fire meets water, and a white cloud leaps up between them. What is this reaction called?', 'Vaporise', 'Freeze', 'Magma', 'Blizzard'],
    [1, 'w', 'Water first, then ice, and the monster stands as still as a statue. Which reaction is this?', 'Freeze', 'Melt', 'Mist', 'Mire'],
    [1, 'w', 'It has cracked out of its egg this very day, tiny and curious. What is the first stage of a Cocopet called?', 'Hatchling', 'Sprout', 'Junior', 'Guardian'],
    [1, 'w', 'How many Cocopets may walk together in one party?', 'Four', 'Two', 'Six', 'Ten'],
    [1, 'w', 'One of these is not among the eight elements of the Cocopets. Which one?', 'Metal', 'Wind', 'Ice', 'Thunder'],
    [1, 'w', 'I am a church that sank below the waves, tower and bells and all. Which Rift am I?', 'The Drowned Belfry', 'The Pale Aurora', 'The Hollow Moon', 'The Yuggoth Engine'],
    [1, 'w', 'I am the ground you begin on, all sand and salt wind, the first land of the Ancient Forest. Which land am I?', 'Sunward Strand', 'Crown of Rain', 'Lantern Fen', 'Orchid Boughs'],
    /* ---- band 2 ---- */
    [2, 'r', 'The more you take away from me, the bigger I grow. What am I?', 'A hole', 'A fire', 'A debt', 'A hill'],
    [2, 'r', 'It belongs to you, and yet your friends use it far more often than you do. What is it?', 'Your name', 'Your bed', 'Your shoes', 'Your nose'],
    [2, 'r', 'I am so easily broken that you need only speak. What am I?', 'Silence', 'Glass', 'Ice', 'An egg'],
    [2, 'r', 'Feed me and I live. Give me a drink and I die. What am I?', 'Fire', 'A fish', 'A flower', 'A frog'],
    [2, 'r', 'I hold cities without houses, forests without trees and seas without a drop of water. What am I?', 'A map', 'A dream', 'A desert', 'A mirror'],
    [2, 'r', 'I am lighter than a feather, yet the strongest wrestler cannot hold me for ten minutes. What am I?', 'Your breath', 'A bubble', 'A hair', 'A moth'],
    [2, 'r', 'I am always on my way and never arrive. When you wake up I have a new name. What am I?', 'Tomorrow', 'The postman', 'The tide', 'Winter'],
    [2, 'r', 'I show you everything that stands before me, but left is right and right is left. What am I?', 'A mirror', 'A window', 'A painting', 'An eye'],
    [2, 'r', 'I hang from the roof all winter with my head down. The warmer it gets the thinner I grow. What am I?', 'An icicle', 'A bat', 'A lamp', 'A rope'],
    [2, 'r', 'I have a hundred legs of wood, and I lie still while the great iron beast runs over me. What am I?', 'A railway', 'A forest', 'A ladder', 'A caterpillar'],
    [2, 'r', 'My rings are not gold, and nobody wears them. Count them and you know my age. What am I?', 'A tree', 'A bell', 'A snake', 'Saturn'],
    [2, 'r', 'I cross the water without getting wet and I never leave either shore. What am I?', 'A bridge', 'A boat', 'A swan', 'A cloud'],
    [2, 'r', 'I spin a home from my own body. It is made to catch, not to keep out. Who am I?', 'A spider', 'A silkworm', 'A bird', 'A weaver'],
    [2, 'r', 'First you see me, and only then you hear my brother. The farther off I am, the later he comes. What am I?', 'Lightning', 'The moon', 'An owl', 'The sun'],
    [2, 'r', 'I am thrown out when I am needed and pulled in when I am not. What am I?', 'An anchor', 'An old coat', 'A guest', 'A net'],
    [2, 'r', 'I have seven colours and no weight. Walk toward me and I walk away. What am I?', 'A rainbow', 'A peacock', 'A flag', 'A butterfly'],
    [2, 'r', 'One of me is nothing much. A thousand of us fill a cup, and with enough time we wear down mountains. What am I?', 'A drop of water', 'An ant', 'A seed', 'A snowflake'],
    [2, 'r', 'I keep the whole hour in my waist. Turn me on my head and I begin again. What am I?', 'An hourglass', 'A drummer', 'A wasp', 'A bucket'],
    [2, 'r', 'Buried in the dark, I am not dead. Give me rain, and I will push the earth aside with one green finger. What am I?', 'A seed', 'A mole', 'A treasure', 'A worm'],
    [2, 'r', 'Two brothers live on either side of a hill. They see the whole world, and never each other. What are they?', 'Your eyes', 'Your feet', 'The sun and moon', 'Two trees'],
    [2, 'w', 'My belly is a great bell, violet rings break around me, and I am made of Dark. Which lord of the forest am I?', 'Hollow Cantor', 'Raku', 'Thornwake', 'Sirocca'],
    [2, 'w', 'I leave red palm prints on the stones, and I play with fire. Which lord of the forest am I?', 'Raku', 'Vesperax', 'Nacrecoil', 'Orivane'],
    [2, 'w', 'Where I have flown the air is cut in two by my forked tail. Which lord of the forest am I?', 'Sirocca', 'Thornwake', 'Hollow Cantor', 'Nacrecoil'],
    [2, 'w', 'Fine pearls float in my wake, and I am a dragon of the river. Which lord of the forest am I?', 'Nacrecoil', 'Orivane', 'Raku', 'Vesperax'],
    [2, 'w', 'Molten rock wells up where two elements meet. Which two make Magma?', 'Earth and Fire', 'Fire and Wind', 'Water and Earth', 'Dark and Fire'],
    [2, 'w', 'The light is swallowed, and for a moment there is neither day nor night. Which two elements make an Eclipse?', 'Dark and Light', 'Dark and Fire', 'Light and Ice', 'Dark and Wind'],
    [2, 'w', 'I am the First Cataclysm, a ram with fire in his chest, the Anima of Aries. Who am I?', 'Samael', 'Michael', 'Gabriel', 'Leviathan'],
    [2, 'w', 'A whale of pearl and glacier ice carries a masked oracle on its back. Which Anima is it?', 'Leviathan', 'Abaddon', 'Belial', 'Raphael'],
    [2, 'w', 'Wings unfold, and from this stage on a Cocopet may call two Animas. Which stage is it?', 'Guardian', 'Sprout', 'Junior', 'Adept'],
    [2, 'w', 'I wear gold whiskers, I love to play, and I slide along the path of lightning. Which beast am I?', 'Reedvolt', 'Saltstilt', 'Capback', 'Brinebuck'],
    [2, 'w', 'I hang below a leaf like an orchid. Pink hearts on the ground show where I will land. Which beast am I?', 'Veilwing', 'Cinderquill', 'Lockclaw', 'Reedvolt'],
    [2, 'w', 'I was swallowed by the sand together with a road and a fossil jaw. Which Rift am I?', 'The Mouth Beneath the Dunes', 'The Garden of Unborn Stars', 'The Hollow Moon', 'The Drowned Belfry'],
    /* ---- band 3 ---- */
    [3, 'r', 'If you have me, you want to share me. If you share me, you have me no longer. What am I?', 'A secret', 'A cake', 'A song', 'A friend'],
    [3, 'r', 'You must give me before you can keep me, and if you break me nothing falls to the floor. What am I?', 'A promise', 'A vase', 'A gift', 'A rule'],
    [3, 'r', 'The rich lack me, the poor have me, and if you eat me you will starve. What am I?', 'Nothing', 'Bread', 'Hope', 'Dust'],
    [3, 'r', 'I pull down towers, I turn boys into grandfathers, and I have never lifted a hand. What am I?', 'Time', 'A giant', 'The wind', 'Fire'],
    [3, 'r', 'The more of me there is, the less you see. What am I?', 'Darkness', 'Water', 'Light', 'Noise'],
    [3, 'r', 'I am born in an instant and I tell every story, yet I have no tongue. Black on white I wait for eyes. What am I?', 'Writing', 'Smoke', 'A crow', 'Snow'],
    [3, 'r', 'I go up and never come down, however much you would like me to. What am I?', 'Your age', 'A balloon', 'A ladder', 'Smoke'],
    [3, 'r', 'I drove a thousand years through the rock without a hammer, and I carved a hall no king ever ordered. What am I?', 'Water', 'A mole', 'A miner', 'Lightning'],
    [3, 'r', 'My kings rule nothing, my queens never speak, and I am cut every evening without a drop of blood. What am I?', 'A pack of cards', 'A castle', 'A loaf of bread', 'A rose garden'],
    [3, 'r', 'I can fill a whole room and take up no space at all. A finger is enough to call me. What am I?', 'Light', 'Air', 'A giant', 'Dust'],
    [3, 'r', 'My father is warm and bright, yet I am dark and cold to look at. I climb without feet, and I make eyes weep. What am I?', 'Smoke', 'Night', 'Rain', 'An onion'],
    [3, 'r', 'All of us stand in one row and wear the same coat, but only one is struck at a time. Then we sing. What are we?', 'Piano keys', 'Soldiers', 'Drums', 'Trees'],
    [3, 'r', 'I am taken from a mine and shut up in wood, and I never get out. Yet nearly everyone uses me to speak. What am I?', 'The lead of a pencil', 'A diamond', 'A coal', 'A golden ring'],
    [3, 'r', 'I have no voice, yet I tell you to stop. I have no heart, yet I turn red. What am I?', 'A traffic light', 'An apple', 'An angry king', 'A sunset'],
    [3, 'r', 'Turn us over and we have open mouths. Fill us in the morning, empty us at night. What are we?', 'Shoes', 'Cups', 'Nests', 'Bells'],
    [3, 'r', 'We are a crowd of brothers in one small dark box. Rub the head of one of us and he shines, but he will not come home again. What are we?', 'Matches', 'Bees', 'Pearls', 'Pencils'],
    [3, 'r', 'I am yours from the first day. You will carry me to every door, but you can see me only in glass or water. What am I?', 'Your face', 'Your shadow', 'Your heart', 'Your name'],
    [3, 'r', 'I was yesterday\u2019s tomorrow, and I will be tomorrow\u2019s yesterday. What am I?', 'Today', 'Midnight', 'The past', 'A birthday'],
    [3, 'r', 'Everything I touch I make like myself. I never sleep, but one night of rain can put me to bed. What am I?', 'A forest fire', 'Gold', 'A river', 'The frost'],
    [3, 'r', 'Two mothers and two daughters share three apples, and each has a whole one. How can that be?', 'They are a grandmother, a mother and a daughter', 'One of them is asleep', 'One apple is cut in half', 'They found a fourth apple'],
    [3, 'w', 'We are two minds in one body, a flame named Lux and a frost named Umbra. Which Anima are we?', 'Raziel', 'Bahamut', 'Uriel', 'Asmodeus'],
    [3, 'w', 'Twelve have a sign of the zodiac and I am the judge of them. Six wings carry me. Who is the thirteenth Anima?', 'Bahamut', 'J\u00f6rmungandr', 'Mammon', 'Michael'],
    [3, 'w', 'Four towers for legs and a citadel on my back: I am the World Pillar. Which Anima am I?', 'Belial', 'Raphael', 'Gabriel', 'Abaddon'],
    [3, 'w', 'I rise under an artificial moon and lift the sea into the sky. Whose last word is the Ninth Tide?', 'Abaddon', 'Leviathan', 'J\u00f6rmungandr', 'Samael'],
    [3, 'w', 'Seven stingers, seven curses, and I am in no hurry. Which Anima am I?', 'Asmodeus', 'Belial', 'Mammon', 'Uriel'],
    [3, 'w', 'I am a sepulchre where the same few seconds come round for ever. Which Rift am I?', 'The Sepulchre of Borrowed Hours', 'The Library of Unwritten Lives', 'The Pale Aurora', 'The Cathedral of Uncreation'],
    [3, 'w', 'My keepers are bound in ink and paper, and one of them is a bookwyrm. Which Rift am I?', 'The Library of Unwritten Lives', 'The Yuggoth Engine', 'The Garden of Unborn Stars', 'The Drowned Belfry'],
    [3, 'w', 'Take the ochre hooves, the moss and the great wedge of basalt. Which lord of the forest have you followed?', 'Thornwake', 'Sirocca', 'Hollow Cantor', 'Vesperax'],
    [3, 'w', 'Gold forks are burnt into the leaves, and the sky still crackles. Which lord of the forest came this way?', 'Orivane', 'Nacrecoil', 'Thornwake', 'Raku'],
    [3, 'w', 'I am the last and the highest land of the Ancient Forest, and I wear the weather for a hat. Which land am I?', 'Crown of Rain', 'Kitebone Roost', 'The Sunhole', 'Veilfall Stair'],
    [3, 'w', 'Ice and thunder strike the same foe, and it splits like glass. What is this reaction called?', 'Fracture', 'Overload', 'Electrocute', 'Prism'],
    [3, 'w', 'I am the last stage of a Cocopet, with an aura and a halo and a trail of stars. What am I called?', 'Celestial', 'Mythic', 'Adept', 'Guardian'],
  ];

  /* ======================= which three ======================= */
  const BANDS = [null, [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 2], [1, 2, 2], [2, 2, 2], [2, 2, 3], [2, 3, 3], [3, 3, 3], [3, 3, 3]], LATE = [];
  const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  /* the four answers of question i, laid out anew: { i, q, world, a: [4], right: which of them } */
  function deal(i, R) { const q = Q[i], o = shuffle([0, 1, 2, 3], R); return { i, q: q[2], world: q[1] === 'w', band: q[0], a: o.map(k => q[3 + k]), right: o.indexOf(0) }; }
  function pick(n, R) { const B = shuffle((BANDS[Math.max(1, Math.min(10, n | 0))]).slice(), R).sort((a, b) => a - b), w = Math.floor(R() * 3), out = [];
    B.forEach((b, k) => { const t = k === w ? 'w' : 'r', all = Q.map((q, i) => i).filter(i => Q[i][0] === b && Q[i][1] === t && !out.includes(i)); let L = all.filter(i => !LATE.includes(i)); if (!L.length) { let best = null; for (const i of LATE) if (all.includes(i)) { best = i; break; } L = [best == null ? all[0] : best]; } out.push(L[Math.floor(R() * L.length)]); });
    for (const i of out) { const k = LATE.indexOf(i); if (k >= 0) LATE.splice(k, 1); LATE.push(i); } while (LATE.length > 48) LATE.shift(); return out.map(i => deal(i, R)); }

  /* ======================= the page ======================= */
  const CSS = `.afr{position:absolute;inset:0;z-index:40;display:flex;align-items:flex-end;justify-content:center;padding:12px 10px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(180deg,rgba(10,6,24,0) 20%,rgba(10,6,24,.46) 62%,rgba(10,6,24,.72));opacity:0;transition:opacity .28s;touch-action:none;-webkit-user-select:none;user-select:none;font-family:inherit}
.afr.on{opacity:1}.afr-c{position:relative;width:min(520px,100%);max-height:calc(100% - 20px);overflow:auto;box-sizing:border-box;padding:38px 16px 16px;border-radius:24px;color:#F6F2FF;background:linear-gradient(160deg,rgba(74,60,128,.80),rgba(30,22,64,.88) 46%,rgba(14,9,34,.93));box-shadow:0 18px 50px rgba(4,2,16,.6),0 0 46px rgba(150,105,255,.24),inset 0 1px 0 rgba(255,255,255,.34),inset 0 0 0 1px rgba(214,196,255,.17);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);transform:translateY(26px);transition:transform .34s cubic-bezier(.2,.9,.3,1.1)}
.afr.on .afr-c{transform:none}.afr-w{position:relative;width:min(520px,100%)}.afr-eyes{position:absolute;left:50%;top:-42px;width:176px;height:74px;margin-left:-88px;z-index:2;pointer-events:none;filter:drop-shadow(0 6px 12px rgba(4,2,16,.55))}
.afr-eyes .e{transform-origin:center;transform-box:fill-box;animation:afrB 5.4s infinite}.afr-eyes .e.t{animation-delay:.12s}@keyframes afrB{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}
.afr-face{position:absolute;left:50%;top:-122px;width:232px;height:172px;margin-left:-116px;z-index:2;pointer-events:none;filter:drop-shadow(0 8px 12px rgba(4,2,16,.5))}.afr.has .afr-eyes{display:none}.afr.has .afr-c{padding-top:56px}.afr-n{display:flex;justify-content:center;gap:9px;margin:0 0 9px}.afr-n i{width:26px;height:4px;border-radius:3px;background:rgba(214,196,255,.22);transition:background .3s,box-shadow .3s}.afr-n i.now{background:#C9A6FF;box-shadow:0 0 10px rgba(190,150,255,.9)}.afr-n i.ok{background:#FFE09A;box-shadow:0 0 9px rgba(255,214,120,.8)}.afr-n i.no{background:#FF8F9E}
.afr-q{margin:0 2px 14px;min-height:78px;display:grid;place-items:center;text-align:center;font-size:18px;line-height:1.42;font-weight:600;letter-spacing:.005em;text-wrap:balance}
.afr-a{display:grid;grid-template-columns:1fr 1fr;gap:10px}.afr-a.long{grid-template-columns:1fr}.afr-a button{position:relative;min-height:60px;padding:9px 12px;border:0;border-radius:17px;color:#FBF9FF;font:inherit;font-size:16px;font-weight:700;line-height:1.22;cursor:pointer;background:linear-gradient(170deg,rgba(255,255,255,.17),rgba(255,255,255,.05) 55%,rgba(180,150,255,.10));box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 0 0 1px rgba(214,196,255,.20),0 4px 12px rgba(4,2,16,.32);transition:transform .12s,background .2s,box-shadow .2s,opacity .25s;-webkit-tap-highlight-color:transparent}
.afr-a button:active{transform:scale(.97)}.afr-a button:focus-visible{outline:3px solid #E3D2FF;outline-offset:2px}@media(hover:hover){.afr-a button:hover{background:linear-gradient(170deg,rgba(255,255,255,.26),rgba(200,170,255,.20))}}
.afr-a.done button{cursor:default;opacity:.36}.afr-a.done button.ok{opacity:1;background:linear-gradient(170deg,rgba(255,240,190,.62),rgba(232,176,72,.42));box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 0 24px rgba(255,214,120,.55)}.afr-a.done button.no{opacity:.95;background:linear-gradient(170deg,rgba(255,150,165,.42),rgba(170,40,70,.40));box-shadow:inset 0 0 0 1px rgba(255,170,182,.55),0 0 20px rgba(255,90,120,.35)}
.afr-t{height:4px;margin:14px 6px 0;border-radius:3px;background:rgba(214,196,255,.16);overflow:hidden}.afr-t i{display:block;height:100%;width:100%;border-radius:3px;background:linear-gradient(90deg,#9A74F2,#E6D4FF);transform-origin:left}.afr-t.few i{background:linear-gradient(90deg,#F2A65A,#FFE09A)}
.afr-s{margin:12px 0 0;min-height:20px;text-align:center;font-size:14px;line-height:1.35;color:#D9CDF6}.afr-s.ok{color:#FFE5A8}.afr-s.no{color:#FFC2CA}@media(max-height:640px){.afr-face{transform:scale(.62);transform-origin:50% 100%;top:-136px}.afr.has .afr-c{padding-top:42px}}@media(max-height:560px){.afr-q{min-height:0;font-size:16px;margin-bottom:10px}.afr-a button{min-height:48px}}@media(max-height:460px){.afr{padding-bottom:8px}.afr-w,.afr-c{width:min(690px,100%)}.afr-c{padding:30px 14px 8px}.afr-q{font-size:15.5px;line-height:1.34;margin-bottom:8px}.afr-a,.afr-a.long{grid-template-columns:1fr 1fr;gap:8px}.afr-t{margin-top:9px}.afr-s{margin-top:6px}}@media(prefers-reduced-motion:reduce){.afr,.afr-c,.afr-eyes .e{animation:none;transition:none}}`;
  /* its three eyes looking over the page's edge */
  const EYES = '<svg class="afr-eyes" viewBox="0 0 176 74" aria-hidden="true"><defs><radialGradient id="afrE"><stop offset="0" stop-color="#FFF"/><stop offset=".3" stop-color="#E9DAFF"/><stop offset=".72" stop-color="#9A62FF"/><stop offset="1" stop-color="#3B1A92"/></radialGradient><linearGradient id="afrG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9A3BC"/><stop offset="1" stop-color="#504A68"/></linearGradient><radialGradient id="afrL"><stop offset="0" stop-color="#B98BFF" stop-opacity=".75"/><stop offset="1" stop-color="#B98BFF" stop-opacity="0"/></radialGradient></defs><path d="M6 4C34 12 62 20 88 38 114 20 142 12 170 4 166 34 152 48 136 54L88 72 40 54C24 48 10 34 6 4Z" fill="url(#afrG)" stroke="#231B3A" stroke-width="2"/><path d="M14 11C42 20 66 28 88 45 110 28 134 20 162 11" fill="none" stroke="#C9A6FF" stroke-width="2.2" stroke-linecap="round" opacity=".85"/><g class="glo"><circle cx="58" cy="43" r="30" fill="url(#afrL)"/><circle cx="118" cy="43" r="30" fill="url(#afrL)"/><circle cx="88" cy="20" r="20" fill="url(#afrL)"/></g><g stroke="#B99757" stroke-width="3"><circle class="e" cx="58" cy="43" r="14.5" fill="url(#afrE)"/><circle class="e" cx="118" cy="43" r="14.5" fill="url(#afrE)"/><circle class="e t" cx="88" cy="21" r="8.5" fill="url(#afrE)"/></g><path d="M80 57L88 72 96 57Z" fill="#8E6B3A" stroke="#231B3A" stroke-width="1.6"/></svg>';
  let PAGE = null; const escH = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  /* show one dealt question: k of 3, marks: what became of the others; answer(j) is called once with the choice */
  function show(d, k, marks, timed, answer) {
    shut(true); if (typeof document === 'undefined' || !document.createElement) return null; if (!document.getElementById('afrCss')) { const s = document.createElement('style'); s.id = 'afrCss'; s.textContent = CSS; document.head.appendChild(s); }
    const el = document.createElement('div'), long = d.a.some(a => a.length > 22); el.className = 'afr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `Riddle, question ${k + 1} of 3`);
    el.innerHTML = `<div class="afr-w">${EYES}<canvas class="afr-face" aria-hidden="true"></canvas><div class="afr-c"><div class="afr-n" aria-hidden="true">${[0, 1, 2].map(i => `<i class="${i === k ? 'now' : marks[i] === 1 ? 'ok' : marks[i] === 0 ? 'no' : ''}"></i>`).join('')}</div><p class="afr-q" id="afrQ">${escH(d.q)}</p><div class="afr-a${long ? ' long' : ''}">${d.a.map((a, j) => `<button type="button" data-j="${j}">${escH(a)}</button>`).join('')}</div>${timed ? '<div class="afr-t" aria-hidden="true"><i></i></div>' : ''}<p class="afr-s" role="status"></p></div></div>`;
    let used = false; const t0 = performance.now(), choose = j => { if (used || performance.now() - t0 < 350) return; used = true; answer(j); };
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'wheel']) el.addEventListener(n, e => e.stopPropagation(), { passive: true }); el.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button[data-j]'); if (b) choose(+b.dataset.j); });
    const keys = e => { if (!PAGE || PAGE.el !== el || (typeof arc !== 'undefined' && arc && arc.paused)) return; if (e.key === 'Escape') return; const B = [...el.querySelectorAll('button[data-j]')], at = B.indexOf(document.activeElement); e.stopImmediatePropagation(); if (e.key >= '1' && e.key <= '4') { e.preventDefault(); choose(+e.key - 1); } else if (/^Arrow/.test(e.key)) { e.preventDefault(); const s = e.key === 'ArrowUp' ? (long ? -1 : -2) : e.key === 'ArrowDown' ? (long ? 1 : 2) : e.key === 'ArrowLeft' ? -1 : 1; B[((at < 0 ? 0 : at + s) + 4) % 4].focus(); } else if (e.key === 'Enter' || e.key === ' ') { if (at >= 0) { e.preventDefault(); choose(at); } } };
    window.addEventListener('keydown', keys, true); const box = document.getElementById('arcade') || document.body; box.appendChild(el); void el.offsetWidth; el.classList.add('on');
    /* the statue's own face, painted from its model (30t7); the drawn eyes only where there is no such picture */
    const fc = el.querySelector('.afr-face'), k2 = Math.min(3, window.devicePixelRatio || 1), fx = fc.getContext('2d'); fc.width = 232 * k2; fc.height = 172 * k2; let last = -1, raf = 0, mad = 0;
    const paint = now => { raf = 0; if (!el.isConnected || typeof AF_RELIC === 'undefined' || !AF_RELIC.face) return; raf = requestAnimationFrame(paint); if (now - last < 48 && last >= 0) return; const dt = last < 0 ? 0 : (now - last) / 1000; last = now; mad = Math.max(0, Math.min(1, mad + (el.dataset.mad ? dt * 3.4 : -dt))); fx.setTransform(k2, 0, 0, k2, 0, 0); fx.clearRect(0, 0, 232, 172); if (AF_RELIC.face(fx, 116, 150, 186, now / 1000, mad)) el.classList.add('has'); }; paint(performance.now());
    PAGE = { el, d, off() { window.removeEventListener('keydown', keys, true); }, clock(u) { const t = el.querySelector('.afr-t'); if (t) { t.firstChild.style.transform = `scaleX(${Math.max(0, u).toFixed(3)})`; t.classList.toggle('few', u < 0.3); } }, tell(j) { used = true; el.querySelector('.afr-a').classList.add('done'); el.querySelectorAll('button[data-j]').forEach((b, i) => { b.disabled = true; if (i === d.right) b.classList.add('ok'); else if (i === j) b.classList.add('no'); }); const s = el.querySelector('.afr-s'), ok = j === d.right; s.textContent = ok ? 'The stone nods. That is right.' : j == null ? 'The sand has run out. The eyes flare!' : 'No. The eyes flare!'; s.classList.add(ok ? 'ok' : 'no'); const n = el.querySelector('.afr-n i.now'); if (n) n.className = ok ? 'ok' : 'no'; if (!ok) { el.dataset.mad = '1'; const g = el.querySelector('.glo'); if (g) g.style.filter = 'hue-rotate(80deg) brightness(1.5)'; } }, choose };
    return PAGE; }
  function shut(now) { const P = PAGE; if (!P) return; PAGE = null; P.off(); P.el.classList.remove('on'); P.el.style.pointerEvents = 'none'; if (now) P.el.remove(); else setTimeout(() => P.el.remove(), 320); }

  /* ======================= the game ======================= */
  const FOES = 30, CLOCK = 30;
  function make(T) { const R = () => T.dice.next(), L = pick(T.n, R), marks = [], timed = T.n >= 6, first = [0.7]; let k = 0, mode = 'wait', w = first[0], left = 0, due = 0, clock = CLOCK, flare = 0;
    const snd = (a, b, c, d) => { try { T.snd('note', a, b, c, d); } catch (e) {} };
    const ask = () => { mode = 'ask'; clock = CLOCK; show(L[k], k, marks, timed, j => answered(j)); snd(392, 0.16, 'sine', 0.10); };
    function answered(j) { if (mode !== 'ask') return; const ok = j === L[k].right; marks[k] = ok ? 1 : 0; if (PAGE) PAGE.tell(j); mode = ok ? 'right' : 'wrong'; w = ok ? 1.35 : 2.1; if (ok) { snd(659, 0.12, 'sine', 0.13); snd(988, 0.20, 'sine', 0.11); } else { snd(147, 0.30, 'sawtooth', 0.10); try { T.X.shake && T.X.shake(4, 0.3); } catch (e) {} } }
    const next = () => { k++; if (k >= 3) { mode = 'over'; T.win(); } else { mode = 'wait'; w = 0.55; } };
    /* thirty of them, never more than a dozen at a time */
    function call() { if (left <= 0) return; const on = T.foes().length, most = 9 + Math.ceil(T.n / 3); let n = Math.min(most - on, due, 2); while (n-- > 0) { const p = T.spot(T.r * 0.55, T.r * 0.98, 3) || { x: T.x, y: T.y }, m = T.foe('land', p.x, p.y, { role: 'hunt', hp: 0.85, on: () => { left--; } }); if (!m) break; due--; try { T.X.part({ kind: 'smoke', x: p.x, y: p.y - 0.2, vx: 0, vy: -0.6, life: 0.5, max: 0.5, size: 0.5, color: 'rgba(190,150,255,' }); } catch (e) {} } }
    let beat = 0;
    return {
      get k() { return k; }, get mode() { return mode; }, get left() { return left; }, get due() { return due; }, get card() { return L[k]; }, answer: answered,
      update(dt) { flare = Math.max(0, flare - dt * 0.12);
        if (mode === 'wait') { w -= dt; if (w <= 0) ask(); }
        else if (mode === 'ask') { if (timed) { clock -= dt; if (PAGE) PAGE.clock(clock / CLOCK); if (clock <= 0) answered(null); } }
        else if (mode === 'right') { w -= dt; if (w <= 0) { shut(); next(); } }
        else if (mode === 'wrong') { w -= dt; if (w <= 0) { shut(); mode = 'fight'; left = due = FOES; flare = 1; T.say('THE STONE IS ANGRY', 'Beat thirty beasts, then it asks again', '#D9B8FF', 2.4); } }
        else if (mode === 'fight') { beat -= dt; if (beat <= 0) { beat = 0.28; call(); if (due > 0 && !T.foes().length && left > due) left = due; } if (due <= 0 && !T.foes().length) left = 0; if (left <= 0) next(); } },
      over(c) { if (mode !== 'fight' && mode !== 'wrong') return; const G = T.made.trials && T.made.trials.glow; if (!G) return; const z = T.X.Tz(), x = T.X.sx(T.x), y = T.X.sy(T.y), f = (0.55 + 0.35 * flare) * (T.calm ? 1 : 0.85 + 0.15 * Math.sin(T.t * 9)); c.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { G(c, x + s * z * 0.145, y - z * 0.81, z * 0.34, '#FF7AA8', f); G(c, x + s * z * 0.145, y - z * 0.81, z * 0.13, '#FFF0F6', f); } G(c, x, y - z * 0.965, z * 0.22, '#FF7AA8', f); },
      hud(c) { if (mode !== 'fight') return; const b = T.made.trials && T.made.trials.bar; if (b) b(c, left / FOES, '#C9A6FF', `${left} ${left === 1 ? 'beast' : 'beasts'} left`); },
      goal: () => (mode === 'fight' ? `Beat the beasts: ${left} left` : `Question ${Math.min(3, k + 1)} of 3`),
      stop() { mode = 'over'; shut(); },
    }; }
  /* the page alone, without a stage (tests, the coordinator): three questions of step n, wrong ones simply counted */
  function open(n, done) { const L = pick(n, Math.random), marks = []; let k = 0; const ask = () => show(L[k], k, marks, false, j => { const ok = j === L[k].right; marks[k] = ok ? 1 : 0; PAGE.tell(j); setTimeout(() => { shut(); k++; if (k < 3) ask(); else if (done) done(marks.every(Boolean)); }, 1400); }); ask(); return L; }
  if (typeof AF_TRIALS !== 'undefined' && AF_TRIALS.game) AF_TRIALS.game('riddle', make, { arena: true, reach: 1.9 });
  return { Q, BANDS, pick, deal, show, shut, open, make, FOES, CLOCK, LATE, get page() { return PAGE; } };
})();
