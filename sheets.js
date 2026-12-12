/* Hisaab: forms: personal expense, group, group expense and payment */
(function(){
"use strict";
var H=window.Hisaab=window.Hisaab||{};
var R=window.React, h=R&&R.createElement, useState=R&&R.useState, useEffect=R&&R.useEffect, useRef=R&&R.useRef, useMemo=R&&R.useMemo;
if(H.failed) return;
var {CUR, CATS, fmt, toPaise, today, Field, Seg, SheetFoot}=H;
// ---------- sheets ----------
function PersonalSheet(p){
  var s1=useState(""),place=s1[0],setPlace=s1[1], s2=useState(""),amt=s2[0],setAmt=s2[1], s3=useState("Food"),cat=s3[0],setCat=s3[1],
      s4=useState(today()),date=s4[0],setDate=s4[1], s5=useState(""),note=s5[0],setNote=s5[1], s6=useState(""),err=s6[0],setErr=s6[1];
  function submit(ev){ ev.preventDefault();
    var pl=place.trim(); if(!pl){setErr("Say where you spent the money.");return;}
    var a=toPaise(amt); if(!a){setErr("Enter an amount above zero.");return;}
    p.onSave({place:pl,amount:a,category:cat,date:date||today(),note:note.trim(),createdAt:Date.now()},pl); }
  return h("form",{className:"panel sheet",onSubmit:submit},
    h("h3",null,"Add my expense"),
    h("div",{className:"grid2"},
      h(Field,{id:"p-place",label:"Where I spent"},h("input",{id:"p-place",autoFocus:true,maxLength:80,placeholder:"Starbucks, Big Bazaar, Uber, electricity bill…",value:place,onInput:function(e){setPlace(e.target.value);}})),
      h(Field,{id:"p-amount",label:"Amount ("+CUR+")"},h("input",{id:"p-amount",inputMode:"decimal",autoComplete:"off",placeholder:"0.00",value:amt,onInput:function(e){setAmt(e.target.value);}})),
      h(Field,{id:"p-cat",label:"Category"},h("select",{id:"p-cat",value:cat,onChange:function(e){setCat(e.target.value);}},CATS.map(function(c){return h("option",{key:c,value:c},c);}))),
      h(Field,{id:"p-date",label:"Date"},h("input",{id:"p-date",type:"date",value:date,onInput:function(e){setDate(e.target.value);},onChange:function(e){setDate(e.target.value);}})),
      h(Field,{id:"p-note",label:"Note"},h("input",{id:"p-note",maxLength:120,placeholder:"Optional",value:note,onInput:function(e){setNote(e.target.value);}}))),
    h(SheetFoot,{err:err,onClose:p.onClose,submit:"Add expense"}));
}

function GroupSheet(p){
  var g=p.group;
  var s1=useState(g?g.name:""),name=s1[0],setName=s1[1];
  var s2=useState(g?(g.members||[]).slice():[p.myName]),members=s2[0],setMembers=s2[1];
  var s3=useState(""),add=s3[0],setAdd=s3[1];
  var s4=useState(""),err=s4[0],setErr=s4[1];
  var s5=useState(false),armed=s5[0],setArmed=s5[1];
  function addMember(){
    var v=add.trim(); if(!v) return members;
    if(members.some(function(m){return m.toLowerCase()===v.toLowerCase();})){ setErr(v+" is already in the group."); return members; }
    var next=members.concat(v.slice(0,40)); setMembers(next); setAdd(""); setErr(""); return next;
  }
  function submit(ev){ ev.preventDefault();
    var list=addMember(), n=name.trim();
    if(!n){setErr("Give the group a name.");return;}
    if(list.length<2){setErr("Add at least one friend. A group can be just you and one other person.");return;}
    p.onSave(n.slice(0,60),list); }
  var del=g?h("button",{className:"btn ghost",type:"button",onClick:function(){ if(armed) p.onDelete(); else setArmed(true); }},armed?"Tap again to delete":"Delete group"):h("span",null);
  return h("form",{className:"panel sheet",onSubmit:submit},
    h("h3",null,g?"Edit group":"New group"),
    h("div",{className:"grid2"},
      h(Field,{id:"g-name",label:"Group name"},h("input",{id:"g-name",autoFocus:true,placeholder:"Goa trip, Flat 4B, Friday dinner",value:name,onInput:function(e){setName(e.target.value);}})),
      h(Field,{id:"g-member",label:"Add friends"},h("div",{style:{display:"flex",gap:6}},
        h("input",{id:"g-member",placeholder:"Friend's name, then Enter",value:add,onInput:function(e){setAdd(e.target.value);},onKeyDown:function(e){ if(e.key==="Enter"){e.preventDefault();addMember();} }}),
        h("button",{className:"btn",type:"button",onClick:addMember},"Add")))),
    h("div",{className:"label",style:{marginTop:12}},"People in this group"),
    h("div",{className:"members"},members.map(function(m,i){
      return h("span",{key:m,className:"chip"},m," ",p.used[m]?null:h("button",{className:"btn ghost",type:"button","aria-label":"Remove "+m,style:{padding:"0 2px"},onClick:function(){setMembers(members.filter(function(_,j){return j!==i;}));}},"✕"));})),
    g?h("div",{className:"tag",style:{marginTop:6}},"People with entries can't be removed."):null,
    h(SheetFoot,{err:err,left:null,onClose:p.onClose,submit:g?"Save":"Create group"},null),
    g?h("div",{style:{marginTop:8}},del):null);
}

function EntrySheet(p){
  var g=p.group, M=g.members||[], kind=p.kind, me=p.me;
  var s1=useState(""),desc=s1[0],setDesc=s1[1], s2=useState(""),amt=s2[0],setAmt=s2[1], s3=useState(me||M[0]),payer=s3[0],setPayer=s3[1],
      s4=useState(today()),date=s4[0],setDate=s4[1], s5=useState("equal"),mode=s5[0],setMode=s5[1],
      s6=useState(function(){var o={};M.forEach(function(m){o[m]=true;});return o;}),checks=s6[0],setChecks=s6[1],
      s7=useState({}),exacts=s7[0],setExacts=s7[1], s8=useState(""),err=s8[0],setErr=s8[1],
      s9=useState(function(){return M.filter(function(m){return m!==(me||M[0]);})[0]||M[0];}),to=s9[0],setTo=s9[1];
  function compute(){
    var total=toPaise(amt); if(!total) return {error:"Enter an amount above zero."};
    var split={};
    if(mode==="equal"){
      var who=M.filter(function(m){return checks[m];}); if(!who.length) return {error:"Pick at least one person to split with."};
      var base=Math.floor(total/who.length), rem=total-base*who.length; who.forEach(function(m,i){split[m]=base+(i<rem?1:0);});
    } else {
      var sum=0; M.forEach(function(m){var v=(exacts[m]||"").trim(); if(!v) return; var x=toPaise(v); if(x){split[m]=x; sum+=x;}});
      if(sum!==total) return {error:"Shares add up to "+fmt(sum)+", but the bill is "+fmt(total)+"."};
    }
    return {total:total,split:split};
  }
  var r=compute();
  function submit(ev){ ev.preventDefault();
    if(kind==="payment"){
      var a=toPaise(amt); if(!a){setErr("Enter an amount above zero.");return;}
      if(payer===to){setErr("Pick two different people.");return;}
      p.onPayment(payer,to,a,date||today()); return; }
    var d=desc.trim(); if(!d){setErr("Say what the expense was for.");return;}
    if(r.error){setErr(r.error);return;}
    p.onExpense({kind:"expense",desc:d,amount:r.total,paidBy:payer,split:r.split,date:date||today(),createdAt:Date.now()},d); }
  var peopleOpts=function(){return M.map(function(m){return h("option",{key:m,value:m},m);});};
  var common=[
    h(Field,{key:"amt",id:"e-amount",label:"Amount ("+CUR+")"},h("input",{id:"e-amount",inputMode:"decimal",autoComplete:"off",placeholder:"0.00",value:amt,onInput:function(e){setAmt(e.target.value);}})),
    h(Field,{key:"date",id:"e-date",label:"Date"},h("input",{id:"e-date",type:"date",value:date,onInput:function(e){setDate(e.target.value);},onChange:function(e){setDate(e.target.value);}}))];
  if(kind==="payment"){
    return h("form",{className:"panel sheet",onSubmit:submit},
      h("h3",null,"Record a payment"),
      h("div",{className:"grid2"},
        h(Field,{id:"e-payer",label:"Who paid"},h("select",{id:"e-payer",value:payer,onChange:function(e){setPayer(e.target.value);}},peopleOpts())),
        h(Field,{id:"e-to",label:"Paid to"},h("select",{id:"e-to",value:to,onChange:function(e){setTo(e.target.value);}},peopleOpts())),
        common),
      h(SheetFoot,{err:err,onClose:p.onClose,submit:"Save payment"}));
  }
  return h("form",{className:"panel sheet",onSubmit:submit},
    h("h3",null,"Add a group expense"),
    h("div",{className:"grid2"},
      h(Field,{id:"e-desc",label:"Description"},h("input",{id:"e-desc",autoFocus:true,maxLength:80,placeholder:"Dinner at Toit, cab to airport…",value:desc,onInput:function(e){setDesc(e.target.value);}})),
      common[0],
      h(Field,{id:"e-payer",label:"Paid by"},h("select",{id:"e-payer",value:payer,onChange:function(e){setPayer(e.target.value);}},peopleOpts())),
      common[1]),
    h("div",{style:{marginTop:14,display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}},
      h("div",{className:"label"},"Split between"),
      h(Seg,{label:"Split type",value:mode,onChange:setMode,options:[["equal","Split equally"],["exact","Exact amounts"]]})),
    h("div",{className:"splits"},M.map(function(m,i){
      return h("div",{key:m,className:"sp"},
        mode==="equal"?h("input",{type:"checkbox",id:"e-c-"+i,checked:!!checks[m],onChange:function(e){var o=Object.assign({},checks);o[m]=e.target.checked;setChecks(o);}}):h("span",null),
        h("label",{htmlFor:mode==="equal"?"e-c-"+i:"e-x-"+i},m),
        mode==="equal"?h("span",{className:"share"},r.split&&r.split[m]?fmt(r.split[m]):"—")
          :h("input",{id:"e-x-"+i,inputMode:"decimal",placeholder:"0","aria-label":m+"'s share",value:exacts[m]||"",onInput:function(e){var o=Object.assign({},exacts);o[m]=e.target.value;setExacts(o);}}));})),
    h(SheetFoot,{err:err,onClose:p.onClose,submit:"Add expense"}));
}


Object.assign(H,{PersonalSheet, GroupSheet, EntrySheet});
})();
