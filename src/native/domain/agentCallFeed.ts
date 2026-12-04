export type CallRow=Record<string,any>
export function mergeCall(current:CallRow|undefined,change:CallRow,reset=false):CallRow {
 const frames=new Map<number,CallRow>()
 if(!reset)for(const frame of current?.streamEvents||[])frames.set(Number(frame.sequence),frame)
 for(const frame of change.streamEvents||[])frames.set(Number(frame.sequence),frame)
 return {...(reset?{}:current),...change,streamEvents:[...frames.values()].sort((a,b)=>Number(a.sequence)-Number(b.sequence))}
}
/** Grouped frames are replaced by mergeCall; render their current text once, in sequence order. */
export function callStreamText(call:CallRow,channel:'content'|'reasoning'):string {
 const text=(call.streamEvents||[]).filter((frame:CallRow)=>frame.type===channel&&typeof frame.text==='string').map((frame:CallRow)=>frame.text).join('')
 return text||(channel==='content'&&typeof call.outputText==='string'?call.outputText:'')
}
