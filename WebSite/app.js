const bar=(width)=>'<span class="blank" aria-hidden="true" style="width:'+width+'%"></span>'
document.querySelector('time').textContent=new Intl.DateTimeFormat('fa-IR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())
const menu=control('',()=>{
 show('بخش‌ها','')
 categories.forEach((name,i)=>control(name,()=>selectSection(i),$('panel')))
},$('nav'))
menu.innerHTML=icon('menu')
menu.setAttribute('aria-label','منو')
const sections=categories.map((name,i)=>control(name,()=>selectSection(i),$('nav')))
function selectSection(i){
 section=i
 dialog.close()
 sections.forEach((button,id)=>button.classList.toggle('selected',i===id))
 sections[i].scrollIntoView({block:'nearest',inline:'nearest'})
 document.querySelector('.heading h2').textContent=i?categories[i]:'برگزیده‌های صدا دوربین باشگاه'
 document.querySelector('.hero').setAttribute('aria-label',categories[i])
 render()
}
let section=0, slide=0, ticker=0, latest=true
function read(p){
 show(categoryLabel(p),'')
 article($('panel'),p)
 p.views++
 change('view',p.id).catch(()=>{})
}
const filtered=()=>posts.filter(p=>!section||p.category===categories[section])
const highlights=()=>filtered().sort((a,b)=>Number(b.featured)-Number(a.featured))
function renderSlide(index){
 const stories=highlights().slice(0,5)
 const size=stories.length||5
 slide=(index+size)%size
 const p=stories[slide]
 const lead=$('lead')
 lead.replaceChildren()
 if(p){
  const button=control('',()=>read(p),lead)
  picture(button,p)
  const copy=node('div','',button)
  copy.className='copy'
  node('b',categoryLabel(p),copy)
  node('h1',p.title,copy)
  node('p',p.body,copy)
 }else lead.innerHTML=photo+'<div class="copy">'+bar(11)+bar([75,62,81,68,77][slide])+bar(90)+bar(47)+'</div>'
 $('dots').replaceChildren()
 for(let i=0;i<size;i++){
  const dot=control('',()=>renderSlide(i),$('dots'))
  dot.setAttribute('aria-label','اسلاید '+(i+1))
  dot.classList.toggle('on',i===slide)
 }
 document.querySelector('.slider').hidden=size===1
}
$('forward').onclick=()=>renderSlide(slide+1)
$('back').onclick=()=>renderSlide(slide-1)
function cycle(n){
 const list=filtered().filter(p=>p.urgent)
 const size=list.length
 document.querySelector('.ticker').hidden=!size
 $('next').hidden=$('prev').hidden=size<2
 if(!size)return
 ticker=(ticker+n+size)%size
 $('breaking').replaceChildren()
 const p=list[ticker]
 control(p.title,()=>read(p),$('breaking'))
}
$('next').onclick=()=>cycle(1)
$('prev').onclick=()=>cycle(-1)
function tab(value){
 latest=value
 $('latest').classList.toggle('active',latest)
 $('popular').classList.toggle('active',!latest)
 const list=filtered()
 if(!latest)list.sort((a,b)=>b.views-a.views)
 $('feed').replaceChildren()
 ;(latest?[76,64,80,54,71,62,75]:[61,73,55,80,65,58,70]).forEach((n,i)=>{
  const p=list[i]
  if(!p){
   $('feed').insertAdjacentHTML('beforeend','<div class="row">'+bar(10)+bar(n)+'</div>')
   return
  }
  const row=control('',()=>read(p),$('feed'))
  row.className='row'
  node('small',latest?new Date(p.created).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'}):p.views.toLocaleString('fa-IR'),row)
  node('span',p.title,row)
 })
}
function renderTopics(){
 const topics=$('topics')
 topics.replaceChildren()
 if(section)return
 for(const name of [...categories.slice(1),'آرشیو']){
  const list=posts.filter(p=>categoryLabel(p)===name)
  if(!list.length)continue
  const group=node('section','',topics)
  const head=node('div','',group)
  node('h2',name,head)
  control('مشاهده همه',()=>listStories(name,list),head)
  list.slice(0,3).forEach(p=>control(p.title,()=>read(p),group))
 }
}
$('home').onclick=()=>selectSection(0)
function render(){
 const empty=Boolean(section&&!filtered().length)
 $('empty').hidden=!empty
 $('empty').querySelector('h2').textContent=categories[section]
 document.querySelector('.top').hidden=empty
 document.querySelector('.heading').hidden=$('cards').hidden=empty
 renderTopics()
 if(empty){document.querySelector('.ticker').hidden=true;return}
 renderSlide(0)
 ticker=0
 cycle(0)
 tab(latest)
 const list=highlights().slice(0,8)
 $('cards').replaceChildren()
 for(let i=0;i<Math.max(list.length,4);i++){
  const p=list[i], card=node('article','',$('cards'))
  if(!p){card.innerHTML=photo+bar(23)+bar(80)+bar(58);continue}
  const link=control('',()=>read(p),card)
  picture(link,p)
  node('small',categoryLabel(p),link)
  node('strong',p.title,link)
 }
}
function listStories(title,list){
 show(title,'')
 if(!list.length)node('p','هنوز خبری منتشر نشده است.',$('panel'))
 list.forEach(p=>control(p.title,()=>read(p),$('panel')))
}
$('latest').onclick=()=>tab(true)
$('popular').onclick=()=>tab(false)
$('all').onclick=()=>listStories('همه اخبار',filtered())
$('more').onclick=()=>listStories(document.querySelector('.heading h2').textContent,highlights())
$('search').onclick=()=>{
 show('جستجو','<input type="search" aria-label="جستجو" placeholder="جستجو در اخبار و بخش‌ها"><div id="results"></div>')
 const input=$('panel').querySelector('input')
 input.oninput=()=>{
  const results=$('results'),q=input.value.trim()
  results.replaceChildren()
  categories.forEach((name,i)=>{if(name.includes(q))control(name,()=>selectSection(i),results)})
  posts.filter(p=>p.title.includes(q)||p.body.includes(q)).forEach(p=>control(p.title,()=>read(p),results))
  if(!results.children.length)results.textContent='نتیجه‌ای یافت نشد'
 }
 input.oninput()
 input.focus()
}
selectSection(0)
function loadPosts(){
 refresh().catch(()=>{$('breaking').textContent='دریافت خبرها ممکن نیست.'})
}
loadPosts()
window.addEventListener(local?'storage':'focus',()=>{if(!dialog.open)loadPosts()})

