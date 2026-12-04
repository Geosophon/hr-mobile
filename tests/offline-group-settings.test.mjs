import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
const source=await readFile(new URL('../src/native/logic/views/recruitment/applications/offlineImageGroups.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {intakeGroupSelection}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
test('untouched groups follow outer job and recommendation changes',()=>{
 const group={}
 assert.deepEqual(intakeGroupSelection(group,'uncertain',true),{jobId:'uncertain',recommendJobs:true,recommendJobIds:[]})
 assert.deepEqual(intakeGroupSelection(group,'uncertain',false),{jobId:'uncertain',recommendJobs:false,recommendJobIds:[]})
 assert.deepEqual(intakeGroupSelection(group,'job-a',true),{jobId:'job-a',recommendJobs:false,recommendJobIds:[]})
 assert.deepEqual(group,{})
})
test('explicit group choices stay independent and known jobs never enable recommendation',()=>{
 assert.deepEqual(intakeGroupSelection({jobId:'job-b'},'uncertain',true),{jobId:'job-b',recommendJobs:false,recommendJobIds:[]})
 assert.deepEqual(intakeGroupSelection({jobId:'uncertain',recommendJobs:false,recommendJobIds:[]},'uncertain',true),{jobId:'uncertain',recommendJobs:false,recommendJobIds:[]})
 assert.deepEqual(intakeGroupSelection({jobId:'uncertain',recommendJobs:true,recommendJobIds:[]},'job-a',false),{jobId:'uncertain',recommendJobs:true,recommendJobIds:[]})
 assert.deepEqual(intakeGroupSelection({jobId:'job-b',recommendJobs:true,recommendJobIds:[]},'uncertain',true),{jobId:'job-b',recommendJobs:false,recommendJobIds:[]})
})

test('candidate jobs inherit until overridden; disabled recommendation submits no candidates',()=>{
 const defaults=['1','2']
 assert.deepEqual(intakeGroupSelection({},'uncertain',true,defaults).recommendJobIds,defaults)
 assert.deepEqual(intakeGroupSelection({recommendJobIds:['3','3']},'uncertain',true,defaults).recommendJobIds,['3'])
 assert.deepEqual(intakeGroupSelection({recommendJobIds:[]},'uncertain',true,defaults).recommendJobIds,[])
 assert.deepEqual(intakeGroupSelection({jobId:'known',recommendJobIds:['3']},'uncertain',true,defaults).recommendJobIds,[])
 assert.deepEqual(defaults,['1','2'])
})
