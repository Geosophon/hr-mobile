import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
const source=fs.readFileSync(new URL('../src/native/logic/views/interviewers/schedulingRange.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {initialManualStarts,nextManualStart,manualSelections}=await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`)


const settings={windows:Array.from({length:7},(_,i)=>({weekday:i+1,start:'09:00',end:'12:00'})).concat(Array.from({length:7},(_,i)=>({weekday:i+1,start:'14:00',end:'18:00'}))),exceptions:[]}
const date=value=>new Date(`${value}:00+08:00`)
const row=value=>({start:date(value)})
const next=(rows,config=settings,duration=30,anchor='2026-11-05T10:00')=>nextManualStart(rows,date(anchor),config,duration)
test('automatic defaults use distinct configured Beijing half-days without mutating the anchor',()=>{
 const anchor=new Date('2026-11-05T10:17:59+08:00'),before=+anchor
 const starts=initialManualStarts(anchor,45,settings)
 assert.deepEqual(starts.map(date=>date.toISOString()),['2026-11-05T02:17:00.000Z','2026-11-05T06:00:00.000Z','2026-11-06T01:00:00.000Z'])
 assert.equal(+anchor,before)
 assert.equal(manualSelections(starts.map(start=>({start})),45).length,3)
})
test('the full duration fits configured hours, skipping short windows and allowing exact ends',()=>{
 const config={windows:[{weekday:4,start:'15:00',end:'15:30'},{weekday:5,start:'10:30',end:'11:30'}]}
 assert.equal(next([row('2026-11-05T09:00')],config,30).toISOString(),'2026-11-05T07:00:00.000Z')
 assert.equal(next([row('2026-11-05T09:00')],config,45).toISOString(),'2026-11-06T02:30:00.000Z')
 assert.equal(next([],settings,30,'2026-11-05T11:30').toISOString(),'2026-11-05T03:30:00.000Z')
 assert.equal(next([],settings,30,'2026-11-05T11:31').toISOString(),'2026-11-05T06:00:00.000Z')
})
test('missing afternoons and weekends are skipped',()=>{
 const config={windows:[1,2,3,4,5].map(weekday=>({weekday,start:'10:00',end:'12:00'}))}
 assert.equal(next([row('2026-11-06T11:00')],config).toISOString(),'2026-11-09T02:00:00.000Z')
})
test('date exceptions add special hours and unavailable intervals take precedence',()=>{
 const config={windows:[{weekday:5,start:'10:00',end:'11:00'}],exceptions:[{date:'2026-11-06',start:'10:00',end:'11:00',available:false},{date:'2026-11-07',start:'16:00',end:'18:00',available:true}]}
 assert.equal(next([row('2026-11-05T14:00')],config,45).toISOString(),'2026-11-07T08:00:00.000Z')
 const partial={...settings,exceptions:[{date:'2026-11-05',start:'09:00',end:'10:00',available:false}]}
 assert.equal(next([],partial,45,'2026-11-05T09:00').toISOString(),'2026-11-05T02:00:00.000Z')
})
test('adjacent windows merge but unavailable gaps never get bridged',()=>{
 const config={windows:[{weekday:4,start:'09:00',end:'09:30'},{weekday:4,start:'09:30',end:'10:00'}]}
 assert.equal(next([],config,60,'2026-11-05T09:00').toISOString(),'2026-11-05T01:00:00.000Z')
 assert.equal(next([],{...config,exceptions:[{date:'2026-11-05',start:'09:30',end:'09:45',available:false}]},60,'2026-11-05T09:00').toISOString(),'2026-11-12T01:00:00.000Z')
})
test('manual out-of-window edits remain valid and anchor subsequent automatic defaults',()=>{
 const rows=[row('2026-11-05T20:00')]
 assert.equal(manualSelections(rows,90)[0].startAt,'2026-11-05T12:00:00.000Z')
 assert.equal(next(rows,settings,90).toISOString(),'2026-11-06T01:00:00.000Z')
 assert.equal(rows[0].start.toISOString(),'2026-11-05T12:00:00.000Z')
 const edited=[row('2026-11-06T09:00'),row('2026-11-05T14:00'),{start:null},{start:new Date('invalid')}]
 assert.equal(next(edited).toISOString(),'2026-11-06T06:00:00.000Z')
 const overlapping=[{start:date('2026-11-06T08:00'),duration:120},row('2026-11-05T14:00')]
 assert.equal(next(overlapping).toISOString(),'2026-11-06T06:00:00.000Z')
})
test('missing settings and schedules that cannot fit the duration have no automatic value',()=>{
 for(const config of [undefined,null,{}, {windows:[],exceptions:[]}]){
  assert.equal(nextManualStart([],date('2026-11-05T09:00'),config,30),null)
  assert.deepEqual(initialManualStarts(date('2026-11-05T09:00'),30,config),[])
 }
 assert.equal(next([],settings,721),null)
 assert.equal(next([],{windows:[{weekday:4,start:'bad',end:'24:00'}]}),null)
})
test('defaults cross month, year and leap-day boundaries in Beijing time',()=>{
 for(const [day,following] of [['2026-11-30','2026-12-01'],['2026-12-31','2027-01-01'],['2028-02-29','2028-03-01']])assert.equal(next([row(`${day}T23:45`)]).toISOString(),`${following}T01:00:00.000Z`)
 assert.equal(next([row('2026-11-05T12:00')]).toISOString(),'2026-11-06T01:00:00.000Z')
})
test('invalid initialization fails without partial defaults',()=>{
 for(const from of [null,undefined,new Date('invalid')])assert.throws(()=>initialManualStarts(from,30,settings),/开始时间/)
 for(const minutes of [0,-1,1.5,NaN,43201])assert.throws(()=>initialManualStarts(new Date(),minutes,settings),/整数分钟/)
})
