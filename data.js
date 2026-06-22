/* ============================================================
   DATA.JS — Data Models, Seed Generator, LocalStorage CRUD
   CM Grievance Dashboard — Government of Delhi
   ============================================================ */

// ── MASTER DATA ───────────────────────────────────────────────
const DISTRICTS = [
  'Central Delhi','East Delhi','New Delhi','North Delhi',
  'North East Delhi','North West Delhi','Shahdara',
  'South Delhi','South East Delhi','South West Delhi','West Delhi'
];

const CATEGORIES = [
  'Roads & Infrastructure','Water Supply','Electricity',
  'Sanitation & Garbage','Health Services','Education',
  'Public Transport','Law & Order','Social Welfare',
  'Revenue & Property','Environment'
];

const DEPARTMENTS = [
  { id:'pwd',     name:'PWD – Public Works Dept.',      abbr:'PWD',    icon:'🏗️', color:'#3B82F6', categories:['Roads & Infrastructure'] },
  { id:'djb',     name:'DJB – Delhi Jal Board',         abbr:'DJB',    icon:'💧', color:'#06B6D4', categories:['Water Supply'] },
  { id:'power',   name:'BSES / TPDDL – Power',          abbr:'POWER',  icon:'⚡', color:'#F59E0B', categories:['Electricity'] },
  { id:'mcd',     name:'MCD – Municipal Corporation',   abbr:'MCD',    icon:'🏙️', color:'#8B5CF6', categories:['Sanitation & Garbage','Environment'] },
  { id:'health',  name:'DoHFW – Health & Family Welfare',abbr:'DoHFW', icon:'🏥', color:'#EF4444', categories:['Health Services'] },
  { id:'edu',     name:'DoE – Directorate of Education', abbr:'DoE',   icon:'🎓', color:'#10B981', categories:['Education'] },
  { id:'dtc',     name:'DTC / DMRC – Transport',         abbr:'DTC',   icon:'🚌', color:'#F97316', categories:['Public Transport'] },
  { id:'police',  name:'Delhi Police',                   abbr:'POLICE', icon:'🚔', color:'#64748B', categories:['Law & Order'] },
  { id:'dsw',     name:'DSW – Social Welfare Dept.',     abbr:'DSW',   icon:'🤝', color:'#EC4899', categories:['Social Welfare'] },
  { id:'revenue', name:'Revenue & Land Dept.',           abbr:'REV',   icon:'📑', color:'#A78BFA', categories:['Revenue & Property'] },
  { id:'cmo',     name:"CM's Office – General",          abbr:'CMO',   icon:'🏛️', color:'#FF6B35', categories:['Other'] }
];

const PRIORITIES = ['Low','Medium','High','Critical'];
const STATUSES   = ['Open','In Progress','Resolved','Escalated','Closed'];

// SLA in hours per priority
const SLA_HOURS = { Critical:24, High:48, Medium:72, Low:120 };

// Storage key
const STORAGE_KEY = 'cmgd_grievances_v2';

// ── SEED DATA ARRAYS ──────────────────────────────────────────
const NAMES_M = [
  'Rajesh Kumar','Amit Singh','Suresh Sharma','Vikram Gupta','Deepak Verma',
  'Anil Chauhan','Rohit Yadav','Pankaj Mehta','Harish Negi','Manoj Tiwari',
  'Kamal Kishore','Ravi Shankar','Pradeep Joshi','Anupam Dey','Naresh Dhingra',
  'Satish Chand','Aakash Arora','Sanjay Kapoor','Dinesh Pal','Vijay Kumar',
  'Ramesh Babu','Mukesh Aggarwal','Naveen Sharma','Ajay Pathak','Sushil Kumar',
  'Mohammed Aslam','Imran Khan','Salim Ansari','Gurpreet Singh','Kuldeep Mann',
  'Jatinder Kaur','Prem Chand','Sunil Verma','Rajeev Srivastava','Hemant Kumar',
  'Devesh Mishra','Ashok Lal','Yogesh Bhatt','Raghav Sharma','Vivek Pandey'
];
const NAMES_F = [
  'Sunita Devi','Priya Sharma','Rekha Singh','Meena Kumari','Kavita Rani',
  'Asha Rani','Nisha Gupta','Pooja Verma','Sapna Chauhan','Ritu Agarwal',
  'Seema Devi','Anita Yadav','Praveena Malik','Fatima Begum','Gurpreet Kaur',
  'Suman Lata','Usha Rani','Vandana Tiwari','Neha Singh','Lalita Prasad',
  'Kamla Joshi','Manju Sharma','Sarita Gupta','Radha Devi','Saroj Singh'
];
const ALL_NAMES = [...NAMES_M, ...NAMES_F];

