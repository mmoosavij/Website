let unlocked=false
function access(allowed){
 unlocked=allowed
 $('dashboard').hidden=$('logout').hidden=!allowed
 $('login').hidden=allowed
 if(!allowed){
  sessionStorage.removeItem('news.admin')
  $('items').replaceChildren()
  $('login').reset()
  if(dialog.open)dialog.close()
 }
}
function render(){
 if(!unlocked)return
 const items=$('items')
 items.replaceChildren()
 if(!posts.length)node('p','هنوز خبری ثبت نشده است.',items)
 for(const p of posts){
  const row=node('article','',items)
  const info=node('div','',row)
  node('strong',p.title,info)
  node('small',categoryLabel(p)+' · '+date(p),info)
  control('ویرایش',()=>edit(p),row)
  control('حذف',async()=>{
   if(!confirm('خبر «'+p.title+'» برای همیشه حذف شود؟'))return
   try{await change('delete',p.id)}catch{message()}
  },row).className='danger'
 }
}
function message(){
 $('status').textContent=unlocked?'ارتباط با سرور برقرار نشد.':'دوباره وارد شوید.'
}
$('login').onsubmit=async e=>{
 e.preventDefault()
 $('status').textContent=''
 sessionStorage.setItem('news.admin',$('login').querySelector('input').value.trim())
 try{
  await refresh()
  $('login').reset()
  if(!unlocked)$('status').textContent='کد واردشده صحیح نیست.'
 }catch{access(false);message()}
}
$('logout').onclick=()=>{access(false);$('status').textContent=''}
$('publish').onclick=()=>edit()
if(sessionStorage.getItem('news.admin'))refresh().catch(()=>{access(false);message()})
else access(false)
async function jpeg(file){
 if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>10000000)throw Error()
 const image=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,1280/Math.max(image.width,image.height))
 canvas.width=Math.max(1,image.width*scale)
 canvas.height=Math.max(1,image.height*scale)
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
 image.close()
 for(const quality of [.84,.65,.45,.25]){
  const url=canvas.toDataURL('image/jpeg',quality)
  if(url.length<750000)return url
 }
 throw Error()
}
function edit(p){
 if(!unlocked)return
 show(p?'ویرایش خبر':'ثبت خبر جدید',$('editor').innerHTML)
 const form=$('storyForm'), f=form.elements, submit=form.querySelector('[type=submit]')
 const intro=form.querySelector('.intro')
 intro.textContent='پس از ذخیره، تغییرات برای همه بازدیدکنندگان نمایش داده می‌شود.'

 categories.slice(1).forEach(name=>f.category.add(new Option(name,name)))
 if(p && categoryLabel(p)==='آرشیو')f.category.add(new Option('آرشیو (حفظ دستهٔ قبلی)',p.category))
 f.category.value=p?.category||categories[1]
 f.title.value=p?.title||''
 f.body.value=p?.body||''
 f.urgent.checked=!!p?.urgent
 f.featured.checked=!!p?.featured
 if(p)submit.textContent='ذخیره تغییرات'
 let image=p?.image||''
 const file=$('file'),error=$('error'),preview=$('preview'),pic=$('picture')
 function thumbnail(){
  pic.replaceChildren()
  if(!image)return
  node('img','',pic).src=image
  control('حذف تصویر',()=>{image='';file.value='';thumbnail();preview.replaceChildren()},pic).type='button'
 }
 thumbnail()
 file.onchange=async()=>{
  if(!file.files.length)return
  file.disabled=submit.disabled=true
  error.textContent=''
  try{image=await jpeg(file.files[0]);thumbnail()}
  catch{error.textContent='تصویر معتبر با حجم کمتر از ۱۰ مگابایت انتخاب کنید.';file.value=''}
  finally{file.disabled=submit.disabled=false}
 }
 function values(){
  return {title:f.title.value.trim(),category:f.category.value,body:f.body.value.trim(),urgent:f.urgent.checked,featured:f.featured.checked,image}
 }
 form.oninput=()=>preview.replaceChildren()
 $('review').onclick=()=>{
  if(!form.reportValidity())return
  preview.replaceChildren()
  article(preview,values())
  preview.scrollIntoView({block:'start'})
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const data=values()
  if(!data.title||!data.body){error.textContent='عنوان و متن خبر را بنویسید.';return}
  submit.disabled=true
  try{
   await change('save',p?.id,data)
   dialog.close()
  }catch{error.textContent=!unlocked?'نشست شما پایان یافت. متن را کپی کنید و دوباره وارد شوید.':'ذخیره انجام نشد. اتصال به سرور را بررسی کنید.'}
  finally{submit.disabled=false}
 }
 f.title.focus()
}
