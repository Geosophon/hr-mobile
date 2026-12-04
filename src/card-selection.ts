export function flattenCardRows<T extends Record<string,any>>(rows:T[],children='children',seen=new Set<unknown>()):T[]{
  return rows.flatMap(row=>{if(seen.has(row))return [];seen.add(row);return [row,...flattenCardRows(Array.isArray(row[children])?row[children]:[],children,seen)]})
}
export function selectedCardRows<T>(rows:T[],selected:unknown[],key:(row:T)=>unknown):T[]{return rows.filter(row=>selected.includes(key(row)))}
