import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
const source=await readFile(new URL('../src/native/logic/views/recruitment/applications/offlineIntakeState.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {intakeActions,intakeDisplayName,intakeState,intakeActive}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
test('unconfirmed intakes allow deletion with legacy server action lists',()=>{
 for(const parseState of [undefined,'needs_review','failed','blocked','needs_manual','cancelled','unknown']){
  const row={state:'awaiting_review',parseState,actions:['detail','review']}
  assert.ok(intakeActions(row).includes('delete'))
  assert.deepEqual(row.actions,['detail','review'])
  assert.ok(intakeActions({...row,actions:undefined}).includes('delete'))
 }
 assert.equal(intakeActions({state:'awaiting_review',actions:['detail','delete']}).filter(action=>action==='delete').length,1)
})
test('active parsing and confirmed or merged intakes retain deletion restrictions',()=>{
 for(const parseState of ['pending','running']){
  assert.equal(intakeActions({state:'awaiting_review',parseState,actions:['detail']}).includes('delete'),false)
  assert.equal(intakeActions({state:'awaiting_review',parseState}).includes('delete'),false)
 }
 for(const row of [{state:'ready'},{state:'claimed'},{state:'closed'},{state:'awaiting_file'},{state:'awaiting_review',applicationRecordId:'123'}]){
  assert.equal(intakeActions({...row,actions:['detail']}).includes('delete'),false)
  assert.equal(intakeActions(row).includes('delete'),false)
 }
 const withdrawn={state:'awaiting_review',applicationRecordId:'123',withdrawnForReview:true,applicationState:'resume_manual',interviewArranged:false}
 assert.ok(intakeActions(withdrawn).includes('delete'))
 assert.equal(intakeActions({...withdrawn,interviewArranged:true}).includes('delete'),false)
})

test('intake titles prefer saved names and use original filenames for legacy unparsed records',()=>{
 assert.equal(intakeDisplayName({intakeName:'北京招聘会 · 张同学',fileName:'原始.pdf',name:'待核对线下简历'}),'北京招聘会 · 张同学')
 assert.equal(intakeDisplayName({fileName:'张同学.pdf',name:'待核对线下简历'}),'张同学.pdf')
 assert.equal(intakeDisplayName({fileName:'张同学.pdf',name:'已核对姓名'}),'张同学.pdf')
})

test('ended recruitment hides withdrawal in list and detail including legacy server actions',()=>{
 for(const state of ['ready','claimed']){
  const row={state,applicationRecordId:'123',applicationState:'screening_manual',interviewArranged:false}
  assert.ok(intakeActions(row).includes('withdraw'))
  assert.ok(intakeActions({...row,actions:['detail','withdraw']}).includes('withdraw'))
  for(const change of [
   ...['withdrawn','closed','hired','not_hired'].map(applicationState=>({applicationState})),
   {applicationArchived:true},{processingLabel:'招聘已结束'},
  ]){
   assert.deepEqual(intakeActions({...row,...change}),['detail'])
   const actions=['detail','withdraw']
   assert.deepEqual(intakeActions({...row,...change,actions}),['detail'])
   assert.deepEqual(actions,['detail','withdraw'])
  }
 }
})

test('recommendation stage stays active and offers only the call detail',()=>{
 for(const row of [
  {state:'awaiting_review',parseState:'running',parsePhase:'recommending'},
  {state:'awaiting_review',parse:{state:'running',phase:'recommending'}},
 ]){
  assert.equal(intakeState(row),'recommending')
  assert.equal(intakeActive(row),true)
  assert.deepEqual(intakeActions(row),['detail'])
 }
})
