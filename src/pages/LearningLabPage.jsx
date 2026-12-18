import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import '../styles/learning-lab.css';

const API = '/api-php/index.php';
const copy = {
  en: {
    eyebrow:'MATHFORGE / LEARNING LAB',title:'Make progress visible.',
    subtitle:'A focused mathematics practice space that turns every attempt into useful feedback.',
    daily:'Daily challenge',today:'A new problem to think through',signIn:'Sign in to save your progress',
    attempts:'Attempts',accuracy:'Accuracy',correct:'Correct answers',topics:'Topic performance',
    history:'Recent activity',noHistory:'Your submitted answers will appear here.',
    account:'Your learning space',guest:'Guest preview',name:'Display name',email:'Email address',
    password:'Password (at least 8 characters)',create:'Create account',login:'Sign in',
    register:'Create an account',switchLogin:'Already have an account? Sign in',
    switchRegister:'New to Learning Lab? Create an account',logout:'Sign out',
    submit:'Check answer',retry:'Try again',choose:'Choose an answer first.',
    loading:'Preparing your learning space…',empty:'No attempts yet',level:'Level',
    explanation:'Why this works',correctLabel:'Correct',incorrectLabel:'Not quite',
    database:'After you sign in, your progress is stored in the Learning Lab database.',
    error:'Something went wrong. Please try again.',starter:'Starter',intermediate:'Intermediate',advanced:'Advanced',
    dbMissing:'The API is available, but its database is not configured yet. Follow the setup guide.',
    dailyDone:'Daily questions completed',dailyScore:'Your daily result',dailyCorrect:'Correct answers',dailyReview:'Question review',yourAnswer:'Your answer',correctAnswer:'Correct answer',
  },
  fa: {
    eyebrow:'MATHFORGE / آزمایشگاه یادگیری',title:'پیشرفتت را قابل مشاهده کن.',
    subtitle:'محیطی برای تمرین ریاضی که هر پاسخ را به بازخوردی مفید برای یادگیری تبدیل می‌کند.',
    daily:'چالش روز',today:'یک مسئله برای فکر کردن',signIn:'برای ذخیرهٔ پیشرفت وارد شو',
    attempts:'تعداد تلاش‌ها',accuracy:'دقت پاسخ‌ها',correct:'پاسخ‌های درست',topics:'عملکرد مباحث',
    history:'فعالیت‌های اخیر',noHistory:'پاسخ‌هایی که ثبت کنی اینجا نمایش داده می‌شوند.',
    account:'فضای یادگیری تو',guest:'پیش‌نمایش مهمان',name:'نام نمایشی',email:'نشانی ایمیل',
    password:'رمز عبور (حداقل ۸ نویسه)',create:'ساخت حساب',login:'ورود',
    register:'ایجاد حساب کاربری',switchLogin:'قبلاً حساب ساخته‌ای؟ وارد شو',
    switchRegister:'حساب نداری؟ ثبت‌نام کن',logout:'خروج از حساب',
    submit:'بررسی پاسخ',retry:'تلاش دوباره',choose:'ابتدا یک گزینه انتخاب کن.',
    loading:'در حال آماده‌سازی فضای یادگیری…',empty:'هنوز تلاشی ثبت نشده است',level:'سطح',
    explanation:'روش حل',correctLabel:'درست',incorrectLabel:'هنوز درست نیست',
    database:'پس از ورود، پیشرفت تو در پایگاه دادهٔ Learning Lab ذخیره می‌شود.',
    error:'مشکلی رخ داد. دوباره تلاش کن.',starter:'مقدماتی',intermediate:'متوسط',advanced:'پیشرفته',
    dbMissing:'API در دسترس است، اما دیتابیس هنوز پیکربندی نشده. راهنمای نصب را دنبال کن.',
    dailyDone:'سوالات روز تموم شد',dailyScore:'نتیجهٔ امروزت',dailyCorrect:'پاسخ‌های صحیح',dailyReview:'بررسی سؤالات و روش حل',yourAnswer:'پاسخ تو',correctAnswer:'پاسخ صحیح',
  },
};

