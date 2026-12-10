const STORE_KEY = 'studentBudgetPlannerData_v1';
const SESSION_KEY = 'studentBudgetPlannerSession_v1';
const CATEGORIES = ['Food','Travel','Shopping','Books and Stationery','Education','Hostel/Rent','Bills and Utilities','Mobile and Internet','Health','Personal Care','Entertainment','Gifts','Other'];
const defaultTips = [
  {id:'tip1',title:'Plan your meals',category:'Food',text:'Make a simple weekly meal plan and carry water or snacks from home when practical. Small daily purchases can add up.'},
  {id:'tip2',title:'Track travel costs',category:'Travel',text:'Compare public transport passes with individual fares and group nearby errands to reduce unnecessary trips.'},
  {id:'tip3',title:'Buy books wisely',category:'Study',text:'Check the library, used-book groups and legitimate digital editions before buying a new textbook.'},
  {id:'tip4',title:'Use a waiting rule',category:'Shopping',text:'Before buying a non-essential item, wait a day and ask whether it fits your budget and priorities.'},
  {id:'tip5',title:'Save first',category:'Saving habits',text:'Choose a realistic amount to set aside when your allowance arrives instead of saving only whatever remains.'},
  {id:'tip6',title:'Review subscriptions',category:'Saving habits',text:'Check recurring app or entertainment payments each month and cancel services you no longer use.'}
];
let data = loadData();
let currentUserId = sessionStorage.getItem(SESSION_KEY) || '';
let activeView = 'home';
let noticeTimer;

