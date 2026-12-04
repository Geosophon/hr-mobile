import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import ts from 'typescript'
const root=new URL('../src/native/',import.meta.url)
async function read(path){return readFile(new URL(path,root),'utf8')}
async function walk(url){const result=[];for(const file of await readdir(url,{withFileTypes:true})){const child=new URL(file.name+(file.isDirectory()?'/':''),url);if(file.isDirectory())result.push(...await walk(child));else result.push(child)}return result}
test('mobile runtime never installs desktop UI or synchronizes PC sources',async()=>{
 const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');assert.match(main,/native\/main/)
 const source=await read('main.ts');assert.match(source,/app.use\(Vant\)/);assert.doesNotMatch(source,/ElementPlus|Vxe|installZZForm|installMobileControls|admin\//)
 const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));assert.doesNotMatch(JSON.stringify(pkg.scripts),/sync.admin/)
 for(const url of await walk(root)){const source=await readFile(url,'utf8');assert.doesNotMatch(source,/@admin|src\/admin|@skzz\/(?:components|packages)-|from ['"]element-plus/);if(url.pathname.endsWith('.vue'))assert.doesNotMatch(source,/<(?:el-|zz-|ZZ|vxe-)/)}
})
test('every mobile menu resolves to an owned Vant page, including hidden editors',async()=>{
 const source=await read('route-catalog.ts');const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;const {mobileRoutes}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
 assert.equal(mobileRoutes.length,38);assert.equal(new Set(mobileRoutes.map(row=>row[0])).size,mobileRoutes.length)
 for(const route of mobileRoutes)assert.match(await read('pages/'+route[3]+'.vue'),/<template>/)
 assert.ok(mobileRoutes.some(row=>row[0]==='/system/permission'))
 assert.ok(mobileRoutes.some(row=>row[1]==='resumePool'&&row[3]==='ResumePool'))
 assert.ok(mobileRoutes.some(row=>row[0]==='/recruitment/interview-question-bank'&&row[1]==='interviewQuestionBank'&&row[3]==='InterviewQuestionBank'))
 assert.ok(mobileRoutes.some(row=>row[0]==='/reports/recruitment-summary'&&row[1]==='recruitmentSummary'&&row[3]==='RecruitmentSummary'))
 assert.ok(!mobileRoutes.some(row=>row[1]==='recruitmentAccess'))
})
const rulesSource=await read('ui/validation.ts'),rulesJs=ts.transpileModule(rulesSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {fieldRules}=await import('data:text/javascript;base64,'+Buffer.from(rulesJs).toString('base64'))
test('native card buffer replaces reloaded pages and clears on a fresh search',async()=>{
 const source=await read('ui/list-buffer.ts');const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText;const {createListBuffer}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));const buffer=createListBuffer()
 assert.deepEqual(buffer.set(1,[{id:'a'}]),[{id:'a'}]);assert.deepEqual(buffer.set(2,[{id:'b'}]),[{id:'a'},{id:'b'}]);assert.deepEqual(buffer.set(2,[{id:'c'}]),[{id:'a'},{id:'c'}]);assert.deepEqual(buffer.set(1,[{id:'filtered'}]),[{id:'filtered'}]);assert.deepEqual(buffer.set(1,[]),[])
})
test('native required validation accepts false and zero, rejects empty selectors',async()=>{
 for(const value of [false,0,'0',['a']])assert.equal(await fieldRules([{required:true}],()=>value,'值')[0].validator(),true)
 for(const value of [undefined,null,'',[]])assert.equal(await fieldRules([{required:true}],()=>value,'值')[0].validator(),false)
})
test('native validation preserves numeric, email, pattern and async business rules',async()=>{
 assert.equal(await fieldRules([{type:'number',min:0,max:10}],()=>0,'评分')[0].validator(),true)
 assert.equal(await fieldRules([{type:'number'}],()=> '5','评分')[0].validator(),false)
 assert.equal(await fieldRules([{type:'email'}],()=> 'invalid','邮箱')[0].validator(),false)
 assert.equal(await fieldRules([{pattern:'^a+$'}],()=> 'b','编码')[0].validator(),false)
 const result=await fieldRules([{validator:(_rule,value,callback)=>callback(value==='same'?undefined:new Error('不一致'))}],()=> 'other','确认')[0].validator();assert.equal(result,'不一致')
})
test('expected revisions and idempotency stay in mobile business operations',async()=>{
 for(const path of ['logic/views/recruitment/jobs/index.state.js','logic/views/settings/categories/index.state.js','logic/views/interviewers/index.state.js','logic/views/recruitment/offers/index.state.js'])assert.match(await read(path),/expectedRevision/)
 assert.match(await read('logic/views/recruitment/mail-capture/index.state.js'),/idempotencyKey: existing\?\.requestKey/)
 assert.match(await read('logic/views/recruitment/applications/OfflinePanel.state.js'),/parseRevision: record.parse\?\.revision/)
 assert.match(await read('logic/views/recruitment/OfflineConfirmationPanel.state.js'),/invalidateCandidateConfirmation/)
})
test('special interview dates reject invalid dates, non-quarter times and overlaps',async()=>{
 const source=await read('features/time-validation.ts');const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText;const {exceptionWindowError:error}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));const row={date:'2026-10-23',start:'09:00',end:'12:00',available:false,reason:''}
 assert.equal(error([row]),'');assert.ok(error([{...row,date:''}]));assert.ok(error([{...row,date:'2026-02-30'}]));assert.ok(error([{...row,start:'09:01'}]));assert.ok(error([{...row,end:'08:00'}]));assert.ok(error([row,{...row,start:'11:00'}]));assert.equal(error([row,{...row,start:'12:00',end:'24:00'}]),'');assert.ok(error([{...row,reason:'字'.repeat(201)}]))
})

