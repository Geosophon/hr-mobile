// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { FormConfig, useZZButton } from "@native/logic/framework";
import {Constant,formConfig,OpEnum,rows,usePlatformStore,useSessionStore} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { validMobile, validEmail } from "@skzz/utils-common";
import { computed, nextTick, onActivated, onMounted, reactive, ref, watch } from "vue";
import { buildRoleScriptQuery, getRoleScriptRows, } from "@native/logic/system/role/roleOptions";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const buttonUse = useZZButton();
const button = buttonUse.getButton();
const datasetId = "user.list";
const userRoleDatasetId = "userRole.list";
const organizationTreeDatasetId = "organization.tree";
const sessionStore = useSessionStore();
const platformStore = usePlatformStore();
const applicationId = computed(() => platformStore.getApplication?.applicationId);
const tenantId = computed(() => platformStore.getTenant?.tenantId);
const message = useMessage();
const dataService = useDataService();
const formRef = ref();
const formFC = ref({});
const form = ref({});
const title = ref("新增用户");
const existingUserDatasetId = "user.searchExisting";
const selectedExistingUser = ref();
const isExistingUser = computed(() => !!selectedExistingUser.value?.id);
function passwordStrengthOk(value) {
    if (!value || value.length < 8)
        return false;
    let kinds = 0;
    if (/[A-Z]/.test(value))
        kinds++;
    if (/[a-z]/.test(value))
        kinds++;
    if (/\d/.test(value))
        kinds++;
    if (/[^A-Za-z0-9]/.test(value))
        kinds++;
    return kinds >= 3;
}
const passwordValidator = (rule, value, callback) => {
    if (value === "" || value == null) {
        callback();
        return;
    }
    if (!passwordStrengthOk(value)) {
        callback(new Error("密码至少8位，且须包含大写字母、小写字母、数字、特殊符号四类中的至少三类"));
        return;
    }
    if (form.value.rePassword !== "" && formRef.value)
        formRef.value.validateField("rePassword");
    callback();
};
const rePasswordValidator = (rule, value, callback) => {
    if (value === "") {
        callback(new Error("请输入密码验证"));
    }
    else if (value !== form.value.password) {
        callback(new Error("两次输入的密码不一致"));
    }
    else {
        callback();
    }
};
const mobileValidator = (rule, value, callback) => {
    if (validMobile(value)) {
        callback();
    }
    else {
        callback(new Error("手机号格式不正确"));
    }
};
const emailValidator = (rule, value, callback) => {
    if (!value || validEmail(value)) {
        callback();
    }
    else {
        callback(new Error("邮箱格式不正确"));
    }
};
const metadataJsonValidator = (rule, value, callback) => {
    if (value === "" || value == null) {
        callback();
        return;
    }
    try {
        JSON.parse(value);
        callback();
    }
    catch {
        callback(new Error("扩展信息必须是合法 JSON"));
    }
};
const passwordRules = [
    { required: true, message: "密码不能为空", trigger: "blur" },
    { validator: passwordValidator, trigger: "blur" },
];
const rePasswordRules = [
    { required: true, message: "密码验证不能为空", trigger: "blur" },
    { validator: rePasswordValidator, trigger: "blur" },
];
const roleRules = [
    { required: true, message: "角色不能为空", trigger: "change" },
];
const rules = reactive({
    code: [{ required: true, message: "账号不能为空", trigger: "blur" }],
    name: [{ required: true, message: "姓名不能为空", trigger: "blur" }],
    roleIds: roleRules,
    ...(button?.buttonId === Constant.BtnIncrease
        ? { password: passwordRules, rePassword: rePasswordRules }
        : {}),
    mobile: [
        { required: true, message: "手机号不能为空", trigger: "blur" },
        { validator: mobileValidator, trigger: "blur" },
    ],
    email: [
        { validator: emailValidator, trigger: "blur" },
    ],
    metadataJson: [
        { validator: metadataJsonValidator, trigger: "blur" },
    ],
});
const existingUserReadonlyFields = [
    "name",
    "sex",
    "email",
    "metadataJson",
    "status",
    "isSys",
];
const configureInsertForm = (existing) => {
    formFC.value.modify({ id: "mobile", slot: "mobile" });
    formFC.value.modify({ id: "code", slot: "code" });
    existingUserReadonlyFields.forEach((id) => formFC.value.disable(id, existing));
    if (existing) {
        delete rules.password;
        delete rules.rePassword;
        formFC.value.hide("password");
        formFC.value.hide("rePassword");
    }
    else {
        rules.password = passwordRules;
        rules.rePassword = rePasswordRules;
        formFC.value.show("password");
        formFC.value.show("rePassword");
    }
};
const searchExistingUsers = async (field, queryString, callback) => {
    const keyword = queryString.trim();
    if (!keyword) {
        callback([]);
        return;
    }
    try {
        const res = await dataService.button(Constant.BtnSearch).invoke({
            [existingUserDatasetId]: {
                field,
                keyword,
                tenantId: tenantId.value,
                applicationId: applicationId.value ??
                    import.meta.env.VITE_APP_APPLICATION_ID,
            },
        });
        const datasetResult = Array.isArray(res)
            ? res
            : res?.[existingUserDatasetId] ?? res;
        const resultRows = Array.isArray(datasetResult)
            ? datasetResult
            : datasetResult?.datas ?? datasetResult?.data ?? [];
        callback((Array.isArray(resultRows) ? resultRows : []).map((row) => ({
            ...row,
            value: row[field],
        })));
    }
    catch {
        callback([]);
    }
};
const searchExistingMobileUsers = (queryString, callback) => searchExistingUsers("mobile", queryString, callback);
const searchExistingCodeUsers = (queryString, callback) => searchExistingUsers("code", queryString, callback);
const clearFormValidation = async () => {
    await nextTick();
    setTimeout(() => formRef.value?.clearValidate(), 0);
};
const selectExistingUser = async (item) => {
    const { value: _value, associated: _associated, ...user } = item;
    selectedExistingUser.value = user;
    form.value = {
        ...user,
        roleIds: Array.isArray(user.roleIds) ? user.roleIds : [],
    };
    configureInsertForm(true);
    await clearFormValidation();
};
const identityInputHandler = async (field, value) => {
    const selected = selectedExistingUser.value;
    if (!selected || value === selected[field]) {
        return;
    }
    selectedExistingUser.value = undefined;
    form.value = {
        [field]: value,
        status: 1,
        roleIds: [],
    };
    configureInsertForm(false);
    await clearFormValidation();
};
const organizationOptions = (tree = []) => tree.map(item => ({
    label: item.name + (item.status !== 1 ? ' [已停用]' : ''),
    value: item.id,
    disabled: item.status !== 1,
    children: organizationOptions(item.children || []),
}));
const op = computed(() => {
    const buttonId = button?.buttonId;
    return buttonId === Constant.BtnIncrease
        ? OpEnum.Insert
        : buttonId === Constant.BtnModify
            ? OpEnum.Update
            : OpEnum.Select;
});
const isView = computed(() => {
    const buttonId = button?.buttonId;
    return buttonId === Constant.BtnDetail;
});
const formId = computed(() => {
    if (op.value === OpEnum.Insert) {
        return 0;
    }
    return `${form.value.id + ":long"}`;
});
const isRoot = computed(() => {
    return sessionStore.getRoleIds?.includes(Constant.RoleRoot);
});
const searchRoles = async () => {
    const currentApplicationId = isRoot.value
        ? Constant.DefaultApplicationId
        : (applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID);
    const currentTenantId = isRoot.value
        ? Constant.DefaultTenantId
        : tenantId.value;
    if (!currentApplicationId || !currentTenantId) {
        return [];
    }
    const res = await dataService.button("oper001").invoke(buildRoleScriptQuery({
        applicationId: currentApplicationId,
        tenantId: currentTenantId,
        requireConfig: Constant.RequireDataConfig,
    }));
    return getRoleScriptRows(res);
};
async function search() {
    // 查询
    const res = await dataService.query({
        [datasetId]: {
            id: formId.value,
            applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
            tenantId: tenantId.value,
            requireConfig: Constant.RequireDataConfig | Constant.RequireFormConfig,
        },
        [organizationTreeDatasetId]: {},
    });
    form.value = rows(res, datasetId)?.[0] ?? {};
    const formConfigs = formConfig(res, datasetId);
    formFC.value = FormConfig.fromRows(formConfigs);
    formFC.value.modify({
        id: "roleIds",
        datasetId: "",
        fetchType: 0,
        options: [],
    });
    formFC.value.modify({ id: "roleIds", options: await searchRoles() });
    const organizationTree = (res?.[organizationTreeDatasetId] ??
        []);
    formFC.value.modify({
        id: "organizationId",
        options: organizationOptions(organizationTree),
    });
    if (formId.value) {
        formFC.value.hide("password");
        formFC.value.hide("rePassword");
        searchUserRoles();
    }
    else {
        form.value.status = 1;
        configureInsertForm(false);
    }
}
const searchUserRoles = async () => {
    const res = await dataService.query({
        [userRoleDatasetId]: {
            userId: formId.value,
            tenantId: tenantId.value,
            applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
            requireConfig: Constant.RequireDataConfig,
        },
    });
    const userRoles = rows(res, userRoleDatasetId);
    form.value.roleIds = userRoles?.map((item) => item.roleId);
};
const save = async () => {
    const saveUserDatasetId = "user.save";
    await dataService.button(button.buttonId).invoke({
        [saveUserDatasetId]: {
            op: op.value,
            type: "save",
            tenantId: tenantId.value,
            applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
            linkExistingUser: isExistingUser.value,
            existingUserId: selectedExistingUser.value?.id ?? form.value.id,
            existingUserCode: selectedExistingUser.value?.code ?? form.value.code,
            user: form.value,
        },
    });
    message.success(isExistingUser.value
        ? "关联成功"
        : op.value === OpEnum.Insert
            ? "新增成功"
            : "修改成功");
    buttonUse.toListPage();
};
const init = async () => {
    const row = buttonUse.getRow();
    if (op.value === OpEnum.Select) {
        form.value = row;
        title.value = "查看用户";
    }
    else if (op.value === OpEnum.Update) {
        form.value = row;
        title.value = "编辑用户";
    }
    else if (op.value === OpEnum.Insert) {
        form.value = {}; // 默认为正常
        selectedExistingUser.value = undefined;
        title.value = "新增用户";
    }
    search();
};
watch(() => `${applicationId.value}${tenantId.value}`, (newVal, oldVal) => {
    if (!oldVal || newVal === oldVal) {
        return;
    }
    buttonUse.toListPage();
}, { immediate: true });
onActivated(() => {
    init();
});
onMounted(() => {
    init();
});
return {buttonUse,button,datasetId,userRoleDatasetId,organizationTreeDatasetId,sessionStore,platformStore,applicationId,tenantId,message,dataService,formRef,formFC,form,title,existingUserDatasetId,selectedExistingUser,isExistingUser,passwordStrengthOk,passwordValidator,rePasswordValidator,mobileValidator,emailValidator,metadataJsonValidator,passwordRules,rePasswordRules,roleRules,rules,existingUserReadonlyFields,configureInsertForm,searchExistingUsers,searchExistingMobileUsers,searchExistingCodeUsers,clearFormValidation,selectExistingUser,identityInputHandler,organizationOptions,op,isView,formId,isRoot,searchRoles,search,searchUserRoles,save,init};
}
