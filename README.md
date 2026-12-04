AI前沿快递新增基础设置列表、设置弹窗与固定详情入口，设置各类数量、提示词和接收人后可定时或立即生成发送。开发库迁移已完成且复检差异0，启用需更新运行服务、发布资讯智能体、保存设置并打开服务器开关，详见[接口与操作](../docs/20261106-开发-AI前沿快递/接口与启用说明.md)。

职位面试官配置（2026-11-02）：职位卡片独立配置面试官，面试官管理和本人设置可搜索多选具体职位，含按分类添加当前职位。名单与后端共用，撤销重发保持。须与后端和 PC 协调升级，开发库已迁移，运行服务及页面尚未部署。合成验证为开发服务下 `/tests/interviewer-job-demo.html`，不连接真实业务服务；相关交互测试在 hr-qw 的 `tools/test-interviewer-job-scope.mjs` 同时覆盖两端。详见[接口操作](../docs/20261102-开发-面试官精确职位范围/接口与操作说明.md)。

独立手机端新增面试题目配置、流式出题、人工编辑、跨批题目篮、最终复选确认与招聘管理只读题库查询。每题保留所属职位，建议用时按分钟输入，支持1.5分钟；题库按职位等条件筛选。手机合成预览 `tests/interview-questions-demo.html`，390像素验收入口 `tests/interview-questions-phone.html`。回归、类型检查及测试构建通过；开发库升级与菜单权限已按授权完成，复检差异0；代码尚未发布，其他环境启用见[操作说明](../docs/20261028-开发-面试题目与公司题库/接口与操作说明.md)。

面试安排中新建面试选择简历后，仅在存在当前有效面试意愿时弹出意向面试官名单；可选定一人并切换人工面试，也可忽略后按原流程匹配。无意愿不弹窗。从投递管理进入时保留已选择或忽略的结果。PC与独立移动端一致，后端同时返回可选状态及不可安排原因；不改已有安排，无需数据迁移。

面试官新增独立“初筛通过简历”页面，可表达/取消本人面试意愿；HR在投递管理查看意愿并按阶段显示“安排面试”，跳转后自动打开原新增框并预填投递、轮次和可选面试官。PC、独立移动端均已实现。开发库已于2026-10-28完成菜单开通及面试官角色授权，复检差异0；已有会话退出重登刷新菜单。其他环境仍须先在hr-server使用operator Python运行 `python3 -m tools.migrations.interview_interest_migration` 预检，确认目标后 `--apply`，不新增真实员工角色。详见[接口与操作](../docs/20261028-开发-面试意愿与投递快捷排期/接口与操作说明.md)。

# hr-mobile

手机面试任务支持选择抄送人及评价提交后追加。隐藏的 `/evaluation-copies/:copyId` 提供只读评价报告、简历与原文件；沿用登录回跳和服务端接收人校验。部署前须完成后端抄送表/元数据迁移及两个会话型接口的免角色权限配置；接收人无需预先授权，见[操作说明](../docs/20261026-开发-面试评价抄送/接口与操作说明.md)。


新增独立Vant LiveKit面试工作台及会议列表，沿用hr/qw身份和按钮授权，没有导入PC组件。面试官默认关闭摄像头，可本人手动开启，重连/刷新/换设备恢复关闭；标签切换保留通话。支持准入/移出/结束、文字修订、简历、个人笔记、评价与授权照片。原会议渠道保留。媒体与企微内置浏览器真机验收仍待部署后执行，见[配置与操作](../docs/20261024-开发-LiveKit面试渠道/接口与操作说明.md)。


独立的 Vant 4.10 移动管理端。手机界面、路由、表单校验、卡片列表和弹层均由本工程实现，启动和构建不再复制 PC 页面，也不安装 Element Plus、VxeTable 或平台界面包。

本地 `.env.*` 文件不进入 Git，仓库目前没有 `.env.*.example` 模板。首次使用先按下方说明创建所需环境文件，再执行：

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm typecheck
pnpm build:test
pnpm build
```

## 环境配置

在工程根目录创建 `.env.development`，以下为当前开发配置示例；企微 realm、method 按实际平台配置填写：

```dotenv
VITE_APP_TENANT_ID=zz
VITE_APP_APPLICATION_ID=hr
VITE_APP_CLIENT_ID=qw
VITE_APP_TITLE=智子HR · 移动工作台
VITE_APP_TITLE_EN=HR
VITE_APP_CONTEXT_PATH=/hr/hr-mobile-test
VITE_APP_ENV=development
VITE_APP_BUSI_HOST=/hr/hr-server-test
VITE_APP_REQUEST_TIMEOUT=30000
VITE_APP_WECOM_REALM=redacted-example
VITE_APP_WECOM_METHOD=app_1792054541555000001
VITE_APP_WECOM_REDIRECT_PATH=
```

构建测试或生产环境时，在本地分别创建 `.env.test`、`.env.production`，沿用上述公共配置并调整以下值。域名、后端地址、realm、method 均以该环境实际部署为准：

| 配置 | 测试环境示例 | 生产环境示例 |
| --- | --- | --- |
| `VITE_APP_ENV` | `test` | `production` |
| `VITE_APP_CONTEXT_PATH` | `/hr/hr-mobile-test` | `/hr/hr-mobile` |
| `VITE_APP_BUSI_HOST` | `https://www.example.invalid/hr/hr-server-test` | `https://www.example.invalid/hr/hr-server` |
| `VITE_APP_REQUEST_TIMEOUT` | `60000` | `60000` |
| `VITE_APP_WECOM_METHOD` | `app_1792054541555000001` | `app_100000000000000001` |

