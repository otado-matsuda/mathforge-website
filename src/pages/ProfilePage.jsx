import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  const navigate=useNavigate();
  const fa=lang.startsWith('fa');
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [name,setName]=useState('');
  const [avatar,setAvatar]=useState('');
  const [avatarUploading,setAvatarUploading]=useState(false);
  const [logoutOpen,setLogoutOpen]=useState(false);
  const [loggingOut,setLoggingOut]=useState(false);
  const [passwords,setPasswords]=useState({current_password:'',new_password:''});
  const t=fa?{
    eyebrow:'MATHFORGE / PROFILE',title:'پروفایل من',subtitle:'حساب کاربری و مسیر یادگیری‌ات را مدیریت کن.',
    account:'اطلاعات حساب',name:'نام نمایشی',email:'ایمیل',avatar:'تصویر پروفایل',save:'ذخیره تغییرات',upload:'انتخاب تصویر',uploading:'در حال بارگذاری تصویر…',avatarSaved:'تصویر پروفایل به‌روزرسانی شد.',avatarHint:'تصویر را از دستگاهت انتخاب کن (حداکثر ۴ مگابایت).',
    progress:'پیشرفت تحصیلی',attempts:'تعداد تمرین‌ها',accuracy:'دقت پاسخ‌ها',correct:'پاسخ درست',
    topics:'عملکرد مباحث',security:'امنیت حساب',current:'رمز عبور فعلی',next:'رمز عبور جدید (حداقل ۱۲ نویسه)',
    change:'تغییر رمز عبور',joined:'عضویت از',lab:'رفتن به آزمایشگاه یادگیری',login:'برای دیدن پروفایل وارد حساب شو',
    loading:'در حال بارگذاری پروفایل…',saved:'تغییرات ذخیره شد.',passwordSaved:'رمز عبور تغییر کرد.',
    noAttempts:'هنوز تمرینی ثبت نکرده‌ای.',logout:'خروج از حساب',logoutTitle:'از حساب کاربری خارج می‌شوی؟',logoutText:'مطمئنی می‌خواهی از حساب خود خارج شوی؟',cancel:'انصراف',confirmLogout:'بله، خارج شو',
  }:{
    eyebrow:'MATHFORGE / PROFILE',title:'Your profile',subtitle:'Manage your account and track your learning journey.',
    account:'Account details',name:'Display name',email:'Email',avatar:'Profile picture',save:'Save changes',upload:'Choose image',uploading:'Uploading image…',avatarSaved:'Profile picture updated.',avatarHint:'Choose an image from your device (up to 4 MB).',
    progress:'Learning progress',attempts:'Attempts',accuracy:'Accuracy',correct:'Correct answers',
    topics:'Topic performance',security:'Account security',current:'Current password',next:'New password (at least 12 characters)',
    change:'Change password',joined:'Member since',lab:'Open Learning Lab',login:'Sign in to view your profile',
    loading:'Loading your profile…',saved:'Profile updated.',passwordSaved:'Password changed.',
    noAttempts:'No practice attempts yet.',logout:'Log out',logoutTitle:'Log out of your account?',logoutText:'Are you sure you want to sign out of your account?',cancel:'Cancel',confirmLogout:'Yes, log out',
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
  const handleAvatarUpload=async(e)=>{
    const file=e.target.files?.[0];
    e.target.value='';
    if(!file)return;
    if(!file.type.startsWith('image/')){setError(fa?'فقط فایل تصویری مجاز است.':'Please choose an image file.');return;}
    if(file.size>4*1024*1024){setError(fa?'حجم تصویر نباید بیشتر از ۴ مگابایت باشد.':'Image must be 4 MB or smaller.');return;}
    setAvatarUploading(true);setError('');setNotice('');
    try{
      const formData=new FormData();formData.append('avatar',file);
      const response=await fetch(API+'?action=profile-avatar-upload&lang='+(fa?'fa':'en'),{method:'POST',credentials:'same-origin',body:formData});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(payload.error||'Upload failed');
      setAvatar(payload.user?.avatar_url||'');
      setData(current=>current?({...current,user:payload.user||current.user}):current);
      setNotice(t.avatarSaved);
    }catch(err){setError(err.message);}
    finally{setAvatarUploading(false);}
  };
  const saveProfile=async(e)=>{
    e.preventDefault();setBusy(true);setError('');setNotice('');
    try{await api('profile-update',{display_name:name},lang);await refresh();setNotice(t.saved);}
    catch(e){setError(e.message);}
    finally{setBusy(false);}
  };
  const confirmLogout=async()=>{
    setLoggingOut(true);setError('');
    try{
      await api('logout',{},lang);
      window.dispatchEvent(new Event('mathforge:auth-changed'));
      navigate('/',{replace:true});
    }catch(e){setError(e.message);}
    finally{setLoggingOut(false);setLogoutOpen(false);}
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
            {avatar?<img className="profile-avatar" src={avatar} alt={user.display_name} onError={()=>setAvatar('')}/>:
              <div className="profile-avatar profile-avatar-fallback">{(user.display_name||'M').slice(0,1).toUpperCase()}</div>}
            <div><span className="profile-eyebrow">{t.account}</span><h2>{user.display_name}</h2><p>{user.email}</p></div>
          </div>
          <form className="profile-form" onSubmit={saveProfile}>
            <label>{t.name}<input value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={70} required/></label>
            <label>{t.email}<input value={user.email} readOnly/></label>
            <label className="profile-upload-label">{t.avatar}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleAvatarUpload} disabled={avatarUploading}/></label>
            <small>{avatarUploading?t.uploading:t.avatarHint}</small>
            <button className="profile-primary" disabled={busy||avatarUploading}>{busy?'…':t.save}</button>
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
          <button type="button" className="profile-logout" onClick={()=>setLogoutOpen(true)}>{t.logout}</button>
        </section>
      </div>}
    {logoutOpen&&<div className="profile-modal-backdrop" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget&&!loggingOut)setLogoutOpen(false);}}>
      <section className="profile-logout-modal" role="alertdialog" aria-modal="true" aria-labelledby="profile-logout-title" aria-describedby="profile-logout-description" dir={dir}>
        <span className="profile-logout-icon" aria-hidden="true">!</span>
        <h2 id="profile-logout-title">{t.logoutTitle}</h2><p id="profile-logout-description">{t.logoutText}</p>
        <div className="profile-modal-actions"><button type="button" className="profile-modal-cancel" disabled={loggingOut} onClick={()=>setLogoutOpen(false)}>{t.cancel}</button><button type="button" className="profile-modal-confirm" disabled={loggingOut} onClick={confirmLogout}>{loggingOut?'…':t.confirmLogout}</button></div>
      </section>
    </div>}
  </main>;
}
