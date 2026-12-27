// Synthetic supplier registry. Identifiers are intentionally fictional.
const labels = ['Firma','Straße','PLZ','Ort','Land','Register-ID']
const base = [
 ['Neckar Formtechnik GmbH','Werkweg 8','70327','Stuttgart','DE','DE-0101'],
 ['Talwerk Elektronik KG','Eichenweg 4','71063','Sindelfingen','DE','DE-0102'],
 ['Kernspur Logistik AG','Gleisweg 6','71638','Ludwigsburg','DE','DE-0103'],
 ['Auenfeld Werkstoffe GmbH','Am Bach 2','73728','Esslingen','DE','DE-0104'],
 ['Berglicht Sensorik AG','Seegasse 9','8001','Zürich','CH','CH-0105'],
 ['Flussbogen Metall KG','Lände 8','4020','Linz','AT','AT-0106']
]
const samples = [
 [null,['Neckar-Formtechnik GmbH','Werkweg 8','70327','Stuttgart','DE','DE-0101'],'Einkauf','Zweite Anlage für eine neue Bestellung. Prüfe, ob bereits ein Partner existiert.'],
 [1,{1:'Sonnenweg 18'},'Einkauf','Umzug laut Lieferantenmeldung. Nur die Straße hat sich geändert.'],
 [2,{2:'7163'},'Logistik','Die Änderungsmeldung nennt 71636 als neue PLZ. Der Import ist unvollständig.'],
 [null,['Westgrad Antriebe KG','Torweg 1','70173','Stuttgart','DE','DE-0107'],'Einkauf','Neuer Lieferant für die Vorserie. Stammdaten laut Selbstauskunft.'],
 [3,{5:'DE-0102'},'Finanzen','Die gemeldete Register-ID passt möglicherweise zu einem anderen Partner.'],
 [null,['Berglicht Sensorik AG','Seegasse 18','8001','Zürich','CH','CH-0108'],'Einkauf','Mögliche Zweitanlage unter abweichender Register-ID. Beleg fehlt.'],
 [5,{1:''},'Logistik','Neue Anschrift laut Beleg A-18 ist Lände 12. Straßenfeld fehlt im Import.'],
 [4,{1:'Seegasse 11'},'Einkauf','Hausnummer laut bestätigter Adressänderung anpassen.']
]
function create(){
 return {active:base.map(a=>a.slice()), cases:samples.map(([bp,patch,team,note],i)=>({
  id:'CR-'+(1048-i),bp,team,note,status:'open',original:bp===null?null:base[bp].slice(),
  data:Object.assign(bp===null?[]:base[bp].slice(),patch)
 })),log:[]}
}
const normalize=s=>s.toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[^a-z0-9]/g,'')
function check(state,c){
 const errors=[], matches=[]
 const [name,street,zip,city,country,reg]=c.data
 labels.forEach((l,i)=>{if(!c.data[i].trim()) errors.push(l+' fehlt')})
 if(!['DE','AT','CH'].includes(country)) errors.push('Land außerhalb der Demo')
 if(!(country==='DE'?/^\d{5}$/:/^\d{4}$/).test(zip)) errors.push('PLZ-Format für '+country+' prüfen')
 if(!/^(DE|AT|CH)-\d{4}$/.test(reg)||!reg.startsWith(country+'-'))errors.push('Register-ID muss zum Land passen, z. B. DE-0101')
 if(c.original && JSON.stringify(c.original)===JSON.stringify(c.data)) errors.push('Keine Änderung gegenüber dem Ausgangswert')
 if(c.bp!==null && JSON.stringify(c.original)!==JSON.stringify(state.active[c.bp]))errors.push('Aktiver Stand hat sich geändert')
 state.active.forEach((row,i)=>{
  if(i===c.bp)return
  const sameID=reg && row[5]===reg
  const sameName=normalize(name)===normalize(row[0]) && row[2]===zip && row[4]===country
  if(sameID||sameName)matches.push({i,why:[sameID?'Register-ID':'',sameName?'Firma + PLZ + Land':''].filter(Boolean).join(' und ')})
 })
 return {errors,matches,blocked:!!(errors.length||matches.length)}
}
function act(state,id,action,reason,edits){
 const c=state.cases.find(x=>x.id===id)
 if(!c||!reason.trim()||!({open:['submit','reject','edit'],review:['approve','return','reject']}[c.status]||[]).includes(action))throw Error('Aktion nicht zulässig oder Begründung fehlt.')
 if(['submit','approve'].includes(action)&&check(state,c).blocked)throw Error('Prüfung nicht bestanden.')
 const before=c.data.slice(),from=c.status
 if(action==='edit'){
  if(!Array.isArray(edits)||edits.length!==6||edits.some(x=>typeof x!=='string'||x.length>70))throw Error('Ungültige Eingabe')
  const next=edits.map(x=>x.trim())
  if(JSON.stringify(next)===JSON.stringify(before))throw Error('Bitte mindestens ein Feld ändern.')
  c.data=next
 }
 if(action==='approve'){
  if(c.bp===null)c.bp=state.active.length
  state.active[c.bp]=c.data.slice()
 }
 c.status=({submit:'review',approve:'active',reject:'rejected',return:'open',edit:'open'})[action]
 state.log.push({id,at:new Date().toISOString(),role:from==='open'?'Datenpflege':'Freigabe',action,reason:reason.trim(),before,after:c.data.slice(),from,to:c.status,bp:c.bp})
}
if(typeof module!=='undefined')module.exports={create,check,act}
