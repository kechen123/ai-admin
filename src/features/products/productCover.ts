export const productCoverTypes = ['image/jpeg', 'image/png', 'image/webp']
export const productCoverInputLimit = 5 * 1024 * 1024
const coverDataLimit = 64 * 1024
const webpPrefix = 'data:image/webp;base64,'

export function isProductCover(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > coverDataLimit || !value.startsWith(webpPrefix)) return false
  const encoded = value.slice(webpPrefix.length)
  if (encoded.length < 20 || encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false
  const header = atob(encoded.slice(0, 16))
  return header.startsWith('RIFF') && header.endsWith('WEBP')
}
