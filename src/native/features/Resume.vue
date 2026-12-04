<script setup lang="ts">
import {computed,reactive} from 'vue';import {resumeParts} from '@native/domain/resumeData';import {useBusinessState} from '../logic/components/resume/ResumeWorkspace.state.js';import Record from '../ui/Record.vue';import ResumeFile from './ResumeFile.vue';import PageOrder from './PageOrder.vue';import ResumeSplit from './ResumeSplit.vue'
const props=defineProps<{record:any;menu?:string;task?:any;offerId?:string}>(),emit=defineEmits(['pages-saved','split-saved']),vm:any=reactive(useBusinessState(props,emit))
const resumeData=computed(()=>{
 const data=props.record?.resumeData||props.record?.data||props.record
 if(!data||typeof data!=='object'||Array.isArray(data))return data
 const sections=Object.keys(resumeParts).filter(key=>Object.prototype.hasOwnProperty.call(data,key))
 return {...Object.fromEntries(sections.map(key=>[key,data[key]])),...data}
})
</script><template><section v-if="record" class="n-section"><h3>简历资料</h3><ResumeFile v-if="vm.files.length" :files="vm.files" :menu="vm.activeMenu" :task="task" :offer-id="offerId"/><PageOrder v-if="vm.order&&!task&&!offerId" :order="vm.order" @saved="emit('pages-saved')"/><ResumeSplit v-if="vm.split&&!task&&!offerId" :split="vm.split" @saved="emit('split-saved')"/><Record :value="resumeData"/></section></template>