async function api(action, body, locale) {
  const languageQuery = locale === 'fa' ? '&lang=fa' : '';
  const response = await fetch(API + '?action=' + encodeURIComponent(action) + languageQuery, {
    method: body ? 'POST' : 'GET',
    credentials: 'same-origin',
    headers: body ? { 'Content-Type':'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Request failed');
  return payload;
}

export default function LearningLabPage() {
  const { lang, dir } = useLanguage();
  const t = lang.startsWith('fa') ? copy.fa : copy.en;
  const [data,setData] = useState(null);
  const [loading,setLoading] = useState(true);
  const [authMode,setAuthMode] = useState('login');
  const [form,setForm] = useState({name:'',email:'',password:''});
  const [answer,setAnswer] = useState('');
  const [activeQuestionIndex,setActiveQuestionIndex] = useState(0);
  const [feedback,setFeedback] = useState(null);
  const [dailyResults,setDailyResults] = useState({});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { const result=await api('dashboard', null, lang.startsWith('fa') ? 'fa' : 'en'); setData(result); setDailyResults(previous=>({...previous,...(result.daily_results||{})})); }
    catch (err) { setError(err.message || t.error); }
    finally { setLoading(false); }
  },[t.error,lang]);
  useEffect(() => { refresh(); },[refresh]);

  const questions = data?.daily_questions?.length ? data.daily_questions : (data?.question ? [data.question] : []);
  const currentQuestion = questions[activeQuestionIndex] || questions[0] || null;
  const completed = questions.length>0 && questions.every(item=>Boolean(dailyResults[item.id]));
  const dailyCorrectCount = questions.filter(item=>dailyResults[item.id]?.correct).length;
  const dailyPercent = questions.length ? Math.round(dailyCorrectCount*100/questions.length) : 0;
  const options = useMemo(() => Object.entries(currentQuestion?.options || {}),[currentQuestion]);
  const updateField = (key,value) => setForm((current)=>({...current,[key]:value}));

  const submitAuth = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await api(authMode === 'register' ? 'register' : 'login',form);
      setForm({name:'',email:'',password:''}); setFeedback(null); setAnswer(''); setDailyResults({});
      await refresh();
    } catch (err) { setError(err.message || t.error); }
    finally { setBusy(false); }
  };
  const submitAnswer = async () => {
    if (!answer) { setError(t.choose); return; }
    setBusy(true); setError('');
    try {
      const result = await api('attempt',{question_id:currentQuestion.id,answer,lang:lang.startsWith('fa')?'fa':'en'});
      setFeedback({...result,selected_answer:answer});
      setDailyResults(previous=>({...previous,[currentQuestion.id]:{...result,selected_answer:answer}}));
      await refresh();
    } catch (err) { setError(err.message || t.error); }
    finally { setBusy(false); }
  };
  const signOut = async () => {
    setBusy(true);
    try { await api('logout',{}); setFeedback(null); setAnswer(''); setDailyResults({}); await refresh(); }
    catch (err) { setError(err.message || t.error); }
    finally { setBusy(false); }
  };

  const user = data?.user;
  const accuracy = data?.stats?.accuracy || 0;
  const optionText=(question,key)=>question?.options?.[key]??'—';

  return (
    <main className="learning-lab-page" dir={dir}>
      <section className="learning-lab-hero">
        <div className="learning-lab-orbit" aria-hidden="true"><span>∑</span><i>ƒ(x)</i><b>π</b></div>
        <div className="learning-lab-hero-copy">
          <span className="learning-lab-eyebrow">{t.eyebrow}</span>
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
          <div className="learning-lab-hero-meta"><span className="lab-live-dot" /> {t.daily} · Mathematics practice</div>
        </div>
      </section>

      {error && <div className="lab-alert" role="alert">{error.includes('not configured') || error.includes('connect') ? t.dbMissing : error}</div>}

      {loading ? <div className="lab-loading">{t.loading}</div> : (
        <div className="lab-layout">
          <section className="lab-main-column">
            {!completed && <article className="lab-panel lab-challenge">
              <div className="lab-panel-heading">
                <div><span className="lab-section-label">{t.daily}</span><h2>{t.today}</h2></div>
                <span className="lab-question-number">{String(activeQuestionIndex+1).padStart(2,'0')} / {String(questions.length).padStart(2,'0')}</span>
              </div>
              {currentQuestion ? (
                <>
                  <div className="lab-daily-steps" aria-label="Daily questions">
                    {questions.map((item,index)=><button key={item.id} type="button" className={index===activeQuestionIndex?'active':''} aria-current={index===activeQuestionIndex?'step':undefined} onClick={()=>{setActiveQuestionIndex(index);setAnswer(dailyResults[item.id]?.selected_answer||'');setFeedback(dailyResults[item.id]||null);}}>{String(index+1).padStart(2,'0')}</button>)}
                  </div>
                  <div className="lab-question-meta">
                    <span>{currentQuestion.topic}</span>
                    <span>{t.level}: {t[currentQuestion.level] || currentQuestion.level}</span>
                  </div>
                  <h3 className="lab-question-prompt">{currentQuestion.prompt}</h3>
                  <div className="lab-options">
                    {options.map(([key,value]) => (
                      <label key={key} className={'lab-option ' + (answer===key ? 'selected' : '')}>
                        <input type="radio" name="lab-answer" value={key} checked={answer===key}
                          onChange={()=>{setAnswer(key);setFeedback(null);}} disabled={!user || busy || Boolean(dailyResults[currentQuestion.id])} />
                        <span className="lab-option-key">{key}</span><span>{value}</span>
                      </label>
                    ))}
                  </div>
                  {feedback && <div className={'lab-feedback ' + (feedback.correct ? 'is-correct' : 'is-incorrect')}><strong>{feedback.correct ? t.correctLabel : t.incorrectLabel}</strong><p>{lang.startsWith('fa')?'پاسخت ثبت شد. برای ادامه، سؤال بعدی را انتخاب کن.':'Your answer is saved. Select another question to continue.'}</p></div>}
                  <div className="lab-challenge-footer">
                    <span>{user ? t.database : t.signIn}</span>
                    {user && !dailyResults[currentQuestion.id] && <button className="lab-primary-btn" type="button" onClick={submitAnswer} disabled={busy}>{t.submit}</button>}
                  </div>
                </>
              ) : <p className="lab-muted">{t.loading}</p>}
            </article>}
            {completed && <article className="lab-panel lab-daily-summary">
              <span className="lab-section-label">{t.daily}</span>
              <h2>{t.dailyDone}</h2>
              <p>{t.dailyScore}</p>
              <div className="lab-daily-score"><strong>{dailyPercent}%</strong><span>{dailyCorrectCount} / {questions.length} · {t.dailyCorrect}</span></div>
              <div className="lab-progress-track"><span style={{width:dailyPercent+'%'}} /></div>
              <h3>{t.dailyReview}</h3>
              <div className="lab-review-list">
                {questions.map((question,index)=>{
                  const result=dailyResults[question.id];
                  return <section className="lab-review-item" key={question.id}>
                    <div className="lab-review-heading"><strong>{String(index+1).padStart(2,'0')} · {question.topic}</strong><span className={result.correct?'is-correct':'is-incorrect'}>{result.correct?t.correctLabel:t.incorrectLabel}</span></div>
                    <p className="lab-review-prompt">{question.prompt}</p>
                    <p><b>{t.yourAnswer}:</b> {result.selected_answer} — {optionText(question,result.selected_answer)}</p>
                    <p><b>{t.correctAnswer}:</b> {result.correct_answer} — {optionText(question,result.correct_answer)}</p>
                    <div className="lab-feedback"><strong>{t.explanation}</strong><p>{result.explanation}</p></div>
                  </section>;
                })}
              </div>
            </article>}
            <article className="lab-panel">
              <div className="lab-panel-heading"><div><span className="lab-section-label">{t.history}</span><h2>{t.history}</h2></div></div>
              {!user || !data?.recent?.length ? <p className="lab-empty">{t.noHistory}</p> : (
                <div className="lab-activity-list">
                  {data.recent.map((item,index)=>(
                    <div className="lab-activity-row" key={item.created_at + '-' + index}>
                      <span className={'lab-activity-mark ' + (Number(item.is_correct) ? 'good' : 'bad')}>{Number(item.is_correct) ? '✓' : '–'}</span>
                      <div><strong>{item.topic}</strong><p>{lang.startsWith('fa') && item.prompt_fa ? item.prompt_fa : item.prompt}</p></div>
                      <time>{new Date(item.created_at + 'Z').toLocaleDateString(lang)}</time>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>

          <aside className="lab-side-column">
            {user ? (
              <>
                <article className="lab-panel lab-profile">
                  {user.avatar_url ? <img className="lab-avatar lab-avatar-image" src={user.avatar_url} alt={user.display_name} /> : <div className="lab-avatar">{(user.display_name || 'M').slice(0,1).toUpperCase()}</div>}
                  <span className="lab-section-label">{t.account}</span>
                  <h2>{user.display_name}</h2><p>{user.email}</p><Link className="lab-text-btn" to="/profile">Profile settings ↗</Link>
                  <button className="lab-text-btn" type="button" onClick={signOut} disabled={busy}>{t.logout}</button>
                </article>
                <article className="lab-panel">
                  <span className="lab-section-label">{t.account}</span>
                  <div className="lab-stat-grid">
                    <div><strong>{data.stats.attempts}</strong><span>{t.attempts}</span></div>
                    <div><strong>{accuracy}%</strong><span>{t.accuracy}</span></div>
                    <div><strong>{data.stats.correct}</strong><span>{t.correct}</span></div>
                  </div>
                  <div className="lab-progress-track"><span style={{width:accuracy + '%'}} /></div>
                </article>
                <article className="lab-panel">
                  <span className="lab-section-label">{t.topics}</span><h2>{t.topics}</h2>
                  {data.stats.topics.length ? data.stats.topics.map(item=>(
                    <div className="lab-topic-row" key={item.topic}>
                      <div><strong>{item.topic}</strong><span>{item.accuracy}%</span></div>
                      <div className="lab-topic-track"><span style={{width:item.accuracy + '%'}} /></div>
                    </div>
                  )) : <p className="lab-empty">{t.empty}</p>}
                </article>
              </>
            ) : (
              <article className="lab-panel lab-auth-panel">
                <span className="lab-section-label">{t.guest}</span>
                <h2>{authMode==='register' ? t.register : t.login}</h2><p>{t.signIn}</p>
                <form onSubmit={submitAuth}>
                  {authMode==='register' && <label>{t.name}<input value={form.name} onChange={e=>updateField('name',e.target.value)} autoComplete="name" required minLength={2} maxLength={70} /></label>}
                  <label>{t.email}<input type="email" value={form.email} onChange={e=>updateField('email',e.target.value)} autoComplete="email" required /></label>
                  <label>{t.password}<input type="password" value={form.password} onChange={e=>updateField('password',e.target.value)} autoComplete={authMode==='register'?'new-password':'current-password'} required minLength={8} /></label>
                  <button className="lab-primary-btn lab-full-btn" type="submit" disabled={busy}>{busy ? '…' : authMode==='register' ? t.create : t.login}</button>
                </form>
                <button className="lab-text-btn" type="button" onClick={()=>{setAuthMode(authMode==='register'?'login':'register');setError('');}}>
                  {authMode==='register' ? t.switchLogin : t.switchRegister}
                </button>
              </article>
            )}
            <div className="lab-privacy-note"><span>◈</span><p>{t.database}</p></div>
          </aside>
        </div>
      )}
    </main>
  );
}
