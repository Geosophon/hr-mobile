// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { FormConfig, useZZButton } from "@native/logic/framework";
import {Constant,OpEnum,resolveDataset,useMenuStore,usePlatformStore} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { computed, onActivated, reactive, ref, watch } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const message = useMessage();
const dataService = useDataService();
const buttonUse = useZZButton();
const menuStore = useMenuStore();
const platformStore = usePlatformStore();
const applicationId = computed(() => platformStore.getApplication?.applicationId);
const tenantId = computed(() => platformStore.getTenant?.tenantId);
const condition = ref({});
const selectdRows = ref([]);
const dataset = ref();
const page = ref({ page: 1 });
const conditionFC = ref({ fetchType: 1 });
const tableConfig = ref({
    columns: []
});
const datasetId = "user.list";
const tenantUserDatasetId = "user.tenantUsers";
const organizationTreeDatasetId = "organization.tree";
function transformOpsButton(button) {
    const next = { ...button };
    const buttonId = String(next.buttonId || '').trim();
    const rawLabel = String(next.label || next.buttonName || '').trim();
    const applyOutlineStyle = (type) => {
        next.link = false;
        next.text = false;
        next.circle = false;
        next.round = false;
        next.plain = true;
        next.size = 'small';
        next.type = type;
        next.bgColor = '';
        next.color = '';
        next.style = '';
        next.icon = '';
        next.iconRight = '';
        next.openType = 0;
        next.openMenuId = '';
        next.openMenuPath = '';
    };
    if (buttonId === 'oper001' || next.event === 'resetPassword' || next.event === 'oper001') {
        applyOutlineStyle('primary');
        next.label = (!rawLabel || rawLabel === 'oper001') ? '重置密码' : rawLabel;
        next.event = 'resetPassword';
        next.isInfo = true;
        next.infoTitle = next.infoTitle || '重置确认';
        next.info = next.info || '确认重置该用户密码吗？';
        return next;
    }
    if (buttonId === 'remove') {
        applyOutlineStyle('danger');
        next.label = (!rawLabel || rawLabel === 'remove' || rawLabel === 'oper001') ? '删除' : rawLabel;
        next.event = 'remove';
        next.isInfo = true;
        next.infoTitle = next.infoTitle || '删除确认';
        next.info = next.info || '确认删除该用户吗？';
        return next;
    }
    if (buttonId === 'detail' || buttonId === 'modify' || buttonId === 'audit') {
        applyOutlineStyle('primary');
        // 列表页自行处理详情/修改跳转，避免脏菜单 open_menu 配置导致无响应或重复打开
        if (buttonId === 'detail' && (!rawLabel || rawLabel === 'detail'))
            next.label = '详情';
        if (buttonId === 'modify' && (!rawLabel || rawLabel === 'modify'))
            next.label = '修改';
        if (buttonId === 'audit' && (!rawLabel || rawLabel === 'audit'))
            next.label = '审核';
    }
    return next;
}
const tableOps = computed(() => {
    const base = (dataset.value?.buttonConfig || {});
    const btns = Array.isArray(base.btns) ? [...base.btns] : [];
    // 兼容库内已授权但数据集未声明的重置密码按钮
    if (!btns.some((item) => item?.btn?.buttonId === 'oper001')) {
        btns.push({ btn: { buttonId: 'oper001' } });
    }
    return {
        ...base,
        btns,
        width: base.width || 280,
        more: {
            max: 4,
            ...(base.more || {}),
            // 「更多」触发按钮与角色管理操作列一致：plain 描边
            type: 'primary',
            plain: true,
            size: 'small',
            link: false,
            text: false,
        },
        buttonTransform: transformOpsButton,
    };
});
const organizationOptions = (tree = []) => tree.map(item => ({
    label: item.name + (item.status !== 1 ? ' [已停用]' : ''),
    value: item.id,
    disabled: item.status !== 1,
    children: organizationOptions(item.children || []),
}));
const formatSex = (sex) => {
    if (sex === 1 || sex === '1') {
        return '女';
    }
    if (sex === 2 || sex === '2') {
        return '男';
    }
    return '-';
};
function resolveUserIncreaseOpen(op, title) {
    const menus = Object.values((menuStore.getMenuMap() ?? {}));
    const targetMenu = menus.find((item) => {
        const component = String(item.component || '');
        return component === 'userIncrease'
            || component.endsWith('/userIncrease')
            || component.includes('user/increase')
            || item.menuId === 'userIncrease';
    });
    const targetRoute = targetMenu
        ? menuStore.getRouterMap(targetMenu.routerName)
        : undefined;
    const openMenuPath = targetRoute?.path
        || targetMenu?.routerPath
        || '/system/userIncrease';
    if (!targetMenu?.menuId) {
        message.error('未找到用户编辑页面，请检查菜单配置');
        return null;
    }
    return {
        buttonId: op === OpEnum.Select ? Constant.BtnDetail : Constant.BtnModify,
        event: op === OpEnum.Select ? 'detail' : 'modify',
        title,
        openType: 1,
        openMenuId: targetMenu.menuId,
        openMenuPath,
        op,
    };
}
function openUserPage(op, title, row) {
    if (!row?.id) {
        message.warning('缺少用户信息');
        return;
    }
    const button = resolveUserIncreaseOpen(op, title);
    if (!button)
        return;
    buttonUse.processOpen(button, row);
}
const openDetail = (_event, row) => {
    openUserPage(OpEnum.Select, '用户详情', row);
};
const openModify = (_event, row) => {
    openUserPage(OpEnum.Update, '修改用户', row);
};
const search = async () => {
    const res = await dataService.query({
        [datasetId]: {
            ...page.value,
            ...condition.value,
            applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
            tenantId: tenantId.value,
            requireConfig: Constant.RequireAllConfig
        },
        [organizationTreeDatasetId]: {}
    });
    dataset.value = resolveDataset(res, datasetId);
    conditionFC.value = FormConfig.fromRows(dataset.value.conditionFormConfig);
    const organizationTree = (res?.[organizationTreeDatasetId] ?? []);
    conditionFC.value.modify({
        id: "organizationId",
        options: organizationOptions(organizationTree),
    });
    tableConfig.value.columns = dataset.value.columns ?? [];
};
const resetPasswordDatasetId = "user.resetPassword";
const onResetPassword = async (event, row) => {
    const res = await dataService.button('oper001').invoke({
        [resetPasswordDatasetId]: {
            rows: [{ id: row.id }]
        }
    });
    message.alert(`密码已重置为: ${JSON.stringify(res)}`);
};
const auditVisible = ref(false);
const auditSubmitting = ref(false);
const auditFormRef = ref();
const auditRow = ref();
const auditForm = reactive({
    passed: true,
    rejectReason: ''
});
const auditUserName = computed(() => String(auditRow.value?.name || auditRow.value?.code || ''));
const auditRules = computed(() => ({
    passed: [{ required: true, message: '请选择审核结果', trigger: 'change' }],
    rejectReason: auditForm.passed === false
        ? [{ required: true, message: '请填写驳回理由', trigger: 'blur' }]
        : []
}));
const canAudit = (row) => row.status === 0 || row.status === 2 || row.status === '0' || row.status === '2';
const onAudit = (_event, row) => {
    if (!canAudit(row)) {
        message.warning('仅待审核或已驳回用户可以审核');
        return;
    }
    auditRow.value = row;
    auditForm.passed = true;
    auditForm.rejectReason = '';
    auditVisible.value = true;
};
const resetAuditForm = () => {
    auditRow.value = undefined;
    auditForm.passed = true;
    auditForm.rejectReason = '';
    auditSubmitting.value = false;
};
const submitAudit = async () => {
    const valid = await auditFormRef.value?.validate().catch(() => false);
    if (!valid) {
        return;
    }
    if (!auditRow.value?.id) {
        return;
    }
    auditSubmitting.value = true;
    try {
        await dataService.button('audit').invoke({
            'user.audit': {
                id: auditRow.value.id,
                passed: auditForm.passed,
                rejectReason: auditForm.rejectReason
            }
        });
        message.success(auditForm.passed ? '审核通过' : '已驳回');
        auditVisible.value = false;
        search();
    }
    finally {
        auditSubmitting.value = false;
    }
};
const onRemove = async (event, row) => {
    const res = await dataService.button('remove').remove({
        [datasetId]: {
            rows: [row]
        },
        [tenantUserDatasetId]: {
            rows: [{ id: row.tenentUserId }]
        }
    });
    if (res) {
        message.success("删除成功");
        search();
    }
};
watch(() => `${applicationId.value}${tenantId.value}`, (newVal, oldVal) => {
    if (!newVal) {
        return;
    }
    search();
}, { immediate: true });
onActivated(() => {
    if (!applicationId.value || !tenantId.value) {
        return;
    }
    search();
});
return {message,dataService,buttonUse,menuStore,platformStore,applicationId,tenantId,condition,selectdRows,dataset,page,conditionFC,tableConfig,datasetId,tenantUserDatasetId,organizationTreeDatasetId,transformOpsButton,tableOps,organizationOptions,formatSex,resolveUserIncreaseOpen,openUserPage,openDetail,openModify,search,resetPasswordDatasetId,onResetPassword,auditVisible,auditSubmitting,auditFormRef,auditRow,auditForm,auditUserName,auditRules,canAudit,onAudit,resetAuditForm,submitAudit,onRemove};
}
