const API=window.API_BASE_URL;let token=localStorage.getItem('wa_token')||'',activePhone='';const $=id=>document.getElementById(id);
async function api(path,opts={}){const headers={...(opts.headers||{}),Authorization:'Bearer '+token};const r=await fetch(API+path,{...opts,headers});const d=await r.json().catch(()=>({error:'Bad response'}));if(!r.ok)throw Error(d.error||'Request failed');return d}
function logged(on){$('loginPanel').classList.toggle('hidden',on);$('appPanel').classList.toggle('hidden',!on);$('logout').classList.toggle('hidden',!on)}
$('loginForm').onsubmit=async e=>{e.preventDefault();try{const r=await fetch(API+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('username').value,password:$('password').value})});const d=await r.json();if(!r.ok)throw Error(d.error);token=d.token;localStorage.setItem('wa_token',token);logged(true);loadConversations()}catch(x){$('loginError').textContent=x.message}};
$('logout').onclick=()=>{token='';localStorage.removeItem('wa_token');logged(false)};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.view').forEach(x=>x.classList.toggle('hidden',x.id!==b.dataset.tab));if(b.dataset.tab==='history')loadCampaigns()});
function date(v){try{const d=v?.toDate?v.toDate():new Date(v);return isNaN(d)?'':d.toLocaleString()}catch{return ''}}
async function loadConversations(){try{const a=await api('/api/conversations');$('conversationList').innerHTML='';if(!a.length){$('conversationList').textContent='No incoming messages yet.';return}a.forEach(c=>{const b=document.createElement('button');b.className='conversation '+(activePhone===c.phone?'selected':'');const strong=document.createElement('strong');strong.textContent=c.contactName||c.phone;const small=document.createElement('small');small.textContent=c.lastMessage||'';b.append(strong,small);b.onclick=()=>select(c.phone,c.contactName||c.phone);$('conversationList').append(b)})}catch(e){$('conversationList').textContent=e.message}}
async function select(phone,name){activePhone=phone;$('chatHeader').textContent=name+' · '+phone;$('replyText').disabled=false;$('replySend').disabled=false;await loadMessages();loadConversations()}
async function loadMessages(){if(!activePhone)return;try{const a=await api('/api/conversations/'+encodeURIComponent(activePhone)+'/messages');$('messages').innerHTML='';a.forEach(m=>{const b=document.createElement('div');b.className='bubble '+(m.direction==='outbound'?'outbound':'inbound');b.textContent=m.text||m.type;const s=document.createElement('small');s.textContent=(m.direction||'')+' · '+(m.status||'received')+' · '+date(m.createdAt);b.append(s);$('messages').append(b)});$('messages').scrollTop=$('messages').scrollHeight}catch(e){$('replyStatus').textContent=e.message}}
$('replyForm').onsubmit=async e=>{e.preventDefault();const text=$('replyText').value.trim();if(!text||!activePhone)return;$('replySend').disabled=true;try{await api('/api/reply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone:activePhone,text})});$('replyText').value='';$('replyStatus').textContent='Sent';await loadMessages();await loadConversations()}catch(x){$('replyStatus').textContent=x.message}finally{$('replySend').disabled=false}};
$('newMessageForm').onsubmit=async e=>{
  e.preventDefault();
  const phone=$('newMessagePhone').value.trim();
  const text=$('newMessageText').value.trim();
  if(!phone||!text)return;

  const btn=$('newMessageSend');
  btn.disabled=true;
  btn.textContent='Sending...';
  $('newMessageResult').textContent='Sending message...';

  try{
    const d=await api('/api/reply',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({phone,text})
    });
    $('newMessageResult').textContent='Message accepted by WhatsApp API. Message ID: '+(d.messageId||'Unavailable');
    $('newMessageText').value='';
    await loadConversations();
  }catch(x){
    $('newMessageResult').textContent='Message failed: '+x.message;
  }finally{
    btn.disabled=false;
    btn.textContent='Send Message';
  }
};

$('refreshConversations').onclick=loadConversations;


function updateCampaignHeader(){
  const type=$('campaignHeaderType').value;

  $('textHeaderSection').classList.toggle('hidden',type!=='text');
  $('imageHeaderSection').classList.toggle('hidden',type!=='image');
  $('videoHeaderSection').classList.toggle('hidden',type!=='video');
  $('headerUploadSection').classList.toggle('hidden',!['image','video'].includes(type));

  $('headerMediaId').value='';
  $('headerUploadStatus').textContent='No media uploaded yet.';
}

$('campaignHeaderType').onchange=updateCampaignHeader;

['campaignImage','campaignVideo'].forEach(id=>{
  $(id).onchange=()=>{
    $('headerMediaId').value='';
    $('headerUploadStatus').textContent='New file selected. Upload it before sending.';
  };
});

$('uploadCampaignHeader').onclick=async()=>{
  const type=$('campaignHeaderType').value;
  const file=type==='image'
    ? $('campaignImage').files[0]
    : $('campaignVideo').files[0];

  if(!file){
    $('headerUploadStatus').textContent='Please select a file first.';
    return;
  }

  const allowed=type==='image'
    ? ['image/jpeg','image/png']
    : ['video/mp4'];

  if(!allowed.includes(file.type)){
    $('headerUploadStatus').textContent='Unsupported file type.';
    return;
  }

  const btn=$('uploadCampaignHeader');
  btn.disabled=true;
  btn.textContent='Uploading to Meta...';
  $('headerUploadStatus').textContent='Uploading. Please wait...';

  try{
    const form=new FormData();
    form.append('file',file);

    const result=await api('/api/media/header',{
      method:'POST',
      body:form
    });

    $('headerMediaId').value=result.mediaId;
    $('headerUploadStatus').textContent=
      'Upload successful. Media ID: '+result.mediaId;

  }catch(err){
    $('headerUploadStatus').textContent='Upload failed: '+err.message;
  }finally{
    btn.disabled=false;
    btn.textContent='Upload Header to WhatsApp';
  }
};

$('campaignForm').onsubmit=async e=>{
  e.preventDefault();

  const type=$('campaignHeaderType').value;

  if(type==='text'&&!$('campaignHeaderText').value.trim()){
    $('campaignResult').textContent='Please enter the text header.';
    return;
  }

  if(['image','video'].includes(type)&&!$('headerMediaId').value){
    $('campaignResult').textContent='Please upload your selected header media first.';
    return;
  }

  $('campaignResult').textContent='Sending campaign... keep page open';

  try{
    const d=await api('/api/campaigns/send',{
      method:'POST',
      body:new FormData(e.currentTarget)
    });

    $('campaignResult').textContent=JSON.stringify(d,null,2);
  }catch(x){
    $('campaignResult').textContent='Error: '+x.message;
  }
};

updateCampaignHeader();

async function loadCampaigns(){try{const a=await api('/api/campaigns');$('campaignHistory').innerHTML='';a.forEach(c=>{const p=document.createElement('p');p.textContent=`${c.name||c.templateName} — sent ${c.sent||0}, skipped ${c.skipped||0}, failed ${c.failed||0} — ${date(c.createdAt)}`;$('campaignHistory').append(p)});if(!a.length)$('campaignHistory').textContent='No campaigns.'}catch(e){$('campaignHistory').textContent=e.message}}
$('refreshCampaigns').onclick=loadCampaigns;if(token){logged(true);loadConversations().catch(()=>{token='';logged(false)})}
