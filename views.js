/* Hisaab: screens: overview, my expenses, group */
(function(){
"use strict";
var H=window.Hisaab=window.Hisaab||{};
var R=window.React, h=R&&R.createElement, useState=R&&R.useState, useEffect=R&&R.useEffect, useRef=R&&R.useRef, useMemo=R&&R.useMemo;
if(H.failed) return;
var {CUR, fmt, today, inPeriod, meOf, byDateDesc, balances, settlePlan, groupStats, balText, balCls, Seg, DeleteBtn, Dated}=H;
// ---------- views ----------
function Overview(p){
  var period=p.period, settings=p.settings;
  var mine=p.personal.filter(function(x){return inPeriod(x.date,period);});
  var personalTotal=mine.reduce(function(s,x){return s+x.amount;},0);
  var stats=p.groups.map(function(g){return {g:g,s:groupStats(g,p.all[g.id]||[],settings,period)};});
  var groupShare=stats.reduce(function(s,x){return s+x.s.share;},0);
  var groupAll=stats.reduce(function(s,x){return s+x.s.total;},0);
  var groupPaid=stats.reduce(function(s,x){return s+x.s.paid;},0);
  var net=stats.reduce(function(s,x){return s+(x.s.bal||0);},0);
  var unset=stats.filter(function(x){return !x.s.me;}).length;
  var periodWord=period==="month"?new Date().toLocaleDateString("en-IN",{month:"long",year:"numeric"}):"All time";
  var cats={}; mine.forEach(function(x){var c=x.category||"Other"; cats[c]=(cats[c]||0)+x.amount;});
  var ck=Object.keys(cats).sort(function(a,b){return cats[b]-cats[a];}), max=ck.length?cats[ck[0]]:1;
  return h(R.Fragment,null,
    h("div",{className:"ghead"},h("div",null,h("h2",{className:"gname"},"Overview"),h("div",{className:"tag"},periodWord)),
      h("div",{className:"actions"},h(Seg,{label:"Period",value:period,onChange:p.setPeriod,options:[["month","This month"],["all","All time"]]}),
        h("button",{className:"btn primary",type:"button",onClick:function(){p.go("personal",undefined,{type:"personal"});}},"Add my expense"))),
    h("div",{className:"tiles"},
      h("div",{className:"tile"},h("span",{className:"label"},"My own spending"),h("span",{className:"big"},fmt(personalTotal)),h("span",{className:"tag"},mine.length+" personal "+(mine.length===1?"entry":"entries"))),
      h("div",{className:"tile"},h("span",{className:"label"},"My share in groups"),h("span",{className:"big"},fmt(groupShare)),h("span",{className:"tag"},"What I actually consumed across "+p.groups.length+" "+(p.groups.length===1?"group":"groups"))),
      h("div",{className:"tile total"},h("span",{className:"label"},"My total spending"),h("span",{className:"big"},fmt(personalTotal+groupShare)),h("span",{className:"tag"},"Own + group share")),
      h("div",{className:"tile"},h("span",{className:"label"},"Group balance"),h("span",{className:"big "+(net>0?"pos":net<0?"neg":"zero")},net>0?"+"+fmt(net):fmt(net)),h("span",{className:"tag"},net>0?"Friends owe you overall":net<0?"You owe overall":"All square"))),
    h("section",{className:"panel"},h("div",{className:"label"},"Groups"),
      !p.groups.length?h("div",{className:"empty"},h("p",null,"No groups yet. Create one to split bills with friends."))
      :h(R.Fragment,null,
        h("div",{className:"tablewrap"},h("table",null,
          h("thead",null,h("tr",null,h("th",null,"Group"),h("th",null,"Group spent"),h("th",null,"My share"),h("th",null,"I paid"),h("th",null,"Balance"))),
          h("tbody",null,stats.map(function(x){
            var link=h("button",{className:"link",type:"button",onClick:function(){p.go("group",x.g.id);}},x.g.name);
            return x.s.me?h("tr",{key:x.g.id},h("td",null,link),h("td",{className:"amt"},fmt(x.s.total)),h("td",{className:"amt"},fmt(x.s.share)),h("td",{className:"amt"},fmt(x.s.paid)),h("td",{className:balCls(x.s.bal)},balText(x.s.bal)))
              :h("tr",{key:x.g.id},h("td",null,link),h("td",{className:"amt"},fmt(x.s.total)),h("td",{colSpan:3},h("button",{className:"link",type:"button",onClick:function(){p.go("group",x.g.id);}},"Choose which member is you")));})),
          h("tfoot",null,h("tr",null,h("td",null,"All groups"),h("td",{className:"amt"},fmt(groupAll)),h("td",{className:"amt"},fmt(groupShare)),h("td",{className:"amt"},fmt(groupPaid)),h("td",{className:balCls(net)},balText(net)))))),
        h("div",{className:"tag",style:{marginTop:8}},"Group spent, My share and I paid follow the period above. Balance is all time."+(unset?" Pick yourself in each group to count your share.":"")))),
    h("section",{className:"panel"},h("div",{className:"label"},"My own spending by category"),
      !ck.length?h("div",{className:"empty"},h("p",null,"Nothing logged for this period. Add where you spent money under My expenses."))
      :h("div",{className:"bars"},ck.map(function(c){return h("div",{key:c,className:"bar"},h("span",null,c),h("div",{className:"track"},h("div",{className:"fill",style:{width:Math.max(2,Math.round(cats[c]/max*100))+"%"}})),h("span",{className:"amt"},fmt(cats[c])));}))));
}

function PersonalView(p){
  var shown=p.personal.filter(function(x){return inPeriod(x.date,p.period);}).sort(byDateDesc);
  var total=shown.reduce(function(s,x){return s+x.amount;},0), mt={};
  shown.forEach(function(x){var k=(x.date||"").slice(0,7); mt[k]=(mt[k]||0)+x.amount;});
  var rows=[], last="";
  shown.forEach(function(x){
    var mk=(x.date||"").slice(0,7);
    if(mk!==last){ last=mk; rows.push(h("div",{key:"m"+mk,className:"month"},h("span",null,new Date((x.date||today())+"T00:00:00").toLocaleDateString("en-IN",{month:"long",year:"numeric"})),h("span",{className:"amt"},fmt(mt[mk])))); }
    rows.push(h("div",{key:x.id,className:"erow"},h(Dated,{date:x.date}),
      h("div",{style:{minWidth:0}},h("div",{className:"edesc"},x.place),h("div",{className:"esub"},(x.category||"Other")+(x.note?" · "+x.note:""))),
      h("div",{className:"amt"},fmt(x.amount)),h(DeleteBtn,{onDelete:function(){p.onDelete(x.id);}})));
  });
  return h(R.Fragment,null,
    h("div",{className:"ghead"},h("div",null,h("h2",{className:"gname"},"My expenses"),h("div",{className:"tag"},"Only you can see these. "+fmt(total)+(p.period==="month"?" this month":" in total"))),
      h("div",{className:"actions"},h(Seg,{label:"Period",value:p.period,onChange:p.setPeriod,options:[["month","This month"],["all","All time"]]}),
        h("button",{className:"btn primary",type:"button",onClick:p.onAdd},"Add expense"))),
    p.sheet,
    h("section",{className:"panel"},h("div",{className:"label"},"Where I spent"),
      !shown.length?h("div",{className:"empty"},h("p",null,"No personal expenses for this period. Tap Add expense to log where you spent money.")):null,
      h("div",{className:"entries"},rows)));
}

function GroupView(p){
  var g=p.group, entries=p.entries, me=meOf(g,p.settings), members=g.members||[];
  var net=balances(g,entries), plan=settlePlan(net);
  var total=entries.reduce(function(s,e){return s+(e.kind==="payment"?0:e.amount);},0);
  var myShare=me?entries.reduce(function(s,e){return s+(e.kind==="payment"?0:((e.split&&e.split[me])||0));},0):0;
  var myPaid=me?entries.reduce(function(s,e){return s+(e.kind!=="payment"&&e.paidBy===me?e.amount:0);},0):0;
  var list=entries.slice().sort(byDateDesc), rows=[], last="";
  list.forEach(function(e){
    var d=new Date((e.date||today())+"T00:00:00"), mk=d.toLocaleDateString("en-IN",{month:"long",year:"numeric"});
    if(mk!==last){ last=mk; rows.push(h("div",{key:"m"+mk,className:"month"},mk)); }
    var isPay=e.kind==="payment", parts=Object.keys(e.split||{}), to=parts[0];
    var mineTxt=me&&!isPay&&e.split&&e.split[me]?" · your share "+fmt(e.split[me]):"";
    rows.push(h("div",{key:e.id,className:"erow"+(isPay?" pay":"")},h(Dated,{date:e.date}),
      h("div",{style:{minWidth:0}},h("div",{className:"edesc"},isPay?e.paidBy+" paid "+to:e.desc),
        h("div",{className:"esub"},isPay?"Settlement":e.paidBy+" paid · split "+(parts.length===members.length?"between everyone":"between "+parts.join(", "))+mineTxt)),
      h("div",{className:"amt"},fmt(e.amount)),h(DeleteBtn,{onDelete:function(){p.onDeleteEntry(e.id);}})));
  });
  return h(R.Fragment,null,
    h("div",{className:"ghead"},
      h("div",null,h("h2",{className:"gname"},g.name),
        h("div",{className:"members"},members.map(function(m){return h("span",{key:m,className:"chip"+(m===me?" me":"")},m+(m===me?" (you)":""));})),
        h("div",{className:"members"},h("span",{className:"tag"},"I am"),
          h("select",{className:"inline",id:"me-"+g.id,"aria-label":"Which member are you",value:me||"",onChange:function(e){p.onSetMe(e.target.value);}},
            h("option",{value:""},"Not set"),members.map(function(m){return h("option",{key:m,value:m},m);})))),
      h("div",{className:"actions"},
        h("button",{className:"btn primary",type:"button",onClick:function(){p.setSheet({type:"expense"});}},"Add expense"),
        h("button",{className:"btn",type:"button",onClick:function(){p.setSheet({type:"payment"});}},"Record payment"),
        h("button",{className:"btn",type:"button",onClick:p.onInvite},"Invite friends"),
        h("button",{className:"btn",type:"button",onClick:function(){p.setSheet({type:"group",group:g});}},"Edit group"))),
    p.sheet,
    h("div",{className:"tiles"},
      h("div",{className:"tile"},h("span",{className:"label"},"Group spent, all time"),h("span",{className:"big"},fmt(total))),
      h("div",{className:"tile"},h("span",{className:"label"},"My share, all time"),h("span",{className:"big"},me?fmt(myShare):"—"),h("span",{className:"tag"},me?"Your part of the bills":"Choose who you are above")),
      h("div",{className:"tile"},h("span",{className:"label"},"I paid, all time"),h("span",{className:"big"},me?fmt(myPaid):"—"))),
    h("section",{className:"panel"},h("div",{className:"label"},"Balances"),
      h("div",{className:"sum",style:{marginTop:10}},members.map(function(m){var v=net[m]||0;
        return h("div",{key:m,className:"bal"+(m===me?" me":"")},h("span",{className:"who"},m+(m===me?" (you)":"")),h("span",{className:balCls(v)+"",style:null},balText(v)));})),
      h("div",{className:"settle"},h("div",{className:"label",style:{marginTop:4}},plan.length?"Settle up":"All settled up"),
        plan.map(function(x){return h("div",{key:x.from+x.to,className:"srow"},
          h("span",null,h("b",null,x.from)," pays ",h("b",null,x.to)," ",h("span",{className:"amt"},fmt(x.amount))),
          h("button",{className:"btn",type:"button",onClick:function(){p.onPayment(x.from,x.to,x.amount,today());}},"Mark as paid"));}))),
    h("section",{className:"panel"},h("div",{className:"label"},"Activity"),
      !list.length?h("div",{className:"empty"},h("p",null,"No expenses yet. Tap Add expense to log the first bill.")):null,
      h("div",{className:"entries"},rows)));
}


Object.assign(H,{Overview, PersonalView, GroupView});
})();
