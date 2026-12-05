import {isSupabaseConfigured, request, authRequest, escapeHTML, queryString, configuredMessage} from "./supabase-api.js";

const SESSION_KEY="sovereign-county-staff-session";
const loginView=document.querySelector("#login-view");
const workbench=document.querySelector("#workbench");
const setupWarning=document.querySelector("#setup-warning");
const loginMessage=document.querySelector("#login-message");
const workspaceMessage=document.querySelector("#workspace-message");
const tabs=document.querySelector("#admin-tabs");
let session=null;
let profile=null;
let activeView="settings";
let recordsByTable={};

const viewDefinitions={
  roadmap_items:{title:"Roadmap",permission:"roadmap",sort:"sort_order.asc,created_at.asc",fields:[
    {key:"area",label:"Work area",type:"text",required:true},{key:"title",label:"Title",type:"text",required:true},{key:"description",label:"Description",type:"textarea",required:true},{key:"status",label:"Status",type:"select",options:[["planned","Planned"],["in-progress","In progress"],["complete","Complete"]]},{key:"progress",label:"Completion (%)",type:"number",min:0,max:100},{key:"sort_order",label:"Display order",type:"number"}
  ]},
  field_notes:{title:"Daily reports",permission:"field_notes",sort:"entry_date.desc,created_at.desc",fields:[
    {key:"entry_date",label:"Report date",type:"date",required:true},{key:"category",label:"Category",type:"text",required:true},{key:"title",label:"Title",type:"text",required:true},{key:"body",label:"Report",type:"textarea",required:true},{key:"tag",label:"Status tag",type:"text"},{key:"kind",label:"Accent",type:"select",options:[["","Standard"],["fix","Fix"],["note","Note"]]},{key:"is_published",label:"Visible on public site",type:"checkbox"}
  ]},
  journal_posts:{title:"Journal",permission:"journal",sort:"entry_date.desc,created_at.desc",fields:[
    {key:"entry_date",label:"Post date",type:"date",required:true},{key:"category",label:"Category",type:"text",required:true},{key:"title",label:"Title",type:"text",required:true},{key:"body",label:"Post",type:"textarea",required:true},{key:"is_published",label:"Visible on public site",type:"checkbox"}
  ]}
  ,
  known_issues:{title:"Known issues",permission:"known_issues",sort:"sort_order.asc,updated_at.desc",fields:[
    {key:"entry_date",label:"Date reported",type:"date",required:true},{key:"category",label:"Category",type:"text",required:true},{key:"title",label:"Issue title",type:"text",required:true},{key:"description",label:"Details",type:"textarea",required:true},{key:"status",label:"Status",type:"select",options:[["reported","Reported"],["investigating","Investigating"],["identified","Identified"],["in_progress","In progress"],["monitoring","Monitoring"],["resolved","Resolved"]]},{key:"sort_order",label:"Display order",type:"number"},{key:"is_published",label:"Visible on public site",type:"checkbox"}
  ]}
};
const permissionLabels={roadmap:"Roadmap",field_notes:"Daily reports",journal:"Journal",known_issues:"Known issues",settings:"Status & announcements"};
const can=(permission)=>profile&&(profile.role==="owner"||profile.role==="admin"||Boolean(profile.permissions?.[permission]));
const token=()=>session?.access_token;

function setMessage(message,error=false){workspaceMessage.textContent=message||"";workspaceMessage.classList.toggle("error",error);}
function saveSession(value){session=value;localStorage.setItem(SESSION_KEY,JSON.stringify(value));}
function clearSession(){session=null;profile=null;localStorage.removeItem(SESSION_KEY);}
function dateValue(value){return value?String(value).slice(0,10):new Date().toISOString().slice(0,10);}
function safeText(value){return escapeHTML(value??"");}
function hasIdentity(){return Boolean(session?.access_token&&session?.user?.id);}

