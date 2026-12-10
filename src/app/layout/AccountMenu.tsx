import { Button, Dropdown } from '@douyinfe/semi-ui-19'
import { Check, ChevronDown, LogOut, Monitor, Moon, Sun, UserRound } from 'lucide-react'
import { useAuth } from '@/app/auth/authContext'
import { setThemeMode, themeLabels, useThemeMode } from '@/app/theme/themePreference'
import type { ThemeMode } from '@/app/theme/themePreference'

const themeIcons = { system: Monitor, light: Sun, dark: Moon }
const modes: ThemeMode[] = ['system', 'light', 'dark']

export function AccountMenu() {
  const { status, user, logout } = useAuth()
  const selected = useThemeMode()
  const signedIn = status === 'authenticated' && user
  const ThemeIcon = themeIcons[selected]

  return (
    <Dropdown trigger="click" position="bottomRight" render={
      <Dropdown.Menu>
        {modes.map((mode) => {
          const Icon = themeIcons[mode]
          return (
            <Dropdown.Item key={mode} icon={<Icon size={16} aria-hidden="true" />} active={mode === selected}
              onClick={() => setThemeMode(mode)}>
              <span className="admin-account-menu__item">
                {themeLabels[mode]}
                {mode === selected ? <><Check size={15} aria-hidden="true" /><span className="admin-account-menu__screen-reader">，当前</span></> : null}
              </span>
            </Dropdown.Item>
          )
        })}
        {signedIn ? <><Dropdown.Divider /><Dropdown.Item icon={<LogOut size={16} aria-hidden="true" />}
          onClick={() => void logout()}>退出</Dropdown.Item></> : null}
      </Dropdown.Menu>
    }>
      <Button className="admin-topbar__account" theme="borderless" type="tertiary"
        aria-label={signedIn ? '账号菜单' : '外观设置'} icon={signedIn ? <UserRound size={16} aria-hidden="true" /> : <ThemeIcon size={16} aria-hidden="true" />}>
        {signedIn ? <span className="admin-topbar__user" title={user.name}>{user.name}</span> : <span className="admin-topbar__user">外观</span>}
        <ChevronDown size={13} aria-hidden="true" />
      </Button>
    </Dropdown>
  )
}
