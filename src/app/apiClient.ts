export class ApiError extends Error {
  readonly field?: string

  constructor(message: string, field?: string) {
    super(message)
    this.field = field
  }
}

export async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options)
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new ApiError(error?.message ?? '请求失败，请重试。', error?.field)
  }
  return response.json() as Promise<T>
}

export function sendJson<T>(url: string, method: 'POST' | 'PATCH', body?: unknown) {
  return apiRequest<T>(url, {
    method,
    ...(body === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  })
}