const TITLES = {
  'Roads & Infrastructure': [
    'Deep potholes causing vehicle damage on main road',
    'Street lights non-functional for over 2 weeks',
    'Road divider broken and dangerous for motorists',
    'Footpath encroached upon by shops',
    'Flyover railing damaged, accident hazard',
    'Road waterlogging during rains causing traffic jam',
    'Speed breakers removed — need reinstallation',
    'Construction debris blocking road for 15 days'
  ],
  'Water Supply': [
    'No water supply for 4 consecutive days',
    'Contaminated / muddy water from tap',
    'Water pipe burst causing road damage',
    'Extremely low water pressure in residential colony',
    'Illegal water connections causing shortage',
    'Water tanker not arriving as scheduled',
    'Sewage mixing with drinking water supply',
    'Water meter giving incorrect readings'
  ],
  'Electricity': [
    'Power outage for 18+ hours — no response from BSES',
    'Electricity bill 3x higher than actual consumption',
    'Dangling live wire near school — urgent safety risk',
    'Transformer broken, entire sector without power',
    'Street light wires stolen — area in darkness',
    'Frequent tripping of power supply every few hours',
    'No electricity connection for new flat despite payment',
    'Damaged electricity pole on footpath'
  ],
  'Sanitation & Garbage': [
    'Garbage not collected for over 10 days',
    'Overflowing sewage drain near residential block',
    'Open drain breeding mosquitoes — dengue risk',
    'Community toilet block locked and non-functional',
    'Garbage dumping on public park ground',
    'Drain cleaning required — blocked for months',
    'Stray cattle feeding on garbage near school',
    'Bio-medical waste dumped near market area'
  ],
  'Health Services': [
    'Mohalla Clinic closed for 3 weeks without notice',
    'Doctor absent — patients turned away at dispensary',
    'Medicine shortage at government hospital',
    'Ambulance response took 2 hours — patient critical',
    'Hospital ward extremely overcrowded and unhygienic',
    'ICU equipment non-functional',
    'No night staff at primary health centre',
    'Free medicine scheme not available at centre'
  ],
  'Education': [
    'Mid-day meal quality extremely poor — children ill',
    'Teacher absent for 15+ days in government school',
    'School building roof damaged — students at risk',
    'No drinking water facility in school',
    'Broken desks and no furniture in classroom',
    'Admissions wrongly denied under EWS quota',
    'School toilet not functional for girl students',
    'Computer lab equipment non-functional for months'
  ],
  'Public Transport': [
    'DTC bus route 523 discontinued without notice',
    'Auto-rickshaw overcharging on route to metro',
    'Metro station escalator broken — no maintenance',
    'Bus shelter damaged and unusable in monsoon',
    'E-rickshaws blocking traffic and causing accidents',
    'Night buses not operational on scheduled routes',
    'Bus timing displayed incorrectly on app',
    'Standing passengers falling due to rash driving'
  ],
  'Law & Order': [
    'Chain snatching incidents increasing near market',
    'Illegal liquor shop operating near school',
    'Police not taking FIR for reported theft',
    'Domestic violence — need immediate intervention',
    'Illegal property encroachment not being removed',
    'Drug peddling in residential park near children',
    'Harassment by moneylenders — need police action',
    'Unlit parking area causing safety concerns at night'
  ],
  'Social Welfare': [
    'Old-age pension stopped without any reason',
    'Widow welfare benefit not received for 3 months',
    'Disability certificate application rejected wrongly',
    'PMAY housing allotment pending for 2 years',
    'Ration card not updated with family members',
    'SC/ST scholarship not credited to student account',
    'Marriage assistance scheme — amount not disbursed',
    'Orphan child not receiving entitled care support'
  ],
  'Revenue & Property': [
    'Property tax assessed incorrectly — excess demand',
    'Land records show wrong ownership — dispute pending',
    'Mutation of property after father\'s death pending 1 year',
    'Encroachment on government land by builder',
    'Circle rate dispute for property registration',
    'Digitization of old khasra records not done',
    'Ration card address change application pending 6 months',
    'No-objection certificate not issued despite payment'
  ],
  'Environment': [
    'Factory releasing untreated waste into drain',
    'Illegal tree felling in residential area',
    'Air quality extremely poor near industrial area',
    'Construction near residential block violating norms',
    'Burning of waste in open area every night',
    'Encroachment on public green belt',
    'Chemical effluent discharge into Yamuna',
    'Noise pollution from unauthorized loudspeakers'
  ]
};