test('cascader keeps nested levels, typed values and disabled descendants',async()=>{
 const source=await read('ui/cascade-options.ts');const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;const {cascadeOptions,cascadePaths}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
 const original=[{code:0,name:'总部',blocked:true,items:[{code:false,name:'分部',items:[{code:2,name:'团队'}]}]}]
 const tree=cascadeOptions(original,{value:'code',label:'name',children:'items',disabled:'blocked'}),paths=cascadePaths(tree)
 assert.deepEqual(paths.at(-1).map(node=>node.rawValue),[0,false,2]);assert.ok(paths.at(-1).every(node=>node.disabled));assert.equal(tree[0].children[0].text,'分部');assert.equal(original[0].items[0].disabled,undefined)
})
test('cascader rebuilds flat parent links and navigable groups for leaf-only category data',async()=>{
 const source=await read('ui/cascade-options.ts');const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;const {cascadeOptions,cascadePaths}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
 const tree=cascadeOptions([{value:1,label:'研发'},{value:2,parentId:'1',label:'研发 / 前端'},{value:3,parentId:2,label:'前端 / 移动组'}]);assert.deepEqual(cascadePaths(tree).at(-1).map(node=>node.rawValue),[1,2,3]);assert.equal(tree[0].children[0].text,'前端')
 const leaf=cascadeOptions([{value:12,parentId:10,label:'技术 / 后端'},{value:13,parentId:10,label:'技术 / 前端'}]);assert.equal(leaf.length,1);assert.equal(leaf[0].selectable,false);assert.equal(leaf[0].children.length,2);assert.deepEqual(leaf[0].children.map(row=>row.rawValue),[12,13])
 const a={value:'a',label:'A'},b={value:'b',label:'B'};a.children=[b];b.children=[a];assert.equal(cascadePaths(cascadeOptions([a])).length,2)
})

