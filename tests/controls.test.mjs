import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
async function policy(name){const source=await readFile(new URL(`../src/${name}.ts`,import.meta.url),'utf8');const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText;return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))}
const {dateInputValue,dateModelValue,dateInputType}=await policy('date-policy')
test('date editing retains configured string formats and unformatted Date values',()=>{
 const value=dateModelValue('2026-10-23T14:15','YYYY-MM-DD HH:mm:ss');assert.equal(value,'2026-10-23 14:15:00')
 const date=dateModelValue('2026-10-23T14:15');assert.ok(date instanceof Date);assert.equal(dateInputValue(date,'datetime'),'2026-10-23T14:15')
 assert.equal(dateInputType('datetimerange'),'datetime-local');assert.equal(dateModelValue('','YYYY-MM-DD'),null)
})
test('date, month, year and timestamp contracts do not shift the selected local day',()=>{
 assert.equal(dateModelValue('2026-10','YYYY-MM'),'2026-10');assert.equal(dateModelValue('2026','YYYY'),'2026');assert.equal(dateInputValue(dateModelValue('2026-10-23','x')),'2026-10-23');assert.equal(dateModelValue('invalid'),null)
})
test('date ranges preserve the local time and include the configured UTC offset',()=>{
 for(const format of ['YYYY-MM-DDTHH:mm:ssZ','YYYY-MM-DDTHH:mm:ssZZ']){
  const selected='2026-10-21T00:00',value=dateModelValue(selected,format)
  assert.match(value,/[+-]\d{2}:?\d{2}$/)
  assert.equal(new Date(value).getTime(),new Date(selected).getTime())
  assert.equal(dateInputValue(value,'datetimerange'),selected)
 }
})
const {flattenTreeChoices}=await policy('tree-choice-policy')
test('tree choices retain numeric and boolean values, full paths and disabled ancestors',()=>{
 const choices=flattenTreeChoices([{value:1,label:'父',disabled:true,children:[{value:false,label:'子'}]}]);assert.deepEqual(choices[1],{value:false,path:[1,false],label:'父 / 子',disabled:true})
})
test('custom tree field names retain all three location levels',()=>{
 const nodes=flattenTreeChoices([{code:'p',name:'省',items:[{code:'c',name:'市',items:[{code:'a',name:'区'}]}]}],{value:'code',label:'name',children:'items'});assert.deepEqual(nodes[2].path,['p','c','a'])
})
const {flattenCardRows,selectedCardRows}=await policy('card-selection')
test('card selection uses row identity keys after refresh rather than visible positions',()=>{
 const old=[{id:'a',name:'旧A'},{id:'b',name:'B'}],fresh=[{id:'b',name:'新版B'},{id:'a',name:'A'}];assert.deepEqual(selectedCardRows(fresh,['b'],row=>row.id),[fresh[0]]);assert.deepEqual(selectedCardRows(old,[],row=>row.id),[])
})
test('hierarchical cards keep child records and stop on cyclic references',()=>{
 const child={id:'b'},parent={id:'a',children:[child]};child.children=[parent];assert.deepEqual(flattenCardRows([parent]).map(row=>row.id),['a','b'])
})
const {permissionEntries,permissionUpdatePayload,applyPermissionUpdate}=await policy('permission-policy')
test('permission payload retains the exact role, client and target button without mutating unsaved rows',()=>{
 const row={menuId:'jobs',btns:[{id:1,buttonId:'search',checked:true},{id:2,buttonId:'edit',checked:false}]}
 const context={applicationId:'app',tenantId:'tenant',client:'qw',roleId:'hr'}
 const payload=permissionUpdatePayload(context,row,true,row.btns[1])['permission.modify']
 assert.deepEqual({...payload,btns:undefined},{...context,menuId:'jobs',id:2,buttonId:'edit',checked:true,btns:undefined})
 assert.equal(payload.btns[1].checked,true);assert.equal(row.btns[1].checked,false)
 assert.throws(()=>permissionUpdatePayload({...context,roleId:''},row,true))
 applyPermissionUpdate(row,true,row.btns[1]);assert.equal(row.checkedAll,true)
 applyPermissionUpdate(row,false);assert.ok(row.btns.every(button=>button.checked===false));assert.equal(row.checkedAll,false)
})
test('permission search preserves ancestor paths and matches menu IDs and button labels',()=>{
 const rows=[{menuId:'root',menuName:'招聘',children:[{menuId:'jobs',menuName:'职位',btns:[{buttonId:'publish',label:'发布'}]}]}]
 assert.equal(permissionEntries(rows).length,2)
 assert.deepEqual(permissionEntries(rows,'发布')[0].path,['招聘'])
 assert.equal(permissionEntries(rows,'JOBS')[0].row.menuId,'jobs')
 assert.equal(permissionEntries(rows,'不存在').length,0)
 assert.equal(permissionEntries(rows,'招聘').length,2)
})