const LOCALITIES = {
  'Central Delhi': ['Paharganj','Karol Bagh','Connaught Place','Chandni Chowk','Sadar Bazar'],
  'East Delhi': ['Preet Vihar','Mayur Vihar','Laxmi Nagar','Vivek Vihar','Krishna Nagar'],
  'New Delhi': ['Chanakyapuri','Moti Bagh','Sarojini Nagar','Lodhi Colony','Safdarjung'],
  'North Delhi': ['Model Town','Jahangirpuri','Shakti Nagar','Timarpur','Shalimar Bagh'],
  'North East Delhi': ['Seelampuri','Mustafabad','Bhajanpura','Shahdara','Welcome Colony'],
  'North West Delhi': ['Rohini','Pitampura','Shalimar Bagh','Mangolpuri','Sultanpuri'],
  'Shahdara': ['Dilshad Garden','Jhilmil','Anand Vihar','Nand Nagri','Seelampur'],
  'South Delhi': ['Saket','Hauz Khas','Malviya Nagar','Lajpat Nagar','Greater Kailash'],
  'South East Delhi': ['Okhla','Jamia Nagar','Jaitpur','Madanpur Khadar','Jasola'],
  'South West Delhi': ['Dwarka','Uttam Nagar','Janakpuri','Palam','Dabri'],
  'West Delhi': ['Tilak Nagar','Rajouri Garden','Tagore Garden','Punjabi Bagh','Moti Nagar']
};

// ── UTILITY FUNCTIONS ─────────────────────────────────────────
function rand(arr)   { return arr[Math.floor(Math.random()*arr.length)]; }
function randInt(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }
function randDate(daysAgo, rangeHours=48){
  const now = Date.now();
  const past = now - daysAgo*86400000;
  const t = past + Math.random()*rangeHours*3600000;
  return new Date(Math.min(t, now));
}
function fmtDate(d){ return new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}); }
function fmtTime(d){ return new Date(d).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}); }
function fmtDateTime(d){ return fmtDate(d)+' '+fmtTime(d); }
function getDeptForCategory(cat){
  const d = DEPARTMENTS.find(dep => dep.categories.includes(cat));
  return d ? d.name : DEPARTMENTS[10].name;
}
function getDeptObjForCategory(cat){
  return DEPARTMENTS.find(dep => dep.categories.includes(cat)) || DEPARTMENTS[10];
}
function getSLADeadline(submittedAt, priority){
  const h = SLA_HOURS[priority] || 72;
  return new Date(new Date(submittedAt).getTime() + h*3600000);
}
function getSLAStatus(g){
  if(g.status==='Resolved'||g.status==='Closed') return 'resolved';
  const deadline = new Date(g.slaDeadline);
  const now = new Date();
  const hoursLeft = (deadline-now)/3600000;
  if(hoursLeft<0) return 'breached';
  if(hoursLeft<12) return 'warning';
  return 'ok';
}
function getOverdueHours(g){
  if(!g.slaDeadline) return 0;
  const deadline = new Date(g.slaDeadline);
  const now = new Date();
  const h = (now-deadline)/3600000;
  return h > 0 ? Math.round(h) : 0;
}
function generateGrvId(n){ return `GRV-2026-${String(n).padStart(5,'0')}`; }
function generatePhone(){ return `+91-${randInt(70,99)}${String(randInt(10000000,99999999)).padStart(8,'0')}`; }