function loadData(){
  try {
    const stored = JSON.parse(localStorage.getItem(STORE_KEY));
    if(stored && Array.isArray(stored.users)){
      if(!Array.isArray(stored.tips)) stored.tips = [...defaultTips];
      if(!Array.isArray(stored.expenses)) stored.expenses = [];
      if(!Array.isArray(stored.goals)) stored.goals = [];
      if(!Array.isArray(stored.budgets)) stored.budgets = [];
      if(!Array.isArray(stored.incomes)) stored.incomes = [];
      if(!Array.isArray(stored.transactions)) stored.transactions = [];
      if(!Array.isArray(stored.completedGoals)) stored.completedGoals = [];
      return stored;
    }
  } catch(error) {}
  const initial = {users:[],incomes:[],budgets:[],expenses:[],goals:[],completedGoals:[],transactions:[],tips:[...defaultTips]};
  localStorage.setItem(STORE_KEY, JSON.stringify(initial));
  return initial;
}
function saveData(){localStorage.setItem(STORE_KEY,JSON.stringify(data));}
function id(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
function currentUser(){return data.users.find(user=>user.id===currentUserId) || null;}
function money(value){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(value)||0);}
function safe(value){return String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function monthNow(){return localDate().slice(0,7);}
function chosenMonth(){return document.getElementById('selectedMonth').value || monthNow();}
function showNotice(message,isError=false){const notice=document.getElementById('notice');notice.textContent=message;notice.classList.toggle('error',isError);notice.classList.remove('hidden');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.classList.add('hidden'),4200);window.scrollTo({top:0,behavior:'smooth'});}
async function hashPassword(password){
  if(window.crypto && window.crypto.subtle){const bytes=new TextEncoder().encode(password);const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,'0')).join('');}
  return 'prototype:'+password;
}
function go(view){
  const user=currentUser();
  if(view==='dashboard' && !user){view='auth';showNotice('Please log in to open your dashboard.',true);}
  if(view==='admin' && (!user || user.role!=='admin')){view=user?'dashboard':'auth';showNotice('Admin access is required.',true);}
  activeView=view;
  document.querySelectorAll('.view').forEach(el=>el.classList.add('hidden'));
  const target=document.getElementById(view+'View');if(target)target.classList.remove('hidden');
  document.querySelectorAll('[data-view]').forEach(link=>link.classList.toggle('current',link.dataset.view===view));
  document.getElementById('mainNav').classList.remove('open');
  if(view==='auth')setAuthMode('login');
  if(view==='tips')renderTips();
  if(view==='dashboard')renderDashboard();
  if(view==='admin')renderAdmin();
  if(view==='home')window.scrollTo({top:0,behavior:'smooth'});
  if(view!=='home')window.scrollTo({top:0,behavior:'smooth'});
}
function updateNav(){
  const user=currentUser();
  document.getElementById('dashboardLink').classList.toggle('hidden',!user || user.role!=='student');
  document.getElementById('adminLink').classList.toggle('hidden',!user || user.role!=='admin');
  document.getElementById('loginNav').classList.toggle('hidden',!!user);
  document.getElementById('registerNav').classList.toggle('hidden',!!user);
  document.getElementById('logoutNav').classList.toggle('hidden',!user);
  document.getElementById('welcomeText').textContent=user?'Welcome, '+user.name+'. Here is your monthly overview.':'Welcome back.';
}
function setAuthMode(mode){
  const login=mode==='login';
  document.getElementById('loginForm').classList.toggle('hidden',!login);
  document.getElementById('registerForm').classList.toggle('hidden',login);
  document.getElementById('showLogin').classList.toggle('active',login);
  document.getElementById('showRegister').classList.toggle('active',!login);
}
function setSelectOptions(){
  ['budgetCategory','expenseCategory','upiCategory'].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML=CATEGORIES.map(c=>`<option value="${safe(c)}">${safe(c)}</option>`).join('');});
}
function renderTips(){
  const query=document.getElementById('tipSearch').value.trim().toLowerCase();
  const tips=data.tips.filter(t=>[t.title,t.category,t.text].join(' ').toLowerCase().includes(query));
  document.getElementById('tipsGrid').innerHTML=tips.length?tips.map(t=>`<article class="tip-card"><span class="tip-tag">${safe(t.category)}</span><h3>${safe(t.title)}</h3><p>${safe(t.text)}</p></article>`).join(''):'<div class="empty-state">No tips match your search.</div>';
}
function sumIncome(userId,month){return data.incomes.filter(x=>x.userId===userId&&x.month===month).reduce((sum,x)=>sum+Number(x.amount),0);}
function monthExpenses(userId,month){return data.expenses.filter(x=>x.userId===userId&&x.date.slice(0,7)===month);}
function categorySpent(userId,month,category){return monthExpenses(userId,month).filter(x=>x.category===category).reduce((sum,x)=>sum+Number(x.amount),0);}
function monthSavings(userId,month){return data.transactions.filter(t=>t.userId===userId&&t.type==='Savings contribution'&&t.date.slice(0,7)===month).reduce((sum,t)=>sum+Number(t.amount),0);}
function renderDashboard(){
  const user=currentUser();if(!user)return;
  const month=chosenMonth();const income=sumIncome(user.id,month);const expenses=monthExpenses(user.id,month);const spent=expenses.reduce((sum,x)=>sum+Number(x.amount),0);const saved=monthSavings(user.id,month);const balance=income-spent-saved;const rate=income>0?saved/income*100:0;
  document.getElementById('incomeSummary').textContent=money(income);document.getElementById('expenseSummary').textContent=money(spent);document.getElementById('savingsSummary').textContent=money(saved);document.getElementById('balanceSummary').textContent=money(balance);document.getElementById('rateSummary').textContent=Math.round(rate*10)/10+'%';
  document.getElementById('balanceSummary').style.color=balance<0?'var(--red)':'var(--green)';
  const budgets=data.budgets.filter(b=>b.userId===user.id&&b.month===month);
  const alerts=[];
  budgets.forEach(b=>{const used=b.limit>0?categorySpent(user.id,month,b.category)/b.limit*100:0;if(used>=100)alerts.push(`<div class="alert danger">${safe(b.category)} is over its budget (${Math.round(used)}% used).</div>`);else if(used>=80)alerts.push(`<div class="alert">Budget warning: ${safe(b.category)} has used ${Math.round(used)}% of its limit.</div>`);});
  if(balance<0)alerts.unshift('<div class="alert danger">Your recorded expenses are higher than your income this month.</div>');
  document.getElementById('alerts').innerHTML=alerts.join('');
  document.getElementById('incomeAmount').value=income||'';
  document.getElementById('budgetList').innerHTML=budgets.length?budgets.map(b=>{const amount=categorySpent(user.id,month,b.category);const used=b.limit>0?amount/b.limit*100:0;const state=used>=100?'over':used>=80?'warning':'';return `<div class="budget-item"><div class="budget-line"><span>${safe(b.category)}</span><span>${money(amount)} / ${money(b.limit)}</span></div><div class="progress-track"><div class="progress-fill ${state}" style="width:${Math.min(100,Math.max(0,used))}%"></div></div></div>`;}).join(''):'<div class="empty-state">No budgets set for this month yet.</div>';
  const goals=data.goals.filter(g=>g.userId===user.id);
  document.getElementById('goalsList').innerHTML=goals.length?goals.map(g=>{const percent=Math.min(100,g.target>0?g.saved/g.target*100:0);return `<div class="goal-item"><div class="goal-line"><strong>${safe(g.name)}</strong><span>${Math.round(percent)}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><p>${money(g.saved)} saved of ${money(g.target)} · Deadline: ${safe(g.deadline)} </p><form class="add-saving-form" data-goal="${safe(g.id)}"><div class="inline-form" style="margin-top:10px"><input aria-label="Amount to add to ${safe(g.name)}" name="amount" type="number" min="0.01" step="0.01" placeholder="Add savings ₹" required><button class="secondary-button" type="submit">Add</button></div></form></div>`;}).join(''):'<div class="empty-state">Create your first savings goal above.</div>';
  const purchaseRows=[...expenses].sort((a,b)=>b.date.localeCompare(a.date));
  document.getElementById('expensesTable').innerHTML=purchaseRows.length?purchaseRows.map(e=>`<tr><td>${safe(e.date)}</td><td>${safe(e.note||'Purchase')}</td><td>${safe(e.category)}</td><td>${safe(e.paymentMethod||'Cash')}</td><td>${money(e.amount)}</td><td><button class="delete-button" data-delete-expense="${safe(e.id)}">Delete</button></td></tr>`).join(''):'<tr><td colspan="6" class="empty-state">No purchases recorded for this month.</td></tr>';
  renderTransactions(user.id);renderCompletedGoals(user.id);
}
function renderAdmin(){
  const user=currentUser();if(!user||user.role!=='admin')return;
  document.getElementById('adminTipsList').innerHTML=data.tips.map(t=>`<div class="admin-tip"><div><strong>${safe(t.title)}</strong><p>${safe(t.category)} · ${safe(t.text)}</p></div><button class="delete-button" data-delete-tip="${safe(t.id)}">Delete</button></div>`).join('');
  document.getElementById('usersTable').innerHTML=data.users.length?data.users.map(u=>`<tr><td>${safe(u.name)}</td><td>${safe(u.mobile)}</td><td>${safe(u.role)}</td></tr>`).join(''):'<tr><td colspan="3" class="empty-state">No users yet.</td></tr>';
}
function validMobile(mobile){return /^\d{10}$/.test(mobile);}
function addTransaction(userId,{type,amount,date,description,status='Recorded',reference='',category='',paymentMethod=''}){
  data.transactions.push({id:id(),userId,type,amount:Number(amount),date,description,status,reference,category,paymentMethod,createdAt:new Date().toISOString()});
}
function renderTransactions(userId){
  const rows=data.transactions.filter(t=>t.userId===userId).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt).localeCompare(String(a.createdAt)));
  const outgoing=['Expense','Savings contribution','UPI payment','Bank debit'];
  document.getElementById('transactionsTable').innerHTML=rows.length?rows.map(t=>`<tr><td>${safe(t.date)}</td><td>${safe(t.description)}</td><td>${safe(t.category||'—')}</td><td>${safe(t.paymentMethod||'—')}</td><td>${safe(t.type)}</td><td class="${outgoing.includes(t.type)?'negative-amount':'positive-amount'}">${outgoing.includes(t.type)?'−':'+'}${money(t.amount)}</td><td>${safe(t.status)}</td></tr>`).join(''):'<tr><td colspan="7" class="empty-state">No transactions recorded yet.</td></tr>';
}
function renderCompletedGoals(userId){
  const items=data.completedGoals.filter(g=>g.userId===userId);
  document.getElementById('completedGoalsList').innerHTML=items.length?items.sort((a,b)=>String(b.completedAt).localeCompare(String(a.completedAt))).map(g=>`<div class="goal-item completed-goal"><div class="goal-line"><strong>✓ ${safe(g.name)}</strong><span>Completed</span></div><p>${money(g.saved)} of ${money(g.target)} · Completed: ${safe(g.completedAt)}</p></div>`).join(''):'<div class="empty-state">No completed goals yet. Keep saving!</div>';
}

