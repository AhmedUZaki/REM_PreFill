'use strict';
// Isolated selector: returns only a uniquely identified summary-page Add control.
// It never clicks anything and has no knowledge of the enrollment form.
(function(root){
  const clean = s => String(s||'').replace(/\s+/g,' ').trim();
  const exactName = s => /^add\s*(?:a\s*)?course$/i.test(clean(s));
  const eligible = 'a[href],button,input[type=image],input[type=button],input[type=submit],[role=button],img[onclick]';
  const imgName = src => {
    const file = String(src||'').split(/[?#]/)[0].split('/').pop().replace(/\.[a-z0-9]+$/i,'').replace(/[^a-z0-9]/gi,'').toLowerCase();
    return /^(?:add|addbutton|addicon|add(?:a)?course(?:button|btn|icon|image|img)?)$/.test(file)
      || (/add/.test(file)&&/course/.test(file)&&!/drop|exchange|transfer/.test(file));
  };
  function addControl(doc, isVisible) {
    const all=[...doc.querySelectorAll(eligible)].filter(isVisible);
    // Eliminate nested image controls if their actionable parent is already in the list.
    const controls=all.filter(e=>!all.some(other=>other!==e&&other.contains(e)));
    function named(e) {
      const own=[e.innerText,e.value,e.alt,e.getAttribute('title'),e.getAttribute('aria-label')];
      const images=[...e.querySelectorAll('img')];
      for(const img of images) own.push(img.alt,img.getAttribute('title'),img.getAttribute('aria-label'));
      return own.some(exactName) || imgName(e.getAttribute('src')) || images.some(img=>imgName(img.getAttribute('src')));
    }
    const nameMatches=controls.filter(named);
    if(nameMatches.length===1)return {control:nameMatches[0],method:'name/image'};
    // Old REM pages may encode the action as an unlabeled image and provide a caption.
    // Identify the smallest ancestor containing only the "Enrol into a course." caption,
    // not the adjacent Drop/Transfer/Exchange captions, and exactly one click target.
    const caption=/^enrol(?:l)?\s+into\s+a\s+course\.?$/i;
    const captions=[...doc.querySelectorAll('td,th,div,p,span,font,small')].filter(e=>isVisible(e)&&caption.test(clean(e.innerText)));
    const related=new Set();
    for(const node of captions){
      let region=node;
      for(let depth=0;region&&depth<5;depth++,region=region.parentElement){
        const t=clean(region.innerText);
        if(/drop a course|transfer|exchange|currently enrolled|session summary/i.test(t))break;
        const inside=controls.filter(c=>region.contains(c));
        if(inside.length===1){related.add(inside[0]);break;}
        if(inside.length>1)break;
      }
    }
    if(related.size===1){
      const target=[...related][0];
      if(nameMatches.length===0||nameMatches.includes(target))return {control:target,method:'enrol-caption'};
    }
    return {control:null,reason:'Found '+nameMatches.length+' named and '+related.size+' caption-linked Add controls. Click Add a Course manually; no fallback click.'};
  }
  root.REMAddSelector={addControl};
  if(typeof module!=='undefined'&&module.exports)module.exports={addControl};
})(globalThis);
