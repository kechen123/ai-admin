import { useState } from 'react'
import { Button, Input } from '@douyinfe/semi-ui-19'
import { Search } from 'lucide-react'
import { CopyButton } from '@/shared/browser/CopyButton'
import { ComponentExampleHeader } from './ComponentExampleHeader'
import { catalogIcons, iconGroups } from './iconCatalog'

export function IconCatalogPage() {
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('')
  const [selected, setSelected] = useState<(typeof catalogIcons)[number]>()
  const terms = keyword.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const results = catalogIcons.filter(({ name, label, group }) =>
    (!category || group === category) && terms.every((term) => `${name} ${label} ${group}`.toLowerCase().includes(term)))
  const snippet = selected ? `import { ${selected.name} } from 'lucide-react'\n\n<${selected.name} size={20} aria-hidden="true" />` : ''

  return (
    <div className="page">
      <ComponentExampleHeader title="图标集合" description="按用途查找后台常用图标，选择后可复制 React 用法。" />
      <div className="component-example">
        <div className="component-example__actions" role="group" aria-label="图标分类">
          {['', ...iconGroups].map((group) => (
            <Button key={group} type={group === category ? 'primary' : 'tertiary'} aria-pressed={group === category}
              onClick={() => setCategory(group)}>{group || '全部'}</Button>
          ))}
        </div>
        <div className="component-example__tools">
          <Input aria-label="搜索图标" prefix={<Search className="component-example__search-icon" size={16} aria-hidden="true" />}
            placeholder="搜索中文用途或组件名"
            value={keyword} onChange={setKeyword} showClear className="component-example__search" />
          <p className="component-example__status" role="status">共 {results.length} 个图标</p>
        </div>
        {selected ? (
          <section className="component-example__selection" aria-label="所选图标">
            <h2><selected.Icon size={22} aria-hidden="true" />{selected.name}</h2>
            <CopyButton text={snippet} label="复制用法" />
            <pre className="component-example__code"><code>{snippet}</code></pre>
          </section>
        ) : null}
        {results.length ? (
          <div className="icon-catalog" role="group" aria-label="图标结果">
            {results.map(({ name, label, Icon, group }) => (
              <button key={name} type="button" className="icon-catalog__tile" aria-pressed={selected?.name === name}
                title={label} onClick={() => setSelected({ name, label, Icon, group })}>
                <Icon aria-hidden="true" size={22} /><span>{name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="component-example__empty">
            <p>没有找到匹配的图标。</p>
            <Button onClick={() => { setKeyword(''); setCategory('') }}>清除筛选</Button>
          </div>
        )}
      </div>
    </div>
  )
}
