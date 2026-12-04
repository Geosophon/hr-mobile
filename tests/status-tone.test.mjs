import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
const source=await readFile(new URL('../src/native/ui/status-tone.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {statusTone}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
test('recruitment and intake states consistently separate attention, progress, success, failure and closure',()=>{
 for(const [value,label,tone] of [
  ['awaiting_review','待核对','warning'],['screening_manual','待初筛复核','warning'],['blocked','待配置或处理','warning'],['unknown','结果待核查','warning'],
  ['running','执行中','info'],['interview_scheduled','二面已预约','info'],['succeeded','已完成','success'],['ready','已确认资料','success'],['hired','已录用','success'],
  ['failed','未完成','danger'],['not_hired','未录用','danger'],['offer_declined','Offer 已拒绝','danger'],['cancelled','已取消','neutral'],['closed','已关闭','neutral'],['withdrawn','已撤回','neutral']
 ])assert.equal(statusTone('state',value,label),tone,label)
})
test('business labels refine generic states and review takes priority over partial completion',()=>{
 assert.equal(statusTone('state','closed','二面被拒绝'),'danger')
 assert.equal(statusTone('screenState','needs_review','已完成，待核验'),'warning')
 assert.equal(statusTone('stateLabel','面试官反馈，待HR处理'),'warning')
 assert.equal(statusTone('stateLabel','反馈已处理'),'success')
 assert.equal(statusTone('approvalStatus','approved'),'success')
 assert.equal(statusTone('health','tested'),'success')
 assert.equal(statusTone('processingState','running'),'info')
})
test('names, free text, scores and missing values do not become status badges',()=>{
 for(const field of ['candidateName','title','modelName','errorMessage','reason','score','bindingCode'])assert.equal(statusTone(field,'failed','失败'),undefined)
 for(const value of [null,undefined,'','—',0,80])assert.equal(statusTone('state',value),undefined)
 assert.equal(statusTone('enabled',true),'success')
 assert.equal(statusTone('status',false),'neutral')
 assert.equal(statusTone('state','future_backend_state','状态待确认'),'warning')
})

test('confirmation timeouts are red in task status fields',()=>{
 for(const state of ['candidate_confirmation_timeout','interviewer_confirmation_timeout'])assert.equal(statusTone('phase',state),'danger')
 assert.equal(statusTone('phase','candidate_confirmation_timeout','应聘者确认超时'),'danger')
 assert.equal(statusTone('phase','cancelled','已取消'),'neutral')
})

test('appointment list colors follow dispatch and confirmation business labels',()=>{
 assert.equal(statusTone('meetingState','auto_ready','—'),undefined)
 for(const state of ['unprepared','manual_ready','auto_ready','failed'])assert.equal(statusTone('meetingState',state,'待准备'),'danger')
 for(const label of ['已安排（线上）','已安排（线下）'])assert.equal(statusTone('meetingState','manual_ready',label),'success')
 for(const [state,label] of [['awaiting_interviewer','待面试官确认'],['awaiting_candidate','待应聘者确认'],['proposed','待双方确认']])assert.equal(statusTone('state',state,label),'danger')
 assert.equal(statusTone('state','declined','面试官反馈，待HR处理'),'warning')
 assert.equal(statusTone('state','confirmed','双方已确认'),'success')
 assert.equal(statusTone('state','cancelled','反馈已处理'),'success')
})

test('interview task confirmations are red while other task phases keep their colors',()=>{
 for(const [phase,label] of [['awaiting_interviewer','待提供面试时段'],['awaiting_candidate','待应聘者选定'],['proposed','待双方确认'],['transfer_pending','转交待确认'],['addition_pending','添加待确认']])assert.equal(statusTone('phase',phase,label),'danger',label)
 assert.equal(statusTone('phase','future_confirmation','待其他参与人确认'),'danger')
 assert.equal(statusTone('phase','confirmed','待面试'),'danger')
 assert.equal(statusTone('phase','awaiting_evaluation','待评价'),'warning')
 assert.equal(statusTone('phase','evaluated','已评价'),'neutral')
 assert.equal(statusTone('phase','cancelled','已取消'),'neutral')
})

test('application scheduling uses red for waiting arrangements and default text for initial bookings',()=>{
 for(const label of ['待初面安排','待二面安排','待三面安排','待第12轮面试安排','待人工初面排期','待初面预约'])assert.equal(statusTone('state','waiting_interview',label),'danger')
 assert.equal(statusTone('state','first_scheduled','初面已预约'),undefined)
 assert.equal(statusTone('state','interview_scheduled','初面已预约'),undefined)
 assert.equal(statusTone('state','interview_scheduled','二面已预约'),'info')
 for(const label of ['初筛待复核','待初筛复核'])assert.equal(statusTone('state','screening_manual',label),'warning')
 assert.equal(statusTone('state','screening_manual','初筛中'),'info')
})
