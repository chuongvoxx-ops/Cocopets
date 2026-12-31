/* ---------- PT_GUIDE_TEXT: what Tilly says while one plays (v720; docs/POCKET-TOWN.md, "Tilly at your shoulder") ----------
   say    { moment: [line, ...] }: she speaks to the one who holds the phone; every line is true for this game and short enough to be read in three seconds (78 letters at most)
   lands  { rift: [first land, second, third] }: said once each, the first time one stands there
   town   { stop: line }: said once each, at a stop's door
   plain  { moment: [line, ...] }: the notebook's own notes, for a traveller who walks without her
   KEEP: a line's place in its list is its number in the save (st.pt.g): add new ones at the end of a list, never in between. ---------- */
const PT_GUIDE_TEXT = (() => {
  const say = {
    first: ['I’m the light, by the way. The small one. I’ll stay by your shoulder.'],
    stage: ['New floor, same us. The goal is written under the little map.', 'Green glow on the floor is the way out. Gold glow is what it wants first.', 'The map up there only draws what we’ve walked. So let’s walk.', 'If we fall, only this floor starts over. The ones before it stay done.', 'Break the pots. Nobody has ever sent us a bill.', 'I’ll keep out of the way of your thumbs.', 'You steer, I’ll point. It’s worked so far.', 'Another door. They do keep making them for us.'],
    boss: ['That long bar is all health. There are more of them underneath. Rude, I know.', 'Big ones always show you the floor before they hit it. Watch the red.', 'It’s waiting for you to walk in. They’re very polite about that.', 'Dodge late, right as it lands. Time slows down and you hit much harder.', 'When it’s stunned, spend everything. It takes half as much again.', 'You’ve got a whole party. Swap before somebody falls, not after.', 'I’ll be behind your head. For moral support.'],
    warn: ['Red floor means move. I don’t make the rules. I just read them.', 'That red shape filled up, and then it hurt. Those two are friends.', 'Step out of the red first. Hit things second.', 'The dodge button rolls you right through a blow. Try it on the next red.', 'It’s all right. Next time the floor blushes, we leave.'],
    hp: ['You’re low. Pots and chests can have something pink and helpful in them.', 'That’s the thin end of your health bar. Let somebody else step in.', 'Careful. I can point at a lot of things, but not at more health.', 'Back off a little. Nobody up there is counting your steps.', 'Breathe. Dodge first. Win second.'],
    limit: ['Your big button just changed. That’s the Limit Break. Press it when it counts.', 'Ten ultimates, all saved up. That button’s been waiting for you.', 'The Limit Break is ready. It keeps, even to the next floor.', 'Go on. It’s the shiny one.'],
    mp: ['Out of magic. Plain hits bring it back. Waiting doesn’t.', 'The big buttons are empty. Tap the plain one for a bit.', 'No magic? Hit something small. It’s how you fill up.'],
    gate: ['That way’s shut until the floor is done. The gold glow knows what’s missing.', 'Shut. It isn’t being mean. It’s waiting for something.', 'The door won’t move yet. The list under the map says why.'],
    puzzle: ['A thinking floor. Stand still beside a thing to use it.', 'No rush here. Puzzles never bite first. Well. Hardly ever.', 'If it glows gold, it’s next. That’s nearly the whole secret.'],
    chest: ['Ooh. A chest. Hit it until it gives up.', 'There’s a chest right there. I’m not saying anything. I’m just circling it.', 'Chest! Somebody left that for exactly us.', 'I’ve never once seen what they do with an unopened chest. Let’s not find out.'],
    exit: ['The way’s open. Follow the green.', 'All done here. The green glow is the door. Take your time.', 'That’s this floor finished. It’ll stay finished, too.'],
    idle: ['Still there? I am.', 'You can put us down for a minute. I’ll keep the light on.', 'If your tea’s ready, go. The pause button’s in the corner.', 'I like the music on this bit.', 'I can see your thumbs from here. Good thumbs.', 'I had a whole speech for this floor. It was mostly about pots.', 'Sometimes I wonder who draws all these floors. They’re very thorough.', 'You always stop where the view’s good.', 'I don’t get tired. I just get quieter.', 'You do the hard part, you know. I only ever point.'],
    again: ['Again? I liked your second try.', 'Same floor, new you.', 'We know what it does now. It still doesn’t know what we do.', 'That one doesn’t count. I’ve asked myself, and I agree.', 'You kept the coins, at least. Falling down pays quite well.', 'Nobody saw but me, and I was looking the other way.'],
    down: ['One of us needs a sit-down. The next one’s already in.', 'Somebody’s down. We’re not. Keep moving.', 'As long as one of you stands, the floor isn’t lost.'],
    level: ['Level up! I felt that in my wings.', 'You got bigger. On the inside, mostly.', 'A new level. I’d clap, but I’m holding the light.'],
    perfect: ['That dodge! Did you see it slow down? Do that all day.', 'Perfect dodge. Now hit back, quick, while it’s slow.', 'You waited for it. That was lovely.'],
    lost: ['This way, I think. I’ll fly ahead a bit.', 'We’ve gone round twice. Follow my light.', 'It’s over here. You’d have found it. I’m only faster.', 'Lost? Me neither. This way.'],
    elite: ['The big one gives the orders. The rest just work here.', 'That’s a lot of them. Backs to a wall, or keep running in a circle.'],
    sealed: ['Closed. Listen. You can hear how quiet it is.', 'That’s one more sky put back. You’re getting good at endings.', 'Another seal. I count them at night, instead of sheep.', 'It’s shut, and we’re all still here. Home?', 'You did that. I held the light, but you did that.'],
    tower: ['The Tower goes up, so we go up. I never said it was clever.', 'Every tenth floor has somebody large on it. Just so you know.', 'Count the floors if you like. I stopped when my toes ran out.', 'Some rifts only open once you’ve climbed high enough in here.'],
    forest: ['The Ancient Forest. No energy, no hurry. My favourite sort of place.', 'Coming here costs nothing but the afternoon.', 'You can put your phone down in here. The trees won’t mind.'],
    trial: ['This one’s guarding the gate. It only wants to know if you mean it.', 'A guardian. Strong, but very bad at hiding what it’s about to do.'],
    town: ['No red floors in town. I checked.', 'I can fly ahead if you tap the map and pick a place.', 'We could just walk. I like it when we just walk.', 'Everybody here has something to say. Most of it’s about soup.', 'You’ve got people who wave at you now. That’s new.', 'A meal lasts fifteen minutes out there. Eat before a hard floor.', 'The save’s fine. I looked. You’re all still in it.', 'I like it here. I keep forgetting it’s small.'],
    night: ['The lamps are on. Somebody goes round and does them all by hand.', 'Late, isn’t it? In here, I mean. I can’t see your window.'],
  };
  const lands = {
    belfry: ['The Drowned Belfry. The tide comes in and goes out. Mostly in.', 'The old foundry. Somebody made every one of these bells by ear.', 'The storm galleries. Hold on to something. I’m holding on to you.'],
    garden: ['A garden where nothing hatched. Walk softly between the eggs.', 'A conservatory with no glass. The moths don’t seem to have noticed.', 'The thorn walks. Same as roses, but with opinions.'],
    dunes: ['The buried road. It goes on underneath, the whole way down.', 'Rust as far as I can see. Which isn’t far. I’m very short.', 'Barrows by moonlight. I’ll be extra bright, all right?'],
    sepulchre: ['No clocks in here. It’s the first thing I looked for.', 'An orrery, half asleep. Don’t wake the planets.', 'The corner kennels. Something in here likes corners. Stay round.'],
    aurora: ['An iceberg, split like bread. Mind the wind.', 'The frozen stair. Stay loose. Snow does what it likes here.', 'White all the way up. If you lose me, look for the warm bit.'],
    yuggoth: ['A ship’s hull, torn right open. Nobody at the desk.', 'The coolant vaults. Everything hums. It’s nearly a tune.', 'It’s melting down in here. I’d walk briskly.'],
    library: ['A library! Please don’t set fire to it. I know what you’re like.', 'A story nobody finished. I always wonder who stopped, and why.', 'Gold on every shelf. I bet nobody ever reads those ones.'],
    caldera: ['All ash and warm stones. Good for the feet, I’d think.', 'A foundry under a mountain. They must have had lovely toast.', 'The heart of the fire. I’m a light and even I’m too warm.'],
  };
  const town = {
    1: 'The Heartclock. If you’re ever lost, start again from here.', 4: 'The Great Bow. Pull it, and we’re off to the next rift.', 6: 'The Star Archive. They’re writing you down. Nicely, I think.',
    7: 'The Lab. Friends go in small and come out with more wings.', 10: 'The Practice Ring. You can miss as often as you like in there.', 12: 'The Little Theatre. I always cry at the bit with the hat.',
    13: 'The Fold. Good place for a new hat. You’d suit a hat.', 14: 'Bellows and Bite. Bring the smith what you found. Even the odd bits.', 19: 'The Copper Ladle. Soup first. Everything else after soup.',
    20: 'Sunbasket. I once sat in the plums. They sold me as a plum.', 21: 'The Ribbon Bakery. Breathe in. That’s free.', 23: 'The Honey Orchard. The bees and I have an agreement.',
    27: 'The Third Bell. It doesn’t ring often. You can feel it wanting to.', 28: 'Your house. Yours. I still think that’s wonderful.', 31: 'The Shed Antler. If it’s big and it’s been seen, it’s on that wall.',
    32: 'Seedlight Gate. The forest’s on the other side, for as long as you like.', 34: 'The Prism Gallery. Everybody comes out of there blinking.', 36: 'Patchwork Hall. Come here to choose who walks with us.',
  };
  const plain = {
    boss: ['Note: watch the floor. It marks every big blow first.'], warn: ['Note: leave the red ground before it fills.', 'Note: the dodge button rolls through a blow.'], hp: ['Note: health is low. Swap, or step back.', 'Note: pots and chests can hold health.'],
    limit: ['Note: the Limit Break is ready.'], mp: ['Note: plain hits bring magic back.'], gate: ['Note: this way opens when the floor’s goal is done.'], puzzle: ['Note: stand still beside a thing to use it.'], exit: ['Note: the green glow is the way on.'],
    again: ['Note: finished floors stay finished. Try this one again.'], lost: ['Note: the goal is under the map. Gold glow marks the next step.'],
  };
  return { say, lands, town, plain };
})();
