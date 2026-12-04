/** Keep each function recognizable, including its workbench shortcut. */
const icons: Record<string, string> = {
  companyProfile: 'hotel-o',
  jobCategoryList: 'cluster-o',
  jobList: 'bag-o',
  mailCaptureList: 'newspaper-o',
  applicationList: 'records-o',
  offerList: 'description',
  interviewerList: 'manager-o',
  appointmentList: 'calendar-o',
  interviewTaskList: 'todo-list-o',
  resumePool: 'description-o',
  myAvailability: 'clock-o',
  recruitmentConfig: 'notes-o',
  integrationSettings: 'link-o',
  mailConnectionList: 'envelop-o',
  agentList: 'service-o',
  llmModelList: 'bulb-o',
  notificationList: 'bullhorn-o',
  privacyRequestList: 'closed-eye',
  userList: 'user-o',
  constantList: 'label-o',
  organization: 'friends-o',
  buttonList: 'add-square',
  menuList: 'bars',
  roleList: 'idcard',
  permission: 'lock',
  positionList: 'flag-o',
  rankList: 'medal-o',
  userManual: 'guide-o',
  interviewList: 'video-o',
  evaluationList: 'edit',
}

export function menuIcon(id: string): string {
  return icons[id] || 'apps-o'
}
