import { describe, expect, it } from 'vitest'
import { sanitizeRedirect } from './session'

const bs = String.fromCharCode(92)

describe('sanitizeRedirect', () => {
  it('缺失或空白目标回退默认入口', () => {
    expect(sanitizeRedirect(null)).toBe('/')
    expect(sanitizeRedirect(undefined)).toBe('/')
    expect(sanitizeRedirect('')).toBe('/')
    expect(sanitizeRedirect('   ')).toBe('/')
    expect(sanitizeRedirect('', '/users')).toBe('/users')
  })

  it('接受站内路径并保留查询参数与锚点', () => {
    expect(sanitizeRedirect('/users?keyword=a%20b&page=2')).toBe('/users?keyword=a%20b&page=2')
    expect(sanitizeRedirect('/products#stock')).toBe('/products#stock')
    expect(sanitizeRedirect('/users?sort=name#top')).toBe('/users?sort=name#top')
    expect(sanitizeRedirect('/')).toBe('/')
  })

  it('拒绝外部地址与协议相对地址', () => {
    expect(sanitizeRedirect('https://evil.example/path')).toBe('/')
    expect(sanitizeRedirect('http://evil.example')).toBe('/')
    expect(sanitizeRedirect('//evil.example/path')).toBe('/')
    expect(sanitizeRedirect(`/${bs}evil.example`)).toBe('/')
    expect(sanitizeRedirect(`${bs}${bs}evil.example`)).toBe('/')
  })

  it('拒绝带协议、反斜杠混淆与控制字符的目标', () => {
    const controlPath = `/users${String.fromCharCode(7)}name`
    expect(sanitizeRedirect('javascript:alert(1)')).toBe('/')
    expect(sanitizeRedirect(`/path${bs}..${bs}..`)).toBe('/')
    expect(sanitizeRedirect(controlPath)).toBe('/')
    expect(sanitizeRedirect('/users name')).toBe('/users name')
  })

  it('拒绝相对路径与指向登录页的循环回跳', () => {
    expect(sanitizeRedirect('users')).toBe('/')
    expect(sanitizeRedirect('users/list')).toBe('/')
    expect(sanitizeRedirect('/login')).toBe('/')
    expect(sanitizeRedirect('/login/')).toBe('/')
    expect(sanitizeRedirect('/login?redirect=/users')).toBe('/')
    expect(sanitizeRedirect('/users')).toBe('/users')
    expect(sanitizeRedirect('/loginx')).toBe('/loginx')
  })
})
