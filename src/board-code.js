// One shared high score, written as an ordinary website and as a Tolang program.
export const boardSource = `let best, submit
best ! 90
submit ! 120
?(score <- submit & top <- best) {
  if score > top then {
    best ! score
    score.log()
  } else {
    best ! top
    top.log()
  }
}`;

export const websiteFiles = [
  {file: 'schema.sql', code: `CREATE TABLE board (
  id INT PRIMARY KEY,
  best INT NOT NULL
);
INSERT INTO board VALUES (1, 90);`},
  {file: 'server.js', code: `app.post('/score', async (req, res) => {
  const {score} = req.body;
  await db.query(
    'UPDATE board SET best = GREATEST(best, $1) ' +
    'WHERE id = 1',
    [score]
  );
  const {rows} = await db.query(
    'SELECT best FROM board WHERE id = 1'
  );
  res.json(rows[0]);
});`},
  {file: 'client.js', code: `const reply = await fetch('/score', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({score: 120})
});
console.log((await reply.json()).best);`}
];
