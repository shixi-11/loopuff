import {pixelIcon} from './pixel-icons.js';
import { gamePrefix, pathLocale } from './routing.js';

export function createAccountClient({url,fetchImpl=fetch,onChange=()=>{}}){
  const endpoint=new URL(`${gamePrefix(new URL(url).pathname)}/api/account/`,url);
  // The page sets locale on every mount, so mail follows a language switch without reload.
  const client={available:null,mail:false,user:null,locale:pathLocale(new URL(url).pathname)||'en',form:{mode:'login',email:'',password:'',resetToken:''}};
  async function request(action,body){
    let response;
    try{response=await fetchImpl(endpoint,{method:body?'POST':'GET',credentials:'same-origin',signal:AbortSignal.timeout(15000),headers:body?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify({action,...body})}:{})});}
    catch{throw Object.assign(Error('NETWORK'),{code:'NETWORK'});}
    const data=await response.json().catch(()=>null);
    if(!response.ok||!data)throw Object.assign(Error(data?.error?.code||data?.code||'UNAVAILABLE'),{code:data?.error?.code||data?.code||'UNAVAILABLE'});
    return data;
  }
  client.load=async()=>{
    try{const data=await request('session');client.available=data.available!==false;client.mail=data.mail===true;client.user=data.user||null;}
    catch{client.available=false;client.mail=false;client.user=null;}
    onChange(client);return client;
  };
  client.signIn=async()=>{
    const data=await request(client.form.mode==='register'?'sign-up':'sign-in',{email:client.form.email,password:client.form.password,...(client.form.mode==='register'?{locale:client.locale}:{})});
    if(!data.user?.id)throw Object.assign(Error('AUTH_FAILED'),{code:'AUTH_FAILED'});
    client.user=data.user;client.form.password='';onChange(client);
  };
  client.logout=async()=>{await request('logout',{});client.user=null;Object.assign(client.form,{mode:'login',email:'',password:'',resetToken:''});onChange(client);};
  // The reply is the same whether or not the address has an account.
  client.requestReset=async()=>{await request('request-reset',{email:client.form.email,locale:client.locale});};
  client.resetPassword=async()=>{
    const token=client.form.resetToken;
    try{await request('reset-password',{token,password:client.form.password});}
    catch(error){if(error.code==='INVALID_TOKEN')client.form.resetToken='';throw error;}
    // The server ended every session of this account, including one in this browser.
    Object.assign(client.form,{mode:'login',password:'',resetToken:''});client.user=null;await client.load();
  };
  client.verifyEmail=async token=>{await request('verify-email',{token});await client.load();};
  client.sendVerification=async()=>{const data=await request('send-verification',{locale:client.locale});if(data.user)client.user=data.user;return data.sent===true;};
  return client;
}

