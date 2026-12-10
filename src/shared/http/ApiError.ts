export class ApiError extends Error {
  readonly field?: string
  /** HTTP 响应状态码（0 表示请求未完成） */
  readonly status: number
  /** 会话类错误的原因标记（expired / invalid 等） */
  readonly reason?: string

  constructor(message: string, field?: string, status = 0, reason?: string) {
    super(message)
    this.field = field
    this.status = status
    this.reason = reason
  }
}
