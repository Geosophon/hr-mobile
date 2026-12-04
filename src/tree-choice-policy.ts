export interface TreeChoice {value:unknown;label:string;disabled?:boolean;children?:TreeChoice[]}
export function flattenTreeChoices(nodes:Record<string,any>[],props:Record<string,any>={},path:unknown[]=[],labels:string[]=[],disabled=false): {value:unknown;path:unknown[];label:string;disabled:boolean}[] {
  return nodes.flatMap(node=>{
    const value=node[props.value||'value'],title=String(node[props.label||'label']??''),nextPath=[...path,value],nextLabels=[...labels,title],blocked=disabled||!!node[props.disabled||'disabled']
    return [{value,path:nextPath,label:nextLabels.join(' / '),disabled:blocked},...flattenTreeChoices(node[props.children||'children']||[],props,nextPath,nextLabels,blocked)]
  })
}
