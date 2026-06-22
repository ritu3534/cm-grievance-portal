/* ============================================================
   APP.JS — Main Application Controller
   CM Grievance Dashboard — Government of Delhi
   All sections: Overview, Analytics, Map, Registry, Submit,
   Track, Escalations, Departments, Reports
   ============================================================ */

'use strict';

const DB = window.GrievanceDB;

// ── APP STATE ─────────────────────────────────────────────────
const State = {
  currentSection: 'overview',
  data: [],
  registryPage: 1,
  registryPageSize: 12,
  registrySort: { col:'submittedAt', dir:'desc' },
  registryFilters: { status:'', priority:'', district:'', category:'', search:'' },
  trendType: 'all',
  charts: {},
  mapDistricts: {},
  notifications: [],
  selectedDistrict: null
};

// ── CHART COLORS ──────────────────────────────────────────────
const CHART_COLORS = [
  '#FF6B35','#3B82F6','#10B981','#F59E0B','#8B5CF6',
  '#EC4899','#06B6D4','#EF4444','#A78BFA','#34D399','#F97316'
];
const PRIORITY_COLORS = { Critical:'#EF4444', High:'#F97316', Medium:'#F59E0B', Low:'#10B981' };
const STATUS_COLORS   = { Open:'#3B82F6','In Progress':'#F59E0B', Resolved:'#10B981', Escalated:'#EF4444', Closed:'#94A3B8' };

// ── CHART.JS DEFAULTS ─────────────────────────────────────────
Chart.defaults.color = '#94A3B8';
Chart.defaults.borderColor = 'rgba(255,255,255,0.07)';
Chart.defaults.font.family = 'Inter, sans-serif';
Chart.defaults.font.size = 11;
Chart.defaults.plugins.legend.display = false;
Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(13,21,48,0.95)';
Chart.defaults.plugins.tooltip.borderColor = 'rgba(255,255,255,0.12)';
Chart.defaults.plugins.tooltip.borderWidth = 1;
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.titleColor = '#E8EAF6';
Chart.defaults.plugins.tooltip.bodyColor = '#94A3B8';

// ── INIT ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  State.data = DB.loadGrievances();
  setupNavigation();
  setupSidebarToggle();
  setupTopbarSearch();
  setupNotifications();
  setupRegistryControls();
  populateFormSelects();
  startClock();
  navigateTo('overview');
  checkSLAAlerts();
  startLiveSimulation();
  // Check SLA every 5 minutes
  setInterval(checkSLAAlerts, 300000);
});

// ── NAVIGATION ────────────────────────────────────────────────
function setupNavigation(){
  document.querySelectorAll('.nav-item').forEach(item=>{
    item.addEventListener('click', e=>{
      e.preventDefault();
      const section = item.dataset.section;
      if(section) navigateTo(section);
    });
  });
}
function navigateTo(section){
  State.currentSection = section;
  // Update nav
  document.querySelectorAll('.nav-item').forEach(i=>{
    i.classList.toggle('active', i.dataset.section===section);
  });
  // Update sections
  document.querySelectorAll('.page-section').forEach(s=>{
    s.classList.toggle('active', s.id===`section-${section}`);
  });
  // Update page title
  const titles = {
    overview:'Command Center', analytics:'Analytics Deep Dive',
    map:'District Heatmap', registry:'Grievance Registry',
    submit:'Submit Grievance', track:'Track Status',
    escalations:'Escalation Monitor', departments:'Department Scorecard',
    reports:'Reports & Insights'
  };
  const subs = {
    overview:'Live Grievance Overview — NCT of Delhi',
    analytics:'Detailed Analytics & SLA Performance',
    map:'Delhi District Complaint Heatmap',
    registry:'Full Grievance Registry — Search, Filter & Manage',
    submit:'Citizen Grievance Submission Portal',
    track:'Citizen Status Tracker — Public Portal',
    escalations:'SLA Breached & Escalated Grievances',
    departments:'Department Performance Scorecards',
    reports:'Executive Reports & AI Insights'
  };
  document.getElementById('pageTitle').textContent = titles[section]||section;
  document.getElementById('pageSub').textContent = subs[section]||'';
  // Render section
  const renderer = {
    overview: renderOverview, analytics: renderAnalytics,
    map: renderMap, registry: renderRegistry,
    submit: () => {}, track: renderTrack,
    escalations: renderEscalations, departments: renderDepartments,
    reports: renderReports
  };
  if(renderer[section]) renderer[section]();
  // Mobile: close sidebar
  document.getElementById('sidebar').classList.remove('mobile-open');
  // Update badges
  updateBadges();
}
function updateBadges(){
  const openCount = State.data.filter(g=>g.status==='Open').length;
  const escCount  = DB.getEscalatedGrievances(State.data).length;
  const badge1 = document.getElementById('openCountBadge');
  const badge2 = document.getElementById('escalationBadge');
  if(badge1) badge1.textContent = openCount;
  if(badge2) badge2.textContent = escCount;
}

// ── SIDEBAR TOGGLE ────────────────────────────────────────────
function setupSidebarToggle(){
  const sidebar = document.getElementById('sidebar');
  const toggleBtn = document.getElementById('sidebarToggleBtn');
  const menuBtn = document.getElementById('menuBtn');
  if(toggleBtn) toggleBtn.addEventListener('click', ()=>sidebar.classList.toggle('collapsed'));
  if(menuBtn)   menuBtn.addEventListener('click', ()=>{
    if(window.innerWidth<=700){
      sidebar.classList.toggle('mobile-open');
    } else {
      sidebar.classList.toggle('collapsed');
    }
  });
}

// ── CLOCK ─────────────────────────────────────────────────────
function startClock(){
  function tick(){
    const now = new Date();
    const el = document.getElementById('clockWidget');
    if(!el) return;
    const date = now.toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'});
    const time = now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
    el.textContent = `${date}  ${time}`;
  }
  tick(); setInterval(tick,1000);
}

// ── TOPBAR SEARCH ─────────────────────────────────────────────
function setupTopbarSearch(){
  const input = document.getElementById('topbarSearch');
  if(!input) return;
  input.addEventListener('keydown', e=>{
    if(e.key==='Enter'){
      const q = input.value.trim();
      if(q){
        State.registryFilters.search = q;
        State.registryPage = 1;
        navigateTo('registry');
        document.getElementById('fSearch').value = q;
      }
    }
  });
}

// ── NOTIFICATIONS ─────────────────────────────────────────────
function setupNotifications(){
  const btn     = document.getElementById('notifBtn');
  const panel   = document.getElementById('notifPanel');
  const backdrop= document.getElementById('notifBackdrop');
  if(!btn) return;
  btn.addEventListener('click',()=>{
    const hidden = panel.hasAttribute('hidden');
    if(hidden){ panel.removeAttribute('hidden'); backdrop.removeAttribute('hidden'); renderNotifications(); }
    else { panel.setAttribute('hidden',''); backdrop.setAttribute('hidden',''); }
  });
  // Seed initial notifications from SLA alerts
  addNotification('⚠️','SLA Alert: 5 grievances have breached deadline','just now');
  addNotification('📨','New grievance GRV-2026-00042 submitted — Critical priority','2 min ago');
  addNotification('✅','Grievance GRV-2026-00031 resolved by PWD officer','15 min ago');
  addNotification('⚡','Auto-escalation: GRV-2026-00017 escalated to L3','1 hr ago');
}
function addNotification(icon, msg, time){
  State.notifications.unshift({ icon, msg, time });
  if(State.notifications.length>20) State.notifications.pop();
  const dot = document.getElementById('notifDot');
  if(dot) dot.style.display='block';
}
function renderNotifications(){
  const body = document.getElementById('notifPanelBody');
  if(!body) return;
  if(!State.notifications.length){
    body.innerHTML='<p style="padding:1.5rem;color:var(--text-dim);font-size:.85rem;">No notifications</p>';
    return;
  }
  body.innerHTML = State.notifications.map(n=>`
    <div class="notif-item">
      <span class="notif-icon">${n.icon}</span>
      <div class="notif-body">
        <div class="notif-msg">${n.msg}</div>
        <div class="notif-time">${n.time}</div>
      </div>
    </div>
  `).join('');
}
function clearNotifications(){
  State.notifications=[];
  renderNotifications();
  const dot = document.getElementById('notifDot');
  if(dot) dot.style.display='none';
}
function closeNotifPanel(){
  document.getElementById('notifPanel').setAttribute('hidden','');
  document.getElementById('notifBackdrop').setAttribute('hidden','');
}

// ── SLA ALERT BANNER ─────────────────────────────────────────
function checkSLAAlerts(){
  const breached = DB.getEscalatedGrievances(State.data);
  const banner = document.getElementById('slaAlert');
  const text   = document.getElementById('slaAlertText');
  const closeBtn = document.getElementById('slaAlertClose');
  if(!banner) return;
  if(breached.length>0){
    text.textContent = `${breached.length} grievances have breached SLA and require immediate CM attention. Highest breach: ${breached[0]?.id} (${DB.getOverdueHours(breached[0])}h overdue).`;
    banner.removeAttribute('hidden');
    if(closeBtn) closeBtn.onclick = ()=>banner.setAttribute('hidden','');
  } else {
    banner.setAttribute('hidden','');
  }
}

