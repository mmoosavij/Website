const $ = id => document.getElementById(id)
const paths = {
 calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h2m4 0h2M8 17h2',
 moon:'M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z',
 world:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
 down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',right:'M9 6l6 6-6 6',left:'M15 6l-6 6 6 6',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 trend:'M2 18l7-7 4 4 9-10m-7 0h7v7',
 close:'M5 5l14 14M19 5 5 19',menu:'M2 5h20M2 12h20M2 19h20',
 photo:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 bookmark:'M6 3h12v18l-6-4-6 4z'
}
function icon(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const dialog=document.querySelector('dialog')
function show(title,html){
 $('label').textContent=title
 $('panel').innerHTML=html
 if(!dialog.open) dialog.showModal()
 dialog.scrollTop=0
}
$('close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
$('theme').onclick=()=>{
 const dark=document.body.classList.toggle('dark')
 $('theme').setAttribute('aria-pressed',dark)
}
const categories=['صفحه اصلی','اطلاعیه‌ها','اخبار باشگاه','نتایج و مدال‌ها','راهنمای المپیاد','رویدادها','روایت مدال‌آوران','گزارش تصویری','صدا، دوربین، فیلم']
const categoryLabel=p=>categories.slice(1).includes(p.category)?p.category:'آرشیو'
function control(title,action,parent){
 const button=document.createElement('button')
 button.textContent=title
 button.onclick=action
 parent.append(button)
 return button
}
const photo='<div class="placeholder">'+icon('photo')+'</div>'

const local=location.protocol==='file:'
const admin=Boolean($('dashboard'))
let posts=[]
function headers(){
 return {'Content-Type':'application/json','X-Admin':admin?sessionStorage.getItem('news.admin')||'':''}
}
async function api(data){
 const response=await fetch('/api/posts',{headers:headers(),method:data?'POST':'GET',body:JSON.stringify(data)})
 if(admin&&response.status===401)access(false)
 if(!response.ok)throw Error('خطا در ارتباط با سرور')
 return response.json()
}
async function refresh(){
 if(local)posts=JSON.parse(localStorage.getItem('news.posts')||'[]')
 else{
  const result=await api()
  posts=result.posts
  if(admin)access(result.admin)
 }
 render()
}
async function change(action,id,post){
 if(local){
  const list=JSON.parse(localStorage.getItem('news.posts')||'[]')
  const item=list.find(p=>p.id===id)
  if(id && !item)throw Error('Missing story')
  if(action==='delete')list.splice(list.indexOf(item),1)
  else if(action==='view')item.views++
  else if(item)Object.assign(item,post)
  else list.unshift({...post,id:crypto.randomUUID(),created:Date.now(),views:0,mine:true})
  localStorage.setItem('news.posts',JSON.stringify(list))
 }else await api({action,id,post})
 if(action==='view')return
 await refresh()
}
function node(tag,text,parent){
 const el=document.createElement(tag)
 el.textContent=text
 parent.append(el)
 return el
}
function picture(parent,p){
 if(!p.image){parent.innerHTML=photo;return}
 const img=node('img','',parent)
 img.src=p.image
 img.alt=''
}
function date(p){
 return new Date(p.created).toLocaleString('fa-IR',{dateStyle:'medium',timeStyle:'short'})
}
function article(parent,p){
 const box=node('div','',parent)
 box.className='story'
 node('small',categoryLabel(p)+(p.created?' · '+date(p):''),box)
 node('h2',p.title,box)
 if(p.image)picture(box,p)
 node('p',p.body,box)
}
