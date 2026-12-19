import { useState } from 'react'
import { age, average, day, healths, latest, ms, percent, severities, status, uptime, within, type Check, type Incident, type Service, type Store } from './monitoring'
import { Badge, Btn, colors, Donut, Empty, History, Icon, Panel, Range, Stat, Trend, type Point } from './ui'

export function PageHead({title,subtitle,children}:{title:string;subtitle:string;children?:React.ReactNode}) {return <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[27px] leading-tight font-bold tracking-[-.045em] sm:text-[32px]">{title}</h1><p className="mt-1.5 text-muted">{subtitle}</p></div>{children&&<div className="flex flex-wrap items-center gap-2">{children}</div>}</div>}
export function ServiceIcon({service}:{service:Service}) {return <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-edge bg-raised text-accent"><Icon name={service.icon} size={17}/></span>}
export function Source({source}:{source:Incident['source']}) {return <span className="inline-flex items-center gap-1.5 text-muted"><Icon name={source==='Automatic'?'zap':'user'} size={14}/>{source}</span>}
export function buckets<T extends {at:number}>(items:T[],range:number,size:number,fn:(items:T[])=>number|null):Point[]{
  const end=Date.now()+1000,start=end-range*day,span=(end-start)/size, groups=Array.from({length:size},()=>[] as T[])
  for(const item of items){const i=Math.floor((item.at-start)/span);if(i>=0&&i<size)groups[i].push(item)}
  return groups.map((group,i)=>{const d=new Date(start+i*span);return {label:d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+(size>range?` · ${d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}`:''),value:fn(group)}})
}
export const response=(xs:Check[])=>average(xs.flatMap(c=>c.ms===null?[]:[c.ms]))
function Legend({color,label}:{color:string;label:string}) {return <span className="inline-flex items-center gap-2 text-sm text-muted"><span className="size-2 rounded-full" style={{background:color}}/>{label}</span>}

export default function Overview({store,go,add,refresh,updated,busy}:{store:Store;go:(path:string)=>void;add:()=>void;refresh:()=>void;updated:number;busy:boolean}) {
  const [range,setRange]=useState(7)
  const {services,incidents}=store
  const checks=services.flatMap(s=>within(s,range))
  const counts=Object.fromEntries(healths.map(h=>[h,services.filter(s=>status(s)===h).length])) as Record<(typeof healths)[number],number>
  const active=incidents.filter(i=>i.status!=='Resolved')
  const period=incidents.filter(i=>i.at>Date.now()-range*day)
  const mttr=average(incidents.flatMap(i=>i.resolved&&i.resolved>Date.now()-range*day?[(i.resolved-i.at)/60000]:[]))
  const avg=response(checks)
  const up=uptime(checks)
  return <>
    <PageHead title="Infrastructure Overview" subtitle="Monitor the health and performance of your cloud services."><Range value={range} onChange={setRange}/><Btn icon="refresh" label="Refresh overview" disabled={busy} onClick={refresh}/><Btn icon="plus" kind="primary" onClick={add}>Add Service</Btn></PageHead>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm font-semibold"><span className="size-2 rounded-full bg-good shadow-[0_0_8px_var(--good)]"/> Infrastructure snapshot</div><div className="flex items-center gap-1.5 text-sm text-muted"><Icon name="clock" size={14}/> Updated {age(updated).toLowerCase()}</div></div>
    <div className="grid grid-cols-1 gap-3 min-[500px]:grid-cols-2 lg:grid-cols-3 min-[1320px]:grid-cols-6">
      <Stat title="Total Services" value={services.length} hint={`${services.filter(s=>s.enabled).length} monitoring enabled`} icon="server"/>
      <Stat title="Overall Uptime" value={percent(up)} hint={`Last ${range} days`} icon="pulse" tone="good"/>
      <Stat title="Operational" value={counts.Operational} hint={`${counts.Degraded} degraded · ${counts.Down} down`} icon="circleCheck" tone="good"/>
      <Stat title="Active Incidents" value={active.length} hint={`${active.filter(i=>i.severity==='Critical').length} critical`} icon="alert" tone="warn"/>
      <Stat title="Avg. Response Time" value={ms(avg)} hint={`Last ${range} days`} icon="zap" tone="accent"/>
      <Stat title="Mean Time to Resolve" value={mttr===null?'—':`${Math.round(mttr)} min`} hint="Resolved incidents" icon="timer" tone="violet"/>
    </div>
    <div className="mt-5 grid gap-4 xl:grid-cols-[1.9fr_1fr]">
      <Panel title="Response Time Trend" subtitle="Average latency across monitored endpoints" action={<Legend color="var(--accent)" label="Response time"/>}><Trend points={buckets(checks,range,range===7?28:30,response)} ceiling={avg!==null&&avg<360?400:undefined}/></Panel>
      <Panel title="Service Health Distribution" subtitle="Current status across your infrastructure"><Donut counts={counts}/></Panel>
    </div>
    <div className="mt-5 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
      <Panel title="Service Health Overview" subtitle="Latest checks across your monitored endpoints" action={<Btn icon="arrow" kind="ghost" onClick={()=>go('/services')}>View services</Btn>}>
        {!services.length?<Empty title="No services monitored yet" action={<Btn onClick={add}>Add service</Btn>}>Add your first service to start tracking uptime and performance.</Empty>:<div className="divide-y divide-edge">{services.slice(0,6).map(s=><div key={s.id} className="grid min-h-[65px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-1.5 min-[540px]:grid-cols-[minmax(0,1fr)_auto_68px] min-[1380px]:grid-cols-[minmax(0,1fr)_auto_64px_100px]"><a href={`#/services/${s.id}`} className="flex min-w-0 items-center gap-2.5 rounded hover:text-accent"><ServiceIcon service={s}/><span className="min-w-0"><span className="block truncate text-sm font-semibold">{s.name}</span><span className="block truncate text-sm text-muted">{s.url.replace('https://','')}</span></span></a><Badge label={status(s)}/><div className="hidden text-right text-sm min-[540px]:block"><div>{ms(latest(s)?.ms)}</div><div className="text-muted">{age(latest(s)?.at)}</div></div><div className="hidden min-[1380px]:block"><History checks={s.checks} max={14}/></div></div>)}</div>}
      </Panel>
      <Panel title="Recent Incidents" subtitle="Latest activity across your services" action={<Btn icon="arrow" kind="ghost" onClick={()=>go('/incidents')}>View all</Btn>}>
        {!incidents.length?<Empty title="No incidents recorded" icon="circleCheck">Monitoring events will appear here.</Empty>:<div className="divide-y divide-edge">{[...incidents].sort((a,b)=>b.at-a.at).slice(0,6).map(i=><a key={i.id} href={`#/incidents/${i.id}`} className="grid min-h-[65px] grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 hover:text-accent"><div className="min-w-0"><div className="truncate font-semibold">{i.title}</div><div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted"><span className="truncate">{services.find(s=>s.id===i.service)?.name??'Removed service'}</span><span>· {age(i.at)}</span></div></div><div className="flex flex-col items-end gap-1"><Badge label={i.severity}/><span className="text-xs text-muted">{i.status} · {i.source}</span></div></a>)}</div>}
      </Panel>
    </div>
    <div className="mt-5 grid gap-4 xl:grid-cols-3">
      <Panel title="Uptime Trend" subtitle={`Availability over the last ${range} days`} action={<Legend label="Uptime" color="var(--good)"/>}><Trend points={buckets(checks,range,range,uptime)} color="var(--good)" unit="%" ceiling={100} floor={up===null?0:Math.max(0,Math.floor((Math.min(...buckets(checks,range,range,uptime).flatMap(p=>p.value===null?[]:[p.value]))-2)/5)*5)}/></Panel>
      <Panel title="Incident Frequency" subtitle="New incidents in the selected period" action={<Legend label="Incidents" color="var(--violet)"/>}><Trend points={period.length?buckets(period,range,range,x=>x.length):[]} color="var(--violet)" unit="" bar ceiling={Math.max(4,...buckets(period,range,range,x=>x.length).map(p=>p.value??0))}/></Panel>
      <Panel title="Incident Severity" subtitle="Incident distribution by severity">{period.length?severities.map(s=>{const n=period.filter(i=>i.severity===s).length;return <div key={s} className="mb-4"><div className="mb-1.5 flex justify-between text-sm"><span>{s}</span><strong>{n}</strong></div><div title={`${n} ${s.toLowerCase()} incidents`} className="h-2.5 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full transition-[width] duration-200" style={{width:`${n/period.length*100}%`,background:colors[s]}}/></div></div>}):<Empty title="No incidents in this period"/>}</Panel>
    </div>
  </>
}
