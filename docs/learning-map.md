# Learning route

`/guide/map/` and the landing page show the same six stops, from a first note to programs that share work. Which page belongs to which stop is in `src/route-stops.js`; both views are in `src/route-ui.js`. Every page keeps the progress it had before, the route only counts it. Lesson dependencies and syntax labels stay in `learning-map.js`.

| Stop | Pages | Progress source |
| --- | --- | --- |
| 1 What programming is | `guide/note/` | This browser (`src/first-work.js`) |
| 2 Signs and the first lines | `guide/signs/`, `guide/start/` | This browser; guide drafts, as before |
| 3 Use it in games | Five lessons that say something new, the lamplighter game, the workshop with the controller, the arena, the arcade; four lessons that repeat the first lines stand apart and are not counted | Course completion, lamplighter levels, workshop progress, arena wins |
| 4 What is special about Tolang | Four lessons about letters, `guide/compare/`, `guide/pet/` | Course completion |
| 5 How the TVM runs a program | `guide/tvm/` | This browser |
| 6 Why Tolang suits agents | `guide/agent/` | This browser |

The marker on the first unfinished stage is a suggestion; every stage stays open. Viewing the page changes no progress. See [academy.md](academy.md) for the workshop and arena.
