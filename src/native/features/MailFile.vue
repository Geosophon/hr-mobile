<script setup lang="ts">
import {useBusinessState} from '../logic/views/recruitment/mail-capture/MailFilePreview.state.js';import FilePreview from './FilePreview.vue'
const props=defineProps<{messageId:string;files:any[]}>(),vm:any=useBusinessState(props)
</script><template><FilePreview :files="files" :load-file="vm.loadFile"/></template>