// ── LIVE SIMULATION ───────────────────────────────────────────
function startLiveSimulation(){
  const feed = document.getElementById('activityFeed');
  const categories = DB.CATEGORIES;
  const districts  = DB.DISTRICTS;
  const actions = [
    g=>`New grievance <strong>${g}</strong> submitted — ${DB.CATEGORIES[Math.floor(Math.random()*DB.CATEGORIES.length)]}`,
    g=>`Grievance <strong>${g}</strong> assigned to nodal officer`,
    g=>`Grievance <strong>${g}</strong> marked Resolved ✅`,
    g=>`SLA warning: <strong>${g}</strong> approaching deadline ⚠️`,
    g=>`Status updated: <strong>${g}</strong> → In Progress`,
    g=>`Grievance <strong>${g}</strong> escalated to Level 2 ⚡`
  ];
  const colors = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#06B6D4'];

  function addFeedItem(){
    if(!feed || State.currentSection!=='overview') return;
    const all = DB.loadGrievances();
    const g = all[Math.floor(Math.random()*all.length)];
    if(!g) return;
    const action = actions[Math.floor(Math.random()*actions.length)](g.id);
    const color  = colors[Math.floor(Math.random()*colors.length)];
    const now = new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
    const item = document.createElement('div');
    item.className = 'feed-item';
    item.innerHTML = `
      <span class="feed-dot" style="background:${color}"></span>
      <div class="feed-content">
        <div class="feed-title">${action}</div>
        <div class="feed-meta">${g.district} · ${now}</div>
      </div>
    `;
    feed.prepend(item);
    // Keep max 15 items
    while(feed.children.length>15) feed.removeChild(feed.lastChild);
  }

  // Initial feed items
  setTimeout(()=>{ for(let i=0;i<8;i++) addFeedItem(); },500);
  // New item every 8 seconds
  setInterval(addFeedItem, 8000);
}

// ── OVERVIEW SECTION ──────────────────────────────────────────
function renderOverview(){
  State.data = DB.loadGrievances();
  renderKPIs();
  renderTrendChart();
  renderCategoryChart();
  renderDeptBarChart();
}

function renderKPIs(){
  const kpi  = DB.getKPIs(State.data);
  const row  = document.getElementById('kpiRow');
  if(!row) return;
  const cards = [
    { icon:'📨', val:kpi.total,      label:'Total Grievances',    delta:'▲ All time',              deltaClass:'up',   color:'#FF6B35', rgb:'255,107,53'  },
    { icon:'✅', val:kpi.resolved,   label:'Resolved',             delta:'▲ MTD',                  deltaClass:'up',   color:'#10B981', rgb:'16,185,129'  },
    { icon:'⏳', val:kpi.pending,    label:'Pending',              delta:'Open + In Progress',     deltaClass:'warn', color:'#F59E0B', rgb:'245,158,11'  },
    { icon:'🚨', val:kpi.escalated,  label:'SLA Breached',         delta:'▼ Action required',      deltaClass:'down', color:'#EF4444', rgb:'239,68,68'   },
    { icon:'⚡', val:kpi.today,      label:'Received Today',       delta:'▲ Live count',           deltaClass:'up',   color:'#8B5CF6', rgb:'139,92,246'  },
    { icon:'⏱', val:`${kpi.avgResHours}h`, label:'Avg Resolution', delta:'Target: ≤72h',         deltaClass: kpi.avgResHours<=72?'up':'down', color:'#06B6D4', rgb:'6,182,212' }
  ];
  row.innerHTML = cards.map(c=>`
    <div class="kpi-card" style="--kpi-color:${c.color};--kpi-rgb:${c.rgb}">
      <div class="kpi-icon">${c.icon}</div>
      <div class="kpi-value" style="color:${c.color}">${c.val}</div>
      <div class="kpi-label">${c.label}</div>
      <div class="kpi-delta ${c.deltaClass}">${c.delta}</div>
    </div>
  `).join('');
  // Animate counter
  row.querySelectorAll('.kpi-value').forEach(el=>{
    const raw = el.textContent;
    const num = parseInt(raw.replace(/\D/g,''));
    if(isNaN(num)||num===0) return;
    let cur = 0; const step = Math.ceil(num/30);
    const suffix = raw.replace(String(num),'');
    const timer = setInterval(()=>{
      cur = Math.min(cur+step, num);
      el.textContent = cur+suffix;
      if(cur>=num) clearInterval(timer);
    },30);
  });
}

function renderTrendChart(){
  const ctx = document.getElementById('trendChart');
  if(!ctx) return;
  const trend = DB.getTrend30Days(State.data, State.trendType);
  const labels = trend.map(d=>d.label);
  const values = trend.map(d=>d.count);
  if(State.charts.trend) State.charts.trend.destroy();
  State.charts.trend = new Chart(ctx, {
    type:'line',
    data:{
      labels,
      datasets:[{
        label:'Grievances',
        data:values,
        borderColor:State.trendType==='resolved'?'#10B981':State.trendType==='pending'?'#F59E0B':'#FF6B35',
        backgroundColor: ctx2d => {
          const g = ctx2d.chart.ctx.createLinearGradient(0,0,0,260);
          const c = State.trendType==='resolved'?'16,185,129':State.trendType==='pending'?'245,158,11':'255,107,53';
          g.addColorStop(0,`rgba(${c},0.3)`);
          g.addColorStop(1,`rgba(${c},0)`);
          return g;
        },
        tension:0.4, fill:true, pointRadius:3,
        pointBackgroundColor:State.trendType==='resolved'?'#10B981':State.trendType==='pending'?'#F59E0B':'#FF6B35',
        pointBorderColor:'transparent', borderWidth:2
      }]
    },
    options:{
      responsive:true, maintainAspectRatio:true,
      plugins:{ legend:{display:false} },
      scales:{
        x:{ grid:{color:'rgba(255,255,255,0.04)'}, ticks:{maxTicksLimit:10} },
        y:{ grid:{color:'rgba(255,255,255,0.04)'}, beginAtZero:true, ticks:{precision:0} }
      }
    }
  });
}
window.switchTrendTab = function(type, el){
  State.trendType = type;
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  el.classList.add('active');
  renderTrendChart();
};

function renderCategoryChart(){
  const ctx = document.getElementById('categoryChart');
  const legend = document.getElementById('donutLegend');
  if(!ctx) return;
  const breakdown = DB.getCategoryBreakdown(State.data).slice(0,8);
  const labels = breakdown.map(([l])=>l);
  const values = breakdown.map(([,v])=>v);
  if(State.charts.category) State.charts.category.destroy();
  State.charts.category = new Chart(ctx,{
    type:'doughnut',
    data:{
      labels,
      datasets:[{ data:values, backgroundColor:CHART_COLORS, borderColor:'#0d1530', borderWidth:3, hoverOffset:8 }]
    },
    options:{
      responsive:false, cutout:'68%',
      plugins:{ legend:{display:false}, tooltip:{callbacks:{
        label:c=>`${c.label}: ${c.raw} (${Math.round(c.raw/values.reduce((a,b)=>a+b,0)*100)}%)`
      }}}
    }
  });
  if(legend){
    legend.innerHTML = breakdown.map(([l,v],i)=>`
      <div class="legend-item">
        <span class="legend-dot" style="background:${CHART_COLORS[i%CHART_COLORS.length]}"></span>
        <span class="legend-label">${l}</span>
        <span class="legend-val">${v}</span>
      </div>
    `).join('');
  }
}

function renderDeptBarChart(){
  const ctx = document.getElementById('deptBarChart');
  if(!ctx) return;
  const breakdown = DB.getDeptBreakdown(State.data).slice(0,8);
  const labels = breakdown.map(([l])=>l.split('–')[0].trim().split(' ')[0]);
  const values = breakdown.map(([,v])=>v);
  if(State.charts.deptBar) State.charts.deptBar.destroy();
  State.charts.deptBar = new Chart(ctx,{
    type:'bar',
    data:{
      labels,
      datasets:[{
        label:'Complaints',
        data:values,
        backgroundColor:CHART_COLORS,
        borderRadius:6, borderSkipped:false
      }]
    },
    options:{
      responsive:true, indexAxis:'y',
      plugins:{ legend:{display:false} },
      scales:{
        x:{ grid:{color:'rgba(255,255,255,0.04)'}, beginAtZero:true, ticks:{precision:0} },
        y:{ grid:{display:false} }
      }
    }
  });
}

// ── ANALYTICS SECTION ─────────────────────────────────────────
function renderAnalytics(){
  State.data = DB.loadGrievances();
  renderResolutionChart();
  renderPriorityChart();
  renderHourlyChart();
  renderSLACompliance();
}

