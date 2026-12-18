import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import '../styles/admin.css';

const API='/api-php/index.php';
async function call(action,body){
 const r=await fetch(API+'?action='+action,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 const d=await r.json().catch(()=>({}));
 if(!r.ok) throw new Error(d.error||'Request failed');
 return d;
}
const blank={id:null,slug:'',title:'',summary:'',content:'',language:'fa',status:'draft'};

function ActivityChart({data=[],fa=false}){
 const width=760,height=250,pad={top:18,right:18,bottom:42,left:34};
 const values=data.flatMap(d=>[Number(d.users)||0,Number(d.attempts)||0]);
 const max=Math.max(1,...values);
 const x=i=>pad.left+(i*(width-pad.left-pad.right))/Math.max(1,data.length-1);
 const y=v=>height-pad.bottom-(v/max)*(height-pad.top-pad.bottom);
 const points=key=>data.map((d,i)=>`${x(i)},${y(Number(d[key])||0)}`).join(' ');
 const labelEvery=data.length>14?5:1;
 return <div className="admin-chart-wrap">
  <div className="admin-chart-legend"><span><i className="users-dot"/> {fa?'کاربران جدید':'New users'}</span><span><i className="attempts-dot"/> {fa?'تمرین‌ها':'Practice attempts'}</span></div>
  <svg className="admin-activity-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={fa?'نمودار فعالیت کاربران و تمرین‌ها':'User and practice activity chart'}>
   {[0,1,2,3].map(n=><g key={n}><line x1={pad.left} x2={width-pad.right} y1={y(max*n/3)} y2={y(max*n/3)} className="chart-grid"/><text x={pad.left-9} y={y(max*n/3)+4} textAnchor="end" className="chart-axis-label">{Math.round(max*n/3)}</text></g>)}
   <polyline points={points('users')} className="chart-line chart-users"/>
   <polyline points={points('attempts')} className="chart-line chart-attempts"/>
   {data.map((d,i)=><g key={d.date}><circle cx={x(i)} cy={y(Number(d.users)||0)} r="3.5" className="chart-point-users"/><circle cx={x(i)} cy={y(Number(d.attempts)||0)} r="3.5" className="chart-point-attempts"/>{(i%labelEvery===0||i===data.length-1)&&<text x={x(i)} y={height-13} textAnchor="middle" className="chart-axis-label">{d.date.slice(5)}</text>}</g>)}
  </svg>
 </div>;
}

export default function AdminPage(){
 const {lang,dir}=useLanguage(); const fa=lang.startsWith('fa');
 const [me,setMe]=useState(null),[tab,setTab]=useState('overview'),[overview,setOverview]=useState(null),[users,setUsers]=useState([]),[articles,setArticles]=useState([]),[range,setRange]=useState(7);
 const [form,setForm]=useState(blank),[editing,setEditing]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [login,setLogin]=useState({email:'',password:''});
 const [passwordForm,setPasswordForm]=useState({current_password:'',new_password:''});
 const [showPasswordForm,setShowPasswordForm]=useState(false);
 const t=(fa)=>fa?'':'';
 const refresh=useCallback(async()=>{
  setError('');
  try{
   const o=await call('admin-overview&days='+range);setOverview(o);setMe(o.actor);
   const [u,a]=await Promise.all([call('admin-users'),call('admin-articles')]);setUsers(u.users);setArticles(a.articles);
  }catch(e){setError(e.message);}
 },[range]);
 useEffect(()=>{refresh();},[refresh]);
 const signIn=async e=>{e.preventDefault();setBusy(true);setError('');try{await call('login',login);setLogin({email:'',password:''});await refresh();}catch(x){setError(x.message);}finally{setBusy(false);}};
 const saveArticle=async e=>{e.preventDefault();setBusy(true);setError('');setNotice('');try{await call('admin-article-save',form);setNotice(fa?'مقاله ذخیره شد.':'Article saved.');setForm(blank);setEditing(false);await refresh();}catch(x){setError(x.message);}finally{setBusy(false);}};
 const updateUser=async(id,payload)=>{setBusy(true);setError('');try{await call('admin-user-update',{user_id:id,...payload});await refresh();}catch(x){setError(x.message);}finally{setBusy(false);}};
 const deleteArticle=async id=>{if(!window.confirm(fa?'این مقاله حذف شود؟':'Delete this article?'))return;setBusy(true);try{await call('admin-article-delete',{id});await refresh();}catch(x){setError(x.message);}finally{setBusy(false);}};
 const changePassword=async e=>{e.preventDefault();setBusy(true);setError('');setNotice('');try{await call('change-password',passwordForm);setPasswordForm({current_password:'',new_password:''});setShowPasswordForm(false);setNotice(fa?'رمز عبور با موفقیت تغییر کرد.':'Password changed successfully.');}catch(x){setError(x.message);}finally{setBusy(false);}};
 const logout=async()=>{await call('logout',{});setMe(null);setOverview(null);};
 if(!me)return <main className="admin-page" dir={dir}><section className="admin-login"><span className="admin-kicker">MATHFORGE / CONTROL CENTER</span><h1>{fa?'ورود به پنل مدیریت':'Administrator sign in'}</h1><p>{fa?'برای دسترسی به مدیریت کاربران و مقالات وارد حساب مدیر شوید.':'Sign in with an administrator account to manage users and articles.'}</p>{error&&<div className="admin-alert">{error}</div>}<form onSubmit={signIn}><label>{fa?'ایمیل مدیر':'Administrator email'}<input type="email" required value={login.email} onChange={e=>setLogin({...login,email:e.target.value})}/></label><label>{fa?'رمز عبور':'Password'}<input type="password" required value={login.password} onChange={e=>setLogin({...login,password:e.target.value})}/></label><button disabled={busy}>{fa?'ورود':'Sign in'}</button></form></section></main>;
 return <main className="admin-page" dir={dir}><div className="admin-shell"><header className="admin-top"><div><span className="admin-kicker">MATHFORGE / OWNER CONSOLE</span><h1>{fa?'پنل مدیریت':'Admin dashboard'}</h1><p>{fa?'خوش آمدی، ':'Welcome, '}{me.display_name} · {me.role}</p></div><div className="admin-header-actions"><button className="admin-cancel" onClick={()=>setShowPasswordForm(v=>!v)}>{fa?'تغییر رمز':'Change password'}</button><button className="admin-logout" onClick={logout}>{fa?'خروج':'Sign out'}</button></div></header>
 {error&&<div className="admin-alert">{error}</div>}{notice&&<div className="admin-notice">{notice}</div>}{showPasswordForm&&<form className="admin-panel admin-password-form" onSubmit={changePassword}><h2>{fa?'تغییر رمز عبور':'Change password'}</h2><label>{fa?'رمز فعلی':'Current password'}<input type="password" required value={passwordForm.current_password} onChange={e=>setPasswordForm({...passwordForm,current_password:e.target.value})}/></label><label>{fa?'رمز جدید (حداقل ۱۲ نویسه)':'New password (12+ characters)'}<input type="password" minLength="12" required value={passwordForm.new_password} onChange={e=>setPasswordForm({...passwordForm,new_password:e.target.value})}/></label><div className="admin-form-actions"><button disabled={busy}>{fa?'ذخیره رمز جدید':'Update password'}</button><button type="button" className="admin-cancel" onClick={()=>setShowPasswordForm(false)}>{fa?'انصراف':'Cancel'}</button></div></form>}
 <nav className="admin-tabs">{[['overview',fa?'نمای کلی':'Overview'],['users',fa?'کاربران':'Users'],['articles',fa?'مقالات':'Articles']].map(([id,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{label}</button>)}</nav>
 {tab==='overview'&&<><section className="admin-stats">{Object.entries(overview?.counts||{}).map(([k,v])=><article key={k}><span>{({users:fa?'کل کاربران':'Users',active_users:fa?'کاربران فعال':'Active users',articles:fa?'کل مقالات':'Articles',published_articles:fa?'مقالات منتشرشده':'Published',attempts:fa?'تمرین‌ها':'Attempts'})[k]||k}</span><strong>{v}</strong><small>{k==='active_users'&&overview?.counts?.users?Math.round(v*100/overview.counts.users)+'% '+(fa?'از کل کاربران':'of all users'):k==='published_articles'&&overview?.counts?.articles?Math.round(v*100/overview.counts.articles)+'% '+(fa?'منتشرشده':'published'):fa?'آمار کلی':'Lifetime total'}</small></article>)}</section><section className="admin-panel admin-analytics"><div className="admin-section-head"><div><h2>{fa?'تحلیل فعالیت':'Activity analytics'}</h2><p>{fa?'روند ثبت‌نام و تمرین‌های ثبت‌شده':'Daily registrations and practice attempts'}</p></div><div className="admin-chart-actions"><button className={range===7?'active':''} onClick={()=>setRange(7)}>7 {fa?'روز':'days'}</button><button className={range===30?'active':''} onClick={()=>setRange(30)}>30 {fa?'روز':'days'}</button><button className="admin-cancel" disabled={busy} onClick={refresh}>{fa?'به‌روزرسانی':'Refresh'}</button></div></div><ActivityChart data={overview?.activity||[]} fa={fa}/></section><section className="admin-insight-grid"><article className="admin-panel"><h3>{fa?'ترکیب کاربران':'User roles'}</h3>{(overview?.roles||[]).map(r=><div className="admin-breakdown" key={r.role}><span>{r.role}</span><strong>{r.total}</strong><div><i style={{width:((Number(r.total)/Math.max(1,overview?.counts?.users||0))*100)+'%'}}/></div></div>)}</article><article className="admin-panel"><h3>{fa?'وضعیت مقالات':'Article status'}</h3>{(overview?.article_status||[]).map(r=><div className="admin-breakdown" key={r.status}><span>{r.status}</span><strong>{r.total}</strong><div><i style={{width:((Number(r.total)/Math.max(1,overview?.counts?.articles||0))*100)+'%'}}/></div></div>)}{!overview?.article_status?.length&&<p className="admin-empty">{fa?'هنوز مقاله‌ای ثبت نشده است.':'No articles created yet.'}</p>}</article></section></>}
 {tab==='users'&&<section className="admin-panel"><div className="admin-section-head"><div><h2>{fa?'مدیریت کاربران':'User management'}</h2><p>{fa?'نقش‌ها و وضعیت حساب‌ها را مدیریت کن.':'Manage account roles and access.'}</p></div><span>{users.length} {fa?'کاربر':'users'}</span></div><div className="admin-table-wrap"><table><thead><tr><th>{fa?'نام':'Name'}</th><th>Email</th><th>{fa?'نقش':'Role'}</th><th>{fa?'وضعیت':'Status'}</th><th>{fa?'عملیات':'Actions'}</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.display_name}</td><td>{u.email}</td><td>{u.role}</td><td>{Number(u.is_active)?(fa?'فعال':'Active'):(fa?'مسدود':'Disabled')}</td><td>{u.role==='owner'?<span>Owner</span>:<div className="admin-row-actions"><button disabled={busy} onClick={()=>updateUser(u.id,{is_active:!Number(u.is_active)})}>{Number(u.is_active)?(fa?'مسدودکردن':'Disable'):(fa?'فعال‌سازی':'Enable')}</button>{me.role==='owner'&&<select value={u.role} disabled={busy} onChange={e=>updateUser(u.id,{role:e.target.value})}><option value="student">Student</option><option value="admin">Admin</option></select>}</div>}</td></tr>)}</tbody></table></div></section>}
 {tab==='articles'&&<section className="admin-panel"><div className="admin-section-head"><div><h2>{fa?'مدیریت مقالات':'Article management'}</h2><p>{fa?'مقاله بساز، ویرایش کن و منتشر کن.':'Create, edit and publish educational articles.'}</p></div><button onClick={()=>{setForm(blank);setEditing(true);}}>＋ {fa?'مقاله جدید':'New article'}</button></div>
 {editing&&<form className="admin-article-form" onSubmit={saveArticle}><div className="admin-form-grid"><label>{fa?'عنوان':'Title'}<input required minLength="3" maxLength="180" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})} placeholder="article-url"/></label><label>{fa?'زبان':'Language'}<select value={form.language} onChange={e=>setForm({...form,language:e.target.value})}><option value="fa">فارسی</option><option value="en">English</option></select></label><label>{fa?'وضعیت':'Status'}<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="draft">{fa?'پیش‌نویس':'Draft'}</option><option value="published">{fa?'منتشرشده':'Published'}</option></select></label></div><label>{fa?'خلاصه':'Summary'}<textarea maxLength="500" rows="2" value={form.summary} onChange={e=>setForm({...form,summary:e.target.value})}/></label><label>{fa?'متن مقاله':'Article content'}<textarea required minLength="20" maxLength="50000" rows="10" value={form.content} onChange={e=>setForm({...form,content:e.target.value})}/></label><div className="admin-form-actions"><button disabled={busy}>{fa?'ذخیره مقاله':'Save article'}</button><button type="button" className="admin-cancel" onClick={()=>setEditing(false)}>{fa?'انصراف':'Cancel'}</button></div></form>}
 <div className="admin-article-list">{articles.map(a=><article key={a.id}><div><strong>{a.title}</strong><p>/{a.slug} · {a.language} · {a.status}</p></div><div className="admin-row-actions"><button onClick={()=>{setForm({...a});setEditing(true);window.scrollTo({top:0,behavior:'smooth'});}}>{fa?'ویرایش':'Edit'}</button><button className="danger" disabled={busy} onClick={()=>deleteArticle(a.id)}>{fa?'حذف':'Delete'}</button></div></article>)}{!articles.length&&<p>{fa?'هنوز مقاله‌ای ثبت نشده است.':'No articles yet.'}</p>}</div></section>}
 </div></main>;
}