开发入口：[移动工作台](http://localhost:1240/hr/hr-mobile-test/)。开发代理指向本机 38083。测试部署路径为 `/hr/hr-mobile-test/`，生产为 `/hr/hr-mobile/`。

企微登录通过 `auth.extLoginPrepare.redirectUri` 传入当前入口的完整回调地址。生产入口 `https://www.example.invalid/hr/hr-mobile/` 对应 `https://www.example.invalid/hr/hr-mobile/#/login/wecom`，需先加入平台企微应用允许的回调地址。`VITE_APP_WECOM_REDIRECT_PATH` 留空时使用当前页面路径，也可显式指定应用部署路径；测试入口需在对应企微应用中另行配置 `/hr/hr-mobile-test/#/login/wecom` 的完整地址。保留原有 realm、method 配置，返回的授权链接仍校验企微域名、state 及回调地址。修改后执行 `pnpm build` 并部署 `dist/`。

## 代码归属

- `src/main.ts` 只启动 `src/native/main.ts`，界面库只安装 Vant。
- `src/native/pages`：28 个菜单页面、隐藏编辑页及登录、工作台、菜单、个人、手册等入口。
- `src/native/features`：面试时间、排期、双方确认、评价、智能体测试与队列、简历收录和图片分组、合并、拆分、页序、文件预览、Offer 文书及导出。
- `src/native/ui`：移动端筛选、动态字段、表单校验、卡片、权限按钮、选择器和全屏弹层。
- `src/native/logic`：移动端拥有的业务状态和规则，保持原服务契约、版本冲突检查、请求幂等键及状态限制。不导入 PC 模板、样式或界面组件。
- `src/native/services`：认证、上下文检查、过期处理和数据服务。公共 SDK 继续提供传输与权限数据，`applicationId=hr`、`clientId=qw`、menuId/buttonId 保持不变。
- `shared`：文书模型、简历规则、流式协议和图片处理等纯业务代码；移动端手册独立取自 `docs/manual-mobile.md`，不包含 PC 操作章节。

`tools/extract-*-business.mjs` 是本次迁移使用的一次性脚本，未接入任何启动、测试或构建命令。移动业务逻辑此后在本工程维护。原 PC 工程不受修改。

## 移动交互

筛选通常每行两个条件，超过两行可展开；重置在左、新增在右。记录使用单列卡片，操作使用链接。连续加载会按页替换缓存，筛选和刷新回到第一页。分类目录和手册目录使用图标入口；分类、组织、菜单及省市区等层级选择统一使用 Vant Cascader，逐级展开并支持父级选择、路径回显和多选；编辑表单纵向排列，复杂操作使用全屏弹层。面试时间按星期分组、逐项选择起止时间；智能体交互测试独立弹出。权限页顶部并排选择客户端和角色，再展开菜单配置按钮权限。

## 验证

截至 2026-10-22，`pnpm test` 的 44 项测试覆盖授权菜单、权限按钮、日期、树形选项、分页缓存、原生表单校验、业务参数约束、状态中文展示及企微回调选择与校验。`pnpm typecheck` 和构建覆盖独立移动端源码。

[原生合成交互页](http://localhost:1240/hr/hr-mobile-test/tests/native-fixture.html?width=320#/system/buttons) 使用本地内存服务，包含真实 Vant 表单和卡片组件；可切换按钮、时间、多级选择、分类、详情和排期候选人查询场景。该页面不创建会话、不读取或修改真实业务数据、不进入生产包。浏览器验收同时检查 28 个真实菜单的只读加载、桌面控件残留及横向溢出；保存、编辑、删除取消与确认，以及分类版本参数通过合成数据验证；320 像素视口验证按钮卡片、纵向时间设置和目录浮层。

真实岗位列表当前存在共享认证服务异常：`TenantCatalogDataset.kt:211` 对 `update_time` 调用字符串强转，JDBC 返回 `java.sql.Timestamp` 时失败。前端展示明确的错误和重试入口，加载失败时关闭新增入口。共享服务的读取应改为对时间值进行格式转换；当前未更改外部平台工程或真实数据库。

没有部署或改动真实授权、招聘结论、通知、Offer、密码等数据。真实写入流程仍需要业务账号按其职责验收。

详情使用统一的业务展示规则：隐藏内部 ID、修订/幂等/鉴权/页序等技术字段，只展示已定义中文名称的业务字段；嵌套记录和 JSON 明细采用相同规则。新增详情业务字段时需补充 `src/native/ui/labels.ts`。状态码转为中文，本地时间使用日期与时分秒展示；候选人自填内容、文件名和模型名保留原文。展示转换不修改操作使用的原始记录。

排期候选人查询分别展示加载中、无可安排候选人、筛选无结果及查询失败状态；支持清空筛选和重试，关闭选择弹层后仍保留未选候选人的说明。首次打开按顺序展示安排与选择弹层，避免选择层被遮住；异步结果只更新最近一次查询。

移动端手册配图独立存放在 `docs/images/manual-mobile/`，正文通过 `images/manual-mobile/文件名.jpg` 引用并在构建时打包；点击配图使用 Vant 全屏预览。演示资料配图在图片和图注中明确标记。

移动端投递详情已支持内推信息展示、HR 补填/修改及修改记录，沿用 `applicationList.audit`、`canEditReferral` 和投递修订校验。投递列表“是否内推 / 推荐人”筛选以及 Offer 卡片字段、顺序共用后端列表配置；Offer 的内推状态显示为“是 / 否 / 未填写”，内推字段位于录用岗位之后。
