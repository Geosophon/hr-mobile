type Exception={date?:string;start?:string;end?:string;available?:boolean;reason?:string}
export function exceptionWindowError(rows:Exception[]):string{
 if(rows.length>100)return '特殊日期最多设置 100 个时间段。'
 const clock=/^(?:[01]\d|2[0-3]):(?:00|15|30|45)$/
 for(const row of rows){
  if(!row.date||!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||!Number.isFinite(Date.parse(row.date+'T00:00:00Z'))||new Date(row.date+'T00:00:00Z').toISOString().slice(0,10)!==row.date)return '请为每个特殊时间段选择有效日期。'
  if(!clock.test(row.start||'')||!clock.test(row.end||'')&&row.end!=='24:00')return '特殊日期的时间须按 15 分钟设置。'
  if(row.end! <= row.start!)return '特殊日期的结束时间须晚于开始时间。'
  if(typeof row.available!=='boolean')return '请选择特殊日期是否允许面试。'
  if(String(row.reason||'').trim().length>200)return '特殊日期说明最多 200 字。'
 }
 const ordered=[...rows].sort((a,b)=>a.date!.localeCompare(b.date!)||a.start!.localeCompare(b.start!))
 if(ordered.some((row,index)=>index>0&&ordered[index-1].date===row.date&&ordered[index-1].end! > row.start!))return '同一天的特殊时间段不能重叠。'
 return ''
}
