// Mobile-owned business state. UI is implemented separately with Vant.
import {computed,ref,watch} from 'vue'
import {nextManualStart} from './schedulingRange'
import {initialTimeChoices,nextTimeChoice,timePeriod,timePeriodLabel,timeChoiceLabel,timeSlotValue,timeSlotOptions,customTimeValue,customTimeStart} from '@native/domain/interviewTimeChoices'
export function useBusinessState(props={}) {
 const choices=ref([]),error=ref(''),durationMinutes=ref(30);let nextKey=0
 function stamp(raw){return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date(raw))}
 const canAdd=computed(()=>!props.single&&(props.allowCustom?choices.value.length<3000:!!nextTimeChoice(props.ranges,durationMinutes.value,choices.value,undefined,true)))
 function add(){
  if(props.single&&choices.value.length)return
  if(props.allowCustom){
    try{
      const start=nextManualStart(choices.value,undefined,props.availability,durationMinutes.value)
      choices.value.push({key:++nextKey,rangeIndex:-1,start,duration:durationMinutes.value})
      error.value=start?'':'暂无符合面试官设置的可用默认时段，请手动填写开始时间'
    }catch(e){error.value=e instanceof Error?e.message:'默认时段生成失败'}
    return
  }
  const next=nextTimeChoice(props.ranges,durationMinutes.value??30,choices.value,undefined,true)
  if(next){choices.value.push({key:++nextKey,...next,duration:durationMinutes.value});error.value=''}
}
 function slotOptions(choice){return timeSlotOptions(props.ranges,durationMinutes.value,choices.value,choice)}
 function changeSlot(choice,value){const option=slotOptions(choice).find(option=>option.value===value);if(!option||option.disabled)return;choice.rangeIndex=option.rangeIndex;choice.start=new Date(option.start);choice.duration=durationMinutes.value;error.value=''}
 function maxDuration(choice){if(props.allowCustom&&choice.rangeIndex===-1)return 43200;return Math.max(1,Math.floor((new Date(props.ranges[choice.rangeIndex]?.endAt).getTime()-(choice.start?.getTime()||0))/60000))}
 function endAt(choice){return choice.start&&choice.duration?stamp(choice.start.getTime()+choice.duration*60000):'—'}
 const durationLimit=computed(()=>props.allowCustom?43200:choices.value.length?Math.min(...choices.value.map(maxDuration)):720)
 watch(durationMinutes,value=>{
  for(const choice of choices.value){
   choice.duration=value
   const range=props.ranges[choice.rangeIndex],start=choice.start?.getTime()
   // Extending an offered interval keeps its start and makes it a self-entered time.
   if(props.allowCustom&&range&&start!=null&&Number.isFinite(start)&&value!=null&&Number.isInteger(value)&&value>0&&value<=43200&&start+value*60000>new Date(range.endAt).getTime())choice.rangeIndex=-1
  }
  error.value=''
 },{flush:'sync'})
 function validate(){
  error.value=''
  if(!choices.value.length){error.value=props.ranges.length?'请至少保留一个面试时间':'暂无可用面试时间，请联系HR重新安排';return null}
  if(props.single&&choices.value.length!==1){error.value='请选择唯一的具体面试时间';return null}
  const seen=new Set(),intervals=[],selections=[]
  for(const choice of choices.value){
   const range=props.ranges[choice.rangeIndex],start=choice.start?.getTime(),duration=choice.duration
   if((!range&&!(props.allowCustom&&choice.rangeIndex===-1))||start==null||!Number.isFinite(start)||duration==null||!Number.isInteger(duration)||duration<1){error.value='请选择开始时间，面试时长须为正整数分钟';return null}
   const custom=props.allowCustom&&choice.rangeIndex===-1
   const begin=range?new Date(range.startAt).getTime():0,end=range?new Date(range.endAt).getTime():0
   if(!custom&&(start<begin||start+duration*60000>end)){error.value='面试开始和结束时间须在所选空闲范围内';return null}
   if(choice.start.getSeconds()||choice.start.getMilliseconds()){error.value='面试开始时间须精确到分钟';return null}
   const period=timePeriod(choice.start),finish=start+duration*60000
   if(!custom&&seen.has(period)){error.value='每个时间段请选择不同日期的上午或下午';return null}
   if(intervals.some(item=>start<item.end&&finish>item.start)){error.value='时间段发生重叠，请调整开始时间或面试时长';return null}
   if(!custom)seen.add(period);intervals.push({start,end:finish});selections.push({startAt:choice.start.toISOString(),durationMinutes:duration})
  }
  return selections
 }
 watch([()=>props.ranges,()=>props.single,()=>props.initialSlot,()=>props.defaultDuration],()=>{error.value='';choices.value=initialTimeChoices(props.ranges,props.defaultDuration,props.single,props.initialSlot).map(choice=>({key:++nextKey,...choice}));durationMinutes.value=props.initialSlot?choices.value[0]?.duration??props.defaultDuration??30:choices.value.length?Math.min(...choices.value.map(choice=>choice.duration??30)):props.defaultDuration??30;for(const choice of choices.value)choice.duration=durationMinutes.value},{immediate:true})
 return {customTimeValue,customTimeStart,slotOptions,timeSlotValue,timeChoiceLabel,changeSlot,choices,error,durationMinutes,durationLimit,canAdd,stamp,timePeriodLabel,add,maxDuration,endAt,validate}
}
