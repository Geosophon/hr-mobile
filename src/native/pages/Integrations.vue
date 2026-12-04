<script setup lang="ts">
import {reactive} from 'vue';import {useBusinessState} from '../logic/views/settings/integrations/index.state.js';import Record from '../ui/Record.vue'
const vm:any=reactive(useBusinessState())
</script><template><section class="n-padded"><van-notice-bar v-if="vm.error" :text="vm.error" wrapable/><van-button class="n-link" icon="replay" :loading="vm.busy" @click="vm.load">刷新连接状态</van-button><van-loading v-if="vm.busy"/><Record v-else :value="vm.state"/></section></template>
