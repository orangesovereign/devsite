import {isSupabaseConfigured, request, escapeHTML, queryString} from "./supabase-api.js";

const sampleRoadmap = [
  {area:"CORE EXPERIENCE",title:"Soft launch stability pass",description:"Triage player reports, tighten rough edges, and keep core play feeling dependable.",status:"in-progress",progress:62,sort_order:1},
  {area:"COMMUNITY",title:"Rule Zero & player onboarding",description:"Make expectations clear and welcoming from the first application through first session.",status:"in-progress",progress:70,sort_order:2},
  {area:"LAW & ORDER",title:"Law and Order suite",description:"Build the tools and procedures that help lawmen create fair, grounded scenes.",status:"in-progress",progress:48,sort_order:3},
  {area:"MEDICAL",title:"Medical department tools",description:"Support medical roleplay with clear workflows, records, training, and staff oversight.",status:"complete",progress:100,sort_order:4},
  {area:"ECONOMY",title:"County businesses & professions",description:"Connect work, ownership, and services into an economy players can shape.",status:"in-progress",progress:35,sort_order:5},
  {area:"WORLD SYSTEMS",title:"Ranching, stables & livestock",description:"Give ranchers, horse trainers, and animal keepers meaningful work across the county.",status:"planned",progress:0,sort_order:6},
  {area:"COUNTY SERVICES",title:"Housing & real estate",description:"Create a practical way to find, manage, and own property across the county.",status:"planned",progress:0,sort_order:7},
  {area:"WORLD SYSTEMS",title:"Crafting, hunting & gathering",description:"Round out the everyday systems that make the world feel lived in.",status:"in-progress",progress:28,sort_order:8},
  {area:"COMMUNITY",title:"Development dashboard",description:"Keep public progress, daily changes, and staff announcements visible in one place.",status:"in-progress",progress:40,sort_order:9}
];
const sampleFieldNotes = [
  {entry_date:"2026-12-04",category:"SOFT LAUNCH",title:"First day in the county",body:"The soft launch is underway. Staff are watching stability while players help us find the seams.",tag:"LIVE",kind:"",is_published:true},
  {entry_date:"2026-12-03",category:"FIX",title:"Medical workflow polish",body:"Adjusted department flows ahead of launch and clarified the staff review steps.",tag:"FIXED",kind:"fix",is_published:true},
  {entry_date:"2026-12-02",category:"COMMUNITY",title:"Rule Zero added to onboarding",body:"The welcome path now puts shared expectations and player safety front and center.",tag:"SHIPPED",kind:"note",is_published:true}
];
const sampleJournal = [
  {entry_date:"2026-12-04",category:"STAFF",title:"Soft launch: come help us fill the world",body:"We've spent months building toward this opening. The county is live for testing, and every session helps us learn what needs attention.",is_published:true},
  {entry_date:"2026-11-27",category:"COMMUNITY",title:"The promise behind Rule Zero",body:"Sovereign County should be a place every person can enjoy without carrying the usual server-side ugliness into their play.",is_published:true},
  {entry_date:"2026-11-18",category:"DEVELOPMENT",title:"Building a county one system at a time",body:"A look at the practical work behind the world: interconnected tools, deliberate pacing, and room for player stories.",is_published:true}
];
const labels={"in-progress":"IN PROGRESS",planned:"PLANNED",complete:"COMPLETE"};
const issueStatusLabels={reported:"REPORTED",investigating:"INVESTIGATING",identified:"IDENTIFIED",in_progress:"IN PROGRESS",monitoring:"MONITORING",resolved:"RESOLVED"};
const roadmapGrid=document.querySelector("#roadmap-grid");
const fieldLog=document.querySelector("#daily-log");
const journalGrid=document.querySelector("#journal-grid");
const banner=document.querySelector(".preview-banner");
const knownIssuesList=document.querySelector("#known-issues-list");
const articleDialog=document.querySelector("#article-dialog");
const dialogMeta=document.querySelector("#article-dialog-meta");
const dialogTitle=document.querySelector("#article-dialog-title");
const dialogBody=document.querySelector("#article-dialog-body");
let journalItems=sampleJournal;
let announcement={title:document.querySelector("#announcement-title").textContent.trim(),body:document.querySelector("#announcement-body").textContent.trim(),date:""};

