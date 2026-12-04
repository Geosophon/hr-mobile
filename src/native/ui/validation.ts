export function fieldRules(rules:any,value:()=>any,label:string){
 return (Array.isArray(rules)?rules:rules?[rules]:[]).map(rule=>({
  message:rule.message||`请填写${label}`,required:false,validateEmpty:true,_required:!!rule.required,
  validator:async()=>{
   const current=value(),empty=current===undefined||current===null||current===''||Array.isArray(current)&&!current.length
   if(rule.required&&empty)return false
   if(empty)return true
   if(rule.pattern&&!new RegExp(rule.pattern).test(String(current)))return false
   if(rule.type==='number'&&(typeof current!=='number'||!Number.isFinite(current)))return false
   if(rule.type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(current)))return false
   const size=typeof current==='number'?current:String(current).length
   if(rule.min!=null&&size<rule.min||rule.max!=null&&size>rule.max)return false
   if(rule.validator){
    if(rule.validator.length>=3)return await new Promise<boolean|string>(resolve=>{try{rule.validator(rule,current,(error:any)=>resolve(error?error.message||false:true))}catch{resolve(false)}})
    try{const result=await rule.validator(current);return result===undefined?true:result}catch{return false}
   }
   return true
  }
 }))
}
