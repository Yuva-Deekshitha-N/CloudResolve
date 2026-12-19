export type Health = 'Operational' | 'Degraded' | 'Down' | 'Unknown'
export type Severity = 'Critical' | 'High' | 'Medium' | 'Low'
export type Stage = 'Open' | 'Investigating' | 'Identified' | 'Resolved'
export type Check = { at: number; health: Health; ms: number | null; code: number | null; error?: string }
export type Service = { id: string; name: string; url: string; description: string; interval: number; enabled: boolean; icon: string; checks: Check[] }
export type Event = { at: number; label: string; actor: string }
export type Incident = { id: string; title: string; service: string; severity: Severity; status: Stage; source: 'Automatic' | 'Manual'; at: number; resolved?: number; description: string; notes: string; events: Event[] }
export type Store = { services: Service[]; incidents: Incident[] }
export const day = 86400000
const now = Date.now()
export const healths: Health[] = ['Operational','Degraded','Down','Unknown']
export const severities: Severity[] = ['Critical','High','Medium','Low']
export const stages: Stage[] = ['Open','Investigating','Identified','Resolved']
const names = ['Payment Gateway API','Authentication Service','Cloud Storage API','Notification Service','Database Health Endpoint','Analytics API','Web Application','Edge CDN','Search API','Billing Worker','Metrics Collector','Image Processing']
const hosts = ['api.payments','auth','storage','notify','db','analytics','app','edge','search','billing','metrics','images']
const icons = ['credit','lock','cloud','bell','database','chart','globe','zap','search','layers','pulse','box']
const latency = [142,86,214,1248,0,176,155,94,189,203,118,75]
const rhythm = [25,4,34,57,37,76,98,57,63,38,77,12,43,29,74,40,106,58,73,27,79,59,108,32,50,74,52,23,63,39,81,31]
export const date = (at?: number) => at ? new Date(at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}) : '—'
export const age = (at?: number) => { if (!at) return 'Never'; const m = Math.max(0,Math.floor((Date.now()-at)/60000)); return m < 1 ? 'Just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m/60)}h ago` : `${Math.floor(m/1440)}d ago` }
export const latest = (s: Service) => s.checks.at(-1)
export const status = (s: Service): Health => latest(s)?.health ?? 'Unknown'
export const within = (s: Service, range: number) => s.checks.filter(c => c.at >= Date.now() - day * range)
export const uptime = (checks: Check[]) => { const seen=checks.filter(c=>c.health!=='Unknown'); return seen.length ? 100*seen.filter(c=>c.health!=='Down').length/seen.length : null }
export const average = (xs:number[]) => xs.length ? xs.reduce((a,b)=>a+b,0)/xs.length : null
export const ms = (n?: number | null) => n == null ? '—' : `${Math.round(n)} ms`
export const percent = (n: number|null) => n === null ? '—' : `${n.toFixed(2)}%`
export const uid = () => crypto.randomUUID()
export const seeded: Store = {
  services: names.map((name,i)=>{
    const checks:Check[] = Array.from({length:120},(_,j)=>{
      const slot = Math.max(0,j-88);
      const late = j>=115;
      const health:Health = late && i===4 ? 'Down' : j===119 && i===3 || (j===110 && i%3===0) ? 'Degraded' : 'Operational'
      return {at: now-(120-j)*day/4,health,ms:health==='Down'?null:health==='Degraded'?1248:Math.max(24,((latency[i]||180)>500?174:latency[i]||180)+rhythm[slot%32]*2+((i*j)%29)),code:health==='Down'?503:200,...(health==='Down'?{error:'Service unavailable'}:{})}
    })
    const current = checks.at(-1)!
    current.at=now-(i%5+1)*60000
    current.ms=current.health==='Down'?null:latency[i]
    return {id:`svc-${i}`,name,url:`https://${hosts[i]}.cloudresolve.example/health`,description:'Monitors availability and response time for this infrastructure endpoint.',interval:i%3===0?1:5,enabled:true,icon:icons[i],checks}
  }),
  incidents: [
    ['Database endpoint unavailable','svc-4','Critical','Investigating','Automatic',0.06],
    ['Elevated notification latency','svc-3','High','Open','Automatic',0.15],
    ['Intermittent authentication errors','svc-1','Medium','Resolved','Manual',0.95],
    ['Payment processing timeout','svc-0','High','Resolved','Automatic',1.9],
    ['Analytics ingestion delay','svc-5','Low','Resolved','Manual',3.2],
    ['Storage service interruptions','svc-2','Medium','Resolved','Automatic',5.1],
    ['Edge response degradation','svc-7','Low','Resolved','Automatic',12.1],
    ['Search endpoint retry errors','svc-8','High','Resolved','Manual',18.6],
  ].map(([title,service,severity,state,source,offset],i)=>{
    const at=now-Number(offset)*day, resolved=state==='Resolved'?at+(12+i*3)*60000:undefined
    return {id:`inc-${i}`,title:String(title),service:String(service),severity:severity as Severity,status:state as Stage,source:source as Incident['source'],at,resolved,description: i===0?'The database health endpoint returned HTTP 503 on three consecutive checks. The infrastructure team is investigating service availability.':'The monitoring workspace recorded a disruption affecting this service.',notes:'',events:[{at,label:'Incident created',actor:source==='Automatic'?'Monitoring engine':'Alex Morgan'},...(state==='Investigating'?[{at:at+300000,label:'Open → Investigating',actor:'Alex Morgan'}]:[]),...(resolved?[{at:resolved,label:source==='Automatic'?'Automatically resolved after service recovery':'Incident resolved',actor:source==='Automatic'?'Monitoring engine':'Alex Morgan'}]:[])]}
  })
}
export function runCheck(store:Store,id:string,result:'success'|'slow'|'failure'='success'):Store {
  const s=store.services.find(v=>v.id===id)
  if (!s) return store
  const at=Date.now(), code=result==='failure'?503:200, elapsed=result==='slow'?1190+Math.floor(Math.random()*210):105+Math.floor(Math.random()*145)
  const check:Check={at,code,ms:code===200?elapsed:null,health:code!==200?'Down':elapsed>1000?'Degraded':'Operational',...(code!==200?{error:'Simulated HTTP 503 — Service unavailable'}:{})}
  const checks=[...s.checks,check]
  let incidents=store.incidents
  const existing=incidents.find(i=>i.service===id&&i.source==='Automatic'&&i.status!=='Resolved')
  if (!existing && checks.length>=3 && checks.slice(-3).every(c=>c.health==='Down')) {
    incidents=[{id:`inc-${uid()}`,title:`${s.name} unavailable`,service:id,severity:'Critical',status:'Open',source:'Automatic',at,description:'The monitoring engine recorded three consecutive failed checks.',notes:'',events:[{at,label:'Automatic incident created after three failed checks',actor:'Monitoring engine'}]},...incidents]
  } else if (existing && checks.length>=2 && checks.slice(-2).every(c=>c.code!==null&&c.code>=200&&c.code<300)) {
    incidents=incidents.map(i=>i.id===existing.id?{...i,status:'Resolved',resolved:at,events:[...i.events,{at,label:'Automatically resolved after two successful checks',actor:'Monitoring engine'}]}:i)
  }
  return {services:store.services.map(v=>v.id===id?{...v,checks}:v),incidents}
}