function formatDate(value){
  if(!value)return "";
  const date=new Date(`${value}T12:00:00`);
  return date.toLocaleDateString("en-US",{month:"short",day:"2-digit",year:"numeric"}).toUpperCase().replace(",","");
}
function formatJournalDate(value,category){return `${formatDate(value)} � ${category || "STAFF"}`;}
function renderRoadmap(items,filter="all"){
  const visible=items.filter(item=>filter==="all"||item.status===filter);
  roadmapGrid.innerHTML=visible.map(item=>`<article class="roadmap-card"><div class="roadmap-card-top"><span class="category">${escapeHTML(item.area)}</span><span class="roadmap-status ${escapeHTML(item.status)}">${labels[item.status]||"PLANNED"}</span></div><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.description)}</p><div class="roadmap-meter"><div class="roadmap-meter-track"><span style="width:${Math.max(0,Math.min(100,Number(item.progress)||0))}%"></span></div><strong>${Math.max(0,Math.min(100,Number(item.progress)||0))}%</strong></div></article>`).join("");
  const done=items.filter(item=>item.status==="complete").length;
  document.querySelector("#roadmap-count").textContent=`${done} / ${items.length}`;
  const total=items.length?Math.round(items.reduce((sum,item)=>sum+(Number(item.progress)||0),0)/items.length):0;
  document.querySelector("#overall-progress").textContent=String(total);
}
function renderFieldNotes(items){
  fieldLog.innerHTML=items.map(note=>`<article class="log-item"><time class="log-time">${formatDate(note.entry_date)}</time><div class="log-content"><span class="log-category">${escapeHTML(note.category)}</span><h3>${escapeHTML(note.title)}</h3><p>${escapeHTML(note.body)}</p></div><span class="log-pill ${escapeHTML(note.kind||"")}">${escapeHTML(note.tag||"POSTED")}</span></article>`).join("");
}
function renderJournal(items){
  journalItems=items;
  journalGrid.innerHTML=items.map((post,index)=>`<article class="journal-card"><span class="journal-meta">${escapeHTML(formatJournalDate(post.entry_date,post.category))}</span><h3>${escapeHTML(post.title)}</h3><p>${escapeHTML(post.body)}</p><a href="#journal" data-journal-index="${index}">Read entry <span aria-hidden="true">?</span></a></article>`).join("");
}
function renderKnownIssues(items,unavailable=false){
  const summary=document.querySelector("#known-issue-summary");
  if(unavailable){
    summary.textContent="ISSUE BOARD OFFLINE";
    knownIssuesList.innerHTML='<p class="known-issues-empty">The issue board is temporarily unavailable.</p>';
    return;
  }
  const open=items.filter(item=>item.status!=="resolved").length;
  const resolved=items.length-open;
  summary.textContent=`${open} ACTIVE · ${resolved} RESOLVED`;
  if(!items.length){
    knownIssuesList.innerHTML='<p class="known-issues-empty">No known issues are published right now.</p>';
    return;
  }
  knownIssuesList.innerHTML=items.map(item=>{
    const status=issueStatusLabels[item.status]||String(item.status||"reported").replaceAll("-"," ").toUpperCase();
    return `<article class="known-issue-card">
      <div class="known-issue-card-top"><span class="known-issue-status ${escapeHTML(item.status)}">${escapeHTML(status)}</span><span class="known-issue-category">${escapeHTML(item.category||"GENERAL")}</span></div>
      <h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.description)}</p>
      <div class="known-issue-foot"><span>Last updated</span><time>${escapeHTML(formatDate(String(item.updated_at||item.entry_date||"").slice(0,10)))}</time></div>
    </article>`;
  }).join("");
}
function applySettings(settings){
  if(!settings)return;
  const set=(selector,value)=>{const node=document.querySelector(selector);if(node&&value!==undefined&&value!==null)node.textContent=value;};
  set("#server-status",settings.server_status);
  set("#server-status-label",settings.status_label);
  set("#server-status-description",settings.status_description);
  set("#status-updated",formatDate(settings.status_updated_at));
  set("#ticker-title",settings.ticker_title);
  set("#ticker-message",settings.ticker_message);
  set("#next-item-title",settings.next_item_title);
  set("#next-item-description",settings.next_item_description);
  set("#announcement-title",settings.announcement_title);
  set("#announcement-body",settings.announcement_body);
  announcement={title:settings.announcement_title||announcement.title,body:settings.announcement_body||announcement.body,date:settings.announcement_date||""};
  const dateNode=document.querySelector("#announcement-date");
  if(dateNode&&settings.announcement_date){const d=new Date(`${settings.announcement_date}T12:00:00`);dateNode.innerHTML=`${d.toLocaleDateString("en-US",{day:"2-digit"})} <span>${d.toLocaleDateString("en-US",{month:"short"}).toUpperCase()}<br>${d.getFullYear()}</span>`;}
}

