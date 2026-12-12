/* Hisaab: small shared UI pieces */
(function(){
"use strict";
var H=window.Hisaab=window.Hisaab||{};
var R=window.React, h=R&&R.createElement, useState=R&&R.useState, useEffect=R&&R.useEffect, useRef=R&&R.useRef, useMemo=R&&R.useMemo;
if(H.failed) return;
var {today}=H;
// ---------- small components ----------
function Seg(p){
  return h("div",{className:"seg",role:"group","aria-label":p.label},p.options.map(function(o){
    return h("button",{key:o[0],type:"button","aria-pressed":String(p.value===o[0]),onClick:function(){p.onChange(o[0]);}},o[1]);}));
}
function Field(p){return h("label",{className:"f",htmlFor:p.id},p.label,p.children);}
function DeleteBtn(p){
  var s=useState(false), armed=s[0], setArmed=s[1];
  useEffect(function(){ if(!armed) return; var t=setTimeout(function(){setArmed(false);},3000); return function(){clearTimeout(t);}; },[armed]);
  return h("button",{className:"btn ghost",type:"button","aria-label":"Delete entry",title:"Delete",style:armed?{color:"var(--owe)"}:null,
    onClick:function(){ if(armed) p.onDelete(); else setArmed(true); }},armed?"Delete?":"✕");
}
function Dated(p){
  var d=new Date((p.date||today())+"T00:00:00");
  return h("div",{className:"date"},h("b",null,d.getDate()),d.toLocaleDateString("en-IN",{month:"short"}));
}
function SheetFoot(p){
  return h("div",{className:"formfoot"},p.left||h("div",{className:"err",role:"alert"},p.err),
    h("div",{className:"actions"},h("button",{className:"btn",type:"button",onClick:p.onClose},"Cancel"),h("button",{className:"btn primary",type:"submit"},p.submit)));
}


Object.assign(H,{Seg, Field, DeleteBtn, Dated, SheetFoot});
})();