// ── STATUS TRANSITION HISTORY ─────────────────────────────────
function generateUpdates(status, submittedAt){
  const updates = [];
  const sub = new Date(submittedAt);
  updates.push({ ts: sub.toISOString(), msg:'Grievance received and assigned to nodal officer.', by:'System (Auto-Assign)' });
  if(['In Progress','Resolved','Closed','Escalated'].includes(status)){
    const t2 = new Date(sub.getTime()+randInt(1,6)*3600000);
    updates.push({ ts:t2.toISOString(), msg:'Nodal officer acknowledged grievance. Field inspection scheduled.', by:'Nodal Officer' });
  }
  if(['Resolved','Closed'].includes(status)){
    const t3 = new Date(sub.getTime()+randInt(8,40)*3600000);
    updates.push({ ts:t3.toISOString(), msg:'Field team visited site. Remediation work initiated.', by:'Field Officer' });
    const t4 = new Date(t3.getTime()+randInt(2,12)*3600000);
    updates.push({ ts:t4.toISOString(), msg:'Issue resolved. Citizen notified via SMS. Closing grievance pending confirmation.', by:'Department Officer' });
  }
  if(status==='Escalated'){
    const t3 = new Date(sub.getTime()+randInt(48,72)*3600000);
    updates.push({ ts:t3.toISOString(), msg:'SLA breached. Grievance escalated to Head of Department.', by:'System (Auto-Escalate)' });
  }
  return updates;
}

// ── SEED DATA GENERATOR ───────────────────────────────────────
function generateSeedData(){
  const grievances = [];
  let counter = 1;

  // Distribution: 35% Open, 25% In Progress, 25% Resolved, 10% Escalated, 5% Closed
  const statusDist = [
    ...Array(35).fill('Open'),
    ...Array(25).fill('In Progress'),
    ...Array(25).fill('Resolved'),
    ...Array(10).fill('Escalated'),
    ...Array(5).fill('Closed')
  ];
  // Priority dist: 20% Critical, 30% High, 35% Medium, 15% Low
  const priorityDist = [
    ...Array(20).fill('Critical'),
    ...Array(30).fill('High'),
    ...Array(35).fill('Medium'),
    ...Array(15).fill('Low')
  ];
  // Category dist (weighted toward infra/water/sanitation)
  const catDist = [
    ...Array(20).fill('Roads & Infrastructure'),
    ...Array(15).fill('Water Supply'),
    ...Array(12).fill('Electricity'),
    ...Array(12).fill('Sanitation & Garbage'),
    ...Array(8).fill('Health Services'),
    ...Array(7).fill('Education'),
    ...Array(6).fill('Public Transport'),
    ...Array(5).fill('Law & Order'),
    ...Array(5).fill('Social Welfare'),
    ...Array(5).fill('Revenue & Property'),
    ...Array(5).fill('Environment')
  ];

  const count = 120;
  for(let i=0; i<count; i++){
    const status   = rand(statusDist);
    const priority = rand(priorityDist);
    const category = rand(catDist);
    const district = rand(DISTRICTS);
    const locality = rand(LOCALITIES[district] || ['Unknown Locality']);
    const daysAgo  = randInt(1,60);
    const submittedAt = randDate(daysAgo).toISOString();
    const dept = getDeptObjForCategory(category);
    const deptName = dept.name;
    const slaDeadline = getSLADeadline(submittedAt, priority).toISOString();
    const name = rand(ALL_NAMES);
    const phone = generatePhone();
    const titlesArr = TITLES[category] || ['General complaint about civic issue'];
    const title = rand(titlesArr);

    let resolvedAt = null;
    if(status==='Resolved'||status==='Closed'){
      const slaH = SLA_HOURS[priority];
      const resH = randInt(Math.floor(slaH*0.5), Math.floor(slaH*1.1));
      resolvedAt = new Date(new Date(submittedAt).getTime()+resH*3600000).toISOString();
    }

    const g = {
      id: generateGrvId(counter++),
      citizen: {
        name,
        phone,
        email: `${name.split(' ')[0].toLowerCase()}${randInt(10,99)}@gmail.com`,
        address: `${randInt(1,200)}, ${locality}, ${district}, Delhi – ${randInt(110001,110098)}`,
        aadhaar: `XXXX-XXXX-${String(randInt(1000,9999))}`
      },
      category,
      district,
      department: deptName,
      priority,
      status,
      title,
      description: `Citizen residing at ${locality}, ${district} reports: ${title.toLowerCase()}. The problem has persisted for approximately ${randInt(3,21)} days and has not been addressed despite previous attempts to contact the concerned authority. This is affecting the daily life of residents in the area. Immediate intervention from the concerned department is requested.`,
      submittedAt,
      assignedTo: ['Officer Suresh Yadav','Officer Kavita Sharma','Officer Ramesh Chandra','Officer Priya Nair','Officer Ajay Verma'][randInt(0,4)],
      assignedAt: new Date(new Date(submittedAt).getTime()+randInt(30,180)*60000).toISOString(),
      slaDeadline,
      resolvedAt,
      escalationLevel: status==='Escalated' ? randInt(1,4) : 0,
      updates: generateUpdates(status, submittedAt),
      citizenFeedback: (status==='Resolved'||status==='Closed') ? {
        rating: randInt(3,5),
        comment: rand(['Satisfied with resolution','Good service, timely action','Issue resolved but took long','Quick response, thank you'])
      } : null
    };
    grievances.push(g);
  }
  return grievances;
}

