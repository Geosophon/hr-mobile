<script setup lang="ts">
import {computed} from 'vue'
import Cascader from '../ui/Cascader.vue'
const props=withDefaults(defineProps<{modelValue?:any;nodes:any[];label?:string;idKey?:string;nameKey?:string;show?:boolean;trigger?:boolean;emptyLabel?:string}>(),{show:undefined,trigger:true})
const emit=defineEmits(['update:modelValue','select','update:show'])
const fields=computed(()=>({value:props.idKey||'id',label:props.nameKey||'name'}))
</script><template><Cascader :model-value="modelValue" :options="nodes" :fields="fields" :label="label||'分类目录'" :show="show" :trigger="trigger" :empty-label="emptyLabel||'全部'" @update:show="emit('update:show',$event)" @update:model-value="emit('update:modelValue',$event)" @select="emit('select',$event)"/></template>
