import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import '../styles/profile.css';

const API='/api-php/index.php';
async function api(action,body,lang){
  const response=await fetch(API+'?action='+encodeURIComponent(action)+'&lang='+(lang.startsWith('fa')?'fa':'en'),{
    method:body?'POST':'GET',credentials:'same-origin',
    headers:body?{'Content-Type':'application/json'}:{},
    body:body?JSON.stringify(body):undefined,
  });
  const payload=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(payload.error||'Request failed');
  return payload;
}

export default function ProfilePage(){
  const {lang,dir}=useLanguage();
  const fa=lang.startsWith('fa');
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [name,setName]=useState('');
  const [avatar,setAvatar]=useState('');
  const [passwords,setPasswords]=useState({current_password:'',new_password:''});
  const t=fa?{
    eyebrow:'MATHFORGE / PROFILE',title:'پروفایل من',subtitle:'حساب کاربری و مسیر یادگیری‌ات را مدیریت کن.',
    account:'اطلاعات حساب',name:'نام نمایشی',email:'ایمیل',avatar:'لینک تصویر پروفایل',save:'ذخیره تغییرات',
    progress:'پیشرفت تحصیلی',attempts:'تعداد تمرین‌ها',accuracy:'دقت پاسخ‌ها',correct:'پاسخ درست',
    topics:'عملکرد مباحث',security:'امنیت حساب',current:'رمز عبور فعلی',next:'رمز عبور جدید (حداقل ۱۲ نویسه)',
    change:'تغییر رمز عبور',joined:'عضویت از',lab:'رفتن به آزمایشگاه یادگیری',login:'برای دیدن پروفایل وارد حساب شو',
    loading:'در حال بارگذاری پروفایل…',saved:'تغییرات ذخیره شد.',passwordSaved:'رمز عبور تغییر کرد.',
    noAttempts:'هنوز تمرینی ثبت نکرده‌ای.',avatarHint:'آدرس مستقیم یک تصویر عمومی را وارد کن.',
  }:{
    eyebrow:'MATHFORGE / PROFILE',title:'Your profile',subtitle:'Manage your account and track your learning journey.',
    account:'Account details',name:'Display name',email:'Email',avatar:'Profile image URL',save:'Save changes',
    progress:'Learning progress',attempts:'Attempts',accuracy:'Accuracy',correct:'Correct answers',
    topics:'Topic performance',security:'Account security',current:'Current password',next:'New password (at least 12 characters)',
    change:'Change password',joined:'Member since',lab:'Open Learning Lab',login:'Sign in to view your profile',
    loading:'Loading your profile…',saved:'Profile updated.',passwordSaved:'Password changed.',
    noAttempts:'No practice attempts yet.',avatarHint:'Paste a direct link to a public image.',
  };
  const refresh=useCallback(async()=>{
    setLoading(true);setError('');
    try{
      const result=await api('dashboard',null,lang);
      setData(result);
      if(result.user){setName(result.user.display_name||'');setAvatar(result.user.avatar_url||'');}
    }catch(e){setError(e.message);}
    finally{setLoading(false);}
  },[lang]);
  useEffect(()=>{refresh();},[refresh]);
  const saveProfile=async(e)=>{
    e.preventDefault();setBusy(true);setError('');setNotice('');
    try{await api('profile-update',{display_name:name,avatar_url:avatar},lang);await refresh();setNotice(t.saved);}
    catch(e){setError(e.message);}
    finally{setBusy(false);}
  };
  const changePassword=async(e)=>{
    e.preventDefault();setBusy(true);setError('');setNotice('');
    try{
      await api('change-password',passwords,lang);
      setPasswords({current_password:'',new_password:''});setNotice(t.passwordSaved);
    }catch(e){setError(e.message);}
    finally{setBusy(false);}
  };
  const user=data?.user;
  const stats=data?.stats;
  return <main className="profile-page" dir={dir}>
    <section className="profile-hero">
      <div><span className="profile-eyebrow">{t.eyebrow}</span><h1>{t.title}</h1><p>{t.subtitle}</p></div>
      <Link className="profile-lab-link" to="/learning-lab">{t.lab}<span aria-hidden="true">↗</span></Link>
    </section>
    {error&&<div className="profile-message is-error" role="alert">{error}</div>}
    {notice&&<div className="profile-message" role="status">{notice}</div>}
    {loading?<div className="profile-loading">{t.loading}</div>:!user?
      <section className="profile-panel profile-login"><h2>{t.login}</h2><Link to="/learning-lab">{t.lab}</Link></section>:
      <div className="profile-grid">
        <section className="profile-panel profile-account">
          <div className="profile-account-heading">
            {avatar?<img className="profile-avatar" src={avatar} alt={user.display_name} onError={e=>{e.currentTarget.style.display='none';}}/>:
              <div className="profile-avatar profile-avatar-fallback">{(user.display_name||'M').slice(0,1).toUpperCase()}</div>}
            <div><span className="profile-eyebrow">{t.account}</span><h2>{user.display_name}</h2><p>{user.email}</p></div>
          </div>
          <form className="profile-form" onSubmit={saveProfile}>
            <label>{t.name}<input value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={70} required/></label>
            <label>{t.email}<input value={user.email} readOnly/></label>
            <label>{t.avatar}<input type="url" value={avatar} onChange={e=>setAvatar(e.target.value)} placeholder="https://…"/></label>
            <small>{t.avatarHint}</small>
            <button className="profile-primary" disabled={busy}>{busy?'…':t.save}</button>
          </form>
          <p className="profile-joined">{t.joined}: {new Date(user.created_at+'Z').toLocaleDateString(lang)}</p>
        </section>
        <section className="profile-panel">
          <span className="profile-eyebrow">{t.progress}</span><h2>{t.progress}</h2>
          <div className="profile-stats">
            <div><strong>{stats?.attempts||0}</strong><span>{t.attempts}</span></div>
            <div><strong>{stats?.accuracy||0}%</strong><span>{t.accuracy}</span></div>
            <div><strong>{stats?.correct||0}</strong><span>{t.correct}</span></div>
          </div>
          <div className="profile-topics"><h3>{t.topics}</h3>
            {stats?.topics?.length?stats.topics.map(item=><div className="profile-topic" key={item.topic}>
              <div><strong>{item.topic}</strong><span>{item.accuracy}%</span></div>
              <div className="profile-track"><span style={{width:item.accuracy+'%'}}/></div>
            </div>):<p>{t.noAttempts}</p>}
          </div>
        </section>
        <section className="profile-panel profile-security">
          <span className="profile-eyebrow">{t.security}</span><h2>{t.security}</h2>
          <form className="profile-form" onSubmit={changePassword}>
            <label>{t.current}<input type="password" autoComplete="current-password" value={passwords.current_password} onChange={e=>setPasswords(p=>({...p,current_password:e.target.value}))} required/></label>
            <label>{t.next}<input type="password" autoComplete="new-password" minLength={12} value={passwords.new_password} onChange={e=>setPasswords(p=>({...p,new_password:e.target.value}))} required/></label>
            <button className="profile-secondary" disabled={busy}>{busy?'…':t.change}</button>
          </form>
        </section>
      </div>}
  </main>;
}
