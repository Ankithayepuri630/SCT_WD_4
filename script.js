
const TASKS_KEY_PREFIX = 'perfect_todo_tasks_'; 
const THEME_KEY = 'perfect_todo_theme_v1';
const USER_KEY = 'perfect_todo_user_v1';
const REMINDER_MAX_DELAY = 2147483647;

const $ = id => document.getElementById(id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const nowISO = () => new Date().toISOString();
const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);


let currentUser = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
let scheduledReminders = new Map(); 


const userDisplay = $('userDisplay');
const authBtn = $('authBtn');
const themeBtn = $('themeBtn');
const avatar = $('avatar');
const userName = $('userName');
const userEmail = $('userEmail');
const addBtn = $('addBtn');
const taskInput = $('taskInput');
const deadlineInput = $('deadline');
const prioritySelect = $('priority');
const voiceBtn = $('voiceBtn');
const taskListEl = $('taskList');
const filterEl = $('filter');
const clearCompletedBtn = $('clearCompleted');
const celebrationBox = $('celebrationMessage');
const confettiCanvas = $('confetti-canvas');
const celebrateSound = $('celebrateSound');
const upcomingListEl = $('upcomingList');
const statTotal = $('statTotal');
const statDone = $('statDone');
const statPending = $('statPending');
const loginModal = $('loginModal');
const loginName = $('loginName');
const loginEmail = $('loginEmail');
const loginPass = $('loginPass');
const signinBtn = $('signinBtn');
const registerBtn = $('registerBtn');
const closeLogin = $('closeLogin');


function tasksKey(){ return TASKS_KEY_PREFIX + (currentUser ? currentUser.email : 'guest'); }
function loadTasks(){ return JSON.parse(localStorage.getItem(tasksKey()) || '[]'); }
function saveTasks(arr){ localStorage.setItem(tasksKey(), JSON.stringify(arr)); }


function applySavedTheme(){
  const t = localStorage.getItem(THEME_KEY) || '';
  if(t) setTheme(t);
}
function setTheme(name){
  document.documentElement.classList.remove('theme-blue');
  if(name === 'dark'){ document.documentElement.setAttribute('data-theme','dark'); document.body.classList.add('dark'); }
  else { document.documentElement.removeAttribute('data-theme'); document.body.classList.remove('dark'); }
  if(name === 'blue') document.documentElement.classList.add('theme-blue');
  localStorage.setItem(THEME_KEY, name || '');
}
themeBtn.addEventListener('click', ()=> {
  const cur = localStorage.getItem(THEME_KEY) || '';
  setTheme(cur === 'dark' ? '' : 'dark');
});
document.querySelectorAll('.theme-row .btn').forEach(b => b.addEventListener('click', ()=> setTheme(b.dataset.theme)));


function saveUserToUI(){
  if(!currentUser){ userDisplay.textContent = 'Guest'; avatar.textContent = 'G'; userName.textContent='Guest'; userEmail.textContent='Not signed in'; authBtn.textContent='Sign in'; }
  else { userDisplay.textContent = `${currentUser.name}`; avatar.textContent = (currentUser.name||'U').charAt(0).toUpperCase(); userName.textContent = currentUser.name; userEmail.textContent = currentUser.email; authBtn.textContent='Sign out'; }
}
authBtn.addEventListener('click', ()=> {
  if(currentUser){ if(confirm('Sign out?')) { currentUser = null; localStorage.removeItem(USER_KEY); saveUserToUI(); scheduleAllReminders(); renderTasks(); } return; }
  loginModal.style.display = 'flex';
});
closeLogin.addEventListener('click', ()=> loginModal.style.display='none');
registerBtn.addEventListener('click', registerUser);
signinBtn.addEventListener('click', signIn);

function registerUser(){
  const name = loginName.value.trim(); const email = loginEmail.value.trim().toLowerCase(); const pass = loginPass.value;
  if(!name || !email || !pass){ alert('Fill all fields'); return; }
  const key = 'perfect_todo_users_v1';
  const db = JSON.parse(localStorage.getItem(key) || '{}');
  db[email] = { name, pass };
  localStorage.setItem(key, JSON.stringify(db));
  alert('Registered (demo). Now sign in.');
}
function signIn(){
  const email = loginEmail.value.trim().toLowerCase(); const pass = loginPass.value;
  const key = 'perfect_todo_users_v1';
  const db = JSON.parse(localStorage.getItem(key) || '{}');
  const rec = db[email];
  if(!rec || rec.pass !== pass){ alert('Invalid credentials'); return; }
  currentUser = { name: rec.name, email };
  localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
  loginModal.style.display='none';
  loginName.value=''; loginEmail.value=''; loginPass.value='';
  saveUserToUI();
  scheduleAllReminders();
  renderTasks();
}


