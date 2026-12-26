const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** The way back at the top of a page. Steps are {label,href,action}; the last one is where the reader is. */
export function pageTrail(label,steps){
 return `<nav class="page-trail" aria-label="${esc(label)}">${steps.map((step,index)=>index===steps.length-1?`<span aria-current="page"${step.id?` id="${esc(step.id)}"`:''}>${esc(step.label)}</span>`:`<a href="${esc(step.href)}"${step.action?` data-action="${esc(step.action)}"`:''}${step.attribute?` ${step.attribute}`:''}>${esc(step.label)}</a><span aria-hidden="true">/</span>`).join('')}</nav>`;
}