function renderResolutionChart(){
  const ctx = document.getElementById('resolutionChart');
  if(!ctx) return;
  const months = DB.getMonthlyResolutionRate(State.data);
  if(State.charts.resolution) State.charts.resolution.destroy();
  State.charts.resolution = new Chart(ctx,{
    type:'bar',
    data:{
      labels:months.map(m=>m.label),
      datasets:[
        { label:'Total',    data:months.map(m=>m.total),    backgroundColor:'rgba(59,130,246,0.3)', borderColor:'#3B82F6', borderWidth:2, borderRadius:4 },
        { label:'Resolved', data:months.map(m=>m.resolved), backgroundColor:'rgba(16,185,129,0.3)', borderColor:'#10B981', borderWidth:2, borderRadius:4 },
        {
          label:'Rate %', data:months.map(m=>m.rate),
          type:'line', borderColor:'#FF6B35', backgroundColor:'transparent',
          tension:0.4, pointRadius:5, pointBackgroundColor:'#FF6B35',
          yAxisID:'y2', borderWidth:2
        }
      ]
    },
    options:{
      responsive:true,
      plugins:{ legend:{display:true, position:'bottom'} },
      scales:{
        y:{ grid:{color:'rgba(255,255,255,0.04)'}, beginAtZero:true },
        y2:{ position:'right', min:0, max:100, grid:{display:false}, ticks:{callback:v=>v+'%'} },
        x:{ grid:{color:'rgba(255,255,255,0.04)'} }
      }
    }
  });
}

function renderPriorityChart(){
  const ctx = document.getElementById('priorityChart');
  if(!ctx) return;
  const pb = DB.getPriorityBreakdown(State.data);
  const labels = Object.keys(pb);
  const values = Object.values(pb);
  const colors = labels.map(l=>PRIORITY_COLORS[l]);
  if(State.charts.priority) State.charts.priority.destroy();
  State.charts.priority = new Chart(ctx,{
    type:'bar',
    data:{
      labels,
      datasets:[{ data:values, backgroundColor:colors, borderRadius:8, borderSkipped:false }]
    },
    options:{
      responsive:true,
      plugins:{ legend:{display:false}, tooltip:{callbacks:{
        label:c=>`${c.label}: ${c.raw} grievances`
      }}},
      scales:{
        y:{ grid:{color:'rgba(255,255,255,0.04)'}, beginAtZero:true, ticks:{precision:0} },
        x:{ grid:{display:false} }
      }
    }
  });
}

function renderHourlyChart(){
  const ctx = document.getElementById('hourlyChart');
  if(!ctx) return;
  const hours = DB.getHourlyVolume(State.data);
  const labels = hours.map((_,i)=>i===0?'12am':i<12?`${i}am`:i===12?'12pm':`${i-12}pm`);
  if(State.charts.hourly) State.charts.hourly.destroy();
  State.charts.hourly = new Chart(ctx,{
    type:'bar',
    data:{
      labels,
      datasets:[{
        label:'Complaints',
        data:hours,
        backgroundColor:hours.map((_,i)=>(i>=9&&i<=17)?'rgba(255,107,53,0.6)':'rgba(59,130,246,0.4)'),
        borderRadius:4, borderSkipped:false
      }]
    },
    options:{
      responsive:true,
      plugins:{ legend:{display:false} },
      scales:{
        y:{ grid:{color:'rgba(255,255,255,0.04)'}, beginAtZero:true, ticks:{precision:0} },
        x:{ grid:{display:false} }
      }
    }
  });
}

function renderSLACompliance(){
  const grid = document.getElementById('slaComplianceGrid');
  if(!grid) return;
  const scores = DB.getDeptScorecard(State.data).filter(d=>d.total>0);
  grid.innerHTML = scores.map(d=>{
    const pct = d.slaCompliance;
    const color = pct>=80?'#10B981':pct>=60?'#F59E0B':'#EF4444';
    return `
      <div class="sla-row">
        <span class="sla-dept-name">${d.abbr}</span>
        <div class="sla-bar-track">
          <div class="sla-bar-fill" style="width:${pct}%;background:${color}"></div>
        </div>
        <span class="sla-pct" style="color:${color}">${pct}%</span>
      </div>
    `;
  }).join('');
}

// ── MAP SECTION ───────────────────────────────────────────────
const DISTRICT_PATHS = [
  { name:'North West Delhi', d:'M 30,90 L 280,20 L 370,20 L 375,145 L 290,185 L 205,205 L 90,215 L 30,185 Z', lx:165, ly:125 },
  { name:'North Delhi',      d:'M 370,20 L 465,20 L 490,108 L 420,155 L 375,145 Z',                             lx:418, ly:88  },
  { name:'North East Delhi', d:'M 465,20 L 565,40 L 600,168 L 492,175 L 490,108 Z',                             lx:527, ly:105 },
  { name:'Shahdara',         d:'M 565,40 L 650,70 L 645,275 L 590,282 L 600,168 Z',                             lx:617, ly:175 },
  { name:'East Delhi',       d:'M 492,175 L 600,168 L 590,282 L 488,282 L 478,232 Z',                           lx:538, ly:232 },
  { name:'Central Delhi',    d:'M 205,205 L 290,185 L 375,145 L 420,155 L 492,175 L 478,232 L 450,292 L 375,312 L 305,300 L 238,295 Z', lx:355, ly:255 },
  { name:'West Delhi',       d:'M 30,185 L 90,215 L 205,205 L 238,295 L 195,378 L 30,378 Z',                   lx:105, ly:295 },
  { name:'New Delhi',        d:'M 238,295 L 305,300 L 330,392 L 225,392 L 195,378 Z',                           lx:263, ly:350 },
  { name:'South West Delhi', d:'M 30,378 L 195,378 L 225,392 L 220,535 L 30,535 Z',                             lx:112, ly:462 },
  { name:'South Delhi',      d:'M 225,392 L 330,392 L 450,292 L 488,282 L 535,380 L 510,535 L 225,535 Z',       lx:378, ly:455 },
  { name:'South East Delhi', d:'M 488,282 L 590,282 L 645,275 L 650,535 L 510,535 L 535,380 Z',                 lx:580, ly:415 }
];

function getDistrictColor(count){
  if(count>400) return '#E74C3C';
  if(count>200) return '#F5A623';
  if(count>100) return '#F0CB35';
  return '#10B981';
}

function renderMap(){
  State.data = DB.loadGrievances();
  const distData = DB.getDistrictBreakdown(State.data);
  const distMap  = {};
  distData.forEach(d=>{ distMap[d.name]=d.count; });

  const svg = document.getElementById('delhiMap');
  if(!svg) return;
  svg.innerHTML='';

  DISTRICT_PATHS.forEach(dp=>{
    const count = distMap[dp.name]||0;
    const color = getDistrictColor(count);
    // Path
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d', dp.d);
    path.setAttribute('fill', color);
    path.setAttribute('fill-opacity','0.7');
    path.setAttribute('class','district-path');
    path.setAttribute('data-district', dp.name);
    path.setAttribute('data-count', count);
    path.setAttribute('tabindex','0');
    path.setAttribute('role','button');
    path.setAttribute('aria-label',`${dp.name}: ${count} grievances`);
    path.addEventListener('click', ()=>selectDistrict(dp.name));
    path.addEventListener('mouseenter', e=>showMapTooltip(e, dp.name, count));
    path.addEventListener('mouseleave', ()=>hideMapTooltip());
    svg.appendChild(path);
    // Label
    const txt = document.createElementNS('http://www.w3.org/2000/svg','text');
    txt.setAttribute('x', dp.lx);
    txt.setAttribute('y', dp.ly);
    txt.setAttribute('class','district-label');
    const lines = dp.name.split(' ');
    if(lines.length>2){
      txt.innerHTML=lines.slice(0,2).map((w,i)=>`<tspan x="${dp.lx}" dy="${i===0?'0':'11'}">${w}</tspan>`).join('')
        +`<tspan x="${dp.lx}" dy="11">${lines.slice(2).join(' ')}</tspan>`;
    } else if(lines.length===2){
      txt.innerHTML=`<tspan x="${dp.lx}" dy="0">${lines[0]}</tspan><tspan x="${dp.lx}" dy="11">${lines[1]}</tspan>`;
    } else {
      txt.textContent = dp.name;
    }
    svg.appendChild(txt);
    State.mapDistricts[dp.name] = { count, path };
  });
  renderDistrictRanking(distData);
}

function selectDistrict(name){
  State.selectedDistrict = name;
  // Highlight
  document.querySelectorAll('.district-path').forEach(p=>{
    p.classList.toggle('selected', p.getAttribute('data-district')===name);
  });
  renderDistrictDetail(name);
}

function showMapTooltip(e, name, count){
  const tt = document.getElementById('mapTooltip');
  if(!tt) return;
  tt.innerHTML = `<strong>${name}</strong><br>${count} grievances`;
  tt.style.display='block';
  tt.style.left=(e.clientX+14)+'px';
  tt.style.top=(e.clientY-10)+'px';
}
function hideMapTooltip(){
  const tt = document.getElementById('mapTooltip');
  if(tt) tt.style.display='none';
}

