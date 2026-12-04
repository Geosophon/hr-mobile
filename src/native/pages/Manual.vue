<script setup lang="ts">
import {reactive,ref} from 'vue';import {showImagePreview} from 'vant';import {useBusinessState} from '../logic/views/manual/index.state.js';import Dialog from '../ui/Dialog.vue'
const vm:any=reactive(useBusinessState()),toc=ref(false)
function preview(event:Event){const target=event.target;if(!(target instanceof HTMLImageElement))return;event.preventDefault();showImagePreview({images:[target.currentSrc||target.src],showIndex:false,closeable:true})}
function jump(id:string){toc.value=false;vm.openChapter(id)}
</script><template><section class="n-manual"><header><van-search v-model="vm.keyword" placeholder="搜索使用手册"/><van-button class="n-icon-button" aria-label="打开手册目录" @click="toc=true"><van-icon name="bars"/></van-button></header><div :ref="el=>vm.reader=el" class="n-manual-reader" @click="preview" @keydown.enter="preview" @keydown.space="preview"><van-empty v-if="!vm.displayed.length" description="没有匹配内容"/><article v-for="section in vm.displayed" :id="section.id" :key="section.id" tabindex="-1" :aria-label="section.title"><h2 v-if="section.level<=2">{{section.title}}</h2><h3 v-else>{{section.title}}</h3><div v-html="section.html"/></article></div><Dialog v-model="toc" title="手册目录"><van-cell v-for="chapter in vm.chapters" :key="chapter.id" :title="chapter.title" is-link @click="jump(chapter.id)"/></Dialog></section></template>

<style scoped>
.n-manual-reader :deep(img){display:block;width:auto;max-width:100%;max-height:560px;margin:18px auto 10px;border:1px solid #e5e9ef;border-radius:12px;cursor:zoom-in;object-fit:contain;background:#f6f7fa}
.n-manual-reader :deep(img:focus-visible){outline:2px solid #2563eb;outline-offset:4px}
</style>
