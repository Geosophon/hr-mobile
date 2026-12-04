interface Field { field?: string; title?: string }
export function applicationFields<T extends Field>(fields:T[]) {
  return {
    name:fields.find(column=>column.field==='candidateName') || fields.find(column=>column.field==='name') || fields[0],
    job:fields.find(column=>column.field==='title') || fields.find(column=>column.field==='job'),
    stage:fields.find(column=>column.field==='state'),
  }
}
export function hasRecordValue(value:unknown) { return value !== undefined && value !== null && value !== '' && value !== '—' }
export function applicationPreview<T extends Field>(fields:T[],row:Record<string,unknown>) {
  const preferred=['screenScore','foundTime','education']
  return preferred.flatMap(field=>{
    const column=fields.find(column=>column.field===field)
    return column && hasRecordValue(row[field]) ? [column] : []
  })
}