async function restoreSession(){
  try{
    const saved=JSON.parse(localStorage.getItem(SESSION_KEY)||"null");
    if(!saved?.refresh_token)return false;
    if(Number(saved.expires_at||0)<Math.floor(Date.now()/1000)+60){
      const refreshed=await authRequest("/token?grant_type=refresh_token",{body:{refresh_token:saved.refresh_token}});
      saveSession({...refreshed,expires_at:Math.floor(Date.now()/1000)+(refreshed.expires_in||3600)});
    }else session=saved;
    if(!session.user?.id){session.user=await authRequest("/user",{method:"GET",token:session.access_token});saveSession(session);}
    return true;
  }catch{clearSession();return false;}
}
async function loadProfile(){
  const rows=await request("staff_profiles",{query:queryString({select:"user_id,display_name,role,permissions",user_id:`eq.${session.user.id}`,limit:"1"}),token:token()});
  profile=rows?.[0]||null;
  if(!profile)throw new Error("This sign-in does not have a Sovereign County staff profile. Ask the owner to add your account.");
}
function showWorkbench(){
  loginView.hidden=true;workbench.hidden=false;document.querySelector("#sign-out").hidden=false; if(activeView==="settings"&&!can("settings")){const first=Object.entries(viewDefinitions).find(([,def])=>can(def.permission));activeView=first?.[0]||(profile.role==="owner"?"staff_profiles":"settings");}
  document.querySelector("#welcome-title").textContent=`Welcome, ${profile.display_name||"Staff"}.`;
  document.querySelector("#role-badge").textContent=profile.role;
  buildTabs();openView(activeView);
}
function buildTabs(){
  const allowed=[];
  if(can("settings"))allowed.push(["settings","Status & announcements"]);
  Object.entries(viewDefinitions).forEach(([key,def])=>{if(can(def.permission))allowed.push([key,def.title]);});
  if(profile.role==="owner")allowed.push(["staff_profiles","Staff permissions"]);
  tabs.innerHTML=allowed.map(([key,label])=>`<button class="tab-button ${activeView===key?"active":""}" type="button" data-view="${key}">${safeText(label)}</button>`).join("");
  if(!allowed.some(([key])=>key===activeView))activeView=allowed[0]?.[0]||"settings";
  tabs.querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>openView(button.dataset.view)));
}
function hidePanels(){document.querySelectorAll(".editor-panel").forEach(panel=>panel.hidden=true);}
async function openView(view){
  activeView=view;buildTabs();hidePanels();setMessage("");
  if(view==="settings"){const panel=document.querySelector("#settings-panel");panel.hidden=false;await renderSettings(panel);}
  else if(view==="staff_profiles"){const panel=document.querySelector("#staff-panel");panel.hidden=false;await renderStaff(panel);}
  else{const target=document.querySelector(view==="roadmap_items"?"#roadmap-panel":view==="field_notes"?"#field-notes-panel":view==="known_issues"?"#known-issues-panel":"#journal-panel");target.hidden=false;await renderManager(target,view);}
}

