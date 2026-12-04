// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onActivated, onMounted, reactive, ref, watch } from "vue";
import {Constant,usePlatformStore} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const dataService = useDataService();
const message = useMessage();
const platformStore = usePlatformStore();
const tenantId = computed(() => platformStore.getTenant?.tenantId);
const applicationId = computed(() => platformStore.getApplication?.applicationId);
const listDatasetId = computed(() => `${props.kind}.list`);
const saveDatasetId = computed(() => `${props.kind}.save`);
const removeDatasetId = computed(() => `${props.kind}.remove`);
const loading = ref(false);
const saving = ref(false);
const rows = ref([]);
const page = reactive({ page: 1, pageSize: 10 });
const pagination = reactive({ total: 0, count: 0, page: 1, pageSize: 10 });
const condition = reactive({
    code: '',
    name: '',
    status: undefined,
});
const dialogVisible = ref(false);
const editing = ref(false);
const editFormRef = ref();
const editForm = reactive({
    id: '',
    code: '',
    name: '',
    remark: '',
    status: 1,
    sortNo: 0,
});
const rules = computed(() => ({
    code: [{ required: true, message: `请输入${props.codeLabel}`, trigger: 'blur' }],
    name: [{ required: true, message: `请输入${props.nameLabel}`, trigger: 'blur' }],
}));
function unwrap(result) {
    const container = (result ?? {});
    let raw = container[listDatasetId.value] ?? container;
    if (raw?.data && !Array.isArray(raw.data) && raw.data[listDatasetId.value]) {
        raw = raw.data[listDatasetId.value];
    }
    if (Array.isArray(raw)) {
        return { rows: raw, pagination: { total: raw.length, count: raw.length, page: 1, pageSize: raw.length || 10 } };
    }
    const data = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.datas) ? raw.datas : [];
    return {
        rows: data,
        pagination: raw?.pagination ?? raw?.pageInfo ?? { total: data.length, count: data.length, page: 1, pageSize: data.length || 10 },
    };
}
async function search() {
    if (!tenantId.value) {
        rows.value = [];
        return;
    }
    loading.value = true;
    try {
        const result = await dataService.button(Constant.BtnSearch).invoke({
            [listDatasetId.value]: {
                ...page,
                ...condition,
                applicationId: applicationId.value,
                tenantId: tenantId.value,
            },
        });
        const parsed = unwrap(result);
        rows.value = parsed.rows;
        Object.assign(pagination, parsed.pagination);
    }
    finally {
        loading.value = false;
    }
}
function reset() {
    condition.code = '';
    condition.name = '';
    condition.status = undefined;
    page.page = 1;
    search();
}
function openCreate() {
    editing.value = false;
    Object.assign(editForm, { id: '', code: '', name: '', remark: '', status: 1, sortNo: 0 });
    dialogVisible.value = true;
}
function openEdit(row) {
    editing.value = true;
    Object.assign(editForm, {
        id: row.id?.toString() ?? '',
        code: row.code ?? '',
        name: row.name ?? '',
        remark: row.remark ?? '',
        status: Number(row.status ?? 1),
        sortNo: Number(row.sortNo ?? 0),
    });
    dialogVisible.value = true;
}
async function save() {
    const valid = await editFormRef.value?.validate().catch(() => false);
    if (!valid)
        return;
    saving.value = true;
    try {
        await dataService.button(editing.value ? Constant.BtnModify : Constant.BtnIncrease).invoke({
            [saveDatasetId.value]: {
                ...(editing.value ? { id: editForm.id } : {}),
                code: editForm.code.trim(),
                name: editForm.name.trim(),
                remark: editForm.remark.trim(),
                status: editForm.status,
                sortNo: editForm.sortNo,
                applicationId: applicationId.value,
                tenantId: tenantId.value,
            },
        });
        dialogVisible.value = false;
        message.success(editing.value ? `${props.title}修改成功` : `${props.title}新增成功`);
        await search();
    }
    finally {
        saving.value = false;
    }
}
async function remove(row) {
    await message.confirm(`确定删除${props.title}“${row.name}”吗？`, `删除${props.title}`, '确定', '取消');
    await dataService.button(Constant.BtnRemove).invoke({
        [removeDatasetId.value]: { id: row.id, tenantId: tenantId.value, applicationId: applicationId.value },
    });
    message.success(`${props.title}删除成功`);
    if (rows.value.length === 1 && page.page > 1)
        page.page -= 1;
    await search();
}
return {props,dataService,message,platformStore,tenantId,applicationId,listDatasetId,saveDatasetId,removeDatasetId,loading,saving,rows,page,pagination,condition,dialogVisible,editing,editFormRef,editForm,rules,unwrap,search,reset,openCreate,openEdit,save,remove};
}
