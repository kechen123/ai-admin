import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bell, BookOpen, Building2, CalendarDays, Camera, Check,
  ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleCheck, CircleHelp, CircleX, ClipboardList,
  CloudUpload, Copy, Database, Download, Ellipsis, ExternalLink, Eye, EyeOff, File, FileCode2,
  FileSpreadsheet, FileText, Filter, FolderOpen, FolderTree, Globe, House, Image, Info, LayoutDashboard,
  Link2, ListChecks, LockKeyhole, Mail, MapPin, Menu, Package, PanelsTopLeft, Paperclip, Pencil, Plus,
  Printer, RefreshCw, Save, Search, Settings, Shield, ShoppingCart, Star, Tags, Trash2, TriangleAlert,
  Upload, UserRound, Users, X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type IconGroup = { label: string; icons: Record<string, [LucideIcon, string]> }

const groups: IconGroup[] = [
  { label: '操作', icons: {
    Plus: [Plus, '新增 添加'], Pencil: [Pencil, '编辑 修改'], Trash2: [Trash2, '删除'], Save: [Save, '保存'],
    Copy: [Copy, '复制'], Search: [Search, '搜索 查询'], Filter: [Filter, '筛选'], RefreshCw: [RefreshCw, '刷新'],
    Eye: [Eye, '查看 预览'], EyeOff: [EyeOff, '隐藏'], Ellipsis: [Ellipsis, '更多'], Printer: [Printer, '打印'],
    Star: [Star, '收藏'], X: [X, '关闭 取消'], Check: [Check, '勾选 确认'],
  } },
  { label: '导航', icons: {
    House: [House, '首页'], LayoutDashboard: [LayoutDashboard, '仪表盘 工作台'], Menu: [Menu, '菜单'],
    PanelsTopLeft: [PanelsTopLeft, '页面 布局'], ArrowLeft: [ArrowLeft, '返回 向左'],
    ArrowRight: [ArrowRight, '前进 向右'], ArrowUp: [ArrowUp, '向上'], ArrowDown: [ArrowDown, '向下'],
    ChevronLeft: [ChevronLeft, '上一页 向左'], ChevronRight: [ChevronRight, '下一页 向右'],
    ChevronUp: [ChevronUp, '收起 向上'], ChevronDown: [ChevronDown, '展开 向下'], ExternalLink: [ExternalLink, '外部链接'],
  } },
  { label: '文件与媒体', icons: {
    File: [File, '文件'], FileText: [FileText, '文档 文本'], FileSpreadsheet: [FileSpreadsheet, '电子表格 Excel'],
    FileCode2: [FileCode2, '代码 JSON'], FolderOpen: [FolderOpen, '文件夹'], Image: [Image, '图片 照片'],
    Camera: [Camera, '拍照'], Paperclip: [Paperclip, '附件'], Upload: [Upload, '上传'], Download: [Download, '下载 导出'],
    CloudUpload: [CloudUpload, '云上传'], Link2: [Link2, '链接'],
  } },
  { label: '状态与反馈', icons: {
    CircleCheck: [CircleCheck, '成功 完成'], TriangleAlert: [TriangleAlert, '警告'], CircleX: [CircleX, '失败 错误'],
    Info: [Info, '信息 提示'], CircleHelp: [CircleHelp, '帮助'], Bell: [Bell, '通知 提醒'], Mail: [Mail, '消息 邮件'],
  } },
  { label: '业务与系统', icons: {
    UserRound: [UserRound, '用户 个人'], Users: [Users, '成员 团队'], Building2: [Building2, '部门 组织'],
    Shield: [Shield, '权限 角色'], LockKeyhole: [LockKeyhole, '锁定 密码'], Settings: [Settings, '设置'],
    Package: [Package, '商品 包裹'], ShoppingCart: [ShoppingCart, '购物车'], FolderTree: [FolderTree, '分类 目录树'],
    Tags: [Tags, '标签'], ClipboardList: [ClipboardList, '清单 表单'], ListChecks: [ListChecks, '任务 审核'],
    CalendarDays: [CalendarDays, '日期 日历'], BookOpen: [BookOpen, '字典 知识库'], Database: [Database, '数据 存储'],
    Globe: [Globe, '网站 网络'], MapPin: [MapPin, '定位 地址'],
  } },
]

export const iconGroups = groups.map(({ label }) => label)
export const catalogIcons = groups.flatMap(({ label: group, icons }) =>
  Object.entries(icons).map(([name, [Icon, label]]) => ({ name, Icon, label, group })))
