// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, nextTick, ref } from "vue";
import DOMPurify from "dompurify";
import source from "@hr-docs/manual-mobile.md?raw";
import { readManual, renderSection, searchManual } from "./manual";
export function useBusinessState(__props={},__emit=()=>{}) {
const images = Object.fromEntries(Object.entries(import.meta.glob('@hr-docs/images/manual-mobile/*.jpg', {
    eager: true, query: '?url', import: 'default',
})).map(([path, url]) => [`images/manual-mobile/${path.split('/').pop()}`, String(url)]));
const sections = readManual(source);
const keyword = ref(''), activeId = ref(sections[0]?.id || '');
const reader = ref();
const matches = computed(() => searchManual(sections, keyword.value));
const query = computed(() => keyword.value.trim());
const chapters = computed(() => sections.filter(section => section.level <= 2)
    .map(chapter => ({ ...chapter, children: matches.value.filter(section => section.chapterId === chapter.id && section.id !== chapter.id) }))
    .filter(chapter => matches.value.some(section => section.id === chapter.id) || chapter.children.length));
const htmlById = Object.fromEntries(sections.map(section => [section.id, DOMPurify.sanitize(renderSection(section.source, images))]));
function highlighted(html) {
    if (!query.value)
        return html;
    const container = document.createElement('div');
    container.innerHTML = html;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode())
        nodes.push(walker.currentNode);
    for (const node of nodes) {
        const text = node.textContent || '', lower = text.toLocaleLowerCase(), needle = query.value.toLocaleLowerCase();
        let index = lower.indexOf(needle), offset = 0;
        if (index < 0)
            continue;
        const fragment = document.createDocumentFragment();
        while (index >= 0) {
            fragment.append(text.slice(offset, index));
            const mark = document.createElement('mark');
            mark.textContent = text.slice(index, index + needle.length);
            fragment.append(mark);
            offset = index + needle.length;
            index = lower.indexOf(needle, offset);
        }
        fragment.append(text.slice(offset));
        node.replaceWith(fragment);
    }
    return container.innerHTML;
}
const displayed = computed(() => matches.value.map(section => ({ ...section, html: highlighted(htmlById[section.id]) })));
async function jump(id) {
    activeId.value = id;
    await nextTick();
    const target = reader.value?.querySelector(`#${id}`);
    target?.scrollIntoView({ behavior: 'auto', block: 'start' });
    target?.focus({ preventScroll: true });
}
function openChapter(id) {
    jump(matches.value.find(section => section.id === id || section.chapterId === id)?.id || id);
}
function openUpdate(id) {
    keyword.value = '';
    jump(id);
}
return {images,sections,keyword,activeId,reader,matches,query,chapters,htmlById,highlighted,displayed,jump,openChapter,openUpdate};
}
