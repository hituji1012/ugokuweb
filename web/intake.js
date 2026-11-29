const form=document.getElementById('form'), result=document.getElementById('result'), button=document.getElementById('submit');
const show=(text,type)=>{result.textContent=text;result.className=type?'result-'+type:''};
form.addEventListener('submit',async(event)=>{
 event.preventDefault();if(button.disabled||!form.reportValidity())return;
 button.disabled=true;show('送信しています…');
 try{
  const config=await fetch('/config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()});
  const data=new FormData(form), body=Object.fromEntries(data);body.consent=data.get('consent')==='on';
  const r=await fetch(config.apiBase+'/requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  const v=await r.json().catch(()=>({}));if(!r.ok){show(v.error??'送信できませんでした。時間をおいて再度お試しください。','error');return}
  form.reset();show(v.id?'ご相談を受け付けました。受付番号：'+v.id:'ご相談を受け付けました。','ok');
 }catch{show('送信できませんでした。時間をおいて再度お試しください。','error')}finally{button.disabled=false}
});