function openArticle({title,body,meta}){
  dialogMeta.textContent=meta||"SOVEREIGN COUNTY JOURNAL";
  dialogTitle.textContent=title||"County update";
  dialogBody.textContent=body||"No additional details were included with this update.";
  articleDialog.showModal();
}
document.querySelector("[data-open-announcement]").addEventListener("click",event=>{
  event.preventDefault();
  openArticle({title:announcement.title,body:announcement.body,meta:announcement.date?formatJournalDate(announcement.date,"STAFF ANNOUNCEMENT"):"STAFF ANNOUNCEMENT"});
});
journalGrid.addEventListener("click",event=>{
  const link=event.target.closest("a[data-journal-index]");
  if(!link)return;
  event.preventDefault();
  const post=journalItems[Number(link.dataset.journalIndex)];
  if(post)openArticle({title:post.title,body:post.body,meta:formatJournalDate(post.entry_date,post.category)});
});
articleDialog.querySelector(".article-dialog-close").addEventListener("click",()=>articleDialog.close());
articleDialog.addEventListener("click",event=>{if(event.target===articleDialog)articleDialog.close();});
let roadmapItems=sampleRoadmap;
function initFilter(){
  const filterButton=document.querySelector("#roadmap-filter");
  const filterMenu=document.querySelector("#filter-menu");
  filterButton.addEventListener("click",()=>{const expanded=filterButton.getAttribute("aria-expanded")==="true";filterButton.setAttribute("aria-expanded",String(!expanded));filterMenu.hidden=expanded;});
  filterMenu.addEventListener("click",event=>{const option=event.target.closest("button[data-filter]");if(!option)return;const filter=option.dataset.filter;renderRoadmap(roadmapItems,filter);filterButton.innerHTML=`${escapeHTML(option.textContent)}<span aria-hidden="true">?</span>`;filterButton.setAttribute("aria-expanded","false");filterMenu.hidden=true;});
}
async function load(){
  let roadmap=sampleRoadmap,notes=sampleFieldNotes,journal=sampleJournal,settings=null;
  if(isSupabaseConfigured){
    try{
      const [r,n,j,s]=await Promise.all([
        request("roadmap_items",{query:queryString({select:"*",order:"sort_order.asc,created_at.asc"})}),
        request("field_notes",{query:queryString({select:"*",is_published:"eq.true",order:"entry_date.desc,created_at.desc",limit:"5"})}),
        request("journal_posts",{query:queryString({select:"*",is_published:"eq.true",order:"entry_date.desc,created_at.desc",limit:"3"})}),
        request("site_settings",{query:"select=*&id=eq.true&limit=1"})
      ]);
      roadmap=r?.length?r:[];notes=n||[];journal=j||[];settings=s?.[0]||null;
      banner.innerHTML="<strong>LIVE CONTENT</strong><span>Updates shown here are being read from the county's publishing database.</span>";
      banner.classList.add("live-content-banner");
    }catch(error){
      console.error(error);
      banner.innerHTML=`<strong>CONTENT CONNECTION ISSUE</strong><span>${escapeHTML(error.message)} Showing preview entries for now.</span>`;
    }
  }
  let knownIssues=[],knownIssuesUnavailable=false;
  if(isSupabaseConfigured){
    try{
      knownIssues=await request("known_issues",{query:queryString({select:"*",is_published:"eq.true",order:"sort_order.asc,updated_at.desc"})})||[];
    }catch(error){
      console.warn("Known issues could not be loaded.",error);
      knownIssuesUnavailable=true;
    }
  }
  renderKnownIssues(knownIssues,knownIssuesUnavailable);
  roadmapItems=roadmap;
  renderRoadmap(roadmapItems);
  renderFieldNotes(notes);
  renderJournal(journal);
  applySettings(settings);
}
initFilter();
load();

