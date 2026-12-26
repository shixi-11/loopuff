const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const row=(names,meaning)=>`<div><dt>${esc(meaning)}</dt><dd dir="ltr">${names.split(' ').map(name=>`<span><code>${esc(name)}</code><b data-value="${esc(name)}"></b></span>`).join('')}</dd></div>`;
const rows=list=>`<dl class="value-list">${Object.entries(list).map(([names,meaning])=>row(names,meaning)).join('')}</dl>`;
/** The numbers a program can read: what each one means, its name, and its value now. The ones a first strategy needs come first. */
export function valueList(main,rest,more){return rows(main)+(rest?`<details class="value-more"><summary>${esc(more)}</summary>${rows(rest)}</details>`:'');}
export function showValues(root,values){for(const cell of root.querySelectorAll('[data-value]'))cell.textContent=Object.hasOwn(values,cell.dataset.value)?String(values[cell.dataset.value]):'';}
/** One handheld game: its own numbers, then the ones every cartridge has. */
export function gameValues(text,game){const {main,rest}=text.values[game],shared=game==='blocks'||game==='tanks'||game==='flight'?Object.fromEntries(Object.entries(text.values.all).filter(([name])=>!['over','won'].includes(name))):text.values.all;return valueList(main,{...rest,...shared},text.values.more);}
