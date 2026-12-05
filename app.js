const roadmapItems = [
  {area:"CORE EXPERIENCE",title:"Soft launch stability pass",description:"Triage player reports, tighten rough edges, and keep core play feeling dependable.",status:"in-progress",progress:62},
  {area:"COMMUNITY",title:"Rule Zero & player onboarding",description:"Make expectations clear and welcoming from the first application through first session.",status:"in-progress",progress:70},
  {area:"LAW & ORDER",title:"Law and Order suite",description:"Build the tools and procedures that help lawmen create fair, grounded scenes.",status:"in-progress",progress:48},
  {area:"MEDICAL",title:"Medical department tools",description:"Support medical roleplay with clear workflows, records, training, and staff oversight.",status:"complete",progress:100},
  {area:"ECONOMY",title:"County businesses & professions",description:"Connect work, ownership, and services into an economy players can shape.",status:"in-progress",progress:35},
  {area:"WORLD SYSTEMS",title:"Ranching, stables & livestock",description:"Give ranchers, horse trainers, and animal keepers meaningful work across the county.",status:"planned",progress:0},
  {area:"COUNTY SERVICES",title:"Housing & real estate",description:"Create a practical way to find, manage, and own property across the county.",status:"planned",progress:0},
  {area:"WORLD SYSTEMS",title:"Crafting, hunting & gathering",description:"Round out the everyday systems that make the world feel lived in.",status:"in-progress",progress:28},
  {area:"COMMUNITY",title:"Development dashboard",description:"Keep public progress, daily changes, and staff announcements visible in one place.",status:"in-progress",progress:40}
];

const fieldNotes = [
  {date:"DEC 04, 2026",category:"SOFT LAUNCH",title:"First day in the county",body:"The soft launch is underway. Staff are watching stability while players help us find the seams.",tag:"LIVE",kind:""},
  {date:"DEC 03, 2026",category:"FIX",title:"Medical workflow polish",body:"Adjusted department flows ahead of launch and clarified the staff review steps.",tag:"FIXED",kind:"fix"},
  {date:"DEC 02, 2026",category:"COMMUNITY",title:"Rule Zero added to onboarding",body:"The welcome path now puts shared expectations and player safety front and center.",tag:"SHIPPED",kind:"note"}
];

const journalPosts = [
  {date:"DEC 04, 2026 � STAFF",title:"Soft launch: come help us fill the world",body:"We've spent months building toward this opening. The county is live for testing, and every session helps us learn what needs attention.",link:"#field-notes"},
  {date:"NOV 27, 2026 � COMMUNITY",title:"The promise behind Rule Zero",body:"Sovereign County should be a place every person can enjoy without carrying the usual server-side ugliness into their play.",link:"#field-notes"},
  {date:"NOV 18, 2026 � DEVELOPMENT",title:"Building a county one system at a time",body:"A look at the practical work behind the world: interconnected tools, deliberate pacing, and room for player stories.",link:"#roadmap"}
];

const labels={"in-progress":"IN PROGRESS",planned:"PLANNED",complete:"COMPLETE"};
const roadmapGrid=document.querySelector("#roadmap-grid");
function renderRoadmap(filter="all"){
  const items=roadmapItems.filter(item=>filter==="all"||item.status===filter);
  roadmapGrid.innerHTML=items.map(item=>`<article class="roadmap-card"><div class="roadmap-card-top"><span class="category">${item.area}</span><span class="roadmap-status ${item.status}">${labels[item.status]}</span></div><h3>${item.title}</h3><p>${item.description}</p><div class="roadmap-meter"><div class="roadmap-meter-track"><span style="width:${item.progress}%"></span></div><strong>${item.progress}%</strong></div></article>`).join("");
}
renderRoadmap();

document.querySelector("#daily-log").innerHTML=fieldNotes.map(note=>`<article class="log-item"><time class="log-time">${note.date}</time><div class="log-content"><span class="log-category">${note.category}</span><h3>${note.title}</h3><p>${note.body}</p></div><span class="log-pill ${note.kind}">${note.tag}</span></article>`).join("");
document.querySelector("#journal-grid").innerHTML=journalPosts.map(post=>`<article class="journal-card"><span class="journal-meta">${post.date}</span><h3>${post.title}</h3><p>${post.body}</p><a href="${post.link}">Read entry <span aria-hidden="true"></span></a></article>`).join("");

const filterButton=document.querySelector("#roadmap-filter");
const filterMenu=document.querySelector("#filter-menu");
filterButton.addEventListener("click",()=>{const expanded=filterButton.getAttribute("aria-expanded")==="true";filterButton.setAttribute("aria-expanded",String(!expanded));filterMenu.hidden=expanded;});
filterMenu.addEventListener("click",event=>{const option=event.target.closest("button[data-filter]");if(!option)return;const filter=option.dataset.filter;renderRoadmap(filter);filterButton.innerHTML=`${option.textContent}<span aria-hidden="true">?</span>`;filterButton.setAttribute("aria-expanded","false");filterMenu.hidden=true;});

