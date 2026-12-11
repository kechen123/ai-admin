const $ = id => document.getElementById(id)
const variant = document.documentElement.dataset.variant
const icons = {
  box:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9"/>',
  sidebar:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
  moon:'<path d="M20 15a8 8 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z"/>',
  filter:'<path d="M4 6h16M7 12h10m-7 6h4"/>',
  views:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16m-10 0v9"/>',
  columns:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M12 5v14"/>',
  sort:'<path d="M5 6h14M5 12h10M5 18h6m5-2 2 2 3-3"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  chevron:'<path d="m8 10 4 4 4-4"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm6 11v-7h6v7"/>',
  folder:'<path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  users:'<circle cx="10" cy="8" r="3"/><path d="M4 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-14a3 3 0 0 1 0 6m1 3a4 4 0 0 1 2 3v2"/>',
  shield:'<path d="m12 3 7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6Z"/><path d="m9 12 2 2 4-4"/>',
  tree:'<rect x="9" y="3" width="6" height="5" rx="1"/><path d="M12 8v5m-6 3v-3h12v3"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/>',
  list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
}
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>'
const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])
const categories = ['办公文具','数码配件','家居日用','餐厨用品','出行收纳','桌面家具']
const statuses = {listed:'上架',unlisted:'下架'}
const initialQuery = {keyword:'',category:'',status:'',sort:'updatedAt:desc'}
const sortLabels = {'updatedAt:desc':'最近更新','updatedAt:asc':'最早更新','stock:asc':'库存从低到高','stock:desc':'库存从高到低','price:asc':'售价从低到高','price:desc':'售价从高到低','name:asc':'商品名称升序','name:desc':'商品名称降序','sku:asc':'SKU 升序','sku:desc':'SKU 降序','category:asc':'分类升序','category:desc':'分类降序','status:asc':'先看已上架','status:desc':'先看已下架'}
const columns = {sku:'SKU',category:'分类',price:'售价',stock:'库存',updatedAt:'更新时间'}
const price = new Intl.NumberFormat('zh-CN',{style:'currency',currency:'CNY'})
const date = new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const nav = [
  ['','首页','/','home'],['业务管理','商品管理','/products','box'],['','分类管理','/categories','folder'],
  ['系统管理','用户管理','/users','users'],['','角色管理','/system/roles','shield'],['','部门管理','/system/departments','tree'],
  ['','菜单管理','/system/menus','views'],['','数据字典','/system/dictionaries','list'],['','操作日志','/system/operation-logs','list'],
  ['工具','设计系统','/design-system','columns'],
]
const read = (key,fallback) => {
  try { return JSON.parse(localStorage.getItem('ai-admin-v2-prototype:'+key)) ?? fallback }
  catch { return fallback }
}
const save = (key,value) => {
  try { localStorage.setItem('ai-admin-v2-prototype:'+key,JSON.stringify(value)) } catch {}
}
let products = window.productSeed.map(product => ({...product}))
let query = {...initialQuery}
let hidden = read('columns',[])
let views = read('views',[])
let activeView = ''
let selected = new Set()
let page = 1
let pageSize = 10
let count = 0
let matching = []
let toastTimer
let trigger
let menuTrigger
let menuPanel

