import {fieldLabels,resumeParts} from '@native/domain/resumeData'
export const recordLabels:Record<string,string>={...fieldLabels,...resumeParts,
id:'记录编号',name:'名称',title:'标题',code:'编码',state:'状态',status:'状态',content:'内容',remark:'备注',createdAt:'创建时间',foundTime:'创建时间',updatedAt:'更新时间',updateTime:'更新时间',candidateName:'候选人',jobTitle:'应聘职位',score:'得分',roundNo:'面试轮次',startAt:'开始时间',endAt:'结束时间',reason:'原因',message:'说明',errorMessage:'错误说明',revision:'修订版本',description:'说明',text:'内容',mobile:'手机号',email:'邮箱',version:'版本',versionNo:'版本号',phone:'电话',jobCode:'职位编码',categoryName:'职位分类',departmentName:'部门',headcount:'招聘人数',targetType:'招聘对象',firstInterviewMode:'初面方式',interviewDurationMinutes:'面试时长（分钟）',durationMinutes:'时长（分钟）',enabled:'是否启用',weeklyLimit:'每周面试上限',employeeName:'员工姓名',ownerName:'负责人',roleName:'角色',applicationRecordId:'投递编号',applicationRevision:'投递修订',job:'应聘职位',profile:'个人资料',snapshot:'投递时简历',resumeSnapshot:'简历快照',resumeData:'简历资料',resumeText:'简历文字',assetId:'文件编号',fileName:'文件名称',files:'原始文件',attachments:'附件',draftAttachments:'草稿附件',proofs:'沟通证明',reviewContext:'审批参考资料',draftData:'当前草稿条款',draftHtml:'草稿文书',documentHtml:'文书内容',documentJson:'文书内容',versions:'历史版本',history:'历史记录',events:'处理记录',ai:'智能体处理记录',screeningScore:'初筛评分',finalScore:'最终得分',screenScore:'初筛得分',screenState:'初筛状态',conclusion:'结论',decision:'决定',recommendation:'评价结果',summary:'摘要',strengths:'优势与匹配点',gaps:'差距',missing:'待核实',rankings:'职位推荐排序',report:'分析报告',result:'处理结果',results:'处理结果',kind:'用途',modelName:'模型名称',prompt:'提示词',reasoning:'思考过程',output:'输出内容',input:'输入内容',calls:'调用记录',streamEvents:'实时输出',metadata:'补充信息',usage:'用量',totalTokens:'总用量',inputTokens:'输入用量',outputTokens:'输出用量',errorCode:'错误编码',lastTestState:'最近测试状态',lastTestErrorCode:'最近测试说明',testState:'连接测试',testAt:'测试时间',capacityRevision:'并发修订',concurrencyLimit:'并发上限',publishedAt:'发布时间',publishedRevision:'已发布修订',modelIds:'绑定模型',bindingCode:'绑定码',claimedBy:'认领人',claimExpiresAt:'绑定码截止',source:'简历来源',sourceType:'来源类型',processingState:'处理阶段',parse:'简历解析',parseState:'解析状态',task:'后台任务',tasks:'后台任务',taskId:'任务编号',retryOf:'重试来源',attempts:'尝试次数',attempt:'本次尝试',startedAt:'开始时间',finishedAt:'完成时间',expiresAt:'截止时间',availableRanges:'可选时间范围',options:'备选时段',candidateSelection:'候选人已确认时间',staffResponse:'面试官反馈',candidateState:'候选人确认状态',staffState:'面试官确认状态',communications:'沟通记录',channel:'沟通渠道',communicatedAt:'沟通时间',note:'说明',mode:'面试方式',meetingState:'会议状态',meetingUrl:'会议链接',meetingAddress:'面试地址',addresses:'公司地址列表',meetingInvitation:'会议邀请',meetingTask:'会议生成任务',meetingSetup:'会议配置状态',meeting:'会议信息',calendar:'企微日程',calendarState:'日程状态',notifications:'通知记录',recipientName:'接收人',eventType:'通知事项',sendState:'发送状态',feedbackType:'反馈类型',recommendedInterviewerIds:'推荐面试官',evaluation:'面试评价',evaluationDetails:'评价详情',records:'相关记录',interviews:'面试记录',appointments:'面试安排',scoring:'评分依据',adjustments:'人工改分记录',originalScore:'原评分',adjustedScore:'修正评分',reasonPreset:'原因选项',founderName:'操作人',reviewerName:'复核人',reviewedAt:'复核时间',internalNote:'内部备注',currency:'币种',salaryPeriod:'薪资周期',salaryNote:'薪资说明',contactName:'联系人',contactPhone:'联系电话',body:'文书正文',approval:'审批进度',approvalStatus:'审批状态',approvalRole:'当前审批角色',approvalRounds:'审批轮次',approvalEvents:'审批历史',roleChain:'审批角色顺序',initiatorName:'审批发起人',submittedAt:'提交时间',operation:'处理操作',response:'候选人回复',responseSource:'回复来源',responseNote:'回复说明',respondedAt:'回复时间',revocationReason:'撤销原因',subject:'邮件主题',sender:'发件人',from:'发件信息',receivedAt:'收件时间',parts:'邮件附件',classificationResult:'邮件判断结果',transferManifest:'转入收录清单',groups:'简历分组',excluded:'已排除附件',offlineId:'线下收录编号',jobId:'职位编号',parentName:'上级分类',sortOrder:'排序号',sortNo:'排序号',statusText:'状态说明',windows:'每周可面试时间',exceptions:'特殊日期',weekdays:'星期',start:'开始',end:'结束',date:'日期',available:'允许面试',queuedCount:'排队数',runningCount:'运行数',failedCount:'异常数',datas:'记录',total:'总数',pageInfo:'分页信息',count:'总数',page:'当前页',pageSize:'每页条数',ready:'是否就绪',configured:'是否已配置',company:'录用主体',position:'录用岗位',contact:'联系方式',privacyRequests:'资料处理申请',type:'类型',requestedAt:'申请时间',url:'地址',endpoint:'接口地址',host:'服务器地址',port:'端口',folder:'邮箱文件夹',captureMode:'采集模式',sinceAt:'首次采集范围',intervalSeconds:'采集间隔（秒）',rulesConfig:'采集规则',jobWords:'职位关键词',excludePhrases:'排除短语',ownerId:'负责人编号',isDefault:'是否默认',statusLabel:'状态',jobName:'职位名称',parentId:'上级编号',parentMenuId:'上级菜单',menuName:'菜单名称',menuId:'菜单编号',roleId:'角色编号',buttonId:'按钮编号',buttonName:'按钮名称',label:'名称',client:'客户端',applicationId:'应用',tenantId:'租户',isSys:'系统数据',success:'是否成功',deleted:'是否删除',linked:'是否已关联',selection:'岗位选择结果',selectionMode:'选择方式',executionId:'执行编号',sourceRevision:'依据版本',safeToRetry:'已确认可以重试',reconciliation:'人工核对记录',outcome:'执行结果',operations:'操作记录',previousArrangement:'原安排清理进度',retryAt:'下次重试时间',nextAt:'下次运行时间',lockReason:'锁定原因',lockedReason:'锁定原因',canAdjust:'允许改分',stateLabel:'状态',personalAssignment:'返回原处理人',assignedEmployee:'指定处理人',missingMembers:'审批成员待补充',
}
export const stateLabels:Record<string,string>={enabled:'启用',disabled:'停用',draft:'草稿',published:'已发布',withdrawn:'已撤回',pending:'待处理',queued:'排队中',running:'执行中',succeeded:'已完成',failed:'失败',blocked:'待配置或处理',unknown:'结果待核查',cancelled:'已取消',completed:'已完成',confirmed:'已确认',proposed:'待双方确认',replaced:'已改期',no_show:'未参加',human:'人工',digital:'数字人',approved:'审批通过',returned:'已退回',rejected:'已驳回',unsubmitted:'未提交审批',invalidated:'已失效',sent:'待回复',accepted:'已接受',declined:'已拒绝',expired:'已过期',revoked:'已撤销',in_app:'站内',wecom:'企业微信',wechat:'微信',phone:'电话',email:'邮件',in_person:'当面',other:'其他',hire:'建议录用',reject:'拒绝',reserve:'储备',next_round:'安排再次面试',pass:'通过',hold:'待议',resume:'简历',non_resume:'非简历',transferred:'已转入收录',awaiting_review:'待核对',ready:'已就绪',claimed:'已认领',needs_review:'待人工核验',needs_manual:'待人工处理',all:'全部',auto:'自动选择',manual:'人工选择',monthly:'月薪',yearly:'年薪',hr:'HR 代登记',candidate:'候选人',staff:'面试官'}

