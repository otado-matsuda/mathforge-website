import { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import '../styles/geometry-workspace.css';

const fmt = (n) => Number.isFinite(n) ? Number(n.toFixed(3)).toString() : '—';

export default function GeometryCalculatorPage() {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const [mode, setMode] = useState('diagonal');
  const [diagonal, setDiagonal] = useState('10');
  const [angle, setAngle] = useState('30');
  const [width, setWidth] = useState('8');
  const [height, setHeight] = useState('5');
  const [radius, setRadius] = useState('4');
  const [unit, setUnit] = useState('cm');
  const labels = fa ? {
    eyebrow:'کارگاه هندسه', title:'رسم دقیق شکل‌های هندسی', subtitle:'ابعاد یا زاویه‌ها را وارد کن؛ شکل، اندازه ضلع‌ها و محاسبات به‌صورت زنده به‌روزرسانی می‌شوند.',
    shape:'روش تعریف شکل', diagonal:'قطر و زاویه', dimensions:'طول و عرض', circle:'دایره', diagonalLength:'طول قطر', angle:'زاویه قطر با ضلع افقی', width:'عرض', height:'ارتفاع', radius:'شعاع', unit:'واحد اندازه‌گیری', drawing:'پیش‌نمایش هندسی', perimeter:'محیط', area:'مساحت', diagonalLabel:'قطر', side:'ضلع', invalid:'مقادیر باید عددی و مثبت باشند.', rectangle:'مستطیل', circleName:'دایره', note:'در حالت قطر و زاویه، دو قطر مستطیل رسم می‌شوند و از مرکز یکدیگر را قطع می‌کنند.', reset:'بازنشانی'
  } : {
    eyebrow:'GEOMETRY WORKSPACE', title:'Precision geometry builder', subtitle:'Enter dimensions or angles. The shape, side lengths and measurements update live.',
    shape:'Construction method', diagonal:'Diagonal + angle', dimensions:'Width + height', circle:'Circle', diagonalLength:'Diagonal length', angle:'Diagonal angle to horizontal side', width:'Width', height:'Height', radius:'Radius', unit:'Measurement unit', drawing:'Geometry preview', perimeter:'Perimeter', area:'Area', diagonalLabel:'Diagonal', side:'Side', invalid:'Values must be valid positive numbers.', rectangle:'Rectangle', circleName:'Circle', note:'In diagonal mode, both diagonals are drawn and intersect at the rectangle center.', reset:'Reset'
  };
  const values = useMemo(() => {
    if (mode === 'circle') {
      const r = Number(radius);
      return { valid: Number.isFinite(r) && r > 0, w: 2*r, h: 2*r, r, perimeter: 2*Math.PI*r, area: Math.PI*r*r, diagonal: null };
    }
    let w, h;
    if (mode === 'diagonal') {
      const d = Number(diagonal), a = Number(angle);
      if (!(d > 0) || !(a > 0 && a < 90)) return { valid:false };
      w = d * Math.cos(a * Math.PI / 180);
      h = d * Math.sin(a * Math.PI / 180);
    } else {
      w = Number(width); h = Number(height);
    }
    const d = Math.hypot(w,h);
    return { valid:Number.isFinite(w) && Number.isFinite(h) && w>0 && h>0, w,h,diagonal:d,perimeter:2*(w+h),area:w*h };
  }, [mode, diagonal, angle, width, height, radius]);
  const pad = 56, maxW = 520, maxH = 330;
  const scale = values.valid ? Math.min((maxW-pad*2)/(values.w || 1),(maxH-pad*2)/(values.h || 1),30) : 1;
  const rw = values.valid ? values.w*scale : 0, rh = values.valid ? values.h*scale : 0;
  const x = (maxW-rw)/2, y = (maxH-rh)/2;
  const field = (label,value,set,step='any') => <label className="geo-field"><span>{label}</span><input type="number" min="0" step={step} value={value} onChange={e=>set(e.target.value)} /></label>;

  return <main className="geometry-workspace" dir={fa?'rtl':'ltr'}>
    <header className="geometry-hero"><span>{labels.eyebrow}</span><h1>{labels.title}</h1><p>{labels.subtitle}</p></header>
    <div className="geometry-layout">
      <aside className="geometry-controls">
        <h2>{labels.shape}</h2>
        <div className="geo-tabs">
          <button className={mode==='diagonal'?'active':''} onClick={()=>setMode('diagonal')}>{labels.diagonal}</button>
          <button className={mode==='dimensions'?'active':''} onClick={()=>setMode('dimensions')}>{labels.dimensions}</button>
          <button className={mode==='circle'?'active':''} onClick={()=>setMode('circle')}>{labels.circle}</button>
        </div>
        {mode==='diagonal' && <>{field(labels.diagonalLength,diagonal,setDiagonal)}{field(labels.angle,angle,setAngle,'0.1')}</>}
        {mode==='dimensions' && <>{field(labels.width,width,setWidth)}{field(labels.height,height,setHeight)}</>}
        {mode==='circle' && field(labels.radius,radius,setRadius)}
        <label className="geo-field"><span>{labels.unit}</span><select value={unit} onChange={e=>setUnit(e.target.value)}><option>mm</option><option>cm</option><option>m</option><option>in</option></select></label>
        {mode==='diagonal' && <p className="geo-hint">{labels.note}</p>}
      </aside>
      <section className="geometry-preview">
        <div className="geo-preview-head"><h2>{labels.drawing}</h2><span>{values.valid ? labels.rectangle : labels.invalid}</span></div>
        <svg className="geo-svg" viewBox="0 0 520 330" role="img" aria-label={labels.drawing}>
          <defs><pattern id="geo-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="currentColor" opacity=".08" /></pattern></defs>
          <rect width="520" height="330" fill="url(#geo-grid)" />
          {values.valid && mode!=='circle' && <>
            <polygon points={`${x},${y} ${x+rw},${y} ${x+rw},${y+rh} ${x},${y+rh}`} fill="var(--geo-fill)" stroke="var(--geo-accent)" strokeWidth="2.5" />
            <path d={`M${x} ${y} L${x+rw} ${y+rh} M${x+rw} ${y} L${x} ${y+rh}`} stroke="var(--geo-diagonal)" strokeWidth="1.8" strokeDasharray="6 5" />
            <g fill="var(--geo-text)" fontSize="12" fontWeight="700"><text x={x+rw/2} y={y-12} textAnchor="middle">{fmt(values.w)} {unit}</text><text x={x+rw+12} y={y+rh/2} dominantBaseline="middle">{fmt(values.h)} {unit}</text><text x={x+rw/2+7} y={y+rh/2-8}>{fmt(values.diagonal)} {unit}</text></g>
            {[[x,y],[x+rw,y],[x+rw,y+rh],[x,y+rh]].map(([cx,cy],i)=><circle key={i} cx={cx} cy={cy} r="4" fill="var(--geo-accent)" />)}
          </>}
          {values.valid && mode==='circle' && <><circle cx="260" cy="165" r={Math.min(115,values.r*scale)} fill="var(--geo-fill)" stroke="var(--geo-accent)" strokeWidth="2.5"/><path d={`M260 165H${260+Math.min(115,values.r*scale)}`} stroke="var(--geo-diagonal)" strokeWidth="2"/><text x="260" y="145" textAnchor="middle" fill="var(--geo-text)" fontSize="13">{fmt(values.r)} {unit}</text></>}
        </svg>
        <div className="geo-metrics">
          <article><span>{labels.perimeter}</span><strong>{values.valid?fmt(values.perimeter):'—'} <small>{unit}</small></strong></article>
          <article><span>{labels.area}</span><strong>{values.valid?fmt(values.area):'—'} <small>{unit}²</small></strong></article>
          {mode!=='circle' && <article><span>{labels.diagonalLabel}</span><strong>{values.valid?fmt(values.diagonal):'—'} <small>{unit}</small></strong></article>}
        </div>
      </section>
    </div>
  </main>;
}