async function ensureNotificationPermission(){ if(!('Notification' in window)) return false; if(Notification.permission === 'granted') return true; if(Notification.permission === 'default'){ const p = await Notification.requestPermission(); return p === 'granted'; } return false; }
function notify(title, body){ if(Notification.permission === 'granted') new Notification(title, { body }); else console.log('Notify:', title, body); }


function scheduleReminder(task){
  cancelReminder(task.id);
  if(!task.deadlineISO) return;
  const t = new Date(task.deadlineISO).getTime();
  const delay = t - Date.now();
  if(delay <= 0) return;
  if(delay > REMINDER_MAX_DELAY) return; 
  const timeoutId = setTimeout(()=>{
    notify('Reminder: ' + task.text, `Due: ${new Date(task.deadlineISO).toLocaleString()}`);
    playBeep();
    scheduledReminders.delete(task.id);
  }, delay);
  scheduledReminders.set(task.id, timeoutId);
}
function cancelReminder(id){ const s = scheduledReminders.get(id); if(s) { clearTimeout(s); scheduledReminders.delete(id); } }
function scheduleAllReminders(){
  scheduledReminders.forEach(v => clearTimeout(v));
  scheduledReminders.clear();
  const arr = loadTasks();
  arr.forEach(t => { if(!t.completed && t.deadlineISO) scheduleReminder(t); });
}


function playBeep(){
  try{
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.03;
    o.connect(g); g.connect(ctx.destination); o.start();
    setTimeout(()=> o.stop(), 120);
  } catch(e){  }
}

function showCelebration(message){

  try{
    const myConfetti = confetti.create(confettiCanvas, { resize: true, useWorker: true });
    myConfetti({ particleCount: 180, spread: 120, startVelocity: 45 });
  } catch(e){ }


  try { celebrateSound.currentTime = 0; celebrateSound.play().catch(()=>{}); } catch(e){}


  celebrationBox.textContent = message;
  celebrationBox.classList.add('celebrate-show');
  setTimeout(()=> celebrationBox.classList.remove('celebrate-show'), 2200);
}


const MESSAGES = [
  "🎉 Great job! Keep going!",
  "🔥 You're on fire!",
  "🌟 Amazing work!",
  "💪 You're becoming unstoppable!",
  "✨ Task completed like a pro!",
  "🚀 Boom — another goal achieved!",
  "🎊 Keep up the awesome work!"
];


function renderTasks(){
  const arr = loadTasks();
  const filter = filterEl.value;
  
  const total = arr.length;
  const done = arr.filter(t=>t.completed).length;
  const pending = total - done;
  statTotal.textContent = total;
  statDone.textContent = done;
  statPending.textContent = pending;


  const upcoming = arr.filter(t => t.deadlineISO && !t.completed && (new Date(t.deadlineISO) - Date.now()) > 0)
                      .sort((a,b) => new Date(a.deadlineISO) - new Date(b.deadlineISO))
                      .slice(0,5);
  upcomingListEl.innerHTML = upcoming.length ? upcoming.map(t => `${escapeHTML(t.text)} • ${new Date(t.deadlineISO).toLocaleString()}`).join('<br>') : 'None';


  taskListEl.innerHTML = '';
  arr.forEach((t, idx) => {
    if(filter === 'completed' && !t.completed) return;
    if(filter === 'pending' && t.completed) return;

    const li = document.createElement('div');
    li.className = 'task';
    li.dataset.id = t.id;

    const title = document.createElement('div');
    title.innerHTML = `<div class="title" style="${t.completed ? 'text-decoration:line-through;opacity:0.7':''}">${escapeHTML(t.text)}</div>
      <div class="meta">${t.deadlineISO ? `🗓 ${new Date(t.deadlineISO).toLocaleString()} • ` : ''}<span class="priority-badge ${t.priority==='high'?'high':t.priority==='med'?'med':'low'}">${t.priority.toUpperCase()}</span> • <span class="muted">added ${timeAgo(t.createdAt)}</span></div>`;

    const actions = document.createElement('div');
    actions.className = 'actions';

    const completeBtn = document.createElement('button'); completeBtn.className = 'complete-btn'; completeBtn.textContent = t.completed ? '✔ Done' : '✔';
    completeBtn.onclick = () => toggleComplete(t.id);

    const editBtn = document.createElement('button'); editBtn.className = 'edit-btn'; editBtn.textContent = '✎';
    editBtn.onclick = () => editTask(t.id);

    const delBtn = document.createElement('button'); delBtn.className = 'del-btn'; delBtn.textContent = '🗑';
    delBtn.onclick = () => deleteTask(t.id);

    actions.appendChild(completeBtn); actions.appendChild(editBtn); actions.appendChild(delBtn);

    li.appendChild(title); li.appendChild(actions);
    taskListEl.appendChild(li);
  });
}

