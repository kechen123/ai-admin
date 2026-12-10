import { recordHandlers } from '@/mocks/design-system/recordHandlers'
import { authHandlers } from '@/mocks/auth/authHandlers'
import { userHandlers } from '@/mocks/users/userHandlers'
import { productHandlers } from '@/mocks/products/productHandlers'
import { categoryHandlers } from '@/mocks/categories/categoryHandlers'
import { roleHandlers } from '@/mocks/roles/roleHandlers'
import { departmentHandlers } from '@/mocks/departments/departmentHandlers'
import { menuHandlers } from '@/mocks/menus/menuHandlers'
import { dictionaryHandlers } from '@/mocks/dictionaries/dictionaryHandlers'
import { operationLogHandlers } from '@/mocks/logs/operationLogHandlers'

export const handlers = [
  ...recordHandlers,
  ...authHandlers,
  ...userHandlers,
  ...productHandlers,
  ...categoryHandlers,
  ...roleHandlers,
  ...departmentHandlers,
  ...menuHandlers,
  ...dictionaryHandlers,
  ...operationLogHandlers,
]