function renderDistrictRanking(distData){
  const el = document.getElementById('districtRank');
  if(!el) return;
  const sorted = [...distData].sort((a,b)=>b.count-a.count);
  el.innerHTML = sorted.map((d,i)=>`
    <div class="rank-item" onclick="selectDistrict('${d.name}')">
      <span class="rank-num" style="color:${getDistrictColor(d.count)}">${i+1}</span>
      <span class="rank-name">${d.name}</span>
      <span class="rank-count">${d.count}</span>
    </div>
  `).join('');
}

function renderDistrictDetail(name){
  const el = document.getElementById('districtDetail');
  if(!el) return;
  const dData = State.data.filter(g=>g.district===name);
  const open    = dData.filter(g=>g.status==='Open').length;
  const inProg  = dData.filter(g=>g.status==='In Progress').length;
  const res     = dData.filter(g=>g.status==='Resolved'||g.status==='Closed').length;
  const esc     = dData.filter(g=>g.status==='Escalated'||DB.getSLAStatus(g)==='breached').length;
  const topCat  = DB.getCategoryBreakdown(dData)[0];
  el.innerHTML = `
    <div class="dd-name">${name}</div>
    <div class="dd-stat"><span>Total Complaints</span><strong>${dData.length}</strong></div>
    <div class="dd-stat"><span>Open</span><strong style="color:#3B82F6">${open}</strong></div>
    <div class="dd-stat"><span>In Progress</span><strong style="color:#F59E0B">${inProg}</strong></div>
    <div class="dd-stat"><span>Resolved</span><strong style="color:#10B981">${res}</strong></div>
    <div class="dd-stat"><span>Escalated / SLA Breach</span><strong style="color:#EF4444">${esc}</strong></div>
    ${topCat?`<div class="dd-stat"><span>Top Category</span><strong>${topCat[0]}</strong></div>`:''}
    <div style="margin-top:1rem">
      <button class="btn btn-outline" style="width:100%;justify-content:center" onclick="filterRegistryByDistrict('${name}')">
        View All Grievances &#8250;
      </button>
    </div>
  `;
}
window.filterRegistryByDistrict = function(district){
  State.registryFilters.district = district;
  document.getElementById('fDistrict').value = district;
  State.registryPage=1;
  navigateTo('registry');
};

// ── REGISTRY SECTION ──────────────────────────────────────────
function setupRegistryControls(){
  // Populate district & category filters
  const fDist = document.getElementById('fDistrict');
  const fCat  = document.getElementById('fCategory');
  if(fDist) DB.DISTRICTS.forEach(d=>{ const o=document.createElement('option');o.value=d;o.textContent=d;fDist.appendChild(o); });
  if(fCat)  DB.CATEGORIES.forEach(c=>{ const o=document.createElement('option');o.value=c;o.textContent=c;fCat.appendChild(o); });

  // Filter listeners
  ['fStatus','fPriority','fDistrict','fCategory'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.addEventListener('change',()=>{
      const key = { fStatus:'status', fPriority:'priority', fDistrict:'district', fCategory:'category' }[id];
      State.registryFilters[key]=el.value;
      State.registryPage=1;
      renderRegistry();
    });
  });
  const search = document.getElementById('fSearch');
  if(search){
    let debounce;
    search.addEventListener('input',()=>{
      clearTimeout(debounce);
      debounce=setTimeout(()=>{
        State.registryFilters.search=search.value.trim();
        State.registryPage=1;
        renderRegistry();
      },300);
    });
  }
  // Sortable headers
  document.querySelectorAll('.reg-table th[data-col]').forEach(th=>{
    th.addEventListener('click',()=>{
      const col = th.dataset.col;
      if(State.registrySort.col===col){
        State.registrySort.dir = State.registrySort.dir==='asc'?'desc':'asc';
      } else {
        State.registrySort = { col, dir:'desc' };
      }
      document.querySelectorAll('.reg-table th[data-col]').forEach(h=>{
        h.classList.remove('sort-asc','sort-desc');
      });
      th.classList.add(State.registrySort.dir==='asc'?'sort-asc':'sort-desc');
      renderRegistry();
    });
  });
}

function getFilteredData(){
  let d = [...State.data];
  const f = State.registryFilters;
  if(f.status)   d = d.filter(g=>g.status===f.status);
  if(f.priority) d = d.filter(g=>g.priority===f.priority);
  if(f.district) d = d.filter(g=>g.district===f.district);
  if(f.category) d = d.filter(g=>g.category===f.category);
  if(f.search){
    const q = f.search.toLowerCase();
    d = d.filter(g=>
      g.id.toLowerCase().includes(q)||
      g.citizen.name.toLowerCase().includes(q)||
      g.title.toLowerCase().includes(q)||
      g.department.toLowerCase().includes(q)||
      g.district.toLowerCase().includes(q)
    );
  }
  // Sort
  const { col, dir } = State.registrySort;
  d.sort((a,b)=>{
    let va=a[col]||'', vb=b[col]||'';
    if(col==='citizen') { va=a.citizen.name; vb=b.citizen.name; }
    if(typeof va==='string') va=va.toLowerCase(), vb=vb.toLowerCase();
    if(va<vb) return dir==='asc'?-1:1;
    if(va>vb) return dir==='asc'?1:-1;
    return 0;
  });
  return d;
}

function renderRegistry(){
  State.data = DB.loadGrievances();
  const filtered = getFilteredData();
  const total = filtered.length;
  const pageSize = State.registryPageSize;
  const totalPages = Math.ceil(total/pageSize);
  if(State.registryPage>totalPages) State.registryPage=1;
  const start = (State.registryPage-1)*pageSize;
  const page  = filtered.slice(start, start+pageSize);

  const body = document.getElementById('regBody');
  if(!body) return;
  if(!page.length){
    body.innerHTML=`<tr><td colspan="9" class="no-data">No grievances match the current filters.</td></tr>`;
  } else {
    body.innerHTML = page.map(g=>buildTableRow(g)).join('');
  }
  // Count
  const countEl = document.getElementById('tableCount');
  if(countEl) countEl.textContent = `Showing ${start+1}–${Math.min(start+pageSize,total)} of ${total} grievances`;
  renderPagination(totalPages);
}

function buildTableRow(g){
  const slaStatus = DB.getSLAStatus(g);
  const oh = DB.getOverdueHours(g);
  let slaTxt='', slaClass='sla-ok';
  if(g.status==='Resolved'||g.status==='Closed'){
    slaTxt='✓ Met'; slaClass='sla-ok';
  } else if(slaStatus==='breached'){
    slaTxt=`${oh}h overdue`; slaClass='sla-breach';
  } else if(slaStatus==='warning'){
    const deadline = new Date(g.slaDeadline);
    const hl = Math.round((deadline-new Date())/3600000);
    slaTxt=`${hl}h left`; slaClass='sla-warn';
  } else {
    const deadline = new Date(g.slaDeadline);
    const hl = Math.round((deadline-new Date())/3600000);
    slaTxt=`${hl}h left`; slaClass='sla-ok';
  }
  const statusCls = g.status.toLowerCase().replace(' ','-');
  const priCls    = g.priority.toLowerCase();
  return `
    <tr>
      <td><span class="grv-id-link" onclick="openGrievanceModal('${g.id}')">${g.id}</span></td>
      <td><div style="font-weight:500">${escapeHtml(g.citizen.name)}</div><div style="font-size:.72rem;color:var(--text-dim)">${g.district}</div></td>
      <td>${escapeHtml(g.category)}</td>
      <td>${escapeHtml(g.district)}</td>
      <td><span class="badge badge-${priCls}">${g.priority}</span></td>
      <td><span class="badge badge-${statusCls}">${g.status}</span></td>
      <td><div style="font-size:.8rem">${DB.fmtDate(g.submittedAt)}</div><div style="font-size:.7rem;color:var(--text-dim)">${DB.fmtTime(g.submittedAt)}</div></td>
      <td><span class="sla-cell ${slaClass}">${slaTxt}</span></td>
      <td>
        <div class="action-btns">
          <button class="act-btn view" onclick="openGrievanceModal('${g.id}')">View</button>
          <button class="act-btn assign" onclick="openAssignModal('${g.id}')">Assign</button>
          <button class="act-btn update" onclick="openUpdateModal('${g.id}')">Update</button>
        </div>
      </td>
    </tr>
  `;
}

function renderPagination(totalPages){
  const pag = document.getElementById('pagination');
  if(!pag) return;
  const cur = State.registryPage;
  let html='';
  html+=`<button class="page-btn" onclick="goToPage(${cur-1})" ${cur<=1?'disabled':''}>&#8249;</button>`;
  const pages=[];
  if(totalPages<=7){ for(let i=1;i<=totalPages;i++) pages.push(i); }
  else {
    pages.push(1);
    if(cur>3) pages.push('…');
    for(let i=Math.max(2,cur-1);i<=Math.min(totalPages-1,cur+1);i++) pages.push(i);
    if(cur<totalPages-2) pages.push('…');
    pages.push(totalPages);
  }
  pages.forEach(p=>{
    if(p==='…') html+=`<span class="page-btn" style="cursor:default">…</span>`;
    else html+=`<button class="page-btn ${p===cur?'active':''}" onclick="goToPage(${p})">${p}</button>`;
  });
  html+=`<button class="page-btn" onclick="goToPage(${cur+1})" ${cur>=totalPages?'disabled':''}>&#8250;</button>`;
  pag.innerHTML=html;
}
window.goToPage=function(p){
  const total = Math.ceil(getFilteredData().length/State.registryPageSize);
  if(p<1||p>total) return;
  State.registryPage=p;
  renderRegistry();
};

