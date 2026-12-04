<script setup lang="ts">
import {useBusinessState} from '../logic/components/resume/ResumeFilePreview.state.js';import FilePreview from './FilePreview.vue'
const props=defineProps<{files:any[];menu?:string;task?:any;offerId?:string}>(),vm:any=useBusinessState(props)
</script><template><FilePreview :files="files" :load-file="vm.loadFile"/></template>