const interviewTimeJs=ts.transpileModule(await read('domain/interviewTime.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const detailSource=(await read('ui/detail-presentation.ts')).replace('../domain/interviewTime','data:text/javascript;base64,'+Buffer.from(interviewTimeJs).toString('base64')),detailJs=ts.transpileModule(detailSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const {detailPresentation,detailValue,statusValue}=await import('data:text/javascript;base64,'+Buffer.from(detailJs).toString('base64'))
const resumeSource=await readFile(new URL('../src/native/domain/resumeData.ts',import.meta.url),'utf8'),resumeJs=ts.transpileModule(resumeSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const labelsJs=ts.transpileModule(await read('ui/labels.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace('@native/domain/resumeData','data:text/javascript;base64,'+Buffer.from(resumeJs).toString('base64'))
const {recordLabels,stateLabels}=await import('data:text/javascript;base64,'+Buffer.from(labelsJs).toString('base64'))
test('shared cards translate category, configuration and workflow states without changing business values',()=>{
 const row={status:'enabled',lastTestState:'succeeded',state:'screening_manual',title:'published',modelName:'running',enabled:false,revision:0},before=JSON.stringify(row)
 assert.equal(statusValue('status',row.status,stateLabels),'启用')
 assert.equal(statusValue('status','disabled',stateLabels),'停用')
 assert.equal(statusValue('status','published',stateLabels),'已发布')
 assert.equal(statusValue('state',row.state,stateLabels),'待初筛复核')
 assert.equal(statusValue('screenState','running',stateLabels),'执行中')
 assert.equal(statusValue('meetingState','manual_ready',stateLabels),'已人工核实')
 assert.equal(statusValue('lastTestState',row.lastTestState,stateLabels),'测试通过')
 assert.equal(statusValue('testState','running',stateLabels),'测试中')
 assert.equal(statusValue('testState','failed',stateLabels),'测试未通过')
 assert.equal(statusValue('lastTestState','untested',stateLabels),'未测试')
 for(const field of ['state','status','health','phase','screenState','approvalStatus'])assert.equal(statusValue(field,'new_backend_state',stateLabels),'状态待确认')
 assert.equal(statusValue('status','招聘中',stateLabels),'招聘中')
 assert.equal(statusValue('status','当前发布',stateLabels),'当前发布')
 for(const field of ['title','modelName','enabled','revision'])assert.equal(statusValue(field,row[field],stateLabels),row[field])
 for(const value of [false,0,'0','',null,undefined])assert.equal(statusValue('status',value,stateLabels),value)
 assert.equal(JSON.stringify(row),before)
})
test('configuration details translate test and connection results with their business meaning',()=>{
 for(const [field,value,label] of [['lastTestState','untested','未测试'],['lastTestState','succeeded','测试通过'],['testState','failed','测试未通过'],['health','tested','连接测试通过'],['calendarState','synced','已同步']])assert.equal(detailValue(field,value,stateLabels),label)
 assert.equal(detailValue('health','future_health',stateLabels),'状态待确认')
})
test('business details hide internal fields recursively without changing action data',()=>{
 const original={id:'internal-a',candidateId:'internal-c',jobVersionId:'internal-j',resumeVersionId:'internal-r',revision:4,archived:false,state:'screening_manual',stateLabel:'screening_manual',candidateName:'合成候选人',screeningScore:{initialScore:0,canAdjust:false,screenExecutionId:'internal-e',history:[{id:'internal-h',eventType:'screen_score_adjusted',reason:'已核对'}]},pageOrder:{pages:[1]},agentCalls:[{id:'internal-call'}],metadata:{traceId:'internal-trace',accessToken:'secret'},unexpectedTechnicalField:'do not display'}
 const before=JSON.stringify(original),view=detailPresentation(original,recordLabels,stateLabels),output=JSON.stringify(view)
 assert.doesNotMatch(output,/internal-|secret|unexpectedTechnicalField|pageOrder|agentCalls|revision|archived/)
 assert.match(output,/待初筛复核/);assert.match(output,/原始得分/);assert.match(output,/人工调整初筛评分/);assert.match(output,/"value":"0"/);assert.match(output,/"value":"否"/);assert.equal(JSON.stringify(original),before)
 assert.equal(view.children.filter(node=>['state','stateLabel'].includes(node.key)).length,1)
})
test('related detail contracts have Chinese business labels and states',()=>{
 for(const record of [
  {state:'screening_manual',screenState:'retry_wait',events:[{eventType:'screen_requested',fromState:'screening_pending',toState:'screening_manual'}]},
  {state:'awaiting_interviewer',mode:'human',staffResponse:{type:'recommend',reason:'可调整安排'},evaluationDetails:JSON.stringify({communication:'表达清晰',professionalSkills:'掌握 Vue',suggestedSalaryPeriod:'monthly',suggestedSalaryAmount:10000})},
  {state:'offer_approval_pending',approval:{status:'pending',approvalRole:'hr_approver',roleChain:['hr_recruiter','hr_manager']},responseSource:'hr'},
  {state:'source_missing',parts:[{assetId:'hidden',fileName:'合成简历.pdf',available:false}],classificationResult:{decision:'resume'}},
 ]){
  const visit=node=>{if(!node)return;for(const child of node.children||[]){if(child.kind!=='array'||child.label)assert.match(child.label,/[\u3400-\u9fff]/);if(child.value)assert.doesNotMatch(child.value,/screening_manual|awaiting_interviewer|hr_approver|source_missing|retry_wait/);visit(child)}}
  visit(detailPresentation(record,recordLabels,stateLabels))
 }
})
test('detail times are local and readable while user content stays intact',()=>{
 const utc='2026-10-21T08:15:53Z',formatted=detailValue('createdAt',utc,stateLabels)
 assert.match(formatted,/^2026-10-21 \d{2}:15:53$/);assert.doesNotMatch(formatted,/T|Z/)
 assert.equal(detailValue('content','Uses Vue and TypeScript',stateLabels),'Uses Vue and TypeScript')
 assert.equal(detailValue('state','new_backend_state',stateLabels),'状态待确认')
 assert.equal(detailValue('evidence','job:9000000000000001',stateLabels),'岗位要求')
 const view=detailPresentation({metadata:{candidateId:'hidden'},events:[{id:'hidden'}]},recordLabels,stateLabels);assert.equal(view,undefined)
})

test('resume timeline translates processing and historical event identifiers',()=>{
 const events={referral_updated:'修改内推信息',resume_parsed:'简历解析完成',resume_processing_incomplete:'简历待人工处理',resume_pages_reordered:'调整简历页序',resume_merge_started:'开始合并简历',resume_merged:'合并简历已核对',offline_imported:'线下简历转入投递',offline_claimed:'本人认领线下简历',offline_reconfirmed:'重新核对线下简历',offline_split:'拆分简历',offline_deleted:'删除线下简历',merged_into:'重复投递已归档合并',human_screen:'人工初筛复核',interview_proposed:'发起面试安排',offer_exit:'返回面试流程'}
 for(const [eventType,label] of Object.entries(events))assert.equal(detailValue('eventType',eventType,stateLabels),label)
 const record={events:Object.keys(events).map(eventType=>({eventType,reason:'Uses Vue and TypeScript'}))},before=JSON.stringify(record)
 const output=JSON.stringify(detailPresentation(record,recordLabels,stateLabels))
 for(const [eventType,label] of Object.entries(events)){assert.ok(!output.includes(eventType));assert.ok(output.includes(label))}
 assert.ok(output.includes('Uses Vue and TypeScript'))
 assert.equal(JSON.stringify(record),before)
 assert.equal(detailValue('eventType','future_event',stateLabels),'其他')
})
