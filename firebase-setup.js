/* Hisaab: Firebase config and login helpers */
(function(){
"use strict";
var H=window.Hisaab=window.Hisaab||{};
var R=window.React, h=R&&R.createElement, useState=R&&R.useState, useEffect=R&&R.useEffect, useRef=R&&R.useRef, useMemo=R&&R.useMemo;
var {lsSet}=H;
// ---------- Firebase ----------
var firebaseConfig={
  apiKey:"AIzaSyCwO_7qrIVGfOEyr_AO4pdWFarbIS8NJu0",
  authDomain:"lecture-tracker-b5c05.firebaseapp.com",
  databaseURL:"https://lecture-tracker-b5c05-default-rtdb.firebaseio.com",
  projectId:"lecture-tracker-b5c05",
  storageBucket:"lecture-tracker-b5c05.firebasestorage.app",
  messagingSenderId:"28681883773",
  appId:"1:28681883773:web:6e17b3ea4d00cd118ce114"
};
var root=document.getElementById("root");
if(!window.React||!window.ReactDOM||!window.firebase){
  root.textContent="Couldn't load the app libraries. Check your internet connection and reload."; H.failed=true; return;
}
firebase.initializeApp(firebaseConfig);
var auth=firebase.auth(), fdb=firebase.database();
var jp=new URLSearchParams(location.search).get("join");
if(jp){ lsSet("hisaab-join",jp); history.replaceState(null,"",location.pathname); }

function authMsg(e){
  var c=(e&&e.code)||"";
  if(/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return "Email or password is wrong.";
  if(c==="auth/email-already-in-use") return "An account with this email already exists. Sign in instead.";
  if(c==="auth/weak-password") return "Use a password of at least 6 characters.";
  if(c==="auth/invalid-email") return "That email address doesn't look right.";
  if(c==="auth/operation-not-allowed") return "This sign-in method is off. Turn it on in Firebase console > Authentication > Sign-in method.";
  if(c==="auth/unauthorized-domain") return "This website isn't allowed to sign in yet. Add it in Firebase console > Authentication > Settings > Authorized domains.";
  if(c==="auth/popup-closed-by-user"||c==="auth/cancelled-popup-request") return "";
  return (e&&e.message)||"Sign-in failed. Try again.";
}


Object.assign(H,{auth, fdb, authMsg});
})();
