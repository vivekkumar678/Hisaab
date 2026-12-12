/* Hisaab: login and sign-up screen */
(function(){
"use strict";
var H=window.Hisaab=window.Hisaab||{};
var R=window.React, h=R&&R.createElement, useState=R&&R.useState, useEffect=R&&R.useEffect, useRef=R&&R.useRef, useMemo=R&&R.useMemo;
if(H.failed) return;
var {lsSet, auth, authMsg, Field}=H;
// ---------- login ----------
function Login(){
  var a=useState(false), signup=a[0], setSignup=a[1];
  var b=useState(""), name=b[0], setName=b[1];
  var c=useState(""), email=c[0], setEmail=c[1];
  var d=useState(""), pass=d[0], setPass=d[1];
  var e=useState(""), err=e[0], setErr=e[1];
  function google(){
    setErr(""); var prov=new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(prov).catch(function(x){
      if(x&&(x.code==="auth/popup-blocked"||x.code==="auth/operation-not-supported-in-this-environment")) return auth.signInWithRedirect(prov);
      setErr(authMsg(x));
    });
  }
  function submit(ev){
    ev.preventDefault(); setErr("");
    var em=email.trim(), nm=name.trim();
    if(signup&&!nm){ setErr("Enter your name. Friends will see it in groups."); return; }
    var pr;
    if(signup){ lsSet("hisaab-name",nm); pr=auth.createUserWithEmailAndPassword(em,pass).then(function(cr){return cr.user.updateProfile({displayName:nm});}); }
    else pr=auth.signInWithEmailAndPassword(em,pass);
    pr.catch(function(x){setErr(authMsg(x));});
  }
  function reset(){
    var em=email.trim(); if(!em){ setErr("Type your email above, then tap Forgot password."); return; }
    auth.sendPasswordResetEmail(em).then(function(){setErr("Password reset email sent to "+em+".");},function(x){setErr(authMsg(x));});
  }
  return h("section",{className:"panel login"},
    h("h2",null,"Sign in to Hisaab"),
    h("div",{className:"tag"},"Track your own spending and split bills with friends. Your groups sync across all your devices."),
    h("button",{className:"btn gbig",type:"button",onClick:google},"Continue with Google"),
    h("div",{className:"or"},"or use email"),
    h("form",{onSubmit:submit},
      signup?h(Field,{id:"lName",label:"Your name"},h("input",{id:"lName",autoComplete:"name",placeholder:"Dinesh",value:name,onInput:function(x){setName(x.target.value);},onChange:function(x){setName(x.target.value);}})):null,
      h(Field,{id:"lEmail",label:"Email"},h("input",{id:"lEmail",type:"email",autoComplete:"email",required:true,value:email,onInput:function(x){setEmail(x.target.value);},onChange:function(x){setEmail(x.target.value);}})),
      h(Field,{id:"lPass",label:"Password"},h("input",{id:"lPass",type:"password",autoComplete:signup?"new-password":"current-password",minLength:6,required:true,value:pass,onInput:function(x){setPass(x.target.value);},onChange:function(x){setPass(x.target.value);}})),
      h("button",{className:"btn primary",type:"submit"},signup?"Create account":"Sign in")),
    h("div",{className:"row"},
      h("button",{className:"link",type:"button",onClick:function(){setSignup(!signup);setErr("");}},signup?"Have an account? Sign in":"New here? Create an account"),
      h("button",{className:"link",type:"button",onClick:reset},"Forgot password")),
    h("div",{className:"err",role:"alert"},err));
}


Object.assign(H,{Login});
})();