function goQuery(changes) {
  query = {...query,...changes}
  activeView = ''
  page = 1
  selected.clear()
  sync()
}
function sync() {
  $('keyword').value = query.keyword
  $('category').value = query.category
  $('status').value = query.status
  $('view-name').textContent = activeView || '个人视图'
  $('sort').title = sortLabels[query.sort]
  render()
}
function productLink(product) {
  const destination = new URL(location.href)
  destination.searchParams.set('record',product.id)
  return '<a class="item" href="' + e(destination.href) + '" data-detail="' + e(product.id) + '">' +
    '<span class="marker">' + icon('box') + '</span><span>' + e(product.name) +
    (variant === 'b' || hidden.includes('sku') ? '' : '<small>' + e(product.sku) + '</small>') + '</span></a>'
}
function render() {
  const [sort,direction] = query.sort.split(':')
  const word = query.keyword.trim().toLocaleLowerCase()
  matching = products.filter(product => (
    (!word || [product.name,product.sku].some(value => value.toLocaleLowerCase().includes(word))) &&
    (!query.category || query.category === product.category) && (!query.status || query.status === product.status)
  )).sort((a,b) => {
    const delta = typeof a[sort] === 'number' ? a[sort] - b[sort] : String(a[sort]).localeCompare(String(b[sort]),'zh-CN')
    return (direction === 'asc' ? delta : -delta)
  })
  count = matching.length
  const pageCount = Math.max(1,Math.ceil(count/pageSize))
  page = Math.min(page,pageCount)
  const start = (page-1)*pageSize
  const visible = matching.slice(start,start+pageSize)
  const keys = ['sku','category','price','stock','updatedAt'].filter(key => !hidden.includes(key) && (key !== 'sku' || variant === 'b'))
  const check = '<input type="checkbox" id="check-page" aria-label="选择当前页商品">'
  const numberClass = key => ['stock','price'].includes(key) ? ' class="number"' : ''
  $('head').innerHTML = '<tr><th scope="col" class="check-cell">'+check+'</th><th scope="col" class="item-cell">商品'+
    (variant !== 'b' && !hidden.includes('sku') ? ' / SKU' : '')+'</th>'+
    keys.map(key=>'<th scope="col"'+(key==='stock'?' class="number stock-heading"':numberClass(key))+'>'+columns[key]+'</th>').join('')+
    '<th scope="col">状态</th><th scope="col" class="row-action">操作</th></tr>'
  $('rows').innerHTML = visible.map(product => {
    const values = {
      sku:'<span class="muted">'+e(product.sku)+'</span>',
      category:e(product.category),price:price.format(product.price),
      stock:'<span class="stock-cell">'+product.stock+'<span class="stock-status">'+
        (product.stock === 0 ? '<span class="tag danger">缺货</span>' : product.stock < 10 ? '<span class="tag warn">低库存</span>' : '')+'</span></span>',
      updatedAt:'<span class="muted">'+e(date.format(new Date(product.updatedAt)))+'</span>',
    }
    return '<tr data-selected="'+selected.has(product.id)+'"><td class="check-cell"><input type="checkbox" data-select="'+e(product.id)+
      '" aria-label="选择 '+e(product.name)+'"'+(selected.has(product.id)?' checked':'')+'></td><td>'+productLink(product)+'</td>'+
      keys.map(key=>'<td'+numberClass(key)+'>'+values[key]+'</td>').join('')+
      '<td><span class="tag '+(product.status==='listed'?'ok':'')+'">'+statuses[product.status]+'</span></td>'+
      '<td class="row-action"><button class="quiet" aria-label="编辑 '+e(product.name)+'" data-edit="'+e(product.id)+'">编辑</button>'+
      '<button class="icon" title="更多操作" aria-label="更多操作 '+e(product.name)+'" data-row-menu="'+e(product.id)+'">'+icon('more')+'</button></td></tr>'
  }).join('') || '<tr><td class="empty" colspan="'+(keys.length+4)+'">没有符合条件的商品</td></tr>'
  $('check-page').disabled = !visible.length
  $('check-page').checked = visible.length > 0 && visible.every(product=>selected.has(product.id))
  $('check-page').indeterminate = !$('check-page').checked && visible.some(product=>selected.has(product.id))
  $('check-page').onchange = event => {
    visible.forEach(product=>event.target.checked ? selected.add(product.id) : selected.delete(product.id))
    render()
    $('check-page').focus()
  }
  $('batch').hidden = selected.size === 0
  $('selected').textContent = '已选择 '+selected.size+' 件'
  const chips = [['keyword','关键词',query.keyword],['category','分类',query.category],['status','状态',statuses[query.status]]].filter(([, ,value])=>value)
  $('conditions').hidden = !chips.length
  $('conditions').innerHTML = chips.map(([key,label,value])=>'<button class="chip" data-remove="'+key+'" aria-label="移除'+e(label)+'条件">'+e(label)+' · '+e(value)+icon('close')+'</button>').join('')+
    (chips.length ? '<button class="quiet" data-remove="all">重置筛选</button>' : '')
  $('count').textContent = count ? '第 '+(start+1)+'–'+(start+visible.length)+' 条，共 '+count+' 件商品' : '共 0 件商品'
  $('pages').innerHTML = '<button class="quiet" data-page="'+(page-1)+'" aria-label="上一页"'+(page===1?' disabled':'')+'>‹</button>'+
    Array.from({length:pageCount},(_,i)=>'<button class="quiet" data-page="'+(i+1)+'" aria-label="第 '+(i+1)+' 页"'+(i+1===page?' aria-current="page"':'')+'>'+(i+1)+'</button>').join('')+
    '<button class="quiet" data-page="'+(page+1)+'" aria-label="下一页"'+(page===pageCount?' disabled':'')+'>›</button>'
}
function message(text) {
  clearTimeout(toastTimer)
  $('feedback').textContent = text
  $('feedback').hidden = false
  toastTimer = setTimeout(()=>{$('feedback').hidden = true},2600)
}
function closeMenu(restoreFocus = false) {
  if (!menuTrigger) return
  menuTrigger.setAttribute('aria-expanded','false')
  menuPanel.hidden = true
  if (restoreFocus) menuTrigger.focus()
  menuTrigger = menuPanel = undefined
}
function popup(button,panel) {
  if (menuTrigger === button) return closeMenu(true)
  closeMenu()
  menuTrigger = button
  menuPanel = panel
  panel.hidden = false
  button.setAttribute('aria-expanded','true')
  panel.querySelector('button:not(:disabled), select, input')?.focus()
}
function showDialog(title, body, {sheet=false, from=document.activeElement}={}) {
  trigger = from
  const dialog = $('overlay')
  dialog.className = sheet ? 'sheet' : ''
  dialog.innerHTML = '<header><h2 id="dialog-title">'+e(title)+'</h2><button class="icon" id="close-dialog" title="关闭" aria-label="关闭">'+icon('close')+'</button></header><div class="dialog-body">'+body+'</div>'
  $('close-dialog').onclick = ()=>dialog.close()
  if (!dialog.open) dialog.showModal()
  $('close-dialog').focus()
}
function updateRecordURL(id) {
  const url = new URL(location.href)
  if (id) url.searchParams.set('record',id)
  else url.searchParams.delete('record')
  history.replaceState(null,'',url)
}
function detail(id, from) {
  const product = products.find(item=>item.id===id)
  if (!product) return
  updateRecordURL(id)
  showDialog('商品详情','<dl>'+Object.entries({
    商品名称:product.name,SKU:product.sku,分类:product.category,售价:price.format(product.price),库存:product.stock,
    状态:statuses[product.status],更新时间:date.format(new Date(product.updatedAt)),备注:product.notes || '—',
  }).map(([key,value])=>'<dt>'+e(key)+'</dt><dd>'+e(value)+'</dd>').join('')+'</dl><div class="dialog-actions"><button class="primary" id="edit-detail">编辑商品</button></div>',
  {sheet:true,from})
  $('edit-detail').onclick = ()=>editor(product,from)
}
function editor(product, from) {
  showDialog(product?'编辑商品':'新增商品','<form id="editor"><div class="fields">'+
    '<label>商品名称<input name="name" required minlength="2" value="'+e(product?.name)+'"></label>'+
    '<label>SKU<input name="sku" required value="'+e(product?.sku)+'"></label>'+
    '<label>分类<select name="category">'+options(categories,product?.category)+'</select></label>'+
    '<label>商品状态<select name="status">'+Object.entries(statuses).map(([key,label])=>option(key,label,product?.status)).join('')+'</select></label>'+
    '<label>售价<input name="price" type="number" min="0" step=".01" required value="'+e(product?.price)+'"></label>'+
    '<label>库存<input name="stock" type="number" min="0" step="1" required value="'+e(product?.stock)+'"></label>'+
    '</div><label>备注<input name="notes" value="'+e(product?.notes)+'"></label>'+
    '<div class="dialog-actions"><button type="button" id="cancel-edit">取消</button><button type="submit" class="primary">保存</button></div></form>',{sheet:true,from})
  const form = $('editor')
  form.elements.name.focus()
  $('cancel-edit').onclick = ()=>$('overlay').close()
  form.onsubmit = event => {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(form))
    if (products.some(item=>item.id!==product?.id && item.sku===values.sku.trim())) {
      form.elements.sku.setCustomValidity('该 SKU 已存在')
      form.elements.sku.reportValidity()
      form.elements.sku.oninput = ()=>form.elements.sku.setCustomValidity('')
      return
    }
    const entry = {...product,...values,name:values.name.trim(),sku:values.sku.trim(),id:product?.id ?? 'local-'+Date.now(),price:Number(values.price),stock:Number(values.stock),updatedAt:new Date().toISOString()}
    products = product ? products.map(item=>item.id===entry.id?entry:item) : [entry,...products]
    $('overlay').close()
    render()
    message(product?'已保存商品':'已新增商品')
  }
}
function option(key,label,selectedKey) {
  return '<option value="'+e(key)+'"'+(key===selectedKey?' selected':'')+'>'+e(label)+'</option>'
}
function options(values,selectedKey) {
  return values.map(value=>option(value,value,selectedKey)).join('')
}
function confirm(title,description,action,label='确认',from) {
  showDialog(title,'<p>'+e(description)+'</p><div class="dialog-actions"><button id="abort">取消</button><button id="confirm" class="primary">'+e(label)+'</button></div>',{from})
  $('abort').onclick = ()=>$('overlay').close()
  $('confirm').onclick = ()=>{
    $('overlay').close()
    action()
  }
}

