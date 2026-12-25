(() => {
  'use strict';
  const extension = globalThis.browser ?? globalThis.chrome;
  const KEY = '__local_rem_prefill_v1';
  const MAX_AGE = 90000;
  const DEFAULT_SESSION = 'WINTER 2027 - GRADUATE STUDENTS OR OSGOODE STUDENTS';
  const normalizeSession = text => text.trim().replace(/\s*[-–—]\s*/g, ' - ').replace(/\s+/g, ' ').toUpperCase();
  const isOfficial = () => location.origin === 'https://wrem.sis.yorku.ca' && location.pathname.startsWith('/Apps/WebObjects/REM.woa/');
  function visible(e) {
    return e instanceof HTMLElement && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  }
  function matches(selector, predicate) {
    return [...document.querySelectorAll(selector)].filter(e => visible(e) && predicate(e));
  }
  function unique(items, error) {
    if (items.length !== 1) throw new Error(error);
    return items[0];
  }
  function body() {
    return document.body?.innerText || '';
  }
  function check() {
    if (!isOfficial()) throw new Error('Not an official REM page.');
    if (/access denied|access is denied|temporarily blocked|too many requests|captcha|automated access|session (?:has )?expired/i.test(body()))
      throw new Error('Access or login warning; no further steps.');
  }
  const validCatalogue = value => typeof value === 'string' && /^[A-Z0-9]{6}$/.test(value);
  function stage(value, state) {
    sessionStorage.setItem(KEY, JSON.stringify({...state, stage:value}));
  }
  function clear() { sessionStorage.removeItem(KEY); }
  function show(text, success=false) {
    const existing = document.getElementById('rem-local-prefill-status');
    if(existing) existing.remove();
    const panel = document.createElement('div');
    panel.id = 'rem-local-prefill-status';
    Object.assign(panel.style,{position:'fixed',right:'15px',bottom:'15px',zIndex:'2147483647',
      background: success?'#1b6a40':'#65252a',color:'white',padding:'14px',maxWidth:'380px',
      font:'14px Segoe UI, Arial',borderRadius:'7px',boxShadow:'0 2px 10px #0005'});
    panel.textContent=text;
    const close=document.createElement('button');
    close.type='button'; close.textContent='×'; close.setAttribute('aria-label','Dismiss');
    Object.assign(close.style,{marginLeft:'10px',background:'white',border:'0',cursor:'pointer'});
    close.addEventListener('click',()=>panel.remove());
    panel.appendChild(close); document.body.appendChild(panel);
  }
  function readSessionLabels() {
    const selectors = matches('select', select =>
      [...select.labels].some(label => /^Academic Session\s*:?$/i.test(label.textContent.trim())) ||
      [...select.options].some(option => /^Please select Academic Session$/i.test(option.label.trim()))
    );
    if (selectors.length !== 1 || selectors[0].matches(':disabled')) return [];
    return [...selectors[0].options]
      .filter(option => !option.matches(':disabled') && !/^Please select Academic Session$/i.test(option.label.trim()))
      .map(option => option.label.trim())
      .filter(Boolean);
  }
  function startSelection(state) {
    if (!/Welcome to Online Registration and Enrolment/i.test(body())) throw new Error('Open the academic session selection page.');
    const matchesSession = option => !option.matches(':disabled') && normalizeSession(option.label) === state.sessionLabel;
    const selects = matches('select', e => !e.disabled && [...e.options].some(matchesSession));
    const select = unique(selects, `Could not identify the saved session “${state.sessionLabel}” in REM. Check the session in settings.`);
    const option = unique([...select.options].filter(matchesSession), 'Saved REM session option is ambiguous.');
    if (!select.form) throw new Error('Academic Session has no identifiable form.');
    select.selectedIndex = option.index;
    select.dispatchEvent(new Event('input',{bubbles:true}));
    select.dispatchEvent(new Event('change',{bubbles:true}));
    if (select.selectedOptions[0] !== option) throw new Error('REM did not keep the selected session.');
    const cont = unique(matches('input[type=submit],input[type=button],input[type=image],button', e =>
      e.form === select.form && !e.matches(':disabled') &&
      [e.value, e.textContent, e.alt, e.getAttribute('aria-label')].some(label => /^Continue$/i.test(String(label || '').trim()))
    ), 'The Academic Session form did not show a unique enabled Continue button.');
    stage('summary',state);
    cont.click();
  }
  function openAdd(state) {
    const text = body();
    const escapedLabel = state.sessionLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactLabel = new RegExp('(?:^|[^\\p{L}\\p{N}])' + escapedLabel + '(?=$|[^\\p{L}\\p{N}])', 'u');
    const normalized = normalizeSession(text);
    const graduateSession = state.sessionLabel.match(/^(FALL|WINTER|SUMMER) (\d{4}) - GRADUATE STUDENTS OR OSGOODE STUDENTS$/);
    const graduateSummary = graduateSession && new RegExp(
      '\\b' + graduateSession[1] + ' ' + graduateSession[2] + '(?: -|:)? GRADUATE STUDENTS\\b'
    ).test(normalized);
    if (!/Session Summary/i.test(text) || (!exactLabel.test(normalized) && !graduateSummary)) {
      throw new Error('Session Summary did not show the selected REM session.');
    }
    const result = globalThis.REMAddSelector.addControl(document,visible);
    if (!result.control) throw new Error(result.reason);
    const add = result.control;
    stage('fill',state);
    add.click();
  }
  function fill(state) {
    const {catalogue} = state;
    if (!/Please key in the 6 digit catalogue number/i.test(body()))
      throw new Error('The expected Add A Course page was not shown.');
    const field=unique(matches('input[type=text],input:not([type])',e=>!e.disabled&&!e.readOnly),'Catalogue number field is ambiguous.');
    const form=field.form;
    if (!form) throw new Error('Catalogue field has no identifiable form.');
    const control=unique(matches('input[type=submit],input[type=button],button,input[type=image]', e=>{
      const sameForm = e.form === form || form.contains(e);
      const label=[e.value,e.innerText,e.alt,e.getAttribute('aria-label')].some(v=>/^Add\s+Course$/i.test(String(v||'').trim()));
      return sameForm && label && !e.disabled;
    }),'Add Course button was not uniquely identified in the catalogue form.');
    field.value=catalogue;
    field.dispatchEvent(new Event('input',{bubbles:true}));
    field.dispatchEvent(new Event('change',{bubbles:true}));
    if(field.value!==catalogue) throw new Error('Catalogue number verification failed.');
    // Send the preliminary catalogue form once, not the final enrollment confirmation.
    stage('confirm',state);
    control.click();
  }
  function confirm(state) {
    const {catalogue} = state;
    const text=body();
    const escapedCatalogue = catalogue.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    // Require the confirmation page and the exact user-saved catalogue number.
    const exact = /Please confirm that you want to/i.test(text)
      && /Add\s+A\s+Course/i.test(text)
      && new RegExp('Catalogue\\s*No\\s*:\\s*'+escapedCatalogue+'\\b','i').test(text);
    if(!exact) {
      clear();
      show('Unexpected confirmation or course details. Stopped without clicking Yes; no retry.');
      return;
    }
    // Stop on additional unexpected cautions instead of accepting them unattended.
    // The previously displayed course-change notice is acknowledged by the user's
    // choice to install this one-attempt version. No other warning is accepted.
    const withoutKnownNotice=text.replace(/NOTE\s*:\s*There has been a change made to the course you are trying to add\.\s*Please refer to the online course timetable for details\./i,'');
    if(/\b(?:note|warning|caution|notice)\s*:|(?:financial impact|additional fee|tuition charge|schedule conflict|time conflict|maximum course load|maximum credits|permission required|not eligible)/i.test(withoutKnownNotice)){
      clear();
      show('Unexpected warning on confirmation. Review manually; Yes not clicked.');
      return;
    }
    const controls=matches('button,input[type=submit],input[type=button],input[type=image]',e=>[e.value,e.innerText,e.alt,e.getAttribute('aria-label')].some(v=>/^Yes$/i.test(String(v||'').trim()))&&!e.disabled);
    const no=matches('button,input[type=submit],input[type=button],input[type=image]',e=>[e.value,e.innerText,e.alt,e.getAttribute('aria-label')].some(v=>/^No$/i.test(String(v||'').trim()))&&!e.disabled);
    if(controls.length!==1||no.length!==1) {
      clear();
      show('Expected confirmation controls not uniquely identified. No click; no retry.');
      return;
    }
    // Store the final-result stage before the click so the confirmation cannot repeat.
    stage('result',state);
    controls[0].click();
  }
  function result(catalogue) {
    clear();
    const text=body();
    if(/course has not been added|course you are trying to add is full|section\/course full/i.test(text)){
      show('REM reports that the course was not added. Review the result. No retries.');
    }else if(new RegExp('\\b'+catalogue+'\\b','i').test(text)&&/\b(?:the course has been added|the course has successfully been added|course successfully added)\b/i.test(text)){
      show(`REM reports ${catalogue} added. Verify Session Summary.`,true);
    }else{
      show('Attempt finished. Review the REM result to verify enrollment. No retries.');
    }
  }
  function run(state) {
    try {
      check();
      if (!state || !Number.isFinite(state.started) || Date.now()-state.started>MAX_AGE || !validCatalogue(state.catalogue)) {
        clear(); return;
      }
      state.sessionLabel = normalizeSession(typeof state.sessionLabel === 'string' ? state.sessionLabel : '') || DEFAULT_SESSION;
      switch(state.stage) {
        case 'selection': startSelection(state); break;
        case 'summary': openAdd(state); break;
        case 'fill': fill(state); break;
        case 'confirm': confirm(state); break;
        case 'unverified': throw new Error('REM opened the catalogue form before the session could be verified.');
        case 'result': result(state.catalogue); break;
        default: clear(); break;
      }
    } catch(e) {
      clear();
      show('Stopped: '+e.message+' No retry.');
    }
  }
  function readyStage() {
    const text = body();
    if (/Please key in the 6 digit catalogue number/i.test(text)) return 'unverified';
    if (/Session Summary/i.test(text)) return 'summary';
    if (/Welcome to Online Registration and Enrolment/i.test(text)) return 'selection';
    return null;
  }
  if (isOfficial()) {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) {
        run(JSON.parse(saved));
      } else {
        const next = readyStage();
        if (next) {
          const sessionLabels = next === 'selection' ? readSessionLabels() : [];
          // No navigation without a fresh user-started request stored by the extension.
          extension.runtime.sendMessage({type:'rem-ready', sessionLabels}).then(result => {
            if (result?.start === true) {
              run({stage:next, started:Date.now(), catalogue:result.catalogue, sessionLabel:result.sessionLabel});
            }
          }).catch(() => {});
        } else if (/access denied|access is denied|temporarily blocked|too many requests|captcha|automated access|session (?:has )?expired/i.test(body())) {
          extension.runtime.sendMessage({type:'rem-cancel'}).catch(() => {});
        }
      }
    } catch {
      clear();
    }
  }
})();
