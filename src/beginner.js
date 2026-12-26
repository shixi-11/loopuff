// The hint beside the vault's editor, made from the numbers of this round.
export function vaultFirstStep(text,puzzle,source=puzzle.starter){
 if(puzzle.stage<2&&source!==puzzle.starter)return text.vaultCompare;
 const values={a:puzzle.a,b:puzzle.b,sum:puzzle.a+puzzle.b,total:puzzle.a+puzzle.b+puzzle.c};
 return text[['vaultFirst','vaultNames','vaultOrder'][puzzle.stage]].replace(/\{(a|b|sum|total)\}/g,(_,key)=>values[key]);
}
