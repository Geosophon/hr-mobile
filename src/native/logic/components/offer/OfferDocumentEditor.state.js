// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { ref, watch, onBeforeUnmount } from "vue";
import { useEditor } from "@tiptap/vue-3";
import { DOMParser as ProseMirrorDOMParser, Slice } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle, Color, FontFamily, FontSize } from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import { Markdown } from "@tiptap/markdown";
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { OfferVariable, VariableNormaliser, PageBreak, Indent, plainDocument, normaliseVariables, cleanPaste, lossyStyles } from "./documentEditor";
import "@native/features/offer-document.css";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const mode = ref('rich'), markdown = ref(''), markdownOriginal = ref(''), sourceChanged = ref(false), font = ref('Noto Sans CJK SC'), fontSize = ref('12pt'), variable = ref(''), color = ref('#1e293b'), imageInput = ref(), fileInput = ref();
let external = false;
function notify() {
    const e = editor.value;
    if (!e || external)
        return;
    const doc = e.getJSON();
    emit('update:modelValue', doc);
    emit('change', e.getText({ blockSeparator: '\n' }));
    emit('html', e.getHTML());
}
const editor = useEditor({ extensions: [StarterKit.configure({ link: { openOnClick: false } }), TextStyle, Color, FontFamily, FontSize, TextAlign.configure({ types: ['heading', 'paragraph'] }), TableKit.configure({ table: { resizable: true } }), Image.configure({ allowBase64: true, resize: { enabled: true, minWidth: 48, minHeight: 24, alwaysPreserveAspectRatio: true } }), Highlight.configure({ multicolor: true }), Markdown, OfferVariable, VariableNormaliser, PageBreak, Indent], content: normaliseVariables(props.modelValue || plainDocument(props.text || '')), editable: !props.disabled, onUpdate: notify, editorProps: { attributes: { class: 'offer-document editor-paper', 'aria-label': 'Offer文书编辑区', role: 'textbox', 'aria-multiline': 'true' }, transformPastedHTML: cleanPaste, handlePaste: (_view, event) => {
            const files = Array.from(event.clipboardData?.files || []);
            if (files.length) {
                event.preventDefault();
                files.forEach(file => addImage(file));
                return true;
            }
            const html = event.clipboardData?.getData('text/html') || '';
            if (html && /<img\b/i.test(html) && !/<img[^>]+src=["']data:image\/(png|jpeg)/i.test(html))
                ElMessage.info('Word中的图片未能随剪贴板读取，请单独插入图片。');
            if (html && _view.state.selection.empty && _view.state.selection.$from.parent.content.size === 0 && /<(?:p|h[1-6]|table|ul|ol)\b/i.test(html)) {
                const container = document.createElement('div');
                container.innerHTML = cleanPaste(html);
                const parsed = ProseMirrorDOMParser.fromSchema(_view.state.schema).parse(container);
                if (parsed.content.size) {
                    event.preventDefault();
                    _view.dispatch(_view.state.tr.replaceSelection(new Slice(parsed.content, 0, 0)).scrollIntoView());
                    return true;
                }
            }
            return false;
        } } });
watch(() => props.modelValue, value => {
    const e = editor.value;
    if (e && value && JSON.stringify(value) !== JSON.stringify(e.getJSON())) {
        external = true;
        e.commands.setContent(normaliseVariables(value), { emitUpdate: false });
        external = false;
    }
});
watch(() => props.disabled, v => editor.value?.setEditable(!v));
watch(() => props.text, value => {
    if (!props.modelValue && editor.value) {
        external = true;
        editor.value.commands.setContent(plainDocument(value || ''), { emitUpdate: false });
        external = false;
    }
});
function command(name) {
    const c = editor.value?.chain().focus();
    if (!c)
        return;
    switch (name) {
        case 'bold':
            c.toggleBold().run();
            break;
        case 'italic':
            c.toggleItalic().run();
            break;
        case 'underline':
            c.toggleUnderline().run();
            break;
        case 'bullet':
            c.toggleBulletList().run();
            break;
        case 'ordered':
            c.toggleOrderedList().run();
            break;
        case 'quote':
            c.toggleBlockquote().run();
            break;
        case 'undo':
            c.undo().run();
            break;
        case 'redo':
            c.redo().run();
            break;
        case 'clear':
            c.unsetAllMarks().clearNodes().run();
            break;
        case 'break':
            c.insertContent({ type: 'pageBreak' }).run();
            break;
    }
}
function indent(delta) {
    const e = editor.value;
    if (!e)
        return;
    for (const type of ['paragraph', 'heading'])
        if (e.isActive(type)) {
            e.chain().focus().updateAttributes(type, { indent: Math.max(0, Math.min(6, (Number(e.getAttributes(type).indent) || 0) + delta)) }).run();
            break;
        }
}
async function link() {
    let href = '';
    try {
        href = (await ElMessageBox.prompt('请输入HTTP、HTTPS或邮箱链接', '插入链接', { inputValue: editor.value?.getAttributes('link').href || '', inputValidator: v => !v || /^(https?:\/\/|mailto:)[^\s<>]+$/i.test(v) || '链接格式无效' })).value;
    }
    catch {
        return;
    }
    if (href)
        editor.value?.chain().focus().extendMarkRange('link').setLink({ href }).run();
    else
        editor.value?.chain().focus().unsetLink().run();
}
async function addImage(file) {
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 1024 * 1024) {
        ElMessage.error('请选择1MB以内的PNG或JPG图片');
        return;
    }
    const reader = new FileReader();
    reader.onload = () => editor.value?.chain().focus().setImage({ src: String(reader.result), alt: file.name, width: 320 }).run();
    reader.onerror = () => ElMessage.error('图片读取失败');
    reader.readAsDataURL(file);
}
function imageChange(e) {
    const input = e.target;
    const f = input.files?.[0];
    if (f)
        addImage(f);
    input.value = '';
}
function insertVariable() {
    if (variable.value) {
        editor.value?.chain().focus().insertContent({ type: 'offerVariable', attrs: { key: variable.value } }).run();
        variable.value = '';
    }
}
async function applyMarkdown() {
    const e = editor.value;
    if (!e || !sourceChanged.value) {
        mode.value = 'rich';
        return;
    }
    const losses = lossyStyles(e.getJSON());
    if (losses.length)
        try {
            await ElMessageBox.confirm(`应用Markdown将重建正文，以下格式不能完整保留：${losses.join('、')}。原稿保留在当前编辑器中，取消可继续编辑。`, '确认格式转换', { confirmButtonText: '应用Markdown', cancelButtonText: '保留富文本' });
        }
        catch {
            return;
        }
    try {
        const doc = e.markdown?.parse(markdown.value);
        if (!doc)
            throw new Error('Markdown解析失败');
        e.commands.setContent(normaliseVariables(doc));
        sourceChanged.value = false;
        mode.value = 'rich';
        notify();
    }
    catch (err) {
        ElMessage.error(err instanceof Error ? err.message : 'Markdown解析失败');
    }
}
function showMarkdown() {
    if (mode.value === 'markdown')
        return;
    const e = editor.value;
    if (!e)
        return;
    markdown.value = e.getMarkdown();
    markdownOriginal.value = markdown.value;
    sourceChanged.value = false;
    mode.value = 'markdown';
}
async function leaveMarkdown() {
    if (sourceChanged.value) {
        try {
            await ElMessageBox.confirm('放弃尚未应用的Markdown修改？', '返回富文本', { confirmButtonText: '放弃修改', cancelButtonText: '继续编辑' });
        }
        catch {
            return;
        }
    }
    mode.value = 'rich';
    sourceChanged.value = false;
}
async function importMarkdown(event) {
    const input = event.target, file = input.files?.[0];
    input.value = '';
    if (!file)
        return;
    if (file.size > 200000) {
        ElMessage.error('Markdown文件不能超过200KB');
        return;
    }
    try {
        markdown.value = await file.text();
        markdownOriginal.value = '';
        sourceChanged.value = true;
        mode.value = 'markdown';
    }
    catch {
        ElMessage.error('文件读取失败');
    }
}
function exportMarkdown() { const value = mode.value === 'markdown' ? markdown.value : editor.value?.getMarkdown() || ''; const url = URL.createObjectURL(new Blob([value], { type: 'text/markdown;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = 'Offer模板.md'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
function flush() {
    if (mode.value === 'markdown' && sourceChanged.value) {
        ElMessage.warning('请先应用或放弃Markdown修改');
        return false;
    }
    notify();
    return true;
}
void 0;
onBeforeUnmount(() => editor.value?.destroy());
return {props,emit,mode,markdown,markdownOriginal,sourceChanged,font,fontSize,variable,color,imageInput,fileInput,external,notify,editor,command,indent,link,addImage,imageChange,insertVariable,applyMarkdown,showMarkdown,leaveMarkdown,importMarkdown,exportMarkdown,flush};
}