document.querySelectorAll('[data-view]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();go(link.dataset.view);}));
document.getElementById('loginNav').addEventListener('click',()=>go('auth'));
document.getElementById('registerNav').addEventListener('click',()=>{go('auth');setAuthMode('register');});
document.getElementById('heroRegister').addEventListener('click',()=>{go('auth');setAuthMode('register');});
document.getElementById('bottomRegister').addEventListener('click',()=>{go('auth');setAuthMode('register');});
document.getElementById('heroLogin').addEventListener('click',()=>go('auth'));
document.getElementById('logoutNav').addEventListener('click',()=>{sessionStorage.removeItem(SESSION_KEY);currentUserId='';updateNav();go('home');showNotice('You have logged out.');});
document.getElementById('showLogin').addEventListener('click',()=>setAuthMode('login'));
document.getElementById('showRegister').addEventListener('click',()=>setAuthMode('register'));
document.getElementById('loginToRegister').addEventListener('click',()=>setAuthMode('register'));
document.getElementById('registerToLogin').addEventListener('click',()=>setAuthMode('login'));
document.getElementById('menuToggle').addEventListener('click',()=>document.getElementById('mainNav').classList.toggle('open'));
document.getElementById('tipSearch').addEventListener('input',renderTips);
document.getElementById('selectedMonth').addEventListener('change',renderDashboard);

document.getElementById('registerForm').addEventListener('submit',async event=>{
  event.preventDefault();const name=document.getElementById('registerName').value.trim();const mobile=document.getElementById('registerMobile').value.trim();const password=document.getElementById('registerPassword').value;
  if(name.length<2){showNotice('Please enter your full name.',true);return;}if(!validMobile(mobile)){showNotice('Enter a valid 10-digit mobile number.',true);return;}if(password.length<6){showNotice('Password must contain at least 6 characters.',true);return;}if(data.users.some(u=>u.mobile===mobile)){showNotice('This mobile number is already registered. Please log in.',true);return;}
  const passwordHash=await hashPassword(password);const newUser={id:id(),name,mobile,passwordHash,role:'student'};data.users.push(newUser);saveData();currentUserId=newUser.id;sessionStorage.setItem(SESSION_KEY,currentUserId);updateNav();go('dashboard');showNotice('Account created successfully. Welcome!');event.target.reset();
});
document.getElementById('loginForm').addEventListener('submit',async event=>{
  event.preventDefault();const mobile=document.getElementById('loginMobile').value.trim();const password=document.getElementById('loginPassword').value;const hash=await hashPassword(password);const user=data.users.find(u=>u.mobile===mobile&&u.passwordHash===hash);
  if(!user){showNotice('Incorrect mobile number or password.',true);return;}currentUserId=user.id;sessionStorage.setItem(SESSION_KEY,currentUserId);updateNav();go(user.role==='admin'?'admin':'dashboard');showNotice('Login successful.');event.target.reset();
});
document.getElementById('incomeForm').addEventListener('submit',event=>{
  event.preventDefault();const user=currentUser();const amount=Number(document.getElementById('incomeAmount').value);if(!user||!Number.isFinite(amount)||amount<0){showNotice('Enter a valid income amount.',true);return;}const month=chosenMonth();data.incomes=data.incomes.filter(x=>!(x.userId===user.id&&x.month===month));data.incomes.push({id:id(),userId:user.id,month,amount});const incomeRef='monthly-income-'+month;const existing=data.transactions.find(t=>t.userId===user.id&&t.reference===incomeRef);if(existing){existing.amount=amount;existing.date=localDate();}else{addTransaction(user.id,{type:'Income',amount,date:localDate(),description:'Monthly income for '+month,reference:incomeRef,category:'Income',paymentMethod:'—'});}saveData();renderDashboard();showNotice('Monthly income saved and added to transaction history.');
});
document.getElementById('budgetForm').addEventListener('submit',event=>{
  event.preventDefault();const user=currentUser();const category=document.getElementById('budgetCategory').value;const limit=Number(document.getElementById('budgetAmount').value);if(!user||!Number.isFinite(limit)||limit<=0){showNotice('Budget limit must be greater than zero.',true);return;}const month=chosenMonth();data.budgets=data.budgets.filter(b=>!(b.userId===user.id&&b.month===month&&b.category===category));data.budgets.push({id:id(),userId:user.id,month,category,limit});saveData();renderDashboard();showNotice('Budget saved for '+category+'.');event.target.reset();
});
document.getElementById('expenseForm').addEventListener('submit',event=>{
  event.preventDefault();const user=currentUser();const amount=Number(document.getElementById('expenseAmount').value);const date=document.getElementById('expenseDate').value;const category=document.getElementById('expenseCategory').value;const paymentMethod=document.getElementById('expensePaymentMethod').value;const note=document.getElementById('expenseNote').value.trim();if(!user||!Number.isFinite(amount)||amount<=0||!date){showNotice('Enter a valid amount and date.',true);return;}const expenseId=id();data.expenses.push({id:expenseId,userId:user.id,amount,date,category,note,paymentMethod});addTransaction(user.id,{type:'Expense',amount,date,description:note||('Purchase in '+category),category,paymentMethod,reference:expenseId});saveData();renderDashboard();showNotice('Purchase saved. Your available balance has been reduced.');document.getElementById('expenseForm').reset();document.getElementById('expenseDate').value=localDate();
});
document.getElementById('goalForm').addEventListener('submit',event=>{
  event.preventDefault();const user=currentUser();const name=document.getElementById('goalName').value.trim();const target=Number(document.getElementById('goalTarget').value);const deadline=document.getElementById('goalDeadline').value;if(!user||!name||!Number.isFinite(target)||target<=0||!deadline){showNotice('Enter valid details for your goal.',true);return;}data.goals.push({id:id(),userId:user.id,name,target,saved:0,deadline});saveData();renderDashboard();showNotice('Savings goal created.');event.target.reset();
});
document.getElementById('dashboardView').addEventListener('submit',event=>{
  const form=event.target.closest('.add-saving-form');if(!form)return;event.preventDefault();const user=currentUser();const goal=data.goals.find(g=>g.id===form.dataset.goal&&g.userId===user?.id);const amount=Number(new FormData(form).get('amount'));if(!goal||!Number.isFinite(amount)||amount<=0){showNotice('Enter a valid savings amount.',true);return;}const previousSaved=Number(goal.saved)||0;const contribution=Math.min(amount,Math.max(0,goal.target-previousSaved));goal.saved=previousSaved+contribution;addTransaction(user.id,{type:'Savings contribution',amount:contribution,date:localDate(),description:'Savings goal: '+goal.name,category:'Savings',paymentMethod:'Transfer to savings'});if(goal.saved>=goal.target){data.goals=data.goals.filter(g=>g.id!==goal.id);data.completedGoals.push({...goal,completedAt:new Date().toISOString().slice(0,10)});saveData();renderDashboard();showNotice('Congratulations! Goal completed and moved to Completed Savings Goals.');return;}saveData();renderDashboard();showNotice('Savings progress updated.');
});
document.getElementById('expensesTable').addEventListener('click',event=>{
  const button=event.target.closest('[data-delete-expense]');if(!button)return;const user=currentUser();const expense=data.expenses.find(e=>e.id===button.dataset.deleteExpense&&e.userId===user?.id);if(!expense)return;if(!confirm('Delete this expense?'))return;data.expenses=data.expenses.filter(e=>e.id!==expense.id);data.transactions=data.transactions.filter(t=>t.reference!==expense.id);saveData();renderDashboard();showNotice('Expense and its ledger entry deleted.');
});
document.getElementById('bankTransactionForm').addEventListener('submit',event=>{
  event.preventDefault();const user=currentUser();const type=document.getElementById('bankType').value;const amount=Number(document.getElementById('bankAmount').value);const date=document.getElementById('bankDate').value;const description=document.getElementById('bankNote').value.trim();
  if(!user||!Number.isFinite(amount)||amount<=0||!date||!description){showNotice('Enter valid bank transaction details.',true);return;}
  addTransaction(user.id,{type:type==='credit'?'Bank credit':'Bank debit',amount,date,description,status:'Manually recorded',category:'Bank transaction',paymentMethod:'Bank'});saveData();event.target.reset();document.getElementById('bankDate').value=new Date().toISOString().slice(0,10);renderDashboard();showNotice('Bank transaction recorded.');
});
let pendingUpiPayment=null;
document.getElementById('upiForm').addEventListener('submit',event=>{
  event.preventDefault();const vpa=document.getElementById('upiId').value.trim();const payee=document.getElementById('upiPayee').value.trim();const amount=Number(document.getElementById('upiAmount').value);const note=document.getElementById('upiNote').value.trim()||'Student Budget Planner payment';const category=document.getElementById('upiCategory').value;
  if(!/^[A-Za-z0-9._-]{2,}@[A-Za-z0-9.-]{2,}$/.test(vpa)||!payee||!Number.isFinite(amount)||amount<=0){showNotice('Enter a valid UPI ID, payee and amount.',true);return;}
  const params=new URLSearchParams({pa:vpa,pn:payee,am:amount.toFixed(2),cu:'INR',tn:note});const uri='upi://pay?'+params.toString();pendingUpiPayment={vpa,payee,amount,note,uri,category};
  const area=document.getElementById('upiQrArea');const qr=document.getElementById('upiQr');qr.innerHTML='';
  if(window.QRCode){new QRCode(qr,{text:uri,width:210,height:210});}else{qr.innerHTML='<p>QR library unavailable. Use the Open UPI app link instead.</p>';}
  document.getElementById('upiQrDetails').textContent=`Pay ${money(amount)} to ${payee} (${vpa})`;document.getElementById('upiOpenLink').href=uri;area.classList.remove('hidden');
});
document.getElementById('upiMarkPaid').addEventListener('click',()=>{
  const user=currentUser();if(!user||!pendingUpiPayment){showNotice('Generate a UPI QR first.',true);return;}
  const date=localDate();const category=pendingUpiPayment.category;const expenseId=id();data.expenses.push({id:expenseId,userId:user.id,amount:pendingUpiPayment.amount,date,category,note:'UPI to '+pendingUpiPayment.payee+' · '+pendingUpiPayment.note,paymentMethod:'UPI'});addTransaction(user.id,{type:'Expense',amount:pendingUpiPayment.amount,date,description:'UPI to '+pendingUpiPayment.payee+' · '+pendingUpiPayment.note,status:'User marked paid — unverified',reference:expenseId,category,paymentMethod:'UPI'});saveData();pendingUpiPayment=null;document.getElementById('upiQrArea').classList.add('hidden');renderDashboard();showNotice('UPI purchase recorded as an unverified expense. Check your bank app to confirm payment.');
});

document.getElementById('adminTipForm').addEventListener('submit',event=>{
  event.preventDefault();const user=currentUser();if(!user||user.role!=='admin'){showNotice('Admin access is required.',true);return;}const title=document.getElementById('adminTipTitle').value.trim();const category=document.getElementById('adminTipCategory').value;const textValue=document.getElementById('adminTipText').value.trim();if(!title||!textValue){showNotice('Enter a title and advice.',true);return;}data.tips.unshift({id:id(),title,category,text:textValue});saveData();renderAdmin();event.target.reset();showNotice('Saving tip published.');
});
document.getElementById('adminTipsList').addEventListener('click',event=>{
  const button=event.target.closest('[data-delete-tip]');if(!button)return;const user=currentUser();if(!user||user.role!=='admin')return;if(!confirm('Delete this saving tip?'))return;data.tips=data.tips.filter(t=>t.id!==button.dataset.deleteTip);saveData();renderAdmin();showNotice('Saving tip deleted.');
});

setSelectOptions();document.getElementById('selectedMonth').value=monthNow();document.getElementById('expenseDate').value=localDate();document.getElementById('bankDate').value=localDate();updateNav();renderTips();
if(currentUser()){go(currentUser().role==='admin'?'admin':'dashboard');}
