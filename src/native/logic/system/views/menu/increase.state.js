// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { FormConfig, useZZButton } from "@native/logic/framework";
import {Constant,fillNullValue,formConfig,isEmptyArr,isEmptyObj,isNotEmptyObj,OpEnum,RESERVED_BUTTONS,rows,usePlatformStore} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const buttonUse = useZZButton();
const message = useMessage();
const dataService = useDataService();
const platformStore = usePlatformStore();
const applicationId = computed(() => platformStore.getApplication?.applicationId);
const button = buttonUse.getButton();
const formFC = ref({});
const form = ref({});
const rules = reactive({
    menuId: [{ required: true, message: '菜单Id不能为空', trigger: 'blur' }],
    menuName: [{ required: true, message: '菜单名称不能为空', trigger: 'blur' }],
    client: [{ required: true, message: '客户端不能为空', trigger: 'blur' }],
    component: [{ required: true, message: '组件路径不能为空', trigger: 'blur' }],
    routerName: [{ required: true, message: '路由名称不能为空', trigger: 'blur' }],
    routerPath: [{ required: true, message: '路由地址不能为空', trigger: 'blur' }],
});
const op = computed(() => {
    const buttonId = button?.buttonId;
    return buttonId === Constant.BtnIncrease ? OpEnum.Insert : buttonId === Constant.BtnModify ? OpEnum.Update : OpEnum.Select;
});
const isView = computed(() => {
    const buttonId = button?.buttonId;
    return buttonId === Constant.BtnDetail;
});
const defaultMenuButtons = [
    { buttonId: Constant.BtnSearch, buttonName: '查询', label: '查询', event: 'search', seq: 0, displayPosition: 0 },
    { buttonId: Constant.BtnDetail, buttonName: '详情', label: '详情', event: 'detail', seq: 1, displayPosition: 2 },
    { buttonId: Constant.BtnIncrease, buttonName: '新增', label: '新增', event: 'increase', seq: 2, displayPosition: 1 },
    { buttonId: Constant.BtnModify, buttonName: '修改', label: '修改', event: 'modify', seq: 3, displayPosition: 2 },
    { buttonId: Constant.BtnRemove, buttonName: '删除', label: '删除', event: 'remove', seq: 4, displayPosition: 2 }
];
const menuButtons = ref(defaultMenuButtons);
const menuButtonTableConfig = ref({
    singleSelect: false,
    multiSelect: false,
    rowConfig: { resizable: true },
    columns: [
        { title: '按钮编号', field: 'buttonId', width: 100, fixed: 'left' },
        { title: '预览', field: 'buttonName', slot: 'buttonName', fixed: 'left', width: 120 },
        { title: '标签', field: 'label', slot: 'label', width: 100 },
        { title: '事件', field: 'event', slot: 'event', width: 100 },
        { title: '左侧图标', field: 'icon', slot: 'icon', width: 100 },
        { title: '右侧图标', field: 'iconRight', slot: 'iconRight', width: 100 },
        { title: '排序号', field: 'seq', slot: 'seq', width: 170 },
        { title: '显示位置', field: 'displayPosition', slot: 'displayPosition', width: 120 },
        { title: '背景色', field: 'bgColor', slot: 'bgColor', width: 60 },
        { title: '前景色', field: 'color', slot: 'color', width: 60 },
        { title: '类型', field: 'type', slot: 'type', width: 100 },
        { title: '文字按钮', field: 'text', slot: 'text', width: 80 },
        { title: '链接按钮', field: 'link', slot: 'link', width: 80 },
        { title: '样式', field: 'style', slot: 'style', width: 200 },
        { title: '尺寸', field: 'size', slot: 'size', width: 100 },
        { title: '朴素风格', field: 'plain', slot: 'plain', width: 80 },
        { title: '圆角', field: 'round', slot: 'round', width: 60 },
        { title: '圆形', field: 'circle', slot: 'circle', width: 60 },
        { title: '点击响应', field: 'openType', slot: 'openType', width: 100 },
        { title: '弹窗配置', field: 'openModal', slot: 'openModal', width: 200 },
        { title: '跳转菜单', field: 'openMenuId', slot: 'openMenuId', width: 200 },
        { title: '跳转路由', field: 'openMenuPath', slot: 'openMenuPath', width: 200 },
        { title: '跳转标题', field: 'title', slot: 'title', width: 200 },
        { title: '是否隐藏', field: 'isHidden', slot: 'isHidden', width: 80 },
        { title: '总是显示', field: 'alwaysShow', slot: 'alwaysShow', width: 80 },
        { title: '点击提示', field: 'isInfo', slot: 'isInfo', width: 80 },
        { title: '提示标题', field: 'infoTitle', slot: 'infoTitle', width: 100 },
        { title: '提示内容', field: 'info', slot: 'info', width: 200 },
        { title: '调用菜单', field: 'pMenuId', slot: 'pMenuId', width: 100 },
        { title: '调用按钮', field: 'pButtonId', slot: 'pButtonId', width: 150 },
        { title: '调用应用', field: 'pApplicationId', slot: 'pApplicationId', width: 100 },
        { title: '操作', field: 'action', slot: 'action', width: 80, fixed: 'right' },
    ]
});
const menuButtonOpenSelectConfig = ref({
    multiple: true,
    datasetId: 'button.list',
    labelField: 'buttonName',
    valueField: 'buttonId',
    condition: {
        applicationId: applicationId.value
    }
});
const convertBtn2MenuButton = (item) => {
    return {
        buttonId: item.buttonId,
        buttonName: item.buttonName,
        label: item.buttonLabel,
        event: item.buttonEvent,
        icon: item.buttonIcon,
        seq: item.buttonIdx,
        style: item.buttonStyle,
        bgColor: item.buttonBgColor,
        color: item.buttonColor,
        isInfo: item.buttonIsInfo,
        infoTitle: item.buttonInfoTitle,
        info: item.buttonInfo,
        text: item.buttonText,
        link: item.buttonLink,
        type: item.buttonType,
        size: item.buttonSize,
        plain: item.buttonPlain,
        round: item.buttonRound,
        circle: item.buttonCircle,
        displayPosition: item.buttonDisplayPosition,
    };
};
const menuButtonChangeHandler = async (event) => {
    if (isEmptyArr(event.rows)) {
        return;
    }
    const ok = await message.confirm("确定绑定这些按钮吗？");
    if (!ok) {
        return;
    }
    // 筛选未绑定过的按钮
    const rows = event.rows.filter((item) => {
        return menuButtons.value.findIndex(mb => {
            return item.buttonId == mb.buttonId;
        }) < 0;
    });
    menuButtons.value.push(...rows.map((item, index) => {
        return convertBtn2MenuButton(item);
    }));
};
const menuButtonRemoveHandler = async (index) => {
    const ok = await message.confirm("确定删除这些按钮吗？");
    if (ok) {
        menuButtons.value.splice(index, 1);
    }
};
const openMenuIdChangeHandler = async (event, mb) => {
    if (isNotEmptyObj(event.row)) {
        mb.openMenuId = event.row.menuId;
        mb.openMenuPath = event.row.routerPath;
    }
    else {
        mb.openMenuId = undefined;
        mb.openMenuPath = undefined;
    }
};
const pButtonChangeHandler = async (event, mb) => {
    if (isNotEmptyObj(event.row)) {
        mb.pButtonId = event.row.buttonId;
        mb.pMenuId = event.row.menuId;
        mb.pApplicationId = event.row.applicationId;
    }
    else {
        mb.pButtonId = undefined;
        mb.pMenuId = undefined;
        mb.pApplicationId = undefined;
    }
};
const isBusiChangeHandler = (event) => {
    if (event === 1) {
        formFC.value.show("busiMode");
        // formFC.value.show("busiComponentObj")
        formFC.value.hide("component");
    }
    else {
        formFC.value.hide("busiMode");
        formFC.value.hide("busiComponentObj");
        formFC.value.show("component");
    }
};
const busiModeChangeHandler = (event) => {
    formFC.value.hide("busiComponentObj");
    if (event === 1 || event === 2 || event === 3) {
        formFC.value.modify({ id: "busiComponentObj", multiple: false });
    }
    else {
        formFC.value.modify({ id: "busiComponentObj", multiple: true });
        form.value.busiComponent = undefined;
        menuButtons.value = defaultMenuButtons;
    }
    nextTick(() => {
        formFC.value.show("busiComponentObj");
    });
};
const busiComponentObjChangeHandler = (event) => {
    if (isEmptyObj(event.model)) {
        return;
    }
    switch (form.value.busiMode) {
        case 3:
            const row = event.row;
            if (!row.embedCode) {
                message.alert("选择的数据没有设置嵌入组件");
                return;
            }
            form.value.busiComponent = row.embedCode;
            break;
        case 4:
            const rows = event.rows;
            if (rows.some((row) => !row.embedCode)) {
                message.alert("选择的数据没有设置嵌入组件");
                return;
            }
            form.value.busiComponent = rows.map((row) => row.embedCode).join(',');
            form.value.busiComponentEmbed = rows.map((row) => row.embedCode).join(',');
            break;
        case 1:
        case 2:
            form.value.busiComponent = event.model.code;
            searchBusiMenuButtons(event.row);
            break;
        default:
            form.value.busiComponent = undefined;
    }
};
const menuButtonsDatasetId = "menu.findMenuButtons";
const normalizeMenuButtons = (res) => {
    if (Array.isArray(res)) {
        return res;
    }
    const payload = res && 'code' in res ? res.data : res;
    if (Array.isArray(payload)) {
        return payload;
    }
    const dataset = payload?.[menuButtonsDatasetId];
    if (Array.isArray(dataset)) {
        return dataset;
    }
    return Array.isArray(dataset?.data) ? dataset.data : [];
};
const searchMenuButtons = async (row) => {
    const res = await dataService.invoke({
        [menuButtonsDatasetId]: {
            menuId: row.menuId,
            applicationId: row.applicationId,
        }
    });
    return normalizeMenuButtons(res);
};
const searchBusiMenuButtons = async (comp) => {
    if (isEmptyObj(comp)) {
        return;
    }
    const mbs = await searchMenuButtons(comp);
    if (isEmptyArr(mbs)) {
        return;
    }
    if (form.value.busiMode === 2) {
        mbs.forEach(mb => {
            mb.pMenuId = mb.menuId;
            mb.pButtonId = mb.buttonId;
            mb.pButtonIdObj = { buttonId: mb.buttonId };
            mb.pApplicationId = mb.applicationId;
        });
    }
    menuButtons.value = mbs;
};
onMounted(() => {
    init();
});
const init = async () => {
    const row = buttonUse.getRow();
    if (isNotEmptyObj(row)) {
        form.value = row;
    }
    else {
        form.value = { id: 0 };
        searchDefaultButtons();
    }
    search();
};
const datasetId = 'menu.list';
const menuButtonDatasetId = 'menu.menuButtonList';
const condition = ref({});
const formId = computed(() => {
    if (op.value === OpEnum.Insert) {
        return 0;
    }
    return `${form.value.id + ':long'}`;
});
async function search() {
    condition.value[datasetId] = {
        id: formId.value, // id值实际是数字，但是超过了js数值大小，所以转成字符串返回前端。作为参数时，需要标记，后端会根据标记转回数字
        requireConfig: Constant.RequireDataConfig | Constant.RequireFormConfig,
        applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
    };
    const res = await dataService.query(condition.value);
    form.value = rows(res, datasetId)?.[0] ?? {};
    const formConfigs = formConfig(res, datasetId);
    formFC.value = FormConfig.fromRows(formConfigs);
    formFC.value.hide("btnObj");
    formFC.value.modify({ id: 'parentMenuId', condition: { applicationId: applicationId.value } });
    formFC.value.modify({ id: 'applicationId', attrs: { disabled: true } });
    const clientObj = platformStore.getApplication?.client;
    const list = [];
    if (isNotEmptyObj(clientObj)) {
        Object.keys(clientObj).forEach(key => {
            list.push({
                label: key,
                value: key
            });
        });
    }
    formFC.value.modify({ id: 'client', options: list });
    if (formId.value) {
        searchMenuButtons({ menuId: form.value.menuId, applicationId: applicationId.value }).then((mbs) => {
            // 将jsonb字段转为字符串
            const menuButtonRows = (mbs ?? []).filter(item => item.menuId === form.value.menuId);
            menuButtons.value = menuButtonRows?.map(item => {
                return {
                    ...item,
                    openModal: JSON.stringify(item.openModal),
                    openMenuIdObj: { menuId: item.openMenuId },
                    pButtonIdObj: { buttonId: item.pButtonId },
                };
            });
        });
        formFC.value.modify({ id: 'menuId', attrs: { disabled: true } });
        // 处理form的显示
        if (typeof (form.value.attr) == 'object') {
            form.value.attr = JSON.stringify(form.value.attr);
        }
        switch (form.value.busiMode) {
            case 1:
            case 2:
                form.value.busiComponentObj = { code: form.value.busiComponent };
                break;
            case 3:
            case 4:
            case 5:
                form.value.busiComponentObj = { code: form.value.busiComponentEmbed };
        }
        if (form.value.busiMode) {
            form.value.isBusi = 1;
            isBusiChangeHandler(form.value.isBusi);
            busiModeChangeHandler(form.value.busiMode);
        }
    }
}
const buttonDatasetId = "button.list";
const searchDefaultButtons = async () => {
    const res = await dataService.query({
        [buttonDatasetId]: {
            buttonIds: RESERVED_BUTTONS,
            applicationId: applicationId.value,
            requireConfig: Constant.RequireDataConfig,
        }
    });
    menuButtons.value = rows(res, buttonDatasetId)?.map(item => {
        return convertBtn2MenuButton(item);
    }) ?? [];
};
const save = async () => {
    form.value.applicationId = applicationId.value;
    form.value[Constant.KeyRowOp] = op.value;
    fillNullValue(menuButtons.value, ['openModal']);
    if (!form.value.isBusi) {
        form.value.busiMode = 0;
        form.value.busiComponent = 'NULL';
    }
    await dataService.button(button.buttonId).invoke({
        "menu.save": {
            "row": form.value,
            "menuButtons": menuButtons.value,
        }
    });
    message.success("保存成功");
    buttonUse.toListPage();
};
watch(() => applicationId.value, (newVal, oldVal) => {
    if (!oldVal || newVal === oldVal) {
        return;
    }
    backHandler();
}, { immediate: true });
const backHandler = () => {
    buttonUse.toListPage();
};
return {buttonUse,message,dataService,platformStore,applicationId,button,formFC,form,rules,op,isView,defaultMenuButtons,menuButtons,menuButtonTableConfig,menuButtonOpenSelectConfig,convertBtn2MenuButton,menuButtonChangeHandler,menuButtonRemoveHandler,openMenuIdChangeHandler,pButtonChangeHandler,isBusiChangeHandler,busiModeChangeHandler,busiComponentObjChangeHandler,menuButtonsDatasetId,normalizeMenuButtons,searchMenuButtons,searchBusiMenuButtons,init,datasetId,menuButtonDatasetId,condition,formId,search,buttonDatasetId,searchDefaultButtons,save,backHandler};
}
