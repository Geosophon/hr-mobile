// One-time migration of business state into mobile-owned modules. Never run by dev/build.
// Templates, styles, UI component imports, and desktop form/rendering code are excluded.
import ts from 'typescript'
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname, relative } from 'node:path'
const project=resolve(import.meta.dirname,'..'),source=resolve(project,'../.cache/native-system-source'),target=resolve(project,'src/native/logic/system')
const iconNames=new Set(),manifest=[]
function names(name){if(ts.isIdentifier(name))return [name.text];return name.elements.flatMap(e=>ts.isBindingElement(e)?names(e.name):[])}
async function migrate(path=''){
 for(const entry of await readdir(resolve(source,path),{withFileTypes:true})){
  const name=path?`${path}/${entry.name}`:entry.name
  if(entry.isDirectory()){if(path || ['views','components'].includes(entry.name))await migrate(name);continue}
  if(!path||!name.endsWith('.vue')&&!name.endsWith('.ts'))continue
  if(name.startsWith('service/')||name.startsWith('components/platform/')||name.startsWith('views/platform/'))continue
  const original=await readFile(resolve(source,name),'utf8')
  if(name.endsWith('.ts')){
   let text=original.replaceAll("'@/service", "'@native/services").replace(/(['"])@\//g,'$1@native/logic/')
     .replace(/(['"])(?:\.\.\/)+domain\//g,'$1@native/domain/')
     .replace(/(['"])\.\/offer-document\.css\1/g,"'@native/features/offer-document.css'")
     .replace(/from (['"])element-plus\1/g,"from '@native/ui/feedback'")
   await mkdir(dirname(resolve(target,name)),{recursive:true});await writeFile(resolve(target,name),text);continue
  }
  if(!/<script\b[^>]*setup/.test(original))continue
  let script=original.match(/<script\b[^>]*>([\s\S]*?)<\/script>/)?.[1]
  if(!script)continue
  script=script.replace(/(['"])@\//g,'$1@native/logic/').replaceAll('@native/logic/service','@native/services').replaceAll('@native/logic/system/role/roleOptions','@native/logic/system/role/roleOptions')
    .replace(/(['"])(?:\.\.\/)+domain\//g,'$1@native/domain/')
     .replace(/(['"])\.\/offer-document\.css\1/g,"'@native/features/offer-document.css'")
    .replace(/(['"])(?:\.\.\/)+docs\//g,'$1@hr-docs/')
    .replaceAll("'@native/logic/components/platform/presentation'","'@native/logic/presentation'")
  const sf=ts.createSourceFile(name,script,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS)
  const exports=sf.statements.flatMap(node=>ts.isVariableStatement(node)?node.declarationList.declarations.flatMap(d=>names(d.name)):ts.isFunctionDeclaration(node)&&node.name?[node.name.text]:[])
  if (!exports.length) continue
  const transform=context=>{
   const visit=node=>{
    if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression)){
     const id=node.expression.text
     if(id==='defineAsyncComponent')return ts.factory.createVoidZero()
     if(id==='defineProps')return ts.factory.createIdentifier('__props')
     if(id==='defineEmits')return ts.factory.createIdentifier('__emit')
     if(id==='defineExpose'||id==='defineOptions')return ts.factory.createVoidZero()
     if(id==='withDefaults')return ts.factory.createCallExpression(ts.factory.createIdentifier('mobileDefaults'),undefined,node.arguments.map(a=>ts.visitNode(a,visit)))
     if(id==='defineModel')return ts.factory.createCallExpression(ts.factory.createIdentifier('mobileModel'),undefined,[ts.factory.createIdentifier('__props'),ts.factory.createIdentifier('__emit'),...node.arguments])
    }
    return ts.visitEachChild(node,visit,context)
   };return node=>ts.visitNode(node,visit)
  }
  const transformed=ts.transform(sf,[transform]).transformed[0]
  const code=ts.createPrinter().printFile(transformed)
  const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
  const out=ts.createSourceFile(name,js,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
  const imports=[],body=[]
  for(const node of out.statements){
   if(!ts.isImportDeclaration(node)){body.push(node.getText(out));continue}
   let from=node.moduleSpecifier.text
   if(from.endsWith('.vue'))continue
   if(from==='@skzz/components-base')from='@native/logic/framework'
   if(from==='element-plus')from='@native/ui/feedback'
   if(from==='@element-plus/icons-vue'){
    node.importClause?.namedBindings?.elements?.forEach(e=>iconNames.add(e.propertyName?.text||e.name.text));from='@native/ui/icons'
   }
   if(from==='@skzz/libs-base'&&node.importClause?.namedBindings&&ts.isNamedImports(node.importClause.namedBindings)){
    const native=[],shared=[]
    for(const e of node.importClause.namedBindings.elements){const id=e.propertyName?.text||e.name.text;(id==='useMessage'||id==='useDataService'?native:shared).push(e.getText(out))}
    if(shared.length)imports.push(`import {${shared.join(',')}} from '@skzz/libs-base';`)
    if(native.length)imports.push(`import {${native.join(',')}} from '@native/services/client';`)
   }else imports.push(node.getText(out).replace(node.moduleSpecifier.getText(out),JSON.stringify(from)))
  }
  const filename=name.replace(/\.vue$/,'.state.js'),destination=resolve(target,filename)
  const helpers=`import {mobileDefaults,mobileModel} from '@native/logic/framework';`
  let content=`// Mobile-owned business state. UI is implemented separately with Vant.\n${helpers}\n${imports.join('\n')}\nexport function useBusinessState(__props={},__emit=()=>{}) {\n${body.join('\n')}\nreturn {${exports.join(',')}};\n}\n`
  await mkdir(dirname(destination),{recursive:true});await writeFile(destination,content)
  manifest.push({module:filename,bindings:exports})
 }
}
await migrate()
await mkdir(resolve(project,'src/native/ui'),{recursive:true})
await writeFile(resolve(project,'../.cache/system-unused-icons.js'),[...iconNames].map(name=>`export const ${name}=${JSON.stringify(({Search:'search',Reading:'description',Monitor:'desktop-o',Document:'description',Plus:'plus',Delete:'delete-o',Edit:'edit',Refresh:'replay'})[name]||'apps-o')};`).join('\n'))
await writeFile(resolve(project,'../.cache/mobile-system-state-manifest.json'),JSON.stringify(manifest,null,2))
console.log(`Migrated ${manifest.length} business state modules; no templates, styles, or Vue UI components copied.`)
