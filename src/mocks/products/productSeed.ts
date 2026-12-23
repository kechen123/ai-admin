import { productCategories } from '@/features/products/productModel'
import type { ManagedProduct } from '@/features/products/productModel'

type SeedEntry = [name: string, sku: string, categoryIndex: number, price: number, stock: number]

// 仅演示种子使用本地封面，沿用上传组件校验的 WebP Data URL。
const covers = import.meta.glob<string>('./covers/*.webp', {
  eager: true, query: '?inline', import: 'default',
})

const entries: SeedEntry[] = [
  ['燕麦色桌面收纳盒', 'HOME-001', 2, 49.90, 0],
  ['65W 氮化镓充电器', 'TECH-001', 1, 169, 4],
  ['方格硬面笔记本', 'NOTE-001', 0, 26.80, 78],
  ['不锈钢保温咖啡杯', 'KITCH-001', 3, 89, 32],
  ['轻量折叠旅行袋', 'TRIP-001', 4, 119, 7],
  ['胡桃木显示器增高架', 'DESK-001', 5, 249, 14],
  ['磁吸织物理线夹', 'TECH-002', 1, 22.50, 51],
  ['软木桌垫', 'DESK-002', 5, 68, 25],
  ['陶瓷滤杯套装', 'KITCH-002', 3, 129.90, 8],
  ['双层网格文件袋', 'NOTE-002', 0, 18, 0],
  ['海盐香氛蜡烛', 'HOME-002', 2, 79, 19],
  ['压缩衣物收纳袋三件套', 'TRIP-002', 4, 55, 45],
  ['铝合金笔记本支架', 'DESK-003', 5, 139, 6],
  ['编织 USB-C 数据线', 'TECH-003', 1, 35.50, 93],
  ['淡墨中性笔套装', 'NOTE-003', 0, 32, 70],
  ['玻璃密封罐三件套', 'KITCH-003', 3, 72, 16],
  ['棉麻抽绳脏衣篮', 'HOME-003', 2, 64.90, 12],
  ['硬壳数码收纳包', 'TRIP-003', 4, 86, 3],
  ['折叠桌面手机支架', 'TECH-004', 1, 39, 34],
  ['可调节踏脚板', 'DESK-004', 5, 168, 0],
  ['再生纸周计划手账', 'NOTE-004', 0, 45, 27],
  ['食品级硅胶餐垫', 'KITCH-004', 3, 36.50, 62],
  ['皂白色针织盖毯', 'HOME-004', 2, 159, 13],
  ['防水旅行洗漱包', 'TRIP-004', 4, 69.90, 7],
  ['多口 USB-C 扩展坞', 'TECH-005', 1, 199, 15],
  ['桌下金属理线托盘', 'DESK-005', 5, 59, 29],
  ['磨砂标签贴纸卷', 'NOTE-005', 0, 16, 85],
  ['黑胡桃木长柄勺', 'KITCH-005', 3, 25, 48],
  ['无火藤条香薰', 'HOME-005', 2, 98, 4],
  ['行李箱静音轮保护套', 'TRIP-005', 4, 32.90, 31],
  ['便携蓝牙数字键盘', 'TECH-006', 1, 109, 9],
  ['橡木桌面文件架', 'DESK-006', 5, 118, 21],
  ['磁吸周计划白板', 'NOTE-006', 0, 56, 33],
  ['耐热玻璃冷泡壶', 'KITCH-006', 3, 99, 0],
  ['加厚可折叠储物箱', 'HOME-006', 2, 79.90, 24],
  ['迷你电子行李秤', 'TRIP-006', 4, 42, 18],
]

export const productSeed: ManagedProduct[] = entries.map(([name, sku, category, price, stock], index) => ({
  id: `product-${index + 1}`,
  name, sku, category: productCategories[category], price, stock,
  status: index % 4 === 2 ? 'unlisted' : 'listed',
  coverImage: covers[`./covers/${sku}.webp`],
  notes: '',
  updatedAt: new Date(Date.UTC(2026, 10, 17, 8, 0) - index * 3_600_000).toISOString(),
}))