// ── LOCALSTORAGE CRUD ─────────────────────────────────────────
function loadGrievances(){
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      if(Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch(e){ console.warn('Storage read error:',e); }
  const seed = generateSeedData();
  saveGrievances(seed);
  return seed;
}
function saveGrievances(data){
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch(e){ console.warn('Storage write error:',e); }
}
function addGrievance(g){
  const all = loadGrievances();
  all.unshift(g);
  saveGrievances(all);
  return g;
}
function updateGrievance(id, updates){
  const all = loadGrievances();
  const idx = all.findIndex(g=>g.id===id);
  if(idx<0) return null;
  Object.assign(all[idx], updates);
  saveGrievances(all);
  return all[idx];
}
function getGrievanceById(id){
  return loadGrievances().find(g=>g.id===id);
}
function getNextGrvNumber(){
  const all = loadGrievances();
  if(!all.length) return 1;
  const nums = all.map(g=>parseInt(g.id.split('-')[2]||'0')).filter(n=>!isNaN(n));
  return nums.length ? Math.max(...nums)+1 : 1;
}

// ── ANALYTICS HELPERS ─────────────────────────────────────────
function getKPIs(data){
  const total    = data.length;
  const resolved = data.filter(g=>g.status==='Resolved'||g.status==='Closed').length;
  const pending  = data.filter(g=>g.status==='Open'||g.status==='In Progress').length;
  const today    = new Date(); today.setHours(0,0,0,0);
  const todayCt  = data.filter(g=>new Date(g.submittedAt)>=today).length;
  const escalated= data.filter(g=>g.status==='Escalated'||getSLAStatus(g)==='breached').length;

  const resolvedWithTime = data.filter(g=>g.resolvedAt);
  const avgResHours = resolvedWithTime.length
    ? Math.round(resolvedWithTime.reduce((acc,g)=>{
        return acc + (new Date(g.resolvedAt)-new Date(g.submittedAt))/3600000;
      },0) / resolvedWithTime.length)
    : 0;

  return { total, resolved, pending, today:todayCt, escalated, avgResHours };
}

function getTrend30Days(data, type='all'){
  const days = [];
  for(let i=29;i>=0;i--){
    const d = new Date(); d.setDate(d.getDate()-i); d.setHours(0,0,0,0);
    const e = new Date(d); e.setDate(e.getDate()+1);
    const filtered = data.filter(g=>{
      const t = new Date(g.submittedAt);
      if(type==='all') return t>=d&&t<e;
      if(type==='resolved') return (g.resolvedAt&&new Date(g.resolvedAt)>=d&&new Date(g.resolvedAt)<e);
      if(type==='pending') return (t>=d&&t<e&&(g.status==='Open'||g.status==='In Progress'));
      return t>=d&&t<e;
    });
    days.push({ date:d, label:d.toLocaleDateString('en-IN',{day:'2-digit',month:'short'}), count:filtered.length });
  }
  return days;
}

function getCategoryBreakdown(data){
  const map = {};
  data.forEach(g=>{ map[g.category]=(map[g.category]||0)+1; });
  return Object.entries(map).sort((a,b)=>b[1]-a[1]);
}

function getDeptBreakdown(data){
  const map = {};
  DEPARTMENTS.forEach(d=>{ map[d.name]=0; });
  data.forEach(g=>{ if(map[g.department]!==undefined) map[g.department]++; });
  return Object.entries(map).sort((a,b)=>b[1]-a[1]);
}

function getDistrictBreakdown(data){
  const map = {};
  DISTRICTS.forEach(d=>{ map[d]=0; });
  data.forEach(g=>{ if(map[g.district]!==undefined) map[g.district]++; });
  return DISTRICTS.map(d=>({ name:d, count:map[d]||0 })).sort((a,b)=>b.count-a.count);
}

function getDeptScorecard(data){
  return DEPARTMENTS.slice(0,10).map(dept=>{
    const deptData = data.filter(g=>g.department===dept.name);
    const total = deptData.length;
    const resolved = deptData.filter(g=>g.status==='Resolved'||g.status==='Closed').length;
    const pending = deptData.filter(g=>g.status==='Open'||g.status==='In Progress').length;
    const escalated = deptData.filter(g=>g.status==='Escalated').length;
    const slaBreached = deptData.filter(g=>getSLAStatus(g)==='breached').length;
    const withTime = deptData.filter(g=>g.resolvedAt);
    const avgRes = withTime.length
      ? Math.round(withTime.reduce((a,g)=>(a+(new Date(g.resolvedAt)-new Date(g.submittedAt))/3600000),0)/withTime.length)
      : 0;
    const slaCompliance = total ? Math.round(((total-slaBreached)/total)*100) : 100;
    return { ...dept, total, resolved, pending, escalated, slaBreached, avgRes, slaCompliance };
  });
}

function getHourlyVolume(data){
  const hours = Array(24).fill(0);
  const today = new Date(); today.setHours(0,0,0,0);
  data.filter(g=>new Date(g.submittedAt)>=today).forEach(g=>{
    const h = new Date(g.submittedAt).getHours();
    hours[h]++;
  });
  return hours;
}

function getMonthlyResolutionRate(data){
  const months = [];
  for(let i=5;i>=0;i--){
    const d = new Date(); d.setMonth(d.getMonth()-i); d.setDate(1); d.setHours(0,0,0,0);
    const e = new Date(d); e.setMonth(e.getMonth()+1);
    const mData = data.filter(g=>new Date(g.submittedAt)>=d&&new Date(g.submittedAt)<e);
    const res = mData.filter(g=>g.status==='Resolved'||g.status==='Closed').length;
    const rate = mData.length ? Math.round((res/mData.length)*100) : 0;
    months.push({
      label:d.toLocaleDateString('en-IN',{month:'short',year:'2-digit'}),
      total:mData.length, resolved:res, rate
    });
  }
  return months;
}

function getPriorityBreakdown(data){
  const map = { Critical:0, High:0, Medium:0, Low:0 };
  data.forEach(g=>{ if(map[g.priority]!==undefined) map[g.priority]++; });
  return map;
}

function getStatusBreakdown(data){
  const map = {};
  STATUSES.forEach(s=>{ map[s]=0; });
  data.forEach(g=>{ if(map[g.status]!==undefined) map[g.status]++; });
  return map;
}

function getEscalatedGrievances(data){
  return data.filter(g=>g.status==='Escalated'||getSLAStatus(g)==='breached')
    .sort((a,b)=>getOverdueHours(b)-getOverdueHours(a));
}

function getAIInsights(data){
  const kpi = getKPIs(data);
  const catBreak = getCategoryBreakdown(data);
  const distBreak = getDistrictBreakdown(data);
  const deptScores = getDeptScorecard(data);
  const insights = [];

  // Insight 1: Top complaint category
  if(catBreak.length){
    const [topCat,topCatCount] = catBreak[0];
    insights.push({
      icon:'🚦',
      title:`${topCat} is the #1 Grievance Category`,
      body:`${topCatCount} complaints (${Math.round(topCatCount/data.length*100)}% of total) relate to ${topCat}. This indicates a systemic infrastructure gap requiring dedicated task force intervention.`,
      tag:'alert', tagLabel:'Action Required'
    });
  }
  // Insight 2: Hotspot district
  if(distBreak.length){
    const top = distBreak[0];
    insights.push({
      icon:'📍',
      title:`${top.name} is the Highest Complaint District`,
      body:`${top.name} accounts for ${top.count} complaints. Recommend assigning dedicated grievance officer and increasing field monitoring frequency.`,
      tag:'trend', tagLabel:'Hotspot'
    });
  }
  // Insight 3: SLA breach rate
  const breached = data.filter(g=>getSLAStatus(g)==='breached').length;
  const breachRate = data.length ? Math.round((breached/data.length)*100) : 0;
  insights.push({
    icon: breachRate>15?'⚠️':'✅',
    title:`SLA Breach Rate: ${breachRate}%`,
    body: breachRate>15
      ? `${breached} grievances have breached SLA. Departments are failing to meet resolution timelines. Recommend mandatory weekly review with HODs.`
      : `SLA breach rate is within acceptable limits. Continue monitoring and maintain officer accountability.`,
    tag: breachRate>15?'alert':'good', tagLabel: breachRate>15?'High Breach Rate':'Acceptable'
  });
  // Insight 4: Lowest SLA compliance dept
  const sorted = deptScores.filter(d=>d.total>2).sort((a,b)=>a.slaCompliance-b.slaCompliance);
  if(sorted.length){
    const worstDept = sorted[0];
    insights.push({
      icon:'🏛️',
      title:`${worstDept.abbr} Has Lowest SLA Compliance (${worstDept.slaCompliance}%)`,
      body:`${worstDept.name} has ${worstDept.slaBreached} SLA breaches with ${worstDept.pending} pending grievances. Immediate performance review and resource augmentation recommended.`,
      tag:'alert', tagLabel:'Underperforming Dept.'
    });
  }
  // Insight 5: Resolution trend
  const monthData = getMonthlyResolutionRate(data);
  if(monthData.length>=2){
    const last = monthData[monthData.length-1];
    const prev = monthData[monthData.length-2];
    const isUp = last.rate >= prev.rate;
    insights.push({
      icon: isUp?'📈':'📉',
      title:`Resolution Rate ${isUp?'Improved':'Declined'} vs Last Month`,
      body:`This month's resolution rate is ${last.rate}% vs ${prev.rate}% last month. ${isUp?'Positive trend — maintain momentum and celebrate department performance.':'Action needed — identify bottlenecks and deploy additional officers.'}`,
      tag: isUp?'good':'trend', tagLabel: isUp?'Improvement':'Declining Trend'
    });
  }
  // Insight 6: Today's intake
  insights.push({
    icon:'📊',
    title:`${kpi.today} New Complaints Registered Today`,
    body:`Real-time intake shows ${kpi.today} new grievances today. Average intake is ~${Math.round(data.filter(g=>{const d=new Date();const w=new Date(d);w.setDate(d.getDate()-7);return new Date(g.submittedAt)>=w}).length/7)} per day. Plan officer shifts accordingly.`,
    tag:'trend', tagLabel:'Live Data'
  });
  return insights;
}

// Export to window (used by app.js)
window.GrievanceDB = {
  DISTRICTS, CATEGORIES, DEPARTMENTS, PRIORITIES, STATUSES, SLA_HOURS,
  loadGrievances, saveGrievances, addGrievance, updateGrievance, getGrievanceById,
  getNextGrvNumber, generateGrvId, getSLAStatus, getOverdueHours,
  fmtDate, fmtTime, fmtDateTime, getDeptForCategory, getDeptObjForCategory,
  getKPIs, getTrend30Days, getCategoryBreakdown, getDeptBreakdown,
  getDistrictBreakdown, getDeptScorecard, getHourlyVolume,
  getMonthlyResolutionRate, getPriorityBreakdown, getStatusBreakdown,
  getEscalatedGrievances, getAIInsights
};
