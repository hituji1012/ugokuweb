const form=document.getElementById('form'), result=document.getElementById('result'), button=document.getElementById('submit');
const show=(text,type)=>{result.textContent=text;result.className=type?'result-'+type:''};
form.addEventListener('submit',async(event)=>{
 event.preventDefault();if(button.disabled||!form.reportValidity())return;
 const data=new FormData(form), body=Object.fromEntries(data);
 const goal=body.visitorGoal?.trim();
 delete body.visitorGoal;
 const description=body.description.trim();
 if(description.length<15){show('「伝えたい内容」を15文字以上で入力してください。','error');form.elements.description.focus();return}
 body.description=goal?description+'\n\n見た人にしてほしいこと：'+goal:description;
 if(body.description.length>1600){show('「伝えたい内容」と「見た人にしてほしいこと」を少し短くしてください。','error');form.elements.description.focus();return}
 body.consent=data.get('consent')==='on';
 button.disabled=true;show('送信しています…');
 try{
  const config=await fetch('/config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()});
  const r=await fetch(config.apiBase+'/requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  const v=await r.json().catch(()=>({}));if(!r.ok){show(v.error??'送信できませんでした。時間をおいて再度お試しください。','error');return}
  form.reset();show(v.id?'ご相談を受け付けました。受付番号：'+v.id:'ご相談を受け付けました。','ok');
 }catch{show('送信できませんでした。時間をおいて再度お試しください。','error')}finally{button.disabled=false}
});
