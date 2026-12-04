<script setup lang="ts">
import {provide} from 'vue';import {useRoute,useRouter} from 'vue-router';import {Constant,usePlatformStore} from '@skzz/libs-base'
const platform=usePlatformStore();platform.setProjectAppId(import.meta.env.VITE_APP_APPLICATION_ID);platform.setProjectClient(import.meta.env.VITE_APP_CLIENT_ID)
provide(Constant.KeyRouter,useRouter());provide(Constant.KeyRoute,useRoute())
</script><template><RouterView/></template>