$('navigation').innerHTML = nav.map(([group,title,url,mark])=>(group?'<p class="nav-group">'+group+'</p>':'')+
  '<a class="nav-link" href="'+(url==='/products'?e(location.href):url)+'" title="'+title+'"'+(url==='/products'?' aria-current="page"':'')+'>'+
  icon(mark)+'<span>'+title+'</span></a>').join('')
document.querySelectorAll('[data-icon]').forEach(node=>node.innerHTML=icon(node.dataset.icon))
function showTooltip(button) {
  const tip = $('tooltip')
  if (!button?.title || $('overlay').open) return
  tip.textContent = button.title
  tip.hidden = false
  const bounds = button.getBoundingClientRect()
  const left = bounds.left + bounds.width/2 - tip.offsetWidth/2
  tip.style.left = Math.max(4,Math.min(left,innerWidth-tip.offsetWidth-4))+'px'
  const top = bounds.bottom + 4 + tip.offsetHeight < innerHeight ? bounds.bottom + 4 : bounds.top - tip.offsetHeight - 4
  tip.style.top = top+'px'
}
function hideTooltip() { $('tooltip').hidden = true }
document.addEventListener('focusin',event=>showTooltip(event.target.closest('button.icon[title]')))
document.addEventListener('focusout',hideTooltip)
document.addEventListener('pointerover',event=>{
  const button = event.target.closest('button.icon[title]')
  if (button && !button.contains(event.relatedTarget)) showTooltip(button)
})
document.addEventListener('pointerout',event=>{
  const button = event.target.closest('button.icon[title]')
  if (button && !button.contains(event.relatedTarget)) hideTooltip()
})
document.addEventListener('scroll',hideTooltip,true)
$('category').innerHTML = option('','全部分类') + options(categories)
$('status').innerHTML = option('','全部状态') + Object.entries(statuses).map(([key,label])=>option(key,label)).join('')
if (variant === 'c') document.querySelector('.toolbar').append($('filters'))
$('filter').onclick = () => popup($('filter'),$('filters'))
$('filters').hidden = variant !== 'b'
$('filters').onsubmit = event => {
  event.preventDefault()
  goQuery({category:$('category').value,status:$('status').value})
  closeMenu(true)
}
if (variant === 'b') {
  $('category').onchange = $('status').onchange = () => goQuery({category:$('category').value,status:$('status').value})
}
$('keyword').oninput = event => {
  if (!event.isComposing) goQuery({keyword:event.target.value})
}
$('keyword').oncompositionend = event => goQuery({keyword:event.target.value})
$('sort').onclick = () => {
  $('sort-panel').innerHTML = Object.entries(sortLabels).map(([key,label])=>'<button data-sort="'+key+'" aria-pressed="'+(key===query.sort)+'">'+label+'</button>').join('')
  popup($('sort'),$('sort-panel'))
}
$('columns').onclick = () => {
  $('columns-panel').innerHTML = Object.entries(columns).map(([key,label])=>'<label><input type="checkbox" data-column="'+key+'"'+(!hidden.includes(key)?' checked':'')+'>'+label+'</label>').join('')
  popup($('columns'),$('columns-panel'))
}
$('views').onclick = () => {
  $('views-panel').innerHTML = '<button data-view="">默认视图</button>'+views.map(view=>
    '<button data-view="'+e(view.name)+'" aria-pressed="'+(activeView===view.name)+'">'+e(view.name)+'</button>').join('')+
    '<hr><button id="save-view">保存当前视图</button>'+(views.length?'<button id="manage-views">管理视图</button>':'')
  popup($('views'),$('views-panel'))
}
$('more').onclick = ()=>popup($('more'),$('more-panel'))
$('restore').onclick = () => {
  closeMenu(true)
  confirm('恢复演示数据','本原型中对商品的修改将被还原。',()=>{
    products=window.productSeed.map(product=>({...product}))
    goQuery(initialQuery)
    message('已恢复演示数据')
  },'恢复',$('more'))
}
$('add').onclick = ()=>editor(undefined,$('add'))
$('overlay').addEventListener('close',()=>{
  if ($('overlay').open) return
  if (new URL(location.href).searchParams.has('record')) updateRecordURL()
  if (trigger?.isConnected) trigger.focus()
  else $('add').focus()
})
$('page-size').onchange = event => {pageSize=Number(event.target.value);page=1;selected.clear();render()}
$('clear-selection').onclick = ()=>{selected.clear();render();$('check-page').focus()}
for (const [status,id] of [['listed','batch-list'],['unlisted','batch-unlist']]) {
  $(id).onclick = ()=>confirm('批量'+statuses[status],'将更新已选 '+selected.size+' 件商品的状态。',()=>{
    products = products.map(product=>selected.has(product.id)?{...product,status,updatedAt:new Date().toISOString()}:product)
    selected.clear()
    render()
    $('check-page').focus()
    message('已批量'+statuses[status])
  },statuses[status])
}
$('favorite').setAttribute('aria-pressed',String(read('favorite',false)))
$('favorite').onclick = () => {
  const next = $('favorite').getAttribute('aria-pressed')!=='true'
  $('favorite').setAttribute('aria-pressed',next)
  save('favorite',next)
  message(next?'已收藏此页':'已取消收藏')
}
$('theme').onclick = () => {
  const theme = document.documentElement.dataset.theme==='dark'?'light':'dark'
  document.documentElement.dataset.theme=theme
  const url=new URL(location.href)
  url.searchParams.set('theme',theme)
  history.replaceState(null,'',url)
}
$('collapse').onclick = () => {
  if (document.body.classList.contains('nav-open')) {
    document.body.classList.remove('nav-open')
    $('mobile-nav').focus()
    return
  }
  const collapsed = document.body.classList.toggle('collapsed')
  const label = collapsed?'展开侧栏':'收起侧栏'
  $('collapse').title=label
  $('collapse').setAttribute('aria-label',label)
}
$('mobile-nav').onclick = ()=>{
  document.body.classList.toggle('nav-open')
  document.querySelector('.nav-link').focus()
}
$('global').onclick = () => {
  showDialog('搜索页面','<label>搜索页面<input id="nav-search" placeholder="输入页面名称"></label><div id="nav-results"></div>')
  const filter = () => {
    $('nav-results').innerHTML = nav.filter(([,name])=>name.includes($('nav-search').value)).map(([,name,url])=>'<a href="'+(url==='/products'?e(location.href):url)+'">'+name+'</a>').join('') || '<p>没有匹配页面</p>'
  }
  $('nav-search').oninput=filter
  filter()
  $('nav-search').focus()
}
document.addEventListener('keydown',event=>{
  if (event.key==='Escape') {
    if (menuTrigger) { event.preventDefault();closeMenu(true) }
    else if (document.body.classList.contains('nav-open')) {
      document.body.classList.remove('nav-open')
      $('mobile-nav').focus()
    }
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='k' && !$('overlay').open) {
    event.preventDefault()
    closeMenu()
    $('global').click()
  }
})
document.addEventListener('change',event=>{
  const target=event.target
  if (target.dataset.select) {
    if (target.checked) selected.add(target.dataset.select)
    else selected.delete(target.dataset.select)
    render()
    document.querySelector('[data-select="'+CSS.escape(target.dataset.select)+'"]')?.focus()
  }
  if (target.dataset.column) {
    hidden=target.checked?hidden.filter(key=>key!==target.dataset.column):[...hidden,target.dataset.column]
    save('columns',hidden)
    activeView=''
    sync()
  }
})
document.addEventListener('click',event=>{
  const target=event.target.closest('button,a')
  if (target?.matches('[data-remove]')) {
    const key=target.dataset.remove
    goQuery(key==='all'?{keyword:'',category:'',status:''}:{[key]:''})
    const next = $('conditions').querySelector('button') ?? $('keyword')
    next.focus()
  }
  if (target?.matches('[data-page]')) {
    page=Number(target.dataset.page)
    selected.clear()
    render()
    $('pages').querySelector('[aria-current=page]').focus()
  }
  if (target?.matches('[data-sort]')) {
    goQuery({sort:target.dataset.sort})
    closeMenu(true)
  }
  if (target?.matches('[data-view]')) {
    const view = views.find(item=>item.name===target.dataset.view)
    query={...(view?.query ?? initialQuery)}
    hidden=[...(view?.hidden ?? [])]
    activeView=view?.name ?? ''
    page=1
    selected.clear()
    sync()
    closeMenu(true)
  }
  if (target?.id==='save-view') {
    closeMenu(true)
    showDialog('保存当前视图','<form id="view-form"><label>视图名称<input name="viewName" required maxlength="32"></label><div class="dialog-actions"><button class="primary">保存视图</button></div></form>',{from:$('views')})
    const input=$('view-form').elements.viewName
    input.focus()
    input.oninput=()=>input.setCustomValidity('')
    $('view-form').onsubmit = formEvent => {
      formEvent.preventDefault()
      const name=input.value.trim()
      if (!name || views.some(view=>view.name===name)) {
        input.setCustomValidity(name?'该视图名称已存在':'请输入视图名称')
        input.reportValidity()
        return
      }
      views=[...views,{name,query:{...query},hidden:[...hidden]}]
      save('views',views)
      activeView=name
      sync()
      $('overlay').close()
      message('已保存视图')
    }
  }
  if (target?.id==='manage-views') {
    closeMenu(true)
    showDialog('管理视图',views.map(view=>'<p>'+e(view.name)+' <button data-delete-view="'+e(view.name)+'">移除</button></p>').join(''),{from:$('views')})
  }
  if (target?.matches('[data-delete-view]')) {
    const name=target.dataset.deleteView
    views=views.filter(view=>view.name!==name)
    save('views',views)
    if (activeView===name) {activeView='';sync()}
    $('overlay').close()
    message('已移除视图')
  }
  if (target?.matches('[data-detail]') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault()
    detail(target.dataset.detail,target)
  }
  if (target?.matches('[data-edit]')) editor(products.find(product=>product.id===target.dataset.edit),target)
  if (target?.matches('[data-row-menu]')) {
    const product = products.find(item=>item.id===target.dataset.rowMenu)
    showDialog('商品操作','<p>'+e(product.name)+'</p><div class="dialog-actions"><button id="delete-product">删除商品</button></div>',{from:target})
    $('delete-product').onclick = ()=>confirm('删除商品','删除「'+product.name+'」后，该商品将从原型列表移除。',()=>{
      products=products.filter(item=>item.id!==product.id)
      selected.delete(product.id)
      render()
      message('已删除商品')
    },'删除',target)
  }
  if (menuTrigger && !menuTrigger.contains(event.target) && !menuPanel.contains(event.target)) closeMenu()
})
sync()
const record = new URL(location.href).searchParams.get('record')
if (record) detail(record,$('add'))