Object.assign(recordLabels,{
 candidate:'候选人资料',candidateProfile:'候选人资料',interviewerName:'面试官',phoneMasked:'联系电话',contactStatus:'联系方式确认状态',contactConfirmedAt:'联系方式确认时间',
 stateLabel:'当前进度',publicLabel:'当前进度',fromState:'原状态',toState:'处理后状态',roundLabel:'面试轮次',currentRoundNo:'当前面试轮次',conclusionLabel:'面试结论',latestConclusion:'最近面试结论',interviewResult:'面试结果',
 evaluations:'面试评价',interviewRecords:'历次面试',mergedApplications:'投递合并记录',quality:'记录质量',manualSupplement:'人工补面记录',questionsText:'岗位标准题',questions:'面试题目',question:'题目',answer:'回答',answers:'回答记录',transcript:'面试文字记录',
 initialScore:'原始得分',manualScore:'人工修正得分',adjustment:'评分调整',adjustmentReason:'改分原因',adjustedBy:'改分人',adjustedAt:'改分时间',threshold:'参考阈值',dimensions:'评分维度',dimension:'维度',criteria:'评价标准',evidence:'评价依据',evidences:'评价依据',weight:'权重',maxScore:'满分',professional:'专业能力',practice:'实践能力',problem:'解决问题能力',communication:'沟通表达能力',
 professionalWeight:'专业能力权重',practiceWeight:'实践能力权重',problemWeight:'解决问题权重',communicationWeight:'沟通能力权重',professionalScore:'专业能力得分',practiceScore:'实践能力得分',problemScore:'解决问题得分',communicationScore:'沟通能力得分',
 professionalSkills:'专业知识与工作技能',personality:'性格特点',jobMatch:'岗位匹配度',learningAbility:'自主学习能力',jobResponsibilities:'岗位职责',suggestedLevel:'建议职级',suggestedSalaryAmount:'建议薪资（元）',suggestedSalaryPeriod:'建议薪资单位',evaluatorTitle:'评价人职务',evaluatorName:'评价人',legacyEvaluation:'历史评价',
 categoryNames:'可面试分类',timezone:'时区',recommendedNames:'推荐面试官',feedbackReason:'反馈原因',feedbackLabel:'面试官反馈',verified:'已人工核实',purpose:'用途',sentAt:'发出时间',department:'部门',
 salaryText:'薪资说明',experienceText:'经验要求',requirements:'任职要求',publicNote:'公开说明',health:'连接状态',lastSyncAt:'最近处理时间',connectionName:'采集邮箱',lastError:'最近错误说明',lastSuccessAt:'最近成功时间',lastAttemptAt:'最近尝试时间',nextRunAt:'下次执行时间',
 authentication:'鉴权方式',baseUrl:'服务地址',maxOutputTokens:'输出用量上限',maxInputChars:'输入字符上限',timeoutSeconds:'请求超时（秒）',responseFormat:'响应格式',imageInputEnabled:'启用图像输入',instructionRole:'指令角色',outputLimitParameter:'输出上限参数',pdfInputMode:'PDF输入方式',
 supportContact:'招聘资料联系渠道',retentionDays:'留存天数',developmentOnly:'仅用于开发联调',captureTimeRange:'采集时间段',keyword:'关键词',agentType:'智能体用途',
 connection:'邮箱连接',fileSize:'文件大小',size:'大小',mimeType:'文件类型',mediaType:'文件类型',available:'是否可用',captureState:'采集状态',classification:'分类结果',processingMessage:'处理说明',
 sourceLabel:'来源',resultLabel:'结果',recipientKind:'接收方',availableAt:'计划执行时间',deliveredAt:'送达时间',acceptedAt:'受理时间',failureReason:'失败原因',cancelReason:'取消原因',cancelledAt:'取消时间',
 payload:'处理详情',details:'详细内容',context:'参考资料',data:'业务资料',value:'内容',items:'明细',warnings:'注意事项',errors:'处理异常',messages:'处理说明',
 model:'模型',provider:'服务提供方',providerName:'服务提供方',agentName:'智能体名称',agentKind:'智能体用途',durationMs:'耗时（毫秒）',elapsedMs:'耗时（毫秒）',finishReason:'结束原因',thinking:'思考过程',reasoningContent:'思考过程',outputText:'输出内容',inputText:'输入内容',request:'请求内容',answerText:'回答内容',
 activeCount:'执行中数量',waitingCount:'等待数量',totalCount:'记录总数',succeededCount:'成功数量',cancelledCount:'取消数量',maxConcurrency:'最大并发数',queueLimit:'排队上限',capacity:'并发配置',
 signaledAt:'通知时间',retryCount:'重试次数',retries:'重试记录',required:'是否必需',confirmed:'是否已确认',published:'是否已发布',complete:'是否完整',valid:'是否有效',
 requestedBy:'申请人',responseMessage:'答复内容',respondedBy:'答复人',requestType:'申请类型',requestReason:'申请原因',handledAt:'处理时间',handledBy:'处理人',
 matchingReason:'匹配依据',matchScore:'匹配得分',selectedJobTitle:'选定职位',selectionReason:'选择原因',selectionState:'选择进度',canAdjust:'允许调整评分',lockedReason:'调整限制说明',
 approvalRoleName:'当前审批角色',currentRoleName:'当前审批角色',nextRoleName:'下一审批角色',approverName:'审批人',currentApproverName:'当前审批人',approvedAt:'审批时间',returnedAt:'退回时间',rejectedAt:'驳回时间',initiatedAt:'发起时间',rounds:'审批轮次',members:'审批成员',actions:'处理记录',
 previous:'变更前',next:'变更后',before:'变更前',after:'变更后',changes:'变更内容',replacedAt:'替换时间',mergedAt:'合并时间',mergedBy:'合并人',operatorName:'操作人',
})
Object.assign(stateLabels,{
 screening_pending:'待初筛',screening_manual:'待初筛复核',resume_pending:'简历解析中',resume_manual:'简历待人工处理',first_manual_pending:'待人工初面排期',waiting_first:'待初面预约',first_scheduled:'初面已预约',first_active:'初面进行中',first_evaluation:'初面待评价',first_review:'初面待复核',waiting_second:'待二面排期',second_scheduled:'二面已预约',second_evaluation:'二面待评价',waiting_interview:'待面试安排',interview_confirming:'面试待确认',interview_scheduled:'面试已预约',interview_active:'面试进行中',interview_evaluation:'面试待评价',interview_passed:'面试已通过',decision_pending:'待录用确认',hired:'已录用',not_hired:'未录用',closed:'已关闭',
 offer_pending:'待发 Offer',offer_sent:'Offer 待回复',offer_accepted:'已接受 Offer（待入职）',offer_declined:'Offer 已拒绝',offer_expired:'Offer 已过期',offer_revoked:'Offer 已撤销',offer_approval_pending:'Offer 待审批',offer_approval_returned:'Offer 审批退回',offer_approval_rejected:'Offer 审批驳回',offer_approval_approved:'Offer 审批通过',
 awaiting_interviewer:'待面试官确认',awaiting_candidate:'待候选人确认',await_provider:'等待数字人服务',active:'进行中',finished:'已完成',finish_requested:'等待最终记录',complete_record:'记录完整',technical_interrupted:'技术中断',reviewed:'已复核',submitted:'已提交',retry_wait:'待重试',accepted_after_cancel:'业务变化后已受理',manual_ready:'已人工核实',auto_ready:'自动生成就绪',unprepared:'待准备',needs_supplement:'待补充',source_missing:'原邮件不可用',partial:'部分完成',captured:'待转入收录',transferring:'转入收录中',awaiting_file:'待上传',parsing:'解析中',skipped:'已略过',excluded:'已排除',duplicate:'重复记录',saved:'已保存',
 sms:'短信',employee:'面试官',resource:'面试资源',both:'双方',privacy:'招聘告知',capture:'面试采集告知',job:'岗位量表',review:'建议复核',self_confirmed:'本人已确认',candidate_self_report:'候选人自填',offline:'线下收录',offline_intake:'线下收录',online:'线上投递',manual_input:'人工填写',evaluation:'人工评价',ai:'智能体分析',
 hr_recruiter:'招聘 HR',hr_approver:'录用审批人',hr_manager:'HR 负责人',hr_general_manager:'总经理',staff_response:'面试官反馈',schedule:'面试安排',screen:'简历初筛',screening:'简历初筛',interview:'面试',recommend:'职位推荐',recommendation:'职位推荐',resume_parse:'简历解析',parse:'简历解析',grouping:'简历分组',digital_interview:'数字人面试',question_generation:'生成面试题',evaluation_generate:'生成面试评价',
 apply:'提交投递',submit:'提交',create:'新建',increase:'新增',modify:'修改',update:'更新',remove:'删除',delete:'删除',detail:'查看详情',retry:'重试',cancel:'取消',withdraw:'撤回',reschedule:'改期',confirm:'确认',approve:'审批通过',return:'退回',send:'发送',revoke:'撤销',reopen:'重新开启',adjustScore:'调整评分',adjust_score:'调整评分',confirm_resume_contact:'确认简历资料',confirm_contact:'确认联系方式',interview_result:'发布面试结果',result_update:'面试结果更新',offer_response:'登记 Offer 回复',
 campus:'校园招聘',social:'社会招聘',intern:'实习招聘',internship:'实习',full_time:'全职',part_time:'兼职',per_month:'按月',per_year:'按年',stop:'正常结束',length:'达到输出上限',tool_calls:'调用工具',content_filter:'内容需核对',
})

