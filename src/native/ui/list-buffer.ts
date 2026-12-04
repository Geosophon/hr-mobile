/** Replace each loaded page as a unit, so deleted rows cannot survive a page refresh. */
export function createListBuffer(){
 const pages=new Map<number,any[]>()
 return {set(page:number,rows:any[]){if(page<=1)pages.clear();pages.set(Math.max(1,page),rows);const result:any[]=[],indices=new Map<any,number>();for(const [,batch] of [...pages].sort(([a],[b])=>a-b))for(const row of batch){const key=row.id??row.roleId??row.menuId;if(key==null){result.push(row);continue}if(indices.has(key))result[indices.get(key)!]=row;else{indices.set(key,result.length);result.push(row)}}return result}}
}
