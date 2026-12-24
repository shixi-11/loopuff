/** The words for one judged strategy, shared by the arcade, the arena and the board. */
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (whole, key) => values[key] ?? whole);
export function ladderError(l, code) {
  if (code === 'AUTH_REQUIRED') return l.signIn;
  return l.errors[code] || (['RATE_LIMITED', 'TOO_MANY_REQUESTS'].includes(code) ? l.errors.REPLAY_BUSY : l.errors.default);
}
export const ladderReceipt = (l, result) => fill(result.improved ? l.submitted : l.kept, {score: result.score, best: result.best, scores: result.scores.join(' + ')});
/** "In 3 days", in the reader's language; empty once the week is over. */
export function ladderReset(l, endsAt, locale, now = Date.now()) {
  const left = endsAt - now;
  if (!(left > 0)) return '';
  const days = left >= 86400000, amount = days ? Math.ceil(left / 86400000) : Math.max(1, Math.ceil(left / 3600000));
  return fill(l.resetIn, {when: new Intl.RelativeTimeFormat(locale || 'en', {numeric: 'auto'}).format(amount, days ? 'day' : 'hour')});
}
