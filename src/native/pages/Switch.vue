<script setup lang="ts">
import {reactive} from 'vue';import {useBusinessState} from '../logic/views/switch.state.js'
const vm:any=reactive(useBusinessState())
</script><template><main class="n-auth"><h1>进入 HR 工作台</h1><van-loading v-if="vm.loading" vertical>正在切换工作上下文</van-loading><van-notice-bar v-if="vm.error" :text="vm.error" wrapable/><van-button v-if="vm.error" type="primary" block @click="vm.enter">重新进入</van-button></main></template>
