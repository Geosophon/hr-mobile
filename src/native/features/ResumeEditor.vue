<script setup lang="ts">
import {ref} from 'vue';import {resumeParts,fieldSeeds} from '@native/domain/resumeData';import ResumeValue from './ResumeValue.vue'
defineProps<{modelValue:any;disabled?:boolean}>();const emit=defineEmits(['update:modelValue']),active=ref(['baseInfo','jobIntent'])
</script><template><van-collapse v-model="active"><van-collapse-item v-for="(label,key) in resumeParts" :key="key" :name="key" :title="label"><ResumeValue :model-value="modelValue[key]??(['baseInfo','jobIntent','supplementary','otherInfo'].includes(key)?{}:[])" :seed="fieldSeeds[key]" :item-seed="fieldSeeds[key]" :path="key" :disabled="disabled" @update:model-value="emit('update:modelValue',{...modelValue,[key]:$event})"/></van-collapse-item></van-collapse></template>
