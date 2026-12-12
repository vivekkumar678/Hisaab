/* Hisaab: shared helpers: money, dates, balances, settle-up */
(function(){
"use strict";
var H=window.Hisaab=window.Hisaab||{};
var R=window.React, h=R&&R.createElement, useState=R&&R.useState, useEffect=R&&R.useEffect, useRef=R&&R.useRef, useMemo=R&&R.useMemo;
// ---------- helpers ----------
var CUR="₹";
var CATS=["Food","Groceries","Travel","Shopping","Bills","Rent","Health","Entertainment","Education","Other"];
function fmt(p){var neg=p<0; p=Math.abs(Math.round(p)); var r=Math.floor(p/100), s=String(p%100).padStart(2,"0");
  return (neg?"-":"")+CUR+r.toLocaleString("en-IN")+(s==="00"?"":"."+s);}
function toPaise(str){var n=Number(String(str).replace(/,/g,"").trim()); if(!isFinite(n)||n<=0) return null; return Math.round(n*100);}
function uid(){var a=new Uint8Array(12); (window.crypto||window.msCrypto).getRandomValues(a); var s=Date.now().toString(36); for(var i=0;i<a.length;i++) s+=(a[i]%36).toString(36); return s;}
function today(){var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function lsGet(k,d){try{var r=localStorage.getItem(k); return r?JSON.parse(r):d;}catch(e){return d;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function lsDel(k){try{localStorage.removeItem(k);}catch(e){}}
function listOf(v){return Object.keys(v||{}).map(function(k){return Object.assign({id:k},v[k]);});}
function inPeriod(date,period){return period==="all"||(date||"").slice(0,7)===today().slice(0,7);}
function meOf(g,settings){var m=((settings&&settings.me)||{})[g.id]; return m&&(g.members||[]).indexOf(m)>=0?m:null;}
function byDateDesc(a,b){return (b.date||"").localeCompare(a.date||"")||(b.createdAt||0)-(a.createdAt||0);}
function balances(g,entries){
  var net={}; (g.members||[]).forEach(function(m){net[m]=0;});
  entries.forEach(function(e){ net[e.paidBy]=(net[e.paidBy]||0)+e.amount; for(var k in e.split){ net[k]=(net[k]||0)-e.split[k]; }});
  return net;
}
function settlePlan(net){
  var cr=[],dr=[]; for(var k in net){ if(net[k]>0) cr.push([k,net[k]]); else if(net[k]<0) dr.push([k,-net[k]]); }
  cr.sort(function(a,b){return b[1]-a[1];}); dr.sort(function(a,b){return b[1]-a[1];});
  var out=[],i=0,j=0;
  while(i<dr.length&&j<cr.length){var x=Math.min(dr[i][1],cr[j][1]); if(x>0) out.push({from:dr[i][0],to:cr[j][0],amount:x});
    dr[i][1]-=x; cr[j][1]-=x; if(dr[i][1]===0) i++; if(cr[j][1]===0) j++;}
  return out;
}
function groupStats(g,entries,settings,period){
  var me=meOf(g,settings), total=0, share=0, paid=0;
  entries.forEach(function(e){ if(e.kind==="payment"||!inPeriod(e.date,period)) return;
    total+=e.amount; if(me){ share+=(e.split&&e.split[me])||0; if(e.paidBy===me) paid+=e.amount; }});
  return {me:me,total:total,share:share,paid:paid,bal:me?(balances(g,entries)[me]||0):null};
}
function balText(v){return v>0?"gets "+fmt(v):v<0?"owes "+fmt(-v):"settled";}
function balCls(v){return "amt "+(v>0?"pos":v<0?"neg":"zero");}


Object.assign(H,{CUR, CATS, fmt, toPaise, uid, today, lsGet, lsSet, lsDel, listOf, inPeriod, meOf, byDateDesc, balances, settlePlan, groupStats, balText, balCls});
})();