const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mountAccount(root,{client,text:t,locale,saveNote,homeUrl,savesUrl,saveLabel,tokens={},clearTokens=()=>{}}){
  let disposed=false,busy=false,message='',isError=false;
  const f=client.form;if(locale)client.locale=locale;
  // Tokens from a mail link live only in memory once read, so they do not stay in the address bar or history.
  if(tokens.reset){Object.assign(f,{mode:'reset',resetToken:tokens.reset,password:''});}
  const verifyToken=tokens.verify||'';
  if(tokens.reset||tokens.verify)clearTokens();
  const title=signed=>signed?t.signed:f.mode==='register'?t.registerTitle:f.mode==='forgot'?t.forgotTitle:f.mode==='reset'?t.resetTitle:t.loginTitle;
  function signedView(){
    const u=client.user;
    const state=u.emailVerified?`<p class="account-verify" data-verified="true">${html(t.verified)}</p>`:`<p class="account-verify" data-verified="false">${html(t.unverified)}</p>${client.mail?`<button type="button" class="btn btn-text" data-account-action="send-verification">${html(t.sendVerify)}</button>`:''}`;
    return `<p class="account-email" dir="ltr">${html(u.email||'')}</p>${state}<button type="button" class="btn btn-text" data-account-action="logout">${html(t.logout)}</button>`;
  }
  function formView(){
    if(f.mode==='forgot')return `<p class="account-note">${html(t.forgotIntro)}</p><form data-account-form><label class="field-label" for="account-email">${html(t.email)}</label><input class="field" id="account-email" type="email" name="email" autocomplete="email" maxlength="254" required dir="ltr" value="${html(f.email)}"><button class="btn btn-main" type="submit">${html(t.sendReset)}</button></form><button type="button" class="btn btn-text" data-account-mode="login">${html(t.backToLogin)}</button>`;
    if(f.mode==='reset')return `<form data-account-form><label class="field-label" for="account-password">${html(t.newPassword)}</label><input class="field" id="account-password" type="password" name="password" autocomplete="new-password" minlength="10" maxlength="128" required dir="ltr" value=""><small>${html(t.passwordHint)}</small><button class="btn btn-main" type="submit">${html(t.savePassword)}</button></form><button type="button" class="btn btn-text" data-account-mode="login">${html(t.backToLogin)}</button>`;
    return `<div class="account-tabs" role="group" aria-label="${html(t.entry)}"><button type="button" class="tab" data-account-mode="login" aria-pressed="${f.mode==='login'}">${html(t.login)}</button><button type="button" class="tab" data-account-mode="register" aria-pressed="${f.mode==='register'}">${html(t.register)}</button></div><form data-account-form><label class="field-label" for="account-email">${html(t.email)}</label><input class="field" id="account-email" type="email" name="email" autocomplete="email" maxlength="254" required dir="ltr" value="${html(f.email)}"><label class="field-label" for="account-password">${html(t.password)}</label><input class="field" id="account-password" type="password" name="password" autocomplete="${f.mode==='register'?'new-password':'current-password'}" minlength="${f.mode==='register'?10:1}" maxlength="128" required dir="ltr" value=""><small>${html(f.mode==='register'?t.passwordHint:'')}</small><button class="btn btn-main" type="submit">${html(f.mode==='register'?t.register:t.login)}</button></form>${f.mode==='login'&&client.mail?`<button type="button" class="btn btn-text" data-account-mode="forgot">${html(t.forgot)}</button>`:''}`;
  }
  function render(){
    if(disposed)return;
    const signed=!!client.user&&f.mode!=='reset';
    root.innerHTML=`<section class="account-page"><header><h1 id="learning-title">${html(title(signed))}</h1><p class="page-lead">${html(t.intro)}</p></header><div class="account-workspace"><aside class="account-story"><img src="${new URL('../assets/mark.svg?v=pixel-ring-1',import.meta.url).href}" alt="" aria-hidden="true"><p>${html(saveNote)}</p><a class="btn btn-text" data-action="home" href="${html(homeUrl)}">${html(t.guest)}</a></aside><div class="account-form-area">${signed?signedView():formView()}<p class="account-status" role="status" aria-live="polite" data-error="${isError}">${html(message||(!signed&&client.available===false?t.unavailable:''))}</p></div></div></section>`;
    if(savesUrl)root.querySelector('.account-story').insertAdjacentHTML('beforeend',`<a class="btn btn-side" data-action="open-saves" href="${html(savesUrl)}">${pixelIcon('save')}${html(saveLabel)}</a>`);
    const password=root.querySelector('#account-password');if(password)password.value=f.password;
    for(const control of root.querySelectorAll('button,input'))control.disabled=busy;
  }
  const input=event=>{if(event.target.id==='account-email')f.email=event.target.value.trim();if(event.target.id==='account-password')f.password=event.target.value;};
  async function perform(operation){
    if(busy)return;busy=true;message=t.busy;isError=false;render();
    try{message=await operation()||'';}
    catch(error){isError=true;message=['RATE_LIMITED','RATE_LIMIT','TOO_MANY_REQUESTS'].includes(error.code)?t.rate:['USER_ALREADY_EXISTS','USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL','SIGN_UP_REJECTED'].includes(error.code)?t.emailTaken:['PASSWORD_TOO_SHORT','INVALID_PASSWORD'].includes(error.code)?t.passwordHint:['INVALID_CREDENTIALS','AUTH_FAILED','INVALID_EMAIL_OR_PASSWORD'].includes(error.code)?t.invalidCredentials:error.code==='INVALID_EMAIL'?t.invalidEmail:error.code==='INVALID_TOKEN'?t.tokenInvalid:error.code==='MAIL_UNAVAILABLE'?t.mailUnavailable:error.code==='NETWORK'?t.network:t.unavailable;
      if(error.code==='INVALID_TOKEN'&&f.mode==='reset')f.mode=client.mail?'forgot':'login';}
    finally{f.password='';busy=false;render();}
  }
  const submit=event=>{if(!event.target.matches('[data-account-form]'))return;event.preventDefault();
    if(f.mode==='forgot')perform(async()=>{await client.requestReset();return t.resetSent;});
    else if(f.mode==='reset')perform(async()=>{await client.resetPassword();return t.resetDone;});
    else perform(()=>client.signIn());};
  const click=event=>{
    const mode=event.target.closest('[data-account-mode]')?.dataset.accountMode;
    if(mode){f.mode=mode;f.password='';f.resetToken='';message='';isError=false;render();return;}
    const action=event.target.closest('[data-account-action]')?.dataset.accountAction;
    if(action==='logout')perform(()=>client.logout());
    if(action==='send-verification')perform(async()=>await client.sendVerification()?t.verifySent:t.verified);
  };
  root.addEventListener('input',input);root.addEventListener('submit',submit);root.addEventListener('click',click);render();
  if(verifyToken)perform(async()=>{await client.verifyEmail(verifyToken);return t.verifyDone;});
  return {refresh:render,dispose(){disposed=true;f.password='';root.removeEventListener('input',input);root.removeEventListener('submit',submit);root.removeEventListener('click',click);}};
}
