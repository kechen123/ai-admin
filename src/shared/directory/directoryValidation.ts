export function textRule(message: string, valid: (value: string) => boolean) {
  return { message, validator: (_rule: unknown, value: unknown) => valid(String(value ?? '').trim()) }
}
