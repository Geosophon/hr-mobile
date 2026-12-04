import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
const source = await readFile(new URL('../src/mobile-policy.ts', import.meta.url), 'utf8')
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText
const { mobileMenus, menuLeaves, menuGroups, pageState } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
test('authorized tree excludes hidden pages, hidden subtrees and external destinations', () => {
  const tree = mobileMenus([
    { menuId:'jobs',menuName:'职位',routerPath:'/jobs' },
    ...[true,1,'1','true'].map(isHidden => ({ menuId:'hidden',routerPath:'/hidden',isHidden,children:[{routerPath:'/secret'}] })),
    { menuId:'editor',routerPath:'/editor',meta:{hidden:true} },
    { menuId:'empty',routerPath:'/empty',children:[{routerPath:'/edit',isHidden:1}] },
    { menuId:'external',routerPath:'https://example.com' }, { routerPath:'//example.com' },
  ])
  assert.deepEqual(menuLeaves(tree).map(item=>item.id), ['jobs'])
})
test('nested menu paths and backend IDs are preserved', () => {
  const tree = mobileMenus([{ menuId:'recruitment',routerPath:'/recruitment',children:[{menuId:'applicationList',menuName:'投递管理',routerPath:'applications',children:[]}] }])
  assert.equal(menuLeaves(tree)[0].path,'/recruitment/applications')
  assert.equal(menuLeaves(tree)[0].id,'applicationList')
})
test('menu search supports descendant/group titles, trims input, and never exposes hidden pages', () => {
  const tree = mobileMenus([{menuId:'dashboard',routerPath:'/dashboard'}, {menuId:'group',menuName:'招聘管理',routerPath:'/recruitment',children:[{menuId:'a',menuName:'投递管理',routerPath:'/applications'},{menuId:'b',menuName:'Offer管理',routerPath:'/offers'}]}])
  assert.equal(menuGroups(tree,' offer ')[0].children[0].id,'b')
  assert.equal(menuGroups(tree,'招聘')[0].children.length,2)
  assert.equal(menuGroups(tree).length,1)
  assert.equal(menuGroups(tree,'不存在').length,0)
})
test('empty permissions yield no quick actions', () => assert.deepEqual(menuLeaves(mobileMenus([])),[]))
test('pagination bounds handle empty, exact and partial last pages', () => {
  assert.deepEqual(pageState(1,20,0),{pages:1,current:1,previous:false,next:false})
  assert.deepEqual(pageState(1,20,20),{pages:1,current:1,previous:false,next:false})
  assert.deepEqual(pageState(2,20,21),{pages:2,current:2,previous:true,next:false})
  assert.equal(pageState(9,20,21).current,2)
  assert.equal(pageState(-2,20,100).current,1)
})
test('all environments retain qw permissions and use mobile deployment paths', async () => {
  for (const mode of ['development','test','production']) {
    const env = await readFile(new URL(`../.env.${mode}`,import.meta.url),'utf8')
    assert.match(env,/^VITE_APP_CLIENT_ID=qw$/m)
    assert.match(env,/^VITE_APP_APPLICATION_ID=hr$/m)
    assert.match(env,/^VITE_APP_CONTEXT_PATH=\/hr\/hr-mobile(?:-test)?$/m)
  }
})
test('nested full screen dialogs close only the top layer and remove stale instances', async () => {
  const source = await readFile(new URL('../src/dialog-stack.ts',import.meta.url),'utf8')
  const output = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText
  const { activateDialog,removeDialog,isTopDialog } = await import('data:text/javascript;base64,'+Buffer.from(output).toString('base64'))
  const parent={}, child={}
  activateDialog(parent);activateDialog(child)
  assert.equal(isTopDialog(parent),false);assert.equal(isTopDialog(child),true)
  removeDialog(child);assert.equal(isTopDialog(parent),true)
  activateDialog(parent);removeDialog(parent);assert.equal(isTopDialog(parent),false)
  removeDialog(child)
})
const controlsSource = await readFile(new URL('../src/control-policy.ts',import.meta.url),'utf8')
const controlsJs = ts.transpileModule(controlsSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {authorizedButton,selectionEqual} = await import('data:text/javascript;base64,'+Buffer.from(controlsJs).toString('base64'))
test('Vant business buttons require an existing authorized definition', () => {
  assert.equal(authorizedButton([], {buttonId:'detail'}),undefined)
  assert.equal(authorizedButton([{buttonId:'detail'}], {buttonId:'delete'}),undefined)
  assert.equal(authorizedButton([{buttonId:'detail'}],undefined,7),undefined)
})
test('hidden permissions cannot be made visible by presentation overrides', () => {
  for (const hidden of [true,1,'1','true']) assert.equal(authorizedButton([{buttonId:'audit',isHiddenButton:hidden}],{buttonId:'audit',isHiddenButton:false}),undefined)
})
test('authorized metadata and explicit display values survive native rendering', () => {
  const button = authorizedButton([{buttonId:'detail',label:'详情',openType:1,openMenuId:'target',isInfo:true}],{buttonId:'detail',label:'查看详情',plain:false})
  assert.equal(button.label,'查看详情');assert.equal(button.openMenuId,'target');assert.equal(button.openType,1);assert.equal(button.isInfo,true);assert.equal(button.plain,false)
  assert.equal(authorizedButton([{buttonId:'detail'}],undefined,0).buttonId,'detail')
})
test('select values preserve primitive types and use valueKey for object models', () => {
  assert.equal(selectionEqual('1',1),false)
  assert.equal(selectionEqual(false,false),true)
  assert.equal(selectionEqual({id:'a'},{id:'a'},'id'),true)
  assert.equal(selectionEqual({id:'a'},{id:'b'},'id'),false)
  assert.equal(selectionEqual({id:'a'},{id:'b'}),false)
})

const listSource = await readFile(new URL('../src/list-policy.ts',import.meta.url),'utf8')
const listJs = ts.transpileModule(listSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {mergePageRows,compactFilterCount} = await import('data:text/javascript;base64,'+Buffer.from(listJs).toString('base64'))
test('continuous list replaces fresh searches, keeps previous pages and updates repeated IDs',()=>{
  const previous=[{id:1,name:'old'},{id:2,name:'second'}]
  assert.deepEqual(mergePageRows(previous,[{id:2,name:'updated'},{id:3,name:'third'}],true),[{id:1,name:'old'},{id:2,name:'updated'},{id:3,name:'third'}])
  assert.deepEqual(mergePageRows(previous,[{id:9,name:'filtered'}],false),[{id:9,name:'filtered'}])
  assert.deepEqual(mergePageRows(previous,[],false),[])
  assert.deepEqual(mergePageRows(previous,[],true),previous)
  assert.equal(previous[1].name,'second')
})
test('two-row preview respects wide fields and does not split a control',()=>{
  assert.equal(compactFilterCount([2,1,1,1,1]),3)
  assert.equal(compactFilterCount([1,1,1,1,1]),4)
  assert.equal(compactFilterCount([1,2,1]),2)
  assert.equal(compactFilterCount([2,2]),2)
  assert.equal(compactFilterCount([]),0)
})
const recordSource=await readFile(new URL('../src/record-policy.ts',import.meta.url),'utf8')
const recordJs=ts.transpileModule(recordSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {applicationFields,applicationPreview,hasRecordValue}=await import('data:text/javascript;base64,'+Buffer.from(recordJs).toString('base64'))
test('real application columns keep candidate identity as the primary field',async()=>{
  const config=JSON.parse(await readFile(new URL('../../hr-server/src/main/resources/dataset-settings/hr/recruitment.applications.json',import.meta.url),'utf8'))
  const selected=applicationFields(config.columns)
  assert.equal(config.columns[0].field,'candidateName')
  assert.equal(selected.name.field,'candidateName');assert.equal(selected.job.field,'title');assert.equal(selected.stage.field,'state')
  assert.deepEqual(applicationPreview(config.columns,{screenScore:0,foundTime:'2026-10-21',bindingCode:''}).map(column=>column.field),['screenScore','foundTime'])
  assert.equal(hasRecordValue(0),true);assert.equal(hasRecordValue(''),false)
  const fieldTypes=config['condition-form'].flatMap(row=>row.formItems).map(field=>field.type)
  assert.ok(fieldTypes.includes('ZZNumber'))
  const mobileForm=await readFile(new URL('../src/native/ui/Field.vue',import.meta.url),'utf8')
  assert.match(mobileForm,/Number\/\.test/)
})
test('offline intake keeps the original selection and business actions while replacing the table',async()=>{
  const original=await readFile(new URL('../../hr-qw/src/views/recruitment/applications/OfflineHistoryList.vue',import.meta.url),'utf8')
  const mobile=await readFile(new URL('../src/native/features/OfflineHistory.vue',import.meta.url),'utf8')
  assert.match(mobile,/<article/);assert.doesNotMatch(mobile,/<el-table\b/)
  for(const action of ['offlineDetail','offlineParse','offlinePrepare','offlineDelete']) assert.ok(mobile.includes(action))
  const business=await readFile(new URL('../src/native/logic/views/recruitment/applications/OfflineHistoryList.state.js',import.meta.url),'utf8')
  const predicate=business.match(/function canMerge\(row\) \{[\s\S]*?\n\}/)[0]
  const stateSource=await readFile(new URL('../src/native/logic/views/recruitment/applications/offlineIntakeState.ts',import.meta.url),'utf8')
  const stateJs=ts.transpileModule(stateSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
  const {intakeActive}=await import('data:text/javascript;base64,'+Buffer.from(stateJs).toString('base64'))
  const acting={value:''}
  const predicateJs=ts.transpileModule(predicate,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
  const canMerge=new Function('acting','intakeActive',predicateJs+';return canMerge')(acting,intakeActive)
  assert.equal(canMerge({state:'ready',fileName:'a.jpg'}),true)
  assert.equal(canMerge({state:'claimed',fileName:'b.PNG'}),true)
  assert.equal(canMerge({state:'ready',fileName:'c.pdf'}),false)
  assert.equal(canMerge({state:'awaiting_review',parseState:'running',fileName:'d.jpg'}),false)
  acting.value='busy';assert.equal(canMerge({state:'ready',fileName:'a.jpg'}),false)
})
