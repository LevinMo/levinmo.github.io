const $=s=>document.querySelector(s)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const actions={submit:'Zur Freigabe',approve:'Freigeben',return:'Zurückgeben',reject:'Ablehnen',edit:'Korrigieren'}
const states={open:'In Prüfung',review:'Zur Freigabe',active:'Aktiviert',rejected:'Abgelehnt'}
const colors={review:'info',active:'',rejected:'gray'}
const bp=i=>'BP-'+(7001+i)
let db=create(), selected=db.cases[0],tab=0,filter='all'
const table=(heads,rows,cls='')=>'<div class="scroll"><table class="'+cls+'"><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
function tag(c){
 const q=check(db,c)
 return '<span class="pill '+(colors[c.status]??(q.blocked?'warn':''))+'">'+(c.status==='open'?(q.matches.length?'Dublettenverdacht':q.errors.length?'Prüffehler':'Prüfung OK'):states[c.status])+'</span>'
}
function detail(c){
 const q=check(db,c),ongoing=['open','review'].includes(c.status)
 const record=c.bp===null?'Neuanlage':bp(c.bp)
 const match=q.matches[0],ref=match?db.active[match.i]:c.original
 const bad=q.matches.map(m=>bp(m.i)+' · Übereinstimmung bei '+m.why).concat(q.errors)
 const last=db.log.filter(e=>e.id===c.id).at(-1)
 let buttons=c.status==='open'?['submit','edit','reject']:c.status==='review'?['approve','return','reject']:[]
 return '<div class="panel"><div class="cardhead"><div><small>'+c.id+' &nbsp; / &nbsp; '+record+'</small><h2>'+esc(c.data[0]||'Firma fehlt')+'</h2></div>'+tag(c)+'</div><div class="pad"><h3>'+c.team+' · '+(c.original?'Änderung':'Neuanlage')+'</h3><p>'+c.note+'</p>'+
 (last?'<p>Letzter Vermerk · '+esc(last.reason)+'</p>':'')+
 '<div class="notice '+(ongoing&&q.blocked?'warn':'info')+'">'+
 (!ongoing?(c.status==='active'?'Änderung im aktiven Bestand übernommen.':'Antrag geschlossen. Bestand blieb unverändert.'):q.blocked?'<b>Freigabe gesperrt</b><br>'+bad.map(esc).join('<br>'):c.status==='review'?'Rollenwechsel · Prüfe als freigebende Person den Vorschlag und die Begründung.':'Alle Regeln erfüllt. Reiche den Antrag zur zweiten Prüfung ein.')+'</div>'+
 '<table class="compare"><thead><tr><th>Feld</th><th>'+(match?'Treffer '+bp(match.i):'Bisher')+'</th><th>Antrag</th></tr></thead><tbody>'+
 labels.map((l,i)=>'<tr><td>'+l+'</td><td>'+esc(ref?.[i]||'–')+'</td><td class="'+(ref?.[i]!==c.data[i]?'diff':'')+'">'+esc(c.data[i]||'Fehlt')+'</td></tr>').join('')+
 '</tbody></table><div class="tools">'+buttons.map((a,i)=>'<button data-action="'+a+'" class="'+(i?'':'primary')+'" '+(!i&&q.blocked?'disabled':'')+'>'+actions[a]+'</button>').join('')+'</div></div></div>'
}
function render(){
 const all=db.cases,open=all.filter(c=>c.status==='open'),blocked=open.filter(c=>check(db,c).blocked)
 $('#metrics').innerHTML=[['In Prüfung',open.length,'#536686'],['Davon gesperrt',blocked.length,'#d88120'],['Zur Freigabe',all.filter(c=>c.status==='review').length,'#4474cb'],['Aktiviert',all.filter(c=>c.status==='active').length,'#00917b']].map(([l,n,color],i)=>'<div class="metric">'+l+'<strong>'+n+'</strong><div class="track"><div style="width:'+100*n/(i===1?open.length||1:all.length)+'%;background:'+color+'"></div></div></div>').join('')
 $('#tabs').innerHTML=['Anträge','Bestand ('+db.active.length+')','Protokoll ('+db.log.length+')'].map((l,i)=>'<button data-tab="'+i+'" class="'+(i===tab?'on':'')+'">'+l+'</button>').join('')
 const view=$('#view')
 if(tab){
  view.innerHTML='<div class="panel"><div class="cardhead"><h2>'+(tab===1?'Aktive Lieferanten':'Entscheidungsverlauf')+'</h2><button id="export">JSON exportieren ↓</button></div><div class="pad">'+(tab===1?table(['Partner',...labels],db.active.map((r,i)=>[bp(i),...r])):db.log.length?table(['Zeit','Antrag','Rolle','Status','Begründung'],db.log.slice().reverse().map(e=>[new Date(e.at).toLocaleTimeString('de-DE'),e.id,e.role,actions[e.action]+' → '+states[e.to],e.reason])):'Noch keine Entscheidungen. Öffne einen Antrag und begründe deine Aktion.')+'</div></div>'
  $('#export').onclick=()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify({simulation:true,fields:labels,active:db.active.map((r,i)=>({id:bp(i),values:r})),requests:db.cases,events:db.log},null,2)],{type:'application/json'}))
   a.download='partnercheck.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }
  return
 }
 const list=all.filter(c=>filter==='all'||filter===c.status)
 if(!list.includes(selected))selected=list[0]
 view.innerHTML='<div class="split"><div class="panel"><div class="cardhead"><h3>Vorgänge · '+list.length+'</h3><select aria-label="Status filtern">'+Object.entries({all:'Alle Status',...states}).map(([k,v])=>'<option value="'+k+'" '+(filter===k?'selected':'')+'>'+v+'</option>').join('')+'</select></div><div class="list">'+list.map(c=>'<button class="entry '+(c===selected?'active':'')+'" data-id="'+c.id+'"><div class="row"><span class="sub">'+c.id+'</span>'+tag(c)+'</div>'+esc(c.data[0]||'Firma fehlt')+'</button>').join('')+'</div></div>'+(selected?detail(selected):'<div class="panel pad">Keine Anträge mit diesem Status. Ändere den Filter.</div>')+'</div>'
 $('select').onchange=e=>{filter=e.target.value;render()}
 const el=$('.entry.active');if(el)$('.list').scrollTop=Math.max(0,el.getBoundingClientRect().top-$('.list').getBoundingClientRect().top-120)
}
const dialog=$('dialog')
function modal(title,html,ok,fn){
 $('#dialogbody').innerHTML='<h2>'+title+'</h2>'+html
 $('#confirm').hidden=!ok;$('#confirm').textContent=ok
 $('form').onsubmit=e=>{
  e.preventDefault()
  try{if(fn)fn();dialog.close();render()}catch(error){$('[role=alert]').textContent=error.message}
 }
 $('[role=alert]').textContent='';dialog.showModal()
}
$('#cancel').onclick=()=>dialog.close()
$('#reset').onclick=()=>modal('Demo neu starten?','<p>Alle lokalen Änderungen und Protokolleinträge gehen verloren.</p>','Neu starten',()=>{db=create();selected=db.cases[0];tab=0;filter='all'})
$('#guide').onclick=()=>modal('In drei Minuten durch den Prozess','<p>1. Prüfe CR-1048. Die Register-ID existiert bereits. Lehne den Antrag mit Verweis auf BP-7001 ab.</p><p>2. Öffne CR-1046 und korrigiere die PLZ laut Beleg. Reiche den Antrag ein. Der Bestand bleibt unverändert.</p><p>3. Prüfe den Antrag in der simulierten zweiten Rolle und gib ihn frei. Vergleiche Bestand und Protokoll.</p><p>Die Demo prüft Pflichtfelder, PLZ-Längen, fiktive Register-IDs und Dubletten. Nutze nur erfundene Daten. Kein Speichern auf einem Server.</p>')
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const {tab:t,id,action:a}=b.dataset
 if(t!==undefined){tab=Number(t);render()}
 if(id){selected=db.cases.find(c=>c.id===id);render();if(innerWidth<=820)$('.split > :last-child').scrollIntoView()}
 if(!a)return
 const edits=a==='edit'?labels.map((l,i)=>'<label>'+l+'<input maxlength="70" id="f'+i+'"></label>').join(''):''
 modal(actions[a]+' · '+selected.id,edits+'<label>Begründung<textarea required maxlength="250" id="reason"></textarea></label>',a==='edit'?'Speichern':actions[a],()=>{
  act(db,selected.id,a,$('#reason').value,edits?labels.map((_,i)=>$('#f'+i).value):null)
  filter='all'
 })
 if(edits)selected.data.forEach((v,i)=>$('#f'+i).value=v)
})
render()
