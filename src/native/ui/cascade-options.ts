export type CascadeNode = { value: string; text: string; rawValue: any; record: any; selectable: boolean; disabled: boolean; children?: CascadeNode[] }
export function cascadeOptions(rows: any[], fields: Record<string, any> = {}): CascadeNode[] {
  const valueKey=fields.value||'value',labelKey=fields.label||'label',childrenKey=fields.children||'children'
  const nodes: CascadeNode[]=[], links=new Map<CascadeNode,any>(), ids=new Map<string,CascadeNode>()
  function collect(items:any[],parent?:CascadeNode,ancestors=new Set<any>()) {
    for(const row of items||[]){if(!row||ancestors.has(row))continue
      const rawValue=row[valueKey]??row.value??row.id??row.menuId??row.code
      if(rawValue===undefined||ids.has(String(rawValue)))continue
      const node:CascadeNode={value:'node-'+nodes.length,text:String(row[labelKey]??row.label??row.name??row.menuName??rawValue),rawValue,record:row,selectable:row.selectable!==false,disabled:!!row[fields.disabled||'disabled']}
      nodes.push(node);ids.set(String(rawValue),node);links.set(node,parent??row[fields.parent||'parentId']??row.parentMenuId??row.parentCode)
      collect(row[childrenKey],node,new Set([...ancestors,row]))
    }
  }
  collect(rows)
  const roots:CascadeNode[]=[],synthetic=new Map<string,CascadeNode>()
  for(const node of [...nodes]){
    const link=links.get(node),parent=typeof link==='object'?link:link!=null?ids.get(String(link)):undefined
    if(parent&&parent!==node){(parent.children??=[]).push(node);const prefix=parent.text+' / ';if(node.text.startsWith(prefix))node.text=node.text.slice(prefix.length)}
    else if(node.text.includes(' / ')){
      const parts=node.text.split(' / '),leaf=parts.pop()!;let branch:CascadeNode|undefined,key=''
      for(const text of parts){key+='/'+text;let group=synthetic.get(key);if(!group){group={value:'group-'+synthetic.size,text,rawValue:undefined,record:undefined,selectable:false,disabled:false};synthetic.set(key,group);if(branch)(branch.children??=[]).push(group);else roots.push(group)}branch=group}
      node.text=leaf;(branch!.children??=[]).push(node)
    }else roots.push(node)
  }
  const seen=new Set<CascadeNode>()
  function clean(node:CascadeNode,blocked=false):CascadeNode|undefined {if(seen.has(node))return;seen.add(node);const disabled=blocked||node.disabled;const children=(node.children||[]).flatMap(child=>{const next=clean(child,disabled);return next?[next]:[]});return {...node,disabled,...(children.length?{children}:{children:undefined})}}
  const result=roots.flatMap(node=>{const next=clean(node);return next?[next]:[]})
  for(const node of nodes)if(!seen.has(node)){const next=clean(node);if(next)result.push(next)}
  return result
}
export function cascadePaths(nodes:CascadeNode[],path:CascadeNode[]=[]):CascadeNode[][] {
  return nodes.flatMap(node=>{const next=[...path,node];return [next,...cascadePaths(node.children||[],next)]})
}