const settingsFields=[
  {key:"server_status",label:"Server status",type:"text"},{key:"status_label",label:"Status badge",type:"text"},{key:"status_description",label:"Status description",type:"textarea"},{key:"status_updated_at",label:"Status date",type:"date"},
  {key:"ticker_title",label:"Announcement strip title",type:"text"},{key:"ticker_message",label:"Announcement strip message",type:"text"},
  {key:"announcement_title",label:"Notice board title",type:"text"},{key:"announcement_body",label:"Notice board message",type:"textarea"},{key:"announcement_date",label:"Notice board date",type:"date"},
  {key:"next_item_title",label:"Next work item",type:"text"},{key:"next_item_description",label:"Next work description",type:"textarea"}
];
function fieldMarkup(field,value=""){
  const id=`field-${field.key}`;const required=field.required?"required":"";
  if(field.type==="textarea")return `<label>${safeText(field.label)}<textarea id="${id}" name="${field.key}" ${required}>${safeText(value)}</textarea></label>`;
  if(field.type==="select")return `<label>${safeText(field.label)}<select id="${id}" name="${field.key}">${field.options.map(([key,label])=>`<option value="${safeText(key)}" ${String(value)===key?"selected":""}>${safeText(label)}</option>`).join("")}</select></label>`;
  if(field.type==="checkbox")return `<label class="check-row"><input id="${id}" name="${field.key}" type="checkbox" ${value?"checked":""}>${safeText(field.label)}</label>`;
  const type=field.type||"text";
  return `<label>${safeText(field.label)}<input id="${id}" name="${field.key}" type="${type}" value="${safeText(type==="date"?dateValue(value):value)}" ${field.min!==undefined?`min="${field.min}"`:""} ${field.max!==undefined?`max="${field.max}"`:""} ${required}></label>`;
}
async function renderSettings(panel){
  panel.innerHTML=`<div class="panel-heading"><div><h2>Status & announcements</h2><p>These details appear on the public home page.</p></div></div><div class="form-card"><form id="settings-form" class="admin-form">${settingsFields.map(field=>fieldMarkup(field,"")).join("")}<button class="primary-button" type="submit">Load current settings</button></form></div>`;
  try{
    const rows=await request("site_settings",{query:"select=*&id=eq.true&limit=1",token:token()});
    const current=rows?.[0]||{};
    panel.querySelector("form").innerHTML=`${settingsFields.map(field=>fieldMarkup(field,current[field.key])).join("")}<button class="primary-button" type="submit">Save public settings</button>`;
  }catch(error){setMessage(error.message,true);}
  panel.querySelector("form")?.addEventListener("submit",saveSettings);
}
async function saveSettings(event){
  event.preventDefault();setMessage("Saving.");
  const form=new FormData(event.currentTarget);const payload=Object.fromEntries(settingsFields.map(field=>[field.key,form.get(field.key)]));
  try{await request("site_settings",{method:"PATCH",query:"id=eq.true",body:payload,token:token(),prefer:"return=representation"});setMessage("Settings saved. The public page will reflect them on its next refresh.");}
  catch(error){setMessage(error.message,true);}
}
function formatRecordDate(value){return value?String(value).slice(0,10):"";}
async function renderManager(panel,table){
  const def=viewDefinitions[table];
  panel.innerHTML=`<div class="panel-heading"><div><h2>${safeText(def.title)}</h2><p>Draft and published entries are listed here. Save to publish changes.</p></div><button class="secondary-button" type="button" id="new-record">New entry</button></div><div class="manager-layout"><div id="record-list" class="record-list"><div class="empty-state">Loading records.</div></div><div class="form-card"><h3 id="record-form-heading">New entry</h3><form id="record-form" class="admin-form" data-table="${table}"><input type="hidden" name="id">${def.fields.map(field=>fieldMarkup(field,field.type==="checkbox"?true:field.key==="status"?"planned":field.key==="kind"?"note":"")).join("")}<div class="form-actions"><button class="primary-button" type="submit">Save entry</button><button id="delete-record" class="secondary-button" type="button" hidden>Delete</button></div></form></div></div>`;
  document.querySelector("#new-record").addEventListener("click",()=>resetRecordForm(table));
  document.querySelector("#record-form").addEventListener("submit",saveRecord);
  document.querySelector("#delete-record").addEventListener("click",deleteRecord);
  await reloadRecords(table);
}
async function reloadRecords(table){
  const def=viewDefinitions[table];const rows=await request(table,{query:queryString({select:"*",order:def.sort}),token:token()});
  recordsByTable[table]=rows||[];
  const list=document.querySelector("#record-list");if(!list)return;
  if(!rows?.length){list.innerHTML="<div class='empty-state'>No entries yet. Add the first one here.</div>";return;}
  list.innerHTML=rows.map(row=>`<div class="record-row"><div><strong>${safeText(row.title)}</strong><small>${safeText(row.category||row.area||row.entry_date)}${row.is_published===false?" � DRAFT":""}</small></div><button type="button" data-edit="${row.id}">Edit</button></div>`).join("");
  list.querySelectorAll("[data-edit]").forEach(button=>button.addEventListener("click",()=>editRecord(table,button.dataset.edit)));
}
function resetRecordForm(table){
  const form=document.querySelector("#record-form");form.reset();form.elements.id.value="";
  form.querySelectorAll('input[type="checkbox"]').forEach(el=>el.checked=true);
  if(form.elements.status)form.elements.status.value=form.elements.status.querySelector('option[value="planned"]')?"planned":form.elements.status.options[0]?.value||"";
  if(form.elements.kind)form.elements.kind.value="note";
  if(form.elements.entry_date)form.elements.entry_date.value=new Date().toISOString().slice(0,10);
  document.querySelector("#record-form-heading").textContent="New entry";document.querySelector("#delete-record").hidden=true;
}
function editRecord(table,id){
  const row=recordsByTable[table].find(item=>item.id===id);if(!row)return;
  const def=viewDefinitions[table];const form=document.querySelector("#record-form");form.reset();form.elements.id.value=id;
  def.fields.forEach(field=>{const input=form.elements[field.key];if(!input)return;if(field.type==="checkbox")input.checked=Boolean(row[field.key]);else input.value=field.type==="date"?formatRecordDate(row[field.key]):(row[field.key]??"");});
  document.querySelector("#record-form-heading").textContent="Edit entry";document.querySelector("#delete-record").hidden=false;
}
async function saveRecord(event){
  event.preventDefault();const form=event.currentTarget;const table=form.dataset.table;const def=viewDefinitions[table];const id=form.elements.id.value;
  const payload={};def.fields.forEach(field=>{const input=form.elements[field.key];payload[field.key]=field.type==="checkbox"?input.checked:field.type==="number"?(Number(input.value)||0):input.value.trim();});
  setMessage("Saving entry.");
  try{await request(table,{method:id?"PATCH":"POST",query:id?`id=eq.${encodeURIComponent(id)}`:"",body:payload,token:token(),prefer:"return=representation"});setMessage("Saved. The public ledger will update on its next refresh.");resetRecordForm(table);await reloadRecords(table);}
  catch(error){setMessage(error.message,true);}
}
async function deleteRecord(){
  const form=document.querySelector("#record-form");const id=form.elements.id.value;const table=form.dataset.table;if(!id)return;
  if(!confirm("Delete this entry from the development ledger?"))return;
  try{await request(table,{method:"DELETE",query:`id=eq.${encodeURIComponent(id)}`,token:token(),prefer:"return=minimal"});setMessage("Entry deleted.");resetRecordForm(table);await reloadRecords(table);}
  catch(error){setMessage(error.message,true);}
}
async function renderStaff(panel){
  panel.innerHTML=`<div class="panel-heading"><div><h2>Staff permissions</h2><p>Auth accounts are created in Supabase first. Add the account UUID here and choose what that person can publish.</p></div></div><p class="subtle-note">To invite a staff member, create or invite their account in Supabase Authentication, then add their user UUID below. The owner role can manage staff permissions; admin and editor roles cannot change access.</p><div class="manager-layout"><div id="staff-list" class="record-list"><div class="empty-state">Loading staff.</div></div><div class="form-card"><h3 id="staff-form-heading">Add staff profile</h3><form id="staff-form" class="admin-form"><label>User UUID<input name="user_id" required autocomplete="off" placeholder="Supabase Auth user ID"></label><label>Display name<input name="display_name" required></label><label>Role<select name="role"><option value="editor">Editor</option><option value="admin">Admin</option><option value="owner">Owner</option></select></label><div class="permission-grid">${Object.entries(permissionLabels).map(([key,label])=>`<label class="check-row"><input type="checkbox" name="permission_${key}">${safeText(label)}</label>`).join("")}</div><button class="primary-button" type="submit">Save staff profile</button></form></div></div>`;
  const rows=await request("staff_profiles",{query:"select=user_id,display_name,role,permissions&order=created_at.asc",token:token()});
  const list=panel.querySelector("#staff-list");
  list.innerHTML=rows?.length?rows.map(row=>`<div class="record-row"><div><strong>${safeText(row.display_name)}</strong><small>${safeText(row.role)} � ${safeText(row.user_id)}</small></div><button type="button" data-staff="${safeText(row.user_id)}">Edit</button></div>`).join(""):`<div class="empty-state">No staff profiles yet.</div>`;
  list.querySelectorAll("[data-staff]").forEach(button=>button.addEventListener("click",()=>editStaff(rows.find(row=>row.user_id===button.dataset.staff))));
  panel.querySelector("#staff-form").addEventListener("submit",saveStaff);
}
function editStaff(row){
  if(!row)return;const form=document.querySelector("#staff-form");form.elements.user_id.value=row.user_id;form.elements.user_id.readOnly=true;form.elements.display_name.value=row.display_name||"";form.elements.role.value=row.role||"editor";
  Object.keys(permissionLabels).forEach(key=>form.elements[`permission_${key}`].checked=Boolean(row.permissions?.[key]));
  document.querySelector("#staff-form-heading").textContent="Edit staff profile";
}
async function saveStaff(event){
  event.preventDefault();const form=event.currentTarget;const permissions={};Object.keys(permissionLabels).forEach(key=>permissions[key]=form.elements[`permission_${key}`].checked);
  const payload={user_id:form.elements.user_id.value.trim(),display_name:form.elements.display_name.value.trim(),role:form.elements.role.value,permissions};setMessage("Saving staff profile.");
  try{await request("staff_profiles",{method:"POST",query:"on_conflict=user_id",body:payload,token:token(),prefer:"resolution=merge-duplicates,return=representation"});setMessage("Staff permissions saved.");await renderStaff(document.querySelector("#staff-panel"));}
  catch(error){setMessage(error.message,true);}
}

