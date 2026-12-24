// The pet is a Tolang program. It keeps its state in a channel nobody else can
// name, waits for letters on `pet`, and answers each one. src/pet.js starts it
// with the saved numbers, sends the letters and stores what it leaves behind.
// Every rule about needs, limits and growth is in this text and nowhere else.

const list = values => Object.entries(values).map(([key, value]) => `"${key}" -> ${value}`).join(', ');

/** The program with today's numbers written in. `notes` are its comments in the reader's language. */
export function petSource({needs, stats, gained}, notes = {}) {
  const note = key => notes[key] ? `  // ${notes[key]}` : '';
  return `let pet: cont;${note('box')}
let home, today, turn in {${note('hidden')}
  home ! #{${list(needs)},
    ${list(stats)}}
  today ! #{${list(gained)}}
  for i in 0..4 { turn ! i }${note('turn')}

  sync fn keep (v) { return if v > 100 then 100 else if v < 0 then 0 else v }
  sync fn fade (v, n) { return if v - n > 10 then v - n else if v < 10 then v else 10 }
  sync fn change (p, hunger, mood, energy) {
    p.set("hunger", keep(p.get("hunger") + hunger))
    p.set("mood", keep(p.get("mood") + mood))
    p.set("energy", keep(p.get("energy") + energy))
    return p
  }

  ?? (("feed", reply) <- pet) ?(p <- home & _ <- turn) {${note('feed')}
    if p.get("hunger") >= 100 then { home ! p; reply ! "full" }
    else { home ! change(p, 30, 0, 0); reply ! "ok" }
  }
  ?? (("play", reply) <- pet) ?(p <- home & _ <- turn) {${note('play')}
    if p.get("energy") < 10 then { home ! p; reply ! "tired" }
    else { home ! change(p, -5, 25, -10); reply ! "ok" }
  }
  ?? (("rest", reply) <- pet) ?(p <- home & _ <- turn) {${note('rest')}
    home ! change(p, -5, 0, 35); reply ! "ok"
  }
  ?? (("train", what, reply) <- pet) ?(p <- home & t <- today & _ <- turn) {${note('train')}
    let answer = if not (t.contains(what)) then "unknown"
      else if p.get("energy") < 20 then "tired"
      else if p.get("hunger") < 20 then "hungry"
      else if p.get("mood") < 20 then "sad"
      else if t.get(what) >= 6 then "enough"
      else if p.get(what) >= 99 then "max"
      else "ok"
    if answer == "ok" or answer == "max" then {
      let more = p.get(what) + 2
      let q = change(p, -10, -5, -20)
      home ! q.set(what, if more > 99 then 99 else more)
      today ! t.set(what, t.get(what) + 2)
    } else { home ! p; today ! t }
    reply ! answer
  }
  ?? (("look", reply) <- pet) ?(p <- home) { home ! p; reply ! p }${note('look')}
  ?? (("away", hours, reply) <- pet) ?(p <- home) {${note('away')}
    p.set("hunger", fade(p.get("hunger"), 2 * hours))
    p.set("mood", fade(p.get("mood"), hours))
    home ! p; reply ! "ok"
  }
}
`;
}

/** What a learner's program can use besides `pet` itself: send a letter, wait, hand back the answer. */
export const petHelpers = `fn tell (what) { let r; pet ! (what, r); ?(answer <- r) return ! answer }
fn train (what) { let r; pet ! ("train", what, r); ?(answer <- r) return ! answer }
`;