Object.assign(recordLabels,{adjusted:'已人工修正',initial:'原始评分',final:'最终评分',latest:'最近记录',scoreSource:'得分来源',adjustedReason:'修正原因',adjustedName:'修正人',round:'轮次',match:'匹配结果',jobRequirements:'岗位要求',actualSalary:'实际薪资',salaryAmount:'薪资金额',totalScore:'总得分',evaluationReport:'评价报告',analysis:'分析结果',suggestions:'建议',risks:'风险提示',explanation:'说明',similarity:'匹配程度',confidence:'可信度',fileNames:'文件名称',error:'错误说明',startTime:'开始时间',endTime:'结束时间'})
Object.assign(stateLabels,{screen_requested:'提交初筛',screen_score_adjusted:'人工调整初筛评分',recommended_job_selected:'采纳推荐职位',offline_withdrawn:'撤回线下简历',screen_pass:'初筛通过',screen_reject:'初筛未通过',screen_review:'初筛待复核',offer_created:'创建 Offer',offer_sent:'Offer 待回复',appointment_confirmed:'面试预约已确认',appointment_cancelled:'面试预约已取消',resume_confirmed:'确认简历资料',manual_adjustment:'人工修正',original:'原始评分',screening_score:'初筛评分'})
Object.assign(recordLabels,{resume:'简历资料',resumeInfo:'简历资料',scores:'评分明细',quote:'原文引用',pages:'引用页码',line:'引用行号',interviewerNotes:'面试官备注',requiresHumanReview:'需要人工核对',resumeTextSource:'简历文字来源',evidenceSource:'引用来源',format:'文件格式',approved:'是否已批准'})
Object.assign(recordLabels,{eventType:'处理事项',employeeName:'面试官',company:'公司',position:'岗位',salary:'薪资',snapshot:'投递快照'})
Object.assign(recordLabels,{promptSnapshot:'调用提示词',delta:'增量内容',event:'记录类型',stepName:'处理步骤',toolName:'工具名称',redacted:'内容已脱敏',statusText:'状态说明',stopReason:'结束原因'})
Object.assign(stateLabels,{agent_debug:'交互测试',agent_test:'发布校验',candidate_resume:'简历解析',application:'招聘业务',mail_message:'邮箱采集',timeout:'超时',stale_result:'结果已失效',incomplete:'回复不完整',model_structured_resume:'按简历结构整理',model_document_reading:'读取简历文件',model_document_quote:'引用简历原文'})