// ── GRIEVANCE DETAIL MODAL ────────────────────────────────────
window.openGrievanceModal = function(id){
  const g = DB.getGrievanceById(id);
  if(!g) return;
  const slaStatus = DB.getSLAStatus(g);
  const oh = DB.getOverdueHours(g);
  const content = `
    <div class="modal-title" id="modalTitle">${g.id} — ${escapeHtml(g.title)}</div>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1.25rem">
      <span class="badge badge-${g.status.toLowerCase().replace(' ','-')}">${g.status}</span>
      <span class="badge badge-${g.priority.toLowerCase()}">${g.priority}</span>
      ${slaStatus==='breached'?`<span class="badge badge-escalated">⏰ SLA Breached ${oh}h</span>`:''}
    </div>
    <div class="modal-section">
      <div class="modal-section-title">Citizen Information</div>
      <div class="modal-info-grid">
        <div class="modal-info-item"><div class="modal-info-label">Name</div><div class="modal-info-val">${escapeHtml(g.citizen.name)}</div></div>
        <div class="modal-info-item"><div class="modal-info-label">Phone</div><div class="modal-info-val">${escapeHtml(g.citizen.phone)}</div></div>
        <div class="modal-info-item"><div class="modal-info-label">Email</div><div class="modal-info-val">${escapeHtml(g.citizen.email||'N/A')}</div></div>
        <div class="modal-info-item"><div class="modal-info-label">Aadhaar</div><div class="modal-info-val">${escapeHtml(g.citizen.aadhaar||'N/A')}</div></div>
        <div class="modal-info-item" style="grid-column:1/-1"><div class="modal-info-label">Address</div><div class="modal-info-val">${escapeHtml(g.citizen.address)}</div></div>
      </div>
    </div>
    <div class="modal-section">
      <div class="modal-section-title">Grievance Details</div>
      <div class="modal-info-grid">
        <div class="modal-info-item"><div class="modal-info-label">Category</div><div class="modal-info-val">${g.category}</div></div>
        <div class="modal-info-item"><div class="modal-info-label">District</div><div class="modal-info-val">${g.district}</div></div>
        <div class="modal-info-item"><div class="modal-info-label">Department</div><div class="modal-info-val">${g.department}</div></div>
        <div class="modal-info-item"><div class="modal-info-label">Assigned To</div><div class="modal-info-val">${g.assignedTo||'Not Assigned'}</div></div>
        <div class="modal-info-item"><div class="modal-info-label">Submitted</div><div class="modal-info-val">${DB.fmtDateTime(g.submittedAt)}</div></div>
        <div class="modal-info-item"><div class="modal-info-label">SLA Deadline</div><div class="modal-info-val" style="color:${slaStatus==='breached'?'#EF4444':'inherit'}">${DB.fmtDateTime(g.slaDeadline)}</div></div>
        ${g.resolvedAt?`<div class="modal-info-item"><div class="modal-info-label">Resolved At</div><div class="modal-info-val" style="color:#10B981">${DB.fmtDateTime(g.resolvedAt)}</div></div>`:''}
      </div>
    </div>
    <div class="modal-section">
      <div class="modal-section-title">Description</div>
      <div class="modal-desc-box">${escapeHtml(g.description)}</div>
    </div>
    <div class="modal-section">
      <div class="modal-section-title">Activity Timeline</div>
      <div class="modal-updates">
        ${(g.updates||[]).map(u=>`
          <div class="update-item">
            <span class="update-dot"></span>
            <div class="update-content">
              <div class="update-msg">${escapeHtml(u.msg)}</div>
              <div class="update-meta">${u.by} · ${DB.fmtDateTime(u.ts)}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    ${g.citizenFeedback?`
    <div class="modal-section">
      <div class="modal-section-title">Citizen Feedback</div>
      <div style="font-size:.875rem">Rating: ${'★'.repeat(g.citizenFeedback.rating)}${'☆'.repeat(5-g.citizenFeedback.rating)} · ${escapeHtml(g.citizenFeedback.comment)}</div>
    </div>`:''}
    <div class="modal-actions">
      <button class="btn btn-outline" onclick="openAssignModal('${g.id}')">👤 Re-Assign</button>
      <button class="btn btn-outline" onclick="openUpdateModal('${g.id}')">🔄 Update Status</button>
      ${g.status!=='Escalated'&&g.status!=='Resolved'&&g.status!=='Closed'?`<button class="btn btn-outline" style="color:#EF4444;border-color:rgba(239,68,68,.3)" onclick="escalateGrievance('${g.id}')">⚡ Escalate</button>`:''}
      ${g.status!=='Resolved'&&g.status!=='Closed'?`<button class="btn btn-submit" onclick="markResolved('${g.id}')">✓ Mark Resolved</button>`:''}
    </div>
  `;
  document.getElementById('modalContent').innerHTML = content;
  document.getElementById('modalOverlay').removeAttribute('hidden');
};
window.closeModal=function(){
  document.getElementById('modalOverlay').setAttribute('hidden','');
};
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModal(); });
document.getElementById('modalOverlay')?.addEventListener('click',e=>{ if(e.target===e.currentTarget) closeModal(); });

// ── ASSIGN MODAL ──────────────────────────────────────────────
window.openAssignModal = function(id){
  const g = DB.getGrievanceById(id);
  if(!g) return;
  const officers = ['Officer Suresh Yadav','Officer Kavita Sharma','Officer Ramesh Chandra','Officer Priya Nair','Officer Ajay Verma','Officer Deepika Singh','Officer Manoj Tiwari'];
  document.getElementById('modalContent').innerHTML = `
    <div class="modal-title">Assign Grievance — ${g.id}</div>
    <div class="modal-update-form">
      <div class="form-field">
        <label>Department</label>
        <select class="modal-status-select" id="assignDept">
          ${DB.DEPARTMENTS.map(d=>`<option value="${d.name}" ${d.name===g.department?'selected':''}>${d.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-field">
        <label>Assign To Officer</label>
        <select class="modal-status-select" id="assignOfficer">
          ${officers.map(o=>`<option value="${o}" ${o===g.assignedTo?'selected':''}>${o}</option>`).join('')}
        </select>
      </div>
      <div class="form-field">
        <label>Note (optional)</label>
        <textarea class="modal-note-input" id="assignNote" rows="3" placeholder="Assignment instructions or context…"></textarea>
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="saveAssignment('${g.id}')">✓ Save Assignment</button>
    </div>
  `;
  document.getElementById('modalOverlay').removeAttribute('hidden');
};
window.saveAssignment=function(id){
  const dept    = document.getElementById('assignDept')?.value;
  const officer = document.getElementById('assignOfficer')?.value;
  const note    = document.getElementById('assignNote')?.value;
  const now     = new Date().toISOString();
  const g = DB.getGrievanceById(id);
  if(!g) return;
  const newUpdates = [...(g.updates||[]), {
    ts:now,
    msg:`Re-assigned to ${officer} (${dept})${note?'. Note: '+note:''}`,
    by:'CM Office'
  }];
  DB.updateGrievance(id,{ department:dept, assignedTo:officer, assignedAt:now, updates:newUpdates });
  State.data = DB.loadGrievances();
  addNotification('👤',`${id} assigned to ${officer}`,'just now');
  closeModal();
  renderRegistry();
  showToast('Grievance assigned successfully!','#10B981');
};

// ── STATUS UPDATE MODAL ───────────────────────────────────────
window.openUpdateModal = function(id){
  const g = DB.getGrievanceById(id);
  if(!g) return;
  document.getElementById('modalContent').innerHTML = `
    <div class="modal-title">Update Status — ${g.id}</div>
    <div class="modal-update-form">
      <div class="form-field">
        <label>New Status</label>
        <select class="modal-status-select" id="newStatus">
          ${DB.STATUSES.map(s=>`<option value="${s}" ${s===g.status?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
      <div class="form-field">
        <label>Update Note <span class="req">*</span></label>
        <textarea class="modal-note-input" id="updateNote" rows="3" placeholder="Describe the action taken or update…"></textarea>
      </div>
      <div class="form-field">
        <label>Updated By</label>
        <input type="text" class="modal-note-input" id="updatedBy" placeholder="Officer name / designation" value="${g.assignedTo||''}"/>
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="saveStatusUpdate('${g.id}')">✓ Save Update</button>
    </div>
  `;
  document.getElementById('modalOverlay').removeAttribute('hidden');
};
window.saveStatusUpdate=function(id){
  const newStatus = document.getElementById('newStatus')?.value;
  const note      = document.getElementById('updateNote')?.value?.trim();
  const by        = document.getElementById('updatedBy')?.value?.trim()||'System';
  if(!note){ showToast('Please enter an update note.','#EF4444'); return; }
  const now = new Date().toISOString();
  const g = DB.getGrievanceById(id);
  if(!g) return;
  const updates = [...(g.updates||[]),{ ts:now, msg:note, by }];
  const changes = { status:newStatus, updates };
  if(newStatus==='Resolved'||newStatus==='Closed') changes.resolvedAt=now;
  DB.updateGrievance(id, changes);
  State.data = DB.loadGrievances();
  addNotification('🔄',`${id} status updated to ${newStatus}`,'just now');
  closeModal();
  renderRegistry();
  showToast(`Status updated to "${newStatus}"!`,'#10B981');
};
window.escalateGrievance=function(id){
  const g=DB.getGrievanceById(id);
  if(!g) return;
  const now=new Date().toISOString();
  const updates=[...(g.updates||[]),{ ts:now, msg:`Manually escalated to CM Office by administrator.`, by:'CM Dashboard' }];
  DB.updateGrievance(id,{ status:'Escalated', escalationLevel:(g.escalationLevel||0)+1, updates });
  State.data=DB.loadGrievances();
  closeModal();
  renderRegistry();
  updateBadges();
  showToast(`${id} escalated!`,'#EF4444');
};
window.markResolved=function(id){
  const now=new Date().toISOString();
  const g=DB.getGrievanceById(id);
  if(!g) return;
  const updates=[...(g.updates||[]),{ ts:now, msg:'Marked as Resolved by CM Office.', by:'CM Dashboard' }];
  DB.updateGrievance(id,{ status:'Resolved', resolvedAt:now, updates });
  State.data=DB.loadGrievances();
  closeModal();
  renderRegistry();
  updateBadges();
  showToast(`${id} marked resolved!`,'#10B981');
};

// ── SUBMIT FORM ───────────────────────────────────────────────
let formStepCurrent=1;
function populateFormSelects(){
  const cats  = document.getElementById('f_category');
  const dists = document.getElementById('f_district');
  const depts = document.getElementById('f_dept');
  if(cats)  DB.CATEGORIES.forEach(c=>{ const o=document.createElement('option');o.value=c;o.textContent=c;cats.appendChild(o); });
  if(dists) DB.DISTRICTS.forEach(d=>{ const o=document.createElement('option');o.value=d;o.textContent=d;dists.appendChild(o); });
  if(depts) DB.DEPARTMENTS.forEach(d=>{ const o=document.createElement('option');o.value=d.name;o.textContent=d.name;depts.appendChild(o); });
}
window.submitFormStep=function(step){
  if(step===2 && !validateStep1()) return;
  if(step===3 && !validateStep2()) return;
  if(step===3) buildReviewPanel();
  goToStep(step);
};
function goToStep(n){
  formStepCurrent=n;
  document.querySelectorAll('.form-step').forEach((s,i)=>s.classList.toggle('active',(i+1)===n));
  const label = document.getElementById('stepLabel');
  const prog  = document.getElementById('formProgressFill');
  if(label) label.textContent = n<=3?`Step ${n} of 3`:'';
  const pcts = [33.3,66.6,100,100];
  if(prog) prog.style.width=(pcts[n-1]||100)+'%';
}
function validateStep1(){
  let ok=true;
  const name=document.getElementById('f_name').value.trim();
  const phone=document.getElementById('f_phone').value.trim();
  const addr=document.getElementById('f_address').value.trim();
  showErr('e_name',!name?'Full name is required':'');
  showErr('e_phone',!phone?'Mobile number is required':!/^(\+91[-\s]?)?[6-9]\d{9}$/.test(phone.replace(/[\s-]/g,''))?'Invalid mobile number':'');
  showErr('e_address',!addr?'Address is required':'');
  if(!name||!phone||!addr) ok=false;
  if(phone&&!/^(\+91[-\s]?)?[6-9]\d{9}$/.test(phone.replace(/[\s-]/g,''))) ok=false;
  return ok;
}
function validateStep2(){
  let ok=true;
  const cat  = document.getElementById('f_category').value;
  const dist = document.getElementById('f_district').value;
  const title= document.getElementById('f_title').value.trim();
  const desc = document.getElementById('f_desc').value.trim();
  showErr('e_category',!cat?'Please select a category':'');
  showErr('e_district',!dist?'Please select a district':'');
  showErr('e_title',!title?'Title is required':title.length<10?'Title too short (min 10 chars)':'');
  showErr('e_desc',!desc?'Description is required':desc.length<20?'Description too short (min 20 chars)':'');
  if(!cat||!dist||title.length<10||desc.length<20) ok=false;
  return ok;
}
function showErr(id,msg){
  const el=document.getElementById(id);
  if(el) el.textContent=msg;
}
function buildReviewPanel(){
  const p=document.getElementById('reviewPanel');
  if(!p) return;
  const vals={
    'Name':document.getElementById('f_name').value,
    'Phone':document.getElementById('f_phone').value,
    'Email':document.getElementById('f_email').value||'Not provided',
    'Address':document.getElementById('f_address').value,
    'Category':document.getElementById('f_category').value,
    'District':document.getElementById('f_district').value,
    'Priority':document.getElementById('f_priority').value,
    'Department':document.getElementById('f_dept').value||'Auto-assign',
    'Title':document.getElementById('f_title').value,
    'Description':document.getElementById('f_desc').value.substring(0,150)+'…'
  };
  p.innerHTML=Object.entries(vals).map(([k,v])=>`
    <div class="review-row"><span>${k}</span><span>${escapeHtml(v)}</span></div>
  `).join('');
}
window.handleGrievanceSubmit=function(){
  const consent=document.getElementById('f_consent');
  if(!consent?.checked){ showToast('Please accept the declaration to proceed.','#EF4444'); return; }
  const cat  = document.getElementById('f_category').value;
  const dept = document.getElementById('f_dept').value || DB.getDeptForCategory(cat);
  const now  = new Date().toISOString();
  const n    = DB.getNextGrvNumber();
  const id   = DB.generateGrvId(n);
  const priority = document.getElementById('f_priority').value;
  const slaDeadline = new Date(new Date().getTime()+DB.SLA_HOURS[priority]*3600000).toISOString();
  const g = {
    id,
    citizen:{
      name:  document.getElementById('f_name').value,
      phone: document.getElementById('f_phone').value,
      email: document.getElementById('f_email').value,
      address:document.getElementById('f_address').value,
      aadhaar:document.getElementById('f_aadhaar').value?`XXXX-XXXX-${document.getElementById('f_aadhaar').value}`:'N/A'
    },
    category:cat,
    district:document.getElementById('f_district').value,
    department:dept,
    priority,
    status:'Open',
    title:document.getElementById('f_title').value,
    description:document.getElementById('f_desc').value,
    submittedAt:now,
    assignedTo:'Auto-Assigned',
    assignedAt:now,
    slaDeadline,
    resolvedAt:null,
    escalationLevel:0,
    updates:[{ ts:now, msg:'Grievance received and auto-routed to nodal officer.', by:'System' }],
    citizenFeedback:null
  };
  DB.addGrievance(g);
  State.data = DB.loadGrievances();
  document.getElementById('successGrvId').textContent = id;
  // Show success step
  document.querySelectorAll('.form-step').forEach(s=>s.classList.remove('active'));
  document.getElementById('formStepSuccess').classList.add('active');
  document.getElementById('stepLabel').textContent='Submitted';
  document.getElementById('formProgressFill').style.width='100%';
  addNotification('📨',`New grievance ${id} submitted — ${priority} priority`,'just now');
  updateBadges();
  showToast(`Grievance ${id} submitted!`,'#10B981');
};
window.resetForm=function(){
  ['f_name','f_phone','f_email','f_aadhaar','f_address','f_title','f_desc'].forEach(id=>{
    const el=document.getElementById(id); if(el) el.value='';
  });
  ['f_category','f_district','f_dept'].forEach(id=>{
    const el=document.getElementById(id); if(el) el.selectedIndex=0;
  });
  document.getElementById('f_priority').value='Medium';
  document.getElementById('f_consent').checked=false;
  formStepCurrent=1;
  goToStep(1);
};
window.goToTrack=function(){
  const id=document.getElementById('successGrvId').textContent;
  document.getElementById('trackInput').value=id;
  navigateTo('track');
  setTimeout(()=>trackGrievance(),200);
};

// ── TRACK SECTION ─────────────────────────────────────────────
function renderTrack(){
  State.data = DB.loadGrievances();
  renderRecentlyResolved();
}
window.trackGrievance=function(){
  const id=document.getElementById('trackInput').value.trim().toUpperCase();
  const result=document.getElementById('trackResult');
  if(!id){ result.innerHTML='<p class="track-not-found">Please enter a GRV-ID.</p>'; return; }
  const g = DB.getGrievanceById(id);
  if(!g){ result.innerHTML=`<div class="track-not-found">No grievance found with ID <strong>${escapeHtml(id)}</strong>.<br>Please check the ID and try again.</div>`; return; }
  const slaStatus = DB.getSLAStatus(g);
  const steps = [
    { msg:'Grievance Received', done:true, time:g.submittedAt },
    { msg:'Assigned to Nodal Officer', done:!!g.assignedAt, time:g.assignedAt },
    { msg:'Under Investigation / Action', done:g.status==='In Progress'||g.status==='Resolved'||g.status==='Closed', time:null },
    { msg:'Resolved', done:g.status==='Resolved'||g.status==='Closed', time:g.resolvedAt }
  ];
  const currentStepIdx = steps.findLastIndex(s=>s.done);
  result.innerHTML = `
    <div class="track-card">
      <div class="track-id-row">
        <span class="track-grv-id">${g.id}</span>
        <span class="badge badge-${g.status.toLowerCase().replace(' ','-')}">${g.status}</span>
      </div>
      <div class="review-row"><span>Title</span><span>${escapeHtml(g.title)}</span></div>
      <div class="review-row"><span>Category</span><span>${g.category}</span></div>
      <div class="review-row"><span>Department</span><span>${g.department}</span></div>
      <div class="review-row"><span>Priority</span><span class="badge badge-${g.priority.toLowerCase()}">${g.priority}</span></div>
      <div class="review-row"><span>Assigned To</span><span>${escapeHtml(g.assignedTo||'Pending')}</span></div>
      <div class="review-row"><span>SLA Deadline</span><span style="color:${slaStatus==='breached'?'#EF4444':'inherit'}">${DB.fmtDateTime(g.slaDeadline)}</span></div>
      <div class="track-timeline" style="margin-top:1.25rem">
        ${steps.map((s,i)=>`
          <div class="timeline-item">
            <span class="tl-dot ${s.done?'done':i===currentStepIdx+1?'active':'pending'}">${s.done?'✓':'○'}</span>
            <div class="tl-content">
              <div class="tl-msg" style="color:${s.done?'var(--text)':'var(--text-dim)'}">${s.msg}</div>
              ${s.time?`<div class="tl-time">${DB.fmtDateTime(s.time)}</div>`:''}
            </div>
          </div>
        `).join('')}
      </div>
      ${g.updates&&g.updates.length?`
        <div style="margin-top:1rem">
          <div style="font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--text-mute);margin-bottom:.5rem">Latest Update</div>
          <div style="font-size:.82rem;color:var(--text)">${escapeHtml(g.updates[g.updates.length-1].msg)}</div>
          <div style="font-size:.72rem;color:var(--text-dim)">${g.updates[g.updates.length-1].by} · ${DB.fmtDateTime(g.updates[g.updates.length-1].ts)}</div>
        </div>`:''}
    </div>
  `;
};
function renderRecentlyResolved(){
  const el=document.getElementById('recentlyResolved');
  if(!el) return;
  const resolved = State.data.filter(g=>g.status==='Resolved'||g.status==='Closed')
    .sort((a,b)=>new Date(b.resolvedAt)-new Date(a.resolvedAt)).slice(0,8);
  el.innerHTML = resolved.map(g=>`
    <div class="resolved-item">
      <span class="grv-id-link" onclick="document.getElementById('trackInput').value='${g.id}';trackGrievance()">${g.id}</span>
      <span style="flex:1;font-size:.78rem;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis">${escapeHtml(g.title.substring(0,40))}…</span>
      <span class="badge badge-resolved">Resolved</span>
    </div>
  `).join('');
}

// ── ESCALATIONS SECTION ───────────────────────────────────────
function renderEscalations(){
  State.data = DB.loadGrievances();
  const esc = DB.getEscalatedGrievances(State.data);
  const countEl = document.getElementById('escalationCount');
  if(countEl) countEl.textContent = `${esc.length} Breached`;
  const list = document.getElementById('escalationList');
  if(!list) return;
  if(!esc.length){
    list.innerHTML='<div class="empty-state">✅ No SLA breaches at this time. All grievances are within deadline.</div>';
    return;
  }
  list.innerHTML = esc.map(g=>{
    const oh = DB.getOverdueHours(g);
    const lvl = g.escalationLevel||Math.min(4,Math.ceil(oh/24));
    return `
      <div class="esc-item">
        <div class="esc-level l${lvl}">L${lvl}</div>
        <div class="esc-body">
          <div class="esc-id">${g.id}</div>
          <div class="esc-title">${escapeHtml(g.title)}</div>
          <div class="esc-meta">${g.district} · ${g.department} · ${g.priority} Priority · Submitted ${DB.fmtDate(g.submittedAt)}</div>
        </div>
        <div class="esc-overdue">${oh}h overdue</div>
        <button class="esc-action-btn" onclick="openGrievanceModal('${g.id}')">Take Action</button>
      </div>
    `;
  }).join('');
}

// ── DEPARTMENTS SECTION ───────────────────────────────────────
function renderDepartments(){
  State.data = DB.loadGrievances();
  const scores = DB.getDeptScorecard(State.data);
  const grid = document.getElementById('deptGrid');
  const month = document.getElementById('deptReportMonth');
  if(month) month.textContent = new Date().toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  if(!grid) return;
  grid.innerHTML = scores.filter(d=>d.total>0).map(d=>{
    const slaColor = d.slaCompliance>=80?'#10B981':d.slaCompliance>=60?'#F59E0B':'#EF4444';
    return `
      <div class="dept-card">
        <div class="dept-card-header">
          <div class="dept-icon" style="background:${d.color}22;color:${d.color}">${d.icon}</div>
          <div><div class="dept-name">${d.name.split('–')[0].trim()}</div><div class="dept-abbr">${d.abbr}</div></div>
        </div>
        <div class="dept-stats">
          <div class="dept-stat"><div class="dept-stat-val">${d.total}</div><div class="dept-stat-lbl">Total</div></div>
          <div class="dept-stat"><div class="dept-stat-val" style="color:#10B981">${d.resolved}</div><div class="dept-stat-lbl">Resolved</div></div>
          <div class="dept-stat"><div class="dept-stat-val" style="color:#F59E0B">${d.pending}</div><div class="dept-stat-lbl">Pending</div></div>
          <div class="dept-stat"><div class="dept-stat-val" style="color:#EF4444">${d.slaBreached}</div><div class="dept-stat-lbl">SLA Breach</div></div>
        </div>
        <div style="margin-top:.75rem;font-size:.75rem;color:var(--text-dim)">Avg Resolution: <strong style="color:var(--text)">${d.avgRes}h</strong></div>
        <div class="dept-sla-bar"><div class="dept-sla-fill" style="width:${d.slaCompliance}%;background:${slaColor}"></div></div>
        <div class="dept-sla-label"><span>SLA Compliance</span><span style="color:${slaColor};font-weight:700">${d.slaCompliance}%</span></div>
      </div>
    `;
  }).join('');
}

// ── REPORTS SECTION ───────────────────────────────────────────
function renderReports(){
  State.data = DB.loadGrievances();
  const kpi = DB.getKPIs(State.data);
  // Mini KPIs
  const miniRow = document.getElementById('reportKpiRow');
  if(miniRow){
    const resRate = kpi.total?Math.round((kpi.resolved/kpi.total)*100):0;
    miniRow.innerHTML = [
      { icon:'📊', val:`${resRate}%`, lbl:'Resolution Rate' },
      { icon:'⏱', val:`${kpi.avgResHours}h`, lbl:'Avg Resolution Time' },
      { icon:'📍', val:'11', lbl:'Districts Monitored' },
      { icon:'🏛️', val:'24', lbl:'Departments Covered' },
      { icon:'👥', val:kpi.total, lbl:'Total Citizens Served' },
      { icon:'⚡', val:kpi.escalated, lbl:'Active Escalations' }
    ].map(c=>`
      <div class="kpi-card report-stat" style="--kpi-color:#FF6B35">
        <span class="rs-icon">${c.icon}</span>
        <div class="rs-body"><div class="rs-val">${c.val}</div><div class="rs-lbl">${c.lbl}</div></div>
      </div>
    `).join('');
  }
  renderYoYChart();
  renderStatusChart();
  renderInsights();
  renderExecSummary();
}

function renderYoYChart(){
  const ctx = document.getElementById('yoyChart');
  if(!ctx) return;
  const months = DB.getMonthlyResolutionRate(State.data);
  const prevYear = months.map(m=>Math.max(0,m.total+Math.floor((Math.random()-.3)*m.total)));
  if(State.charts.yoy) State.charts.yoy.destroy();
  State.charts.yoy = new Chart(ctx,{
    type:'bar',
    data:{
      labels:months.map(m=>m.label),
      datasets:[
        { label:'2026', data:months.map(m=>m.total), backgroundColor:'rgba(255,107,53,0.6)', borderColor:'#FF6B35', borderWidth:1, borderRadius:4 },
        { label:'2025', data:prevYear, backgroundColor:'rgba(59,130,246,0.3)', borderColor:'#3B82F6', borderWidth:1, borderRadius:4 }
      ]
    },
    options:{
      responsive:true,
      plugins:{ legend:{display:true,position:'bottom'} },
      scales:{ y:{grid:{color:'rgba(255,255,255,0.04)'},beginAtZero:true}, x:{grid:{display:false}} }
    }
  });
}
function renderStatusChart(){
  const ctx = document.getElementById('statusChart');
  if(!ctx) return;
  const sb = DB.getStatusBreakdown(State.data);
  if(State.charts.status) State.charts.status.destroy();
  State.charts.status = new Chart(ctx,{
    type:'doughnut',
    data:{
      labels:Object.keys(sb),
      datasets:[{ data:Object.values(sb), backgroundColor:Object.keys(sb).map(s=>STATUS_COLORS[s]||'#888'), borderColor:'#0d1530', borderWidth:3, hoverOffset:8 }]
    },
    options:{
      responsive:true, cutout:'60%',
      plugins:{ legend:{display:true,position:'bottom'} }
    }
  });
}
function renderInsights(){
  const grid = document.getElementById('insightsGrid');
  if(!grid) return;
  const insights = DB.getAIInsights(State.data);
  grid.innerHTML = insights.map(i=>`
    <div class="insight-item">
      <div class="insight-icon">${i.icon}</div>
      <div class="insight-title">${i.title}</div>
      <div class="insight-body">${i.body}</div>
      <span class="insight-tag tag-${i.tag}">${i.tagLabel}</span>
    </div>
  `).join('');
}
function renderExecSummary(){
  const el = document.getElementById('execSummary');
  if(!el) return;
  const kpi   = DB.getKPIs(State.data);
  const scores= DB.getDeptScorecard(State.data).filter(d=>d.total>0).sort((a,b)=>b.slaCompliance-a.slaCompliance);
  const distData = DB.getDistrictBreakdown(State.data);
  el.innerHTML = `
    <div class="exec-section-title">Key Performance Indicators</div>
    <table class="exec-table">
      <thead><tr><th>Metric</th><th>Value</th><th>Status</th></tr></thead>
      <tbody>
        <tr><td>Total Grievances (All Time)</td><td>${kpi.total}</td><td><span class="badge badge-in-progress">Monitoring</span></td></tr>
        <tr><td>Resolved</td><td>${kpi.resolved} (${kpi.total?Math.round(kpi.resolved/kpi.total*100):0}%)</td><td><span class="badge badge-resolved">On Track</span></td></tr>
        <tr><td>Pending (Open + In Progress)</td><td>${kpi.pending}</td><td><span class="badge badge-in-progress">Active</span></td></tr>
        <tr><td>SLA Breaches</td><td>${kpi.escalated}</td><td><span class="badge badge-${kpi.escalated>10?'escalated':'resolved'}">${kpi.escalated>10?'Critical':'Acceptable'}</span></td></tr>
        <tr><td>Avg Resolution Time</td><td>${kpi.avgResHours}h</td><td><span class="badge badge-${kpi.avgResHours<=72?'resolved':'in-progress'}">${kpi.avgResHours<=72?'Within SLA':'Needs Improvement'}</span></td></tr>
        <tr><td>Received Today</td><td>${kpi.today}</td><td><span class="badge badge-open">Live</span></td></tr>
      </tbody>
    </table>
    <div class="exec-section-title">Top 5 Districts by Complaint Volume</div>
    <table class="exec-table">
      <thead><tr><th>Rank</th><th>District</th><th>Complaints</th><th>Status</th></tr></thead>
      <tbody>
        ${distData.slice(0,5).map((d,i)=>`
          <tr><td>${i+1}</td><td>${d.name}</td><td>${d.count}</td>
          <td><span class="badge badge-${d.count>300?'escalated':d.count>150?'in-progress':'resolved'}">${d.count>300?'High':'Moderate'}</span></td></tr>
        `).join('')}
      </tbody>
    </table>
    <div class="exec-section-title">Department Leaderboard (SLA Compliance)</div>
    <table class="exec-table">
      <thead><tr><th>Rank</th><th>Department</th><th>Total</th><th>Resolved</th><th>SLA Compliance</th><th>Avg Time</th></tr></thead>
      <tbody>
        ${scores.map((d,i)=>`
          <tr>
            <td>${i+1}</td><td>${d.name}</td><td>${d.total}</td><td>${d.resolved}</td>
            <td><span style="color:${d.slaCompliance>=80?'#10B981':d.slaCompliance>=60?'#F59E0B':'#EF4444'};font-weight:700">${d.slaCompliance}%</span></td>
            <td>${d.avgRes}h</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <div style="margin-top:1.5rem;font-size:.78rem;color:var(--text-dim)">
      Report generated on ${DB.fmtDateTime(new Date().toISOString())} · Chief Minister's Grievance Management Dashboard · NCT of Delhi
    </div>
  `;
}

// ── EXPORT & PRINT ────────────────────────────────────────────
window.exportCSV=function(){
  const filtered = getFilteredData();
  const headers = ['GRV-ID','Citizen Name','Phone','Category','District','Department','Priority','Status','Submitted','SLA Deadline','Resolved','Assigned To'];
  const rows = filtered.map(g=>[
    g.id,g.citizen.name,g.citizen.phone,g.category,g.district,
    g.department,g.priority,g.status,
    DB.fmtDateTime(g.submittedAt),DB.fmtDateTime(g.slaDeadline),
    g.resolvedAt?DB.fmtDateTime(g.resolvedAt):'Pending',
    g.assignedTo||''
  ]);
  const csv = [headers,...rows].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv],{type:'text/csv'});
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href=url; a.download=`Delhi_Grievances_${new Date().toISOString().slice(0,10)}.csv`;
  a.click(); URL.revokeObjectURL(url);
  showToast('CSV exported successfully!','#10B981');
};

window.printReport=function(){
  // Ensure reports are rendered
  if(State.currentSection!=='reports') renderReports();
  const win = window.open('','_blank');
  win.document.write(`<!DOCTYPE html><html lang="en"><head>
    <meta charset="UTF-8"/><title>CM Grievance Dashboard — Executive Report</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:Inter,sans-serif;color:#111;background:#fff;padding:2rem}
      h1{font-size:1.4rem;font-weight:700;margin-bottom:.25rem}
      h2{font-size:1.1rem;font-weight:600;color:#333;margin:1.5rem 0 .75rem;border-bottom:2px solid #FF6B35;padding-bottom:.25rem}
      .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #FF6B35;padding-bottom:1rem;margin-bottom:1.5rem}
      .badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:.72rem;font-weight:600}
      .badge-resolved{background:#D1FAE5;color:#065F46}
      .badge-in-progress{background:#FEF3C7;color:#92400E}
      .badge-escalated{background:#FEE2E2;color:#991B1B}
      .badge-open{background:#DBEAFE;color:#1E40AF}
      table{width:100%;border-collapse:collapse;font-size:.84rem;margin-bottom:1rem}
      th{text-align:left;padding:.5rem .75rem;background:#F3F4F6;font-size:.72rem;letter-spacing:.06em;text-transform:uppercase}
      td{padding:.55rem .75rem;border-bottom:1px solid #E5E7EB}
      .kpi-row{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-bottom:1.5rem}
      .kpi{background:#F9FAFB;border:1px solid #E5E7EB;border-left:4px solid #FF6B35;padding:.75rem 1rem;border-radius:6px}
      .kpi-v{font-size:1.5rem;font-weight:700;color:#111}
      .kpi-l{font-size:.75rem;color:#6B7280}
      footer{margin-top:2rem;font-size:.72rem;color:#9CA3AF;text-align:center}
      @media print{body{padding:1rem}@page{margin:1.5cm}}
    </style>
  </head><body>
    <div class="header">
      <div>
        <h1>Chief Minister's Grievance Management Dashboard</h1>
        <p style="color:#555;font-size:.85rem">Government of National Capital Territory of Delhi</p>
        <p style="color:#888;font-size:.78rem">Executive Report — ${DB.fmtDateTime(new Date().toISOString())}</p>
      </div>
      <div style="text-align:right;font-size:.8rem">
        <div style="font-weight:700;color:#FF6B35">CM's Office</div>
        <div style="color:#555">Super Administrator</div>
      </div>
    </div>
    ${document.getElementById('execSummary')?.innerHTML||'<p>Please navigate to Reports section first.</p>'}
    <footer>This report is generated automatically by the CM Grievance Management Dashboard. Confidential — For Official Use Only.</footer>
  </body></html>`);
  win.document.close();
  setTimeout(()=>win.print(),800);
};

// ── TOAST NOTIFICATION ────────────────────────────────────────
function showToast(msg, color='#10B981'){
  const toast = document.createElement('div');
  toast.style.cssText=`
    position:fixed;bottom:1.5rem;right:1.5rem;z-index:9999;
    background:${color};color:#fff;
    padding:.75rem 1.25rem;border-radius:8px;
    font-size:.875rem;font-weight:600;
    box-shadow:0 4px 16px rgba(0,0,0,.4);
    animation:fadeIn .3s ease;max-width:320px;
  `;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(()=>{ toast.style.opacity='0'; toast.style.transition='opacity .3s'; setTimeout(()=>toast.remove(),300); },3000);
}

// ── SECURITY: XSS PREVENTION ─────────────────────────────────
function escapeHtml(str){
  if(!str) return '';
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#x27;');
}
