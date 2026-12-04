<script setup lang="ts">
import {computed,reactive} from 'vue'
import {useBusinessState} from '../logic/views/recruitment/jobs/WorkLocationPicker.state.js'
import Cascader from '../ui/Cascader.vue'
const props=defineProps<{modelValue?:string;location?:string;regions:any[];readonly?:boolean}>(),emit=defineEmits(['update:modelValue','update:location'])
const vm:any=reactive(useBusinessState(props,emit))

</script><template><van-field label="工作地点"><template #input><Cascader label="选择工作地点" :model-value="vm.selectedPaths" :options="vm.options" multiple emit-path allow-parent :disabled="readonly" @update:model-value="vm.changed"/></template></van-field></template>