Object.assign(stateLabels,{untested:'未测试',tested:'连接测试通过',synced:'已同步'})

Object.assign(recordLabels,{intakeName:'收录名称'})

Object.assign(stateLabels,{candidate_confirmation_timeout:'应聘者确认超时',interviewer_confirmation_timeout:'面试官确认超时'})

Object.assign(stateLabels,{
 referral_updated:'修改内推信息',
 resume_parsed:'简历解析完成',
 resume_processing_incomplete:'简历待人工处理',
 resume_pages_reordered:'调整简历页序',
 resume_merge_started:'开始合并简历',
 resume_merged:'合并简历已核对',
 offline_imported:'线下简历转入投递',
 offline_claimed:'本人认领线下简历',
 offline_reconfirmed:'重新核对线下简历',
 offline_split:'拆分简历',
 offline_deleted:'删除线下简历',
 merged_into:'重复投递已归档合并',
 human_screen:'人工初筛复核',
 first_invitation:'登记初面邀约',
 interview_proposed:'发起面试安排',
 proposal_cancelled:'面试安排已取消',
 digital_fallback:'转为人工面试',
 media_start_failed:'面试媒体服务启动失败',
 interview_started:'面试开始',
 interview_incomplete:'面试记录待补充',
 interview_finished:'面试结束',
 human_no_show:'人工核实未参加面试',
 human_first_completed:'人工初面完成',
 second_completed:'二面完成',
 human_first_review:'人工复核初面',
 human_hiring_decision:'人工录用决定',
 human_closed:'人工关闭投递',
 offer_draft:'录用通知草稿已保存',
 offer_exit:'返回面试流程',
})