async function startSession(){
  if(!hasIdentity())throw new Error("No active staff session.");
  await loadProfile();showWorkbench();
}
document.querySelector("#login-form").addEventListener("submit",async event=>{
  event.preventDefault();loginMessage.textContent="Signing in.";loginMessage.classList.remove("error");
  const form=new FormData(event.currentTarget);
  try{const result=await authRequest("/token?grant_type=password",{body:{email:form.get("email"),password:form.get("password")}});saveSession({...result,expires_at:Math.floor(Date.now()/1000)+(result.expires_in||3600)});await startSession();}
  catch(error){clearSession();loginMessage.textContent=error.message;loginMessage.classList.add("error");}
});
document.querySelector("#forgot-password").addEventListener("click",async()=>{
  const email=document.querySelector('#login-form input[name="email"]').value.trim();
  if(!email){loginMessage.textContent="Enter your staff email address first.";return;}
  try{await authRequest("/recover",{body:{email,options:{redirectTo:`${location.origin}${location.pathname}`}}});loginMessage.textContent="If the address is registered, password reset instructions are on the way.";}
  catch(error){loginMessage.textContent=error.message;loginMessage.classList.add("error");}
});
document.querySelector("#sign-out").addEventListener("click",async()=>{try{await authRequest("/logout",{token:token()});}catch{}clearSession();location.reload();});

if(!isSupabaseConfigured){setupWarning.hidden=false;setupWarning.textContent=configuredMessage;document.querySelector("#login-form button").disabled=true;document.querySelector("#forgot-password").disabled=true;}
else if(await restoreSession()){
  try{await startSession();}catch(error){clearSession();setupWarning.hidden=false;setupWarning.textContent=error.message;}
}

