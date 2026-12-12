/* Hisaab: signed-in app, data sync and startup */
(function(){
"use strict";
var H=window.Hisaab=window.Hisaab||{};
var R=window.React, h=R&&R.createElement, useState=R&&R.useState, useEffect=R&&R.useEffect, useRef=R&&R.useRef, useMemo=R&&R.useMemo;
if(H.failed) return;
var {fmt, uid, lsGet, lsSet, lsDel, listOf, meOf, balances, auth, fdb, Login, PersonalSheet, GroupSheet, EntrySheet, Overview, PersonalView, GroupView}=H;
// ---------- ledger (signed-in app) ----------
function Ledger(p){
  var user=p.user, cached=p.cached||{};
  var myName=user?(user.displayName||lsGet("hisaab-name","")||(user.email||"Me").split("@")[0]):(cached.myName||"Me");
  var s1=useState(cached.groups||[]),groups=s1[0],setGroups=s1[1];
  var s2=useState(cached.all||{}),all=s2[0],setAll=s2[1];
  var s3=useState(cached.personal||[]),personal=s3[0],setPersonal=s3[1];
  var s4=useState(cached.settings||{me:{}}),settings=s4[0],setSettings=s4[1];
  var s5=useState(!!cached.groups),loaded=s5[0],setLoaded=s5[1];
  var s6=useState(function(){return lsGet("hisaab-nav",{view:"overview",gid:null,period:"month"});}),nav=s6[0],setNav=s6[1];
  var s7=useState(null),sheet=s7[0],setSheet=s7[1];
  var s8=useState(""),toastMsg=s8[0],setToast=s8[1];
  var s9=useState(null),note=s9[0],setNote=s9[1];
  var uidv=user&&user.uid;

  useEffect(function(){ lsSet("hisaab-nav",nav); },[nav]);
  useEffect(function(){ if(!toastMsg) return; var t=setTimeout(function(){setToast("");},3200); return function(){clearTimeout(t);}; },[toastMsg]);
  function flash(m){setToast(m);}
  function fail(e){
    var c=String((e&&(e.code||e.message))||"").toUpperCase();
    flash(c.indexOf("PERMISSION")>=0?"Not allowed to save. Check the Hisaab database rules in Firebase.":"Couldn't save. Check your connection and try again.");
  }
  function go(view,gid,sh){ setNav(function(n){return Object.assign({},n,{view:view,gid:gid===undefined?n.gid:gid});}); setSheet(sh||null); }
  function setPeriod(v){ setNav(function(n){return Object.assign({},n,{period:v});}); }

  var api=useMemo(function(){
    if(!uidv) return null;
    var r=fdb.ref("hisaab"), ug=r.child("userGroups/"+uidv);
    return {
      saveGroup:function(id,g,exists){ if(exists) return r.child("groups/"+id).update({name:g.name,members:g.members});
        var body=Object.assign({},g,{owner:uidv,access:{}}); body.access[uidv]=true;
        return r.child("groups/"+id).set(body).then(function(){return ug.child(id).set(true);}); },
      deleteGroup:function(id){ return r.child("expenses/"+id).remove().then(function(){return r.child("groups/"+id).remove();}).then(function(){return ug.child(id).remove();}); },
      saveEntry:function(gid,id,e){return r.child("expenses/"+gid+"/"+id).set(e);},
      deleteEntry:function(gid,id){return r.child("expenses/"+gid+"/"+id).remove();},
      savePersonal:function(id,e){return r.child("personal/"+uidv+"/"+id).set(e);},
      removePersonal:function(id){return r.child("personal/"+uidv+"/"+id).remove();},
      saveSettings:function(s){return r.child("settings/"+uidv).set(s);},
      join:function(gid){
        if(!/^[A-Za-z0-9_-]{8,40}$/.test(gid)) return Promise.resolve(null);
        return r.child("groups/"+gid+"/access/"+uidv).set(true)
          .then(function(){return r.child("groups/"+gid+"/name").once("value");})
          .then(function(s){ if(!s.exists()) return r.child("groups/"+gid).remove().then(function(){return null;}); return ug.child(gid).set(true).then(function(){return s.val();}); });
      }
    };
  },[uidv]);
  var offline={}; ["saveGroup","deleteGroup","saveEntry","deleteEntry","savePersonal","removePersonal","saveSettings","join"].forEach(function(k){offline[k]=function(){return Promise.reject({code:"offline"});};});
  var A=api||offline;

  // live data
  useEffect(function(){
    if(!uidv) return;
    var r=fdb.ref("hisaab"), ug=r.child("userGroups/"+uidv), gl={}, el={}, cache={}, ids={}, alive=true;
    function emit(){ if(!alive) return;
      setGroups(Object.keys(cache).filter(function(id){return cache[id];}).map(function(id){return Object.assign({id:id},cache[id]);}));
      setLoaded(Object.keys(ids).every(function(id){return id in cache;})); }
    function detach(id){ r.child("groups/"+id).off("value",gl[id]); r.child("expenses/"+id).off("value",el[id]); delete gl[id]; delete el[id]; }
    var ugCb=ug.on("value",function(s){
      ids=s.val()||{};
      Object.keys(gl).forEach(function(id){ if(!ids[id]){ detach(id); delete cache[id]; setAll(function(a){var n=Object.assign({},a); delete n[id]; return n;}); } });
      Object.keys(ids).forEach(function(id){ if(gl[id]) return;
        gl[id]=r.child("groups/"+id).on("value",function(gs){ var v=gs.val();
            if(v&&v.name){ var mem=v.members||[]; if(!Array.isArray(mem)) mem=Object.keys(mem).map(function(k){return mem[k];});
              cache[id]={name:v.name,members:mem,createdAt:v.createdAt||0,owner:v.owner||null}; }
            else { cache[id]=null; ug.child(id).remove(); }
            emit(); },
          function(){ cache[id]=null; ug.child(id).remove(); emit(); });
        el[id]=r.child("expenses/"+id).on("value",function(es){ setAll(function(a){var n=Object.assign({},a); n[id]=listOf(es.val()); return n;}); },function(){});
      });
      emit();
    },function(){ setNote("Couldn't load your groups. Check the database rules in Firebase."); });
    var pr=r.child("personal/"+uidv), sr=r.child("settings/"+uidv);
    var pcb=pr.on("value",function(s){setPersonal(listOf(s.val()));},function(){setNote("Couldn't load your personal expenses.");});
    var scb=sr.on("value",function(s){setSettings(Object.assign({me:{}},s.val()||{}));});
    return function(){ alive=false; ug.off("value",ugCb); Object.keys(gl).forEach(detach); pr.off("value",pcb); sr.off("value",scb); };
  },[uidv]);

  // join a group from an invite link
  useEffect(function(){
    if(!api) return; var j=lsGet("hisaab-join",null); if(!j) return; lsDel("hisaab-join");
    api.join(j).then(function(name){ if(name){ flash("You joined "+name); go("group",j); } else flash("That invite link isn't valid any more."); },
      function(){ flash("Couldn't join that group. Ask your friend for a new invite link."); });
  },[uidv]);

  // keep a copy for an instant first screen next time
  useEffect(function(){ if(!uidv||!loaded) return; var t=setTimeout(function(){lsSet("hisaab-cache",{groups:groups,all:all,personal:personal,settings:settings,myName:myName});},1000); return function(){clearTimeout(t);}; },[groups,all,personal,settings,loaded,uidv]);
  useEffect(function(){ if(uidv&&!loaded){ var t=setTimeout(function(){setNote("Can't reach the database yet. Check your connection.");},10000); return function(){clearTimeout(t);}; } else if(loaded) setNote(null); },[loaded,uidv]);

  var g=groups.filter(function(x){return x.id===nav.gid;})[0]||null;
  var view=nav.view==="group"&&!g?"overview":nav.view;

  function copyInvite(grp){
    var link=location.origin+location.pathname+"?join="+encodeURIComponent(grp.id);
    var shown=function(){setNote("Invite link for "+grp.name+": "+link);};
    if(navigator.share){ navigator.share({title:"Join "+grp.name+" on Hisaab",text:"Track our shared expenses for "+grp.name,url:link}).catch(function(){}); return; }
    if(navigator.clipboard) navigator.clipboard.writeText(link).then(function(){flash("Invite link copied. Send it to your friends.");},shown); else shown();
  }
  function savePayment(from,to,amount,date){
    var split={}; split[to]=amount;
    return A.saveEntry(g.id,uid(),{kind:"payment",desc:"Payment",amount:amount,paidBy:from,split:split,date:date,createdAt:Date.now()})
      .then(function(){flash(from+" paid "+to+" "+fmt(amount)); setSheet(null);},fail);
  }
  function setMe(name){
    var s=JSON.parse(JSON.stringify(settings||{me:{}})); s.me=s.me||{}; if(name) s.me[g.id]=name; else delete s.me[g.id];
    A.saveSettings(s).then(function(){flash("Saved");},fail);
  }

  // sheets
  var sheetEl=null;
  if(sheet&&sheet.type==="personal") sheetEl=h(PersonalSheet,{key:"personal",onClose:function(){setSheet(null);},onSave:function(e,pl){A.savePersonal("p-"+uid(),e).then(function(){flash("Added "+pl);setSheet(null);},fail);}});
  if(sheet&&sheet.type==="group"){
    var eg=sheet.group, used={};
    if(eg) (all[eg.id]||[]).forEach(function(e){used[e.paidBy]=1; for(var k in e.split) used[k]=1;});
    sheetEl=h(GroupSheet,{key:"group"+(eg?eg.id:"new"),group:eg,myName:myName,used:used,onClose:function(){setSheet(null);},
      onDelete:function(){A.deleteGroup(eg.id).then(function(){setSheet(null);go("overview",null);flash("Group deleted");},fail);},
      onSave:function(n,list){
        var exists=!!eg, id=exists?eg.id:uid();
        A.saveGroup(id,{name:n,members:list,createdAt:exists?eg.createdAt:Date.now()},exists).then(function(){
          if(!exists&&list.indexOf(myName)>=0){ var s=JSON.parse(JSON.stringify(settings||{me:{}})); s.me=s.me||{}; s.me[id]=myName; A.saveSettings(s); }
          flash(exists?"Group updated":"Group created"); go("group",id);},fail);}});
  }
  if(sheet&&(sheet.type==="expense"||sheet.type==="payment")&&g){
    sheetEl=h(EntrySheet,{key:sheet.type,group:g,kind:sheet.type,me:meOf(g,settings),onClose:function(){setSheet(null);},onPayment:savePayment,
      onExpense:function(e,d){A.saveEntry(g.id,uid(),e).then(function(){flash("Added "+d);setSheet(null);},fail);}});
  }

  var content;
  if(sheet&&sheet.type==="group") content=sheetEl;
  else if(view==="personal") content=h(PersonalView,{personal:personal,period:nav.period,setPeriod:setPeriod,sheet:sheetEl,onAdd:function(){setSheet({type:"personal"});},
      onDelete:function(id){A.removePersonal(id).then(function(){flash("Entry deleted");},fail);}});
  else if(view==="group") content=h(GroupView,{group:g,entries:all[g.id]||[],settings:settings,sheet:sheetEl,setSheet:setSheet,onInvite:function(){copyInvite(g);},
      onPayment:savePayment,onSetMe:setMe,onDeleteEntry:function(id){A.deleteEntry(g.id,id).then(function(){flash("Entry deleted");},fail);}});
  else content=h(Overview,{groups:groups,all:all,personal:personal,settings:settings,period:nav.period,setPeriod:setPeriod,go:go});

  var sorted=groups.slice().sort(function(a,b){return (b.createdAt||0)-(a.createdAt||0);});
  function signOut(){ auth.signOut().then(function(){lsDel("hisaab-cache");location.reload();}); }
  return h("div",{className:"wrap"},
    h("header",{className:"top"},h("h1",{className:"brand"},"Hisaab",h("span",null,".")),
      h("div",{className:"userbar"},h("span",{className:"tag"},"Signed in as")," ",h("b",null,myName),h("button",{className:"btn",type:"button",onClick:signOut},"Sign out"))),
    note?h("div",{className:"note",role:"status"},note):null,
    h("div",{className:"layout"},
      h("nav",{className:"rail","aria-label":"Sections"},
        h("div",{className:"glist"},
          h("button",{className:"gbtn",type:"button","aria-current":String(view==="overview"),onClick:function(){go("overview");}},h("span",null,"Overview")),
          h("button",{className:"gbtn",type:"button","aria-current":String(view==="personal"),onClick:function(){go("personal");}},h("span",null,"My expenses"),h("small",null,"private"))),
        h("div",{className:"railsep"}),
        h("div",{className:"label"},"Groups"),
        h("div",{className:"glist"},!sorted.length?h("div",{className:"tag"},loaded?"No groups yet.":"Loading…"):null,
          sorted.map(function(x){return h("button",{key:x.id,className:"gbtn",type:"button","aria-current":String(view==="group"&&x.id===nav.gid),onClick:function(){go("group",x.id);}},
            h("span",null,x.name),h("small",null,(x.members||[]).length+" people"));})),
        h("button",{className:"btn",id:"newGroupBtn",type:"button",onClick:function(){setSheet({type:"group",group:null});}},"+ New group")),
      h("main",{className:"main"},content)),
    toastMsg?h("div",{className:"toast",role:"status"},toastMsg):null);
}

function App(){
  var s=useState(undefined), user=s[0], setUser=s[1];
  var cached=useMemo(function(){return lsGet("hisaab-cache",null);},[]);
  useEffect(function(){ auth.getRedirectResult().catch(function(){}); return auth.onAuthStateChanged(function(u){setUser(u||null);}); },[]);
  if(user===null) return h("div",{className:"wrap"},h("header",{className:"top"},h("h1",{className:"brand"},"Hisaab",h("span",null,"."))),h(Login,null));
  if(user===undefined&&!(cached&&cached.groups)) return h("div",{className:"wrap"},h("header",{className:"top"},h("h1",{className:"brand"},"Hisaab",h("span",null,"."))),h("div",{className:"tag"},"Loading…"));
  return h(Ledger,{user:user||null,cached:cached});
}


ReactDOM.createRoot(root).render(h(App,null));

})();