function addTask(){
  const text = taskInput.value.trim();
  if(!text) { alert('Enter a task'); return; }
  const priority = prioritySelect.value || 'med';
  const dl = deadlineInput.value ? new Date(deadlineInput.value).toISOString() : null;
  const arr = loadTasks();
  const t = { id: uid(), text, priority, deadlineISO: dl, completed: false, createdAt: nowISO() };
  arr.unshift(t);
  saveTasks(arr);
  if(t.deadlineISO) scheduleReminder(t);
  taskInput.value = ''; deadlineInput.value = '';
  renderTasks();
  playBeep();
}
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', e => { if(e.key === 'Enter') addTask(); });

function deleteTask(id){
  if(!confirm('Delete this task?')) return;
  let arr = loadTasks(); arr = arr.filter(x => x.id !== id); saveTasks(arr); cancelReminder(id); renderTasks();
}
function editTask(id){
  const arr = loadTasks(); const idx = arr.findIndex(x=>x.id===id); if(idx < 0) return;
  const t = arr[idx];
  const newText = prompt('Edit task text:', t.text);
  if(newText === null) return;
  t.text = newText.trim() || t.text;
  const newPri = prompt('Priority (high/med/low):', t.priority) || t.priority;
  t.priority = ['high','med','low'].includes(newPri)?newPri:t.priority;
  const newDl = prompt('Deadline (YYYY-MM-DD HH:MM) leave blank to remove', t.deadlineISO ? new Date(t.deadlineISO).toLocaleString() : '');
  if(newDl && newDl.trim()){
    const parsed = new Date(newDl);
    if(!isNaN(parsed)) t.deadlineISO = parsed.toISOString();
  } else if(newDl === '') t.deadlineISO = null;
  arr[idx] = t; saveTasks(arr); scheduleAllReminders(); renderTasks();
}
function toggleComplete(id){
  const arr = loadTasks(); const idx = arr.findIndex(x=>x.id===id); if(idx < 0) return;
  arr[idx].completed = !arr[idx].completed;
  saveTasks(arr);
  if(arr[idx].completed){
    const msg = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
    showCelebration(msg);
    cancelReminder(id);
  } else {
    if(arr[idx].deadlineISO) scheduleReminder(arr[idx]);
  }
  renderTasks();
}
function deleteTaskHandler(btn){ deleteTask(btn.parentElement.parentElement.dataset.id); } // not used currently


function deleteTaskById(id){ deleteTask(id); }
function editTaskById(id){ editTask(id); }


clearCompletedBtn.addEventListener('click', ()=> {
  if(!confirm('Clear all completed tasks?')) return;
  let arr = loadTasks(); arr = arr.filter(t => !t.completed); saveTasks(arr); renderTasks();
});


function timeAgo(iso){
  const d = new Date(iso); const diff = Date.now() - d;
  const mins = Math.floor(diff / 60000);
  if(mins < 1) return 'just now';
  if(mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if(hrs < 24) return hrs + 'h ago';
  const days = Math.floor(hrs / 24);
  return days + 'd ago';
}

let recognition = null;
if(window.SpeechRecognition || window.webkitSpeechRecognition){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.onresult = ev => {
    const txt = ev.results[0][0].transcript;
    taskInput.value = txt;
    addTask();
  };
  recognition.onerror = e => console.log('Voice error', e);
}
voiceBtn.addEventListener('click', ()=> {
  if(!recognition){ alert('Voice not supported in this browser'); return; }
  try { recognition.start(); } catch(e) { console.log(e); }
});


function init(){
  applySavedTheme();
  saveUserToUI();
  scheduleAllReminders();
  renderTasks();


  filterEl.addEventListener('change', renderTasks);

  taskListEl.addEventListener('click', e => {
    const btn = e.target;
    if(!btn) return;
    const li = btn.closest('.task');
    if(!li) return;
    const id = li.dataset.id;
    if(btn.classList.contains('complete-btn')) toggleComplete(id);
    else if(btn.classList.contains('edit-btn')) editTask(id);
    else if(btn.classList.contains('del-btn')) deleteTask(id);
  });


  function resizeCanvas(){
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  resizeCanvas(); window.addEventListener('resize', resizeCanvas);
}
window.addEventListener('DOMContentLoaded', init);


window.addTask = addTask;
window.toggleTheme = () => {
  const cur = localStorage.getItem(THEME_KEY) || '';
  setTheme(cur === 'dark' ? '' : 'dark');
};
window.deleteTask = id => deleteTask(id);
window.editTask = id => editTask(id);


