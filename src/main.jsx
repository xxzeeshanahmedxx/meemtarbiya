import React, {useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowRight, BookOpen, Brain, Check, ChevronRight, Clock, Facebook, Globe2, GraduationCap, Heart, Instagram, Languages, Mail, MapPin, Menu, Monitor, Phone, Search, Users, Wifi, X, Youtube} from 'lucide-react';
import './styles.css';
import './expansion.css';
import './mobile-polish.css';
import './signature-system.css';
import './spacing-system.css';
import './carousel.css';
import './improvements.css';
import './footer-mobile.css';
import './mobile-system.css';
import { CatalogPending, CatalogProvider, useCatalog } from './catalog.jsx';
import { Portal, CourseSelection, PublicClassGate } from './portal.jsx';
import './portal.css';
import logo from './assets/meem-logo.webp';
import homeHeroDesktop from './assets/home-hero-desktop.webp';
import homeHeroMobile from './assets/home-hero-mobile.webp';
import aboutImage from './assets/about.webp';
import sponsor from './assets/sponsor.webp';
import blogTarbiyah from './assets/blog-tarbiyah.webp';
import blogArabic from './assets/blog-arabic.webp';
import blogSeerah from './assets/blog-seerah.webp';
import blogLife from './assets/blog-lifeskills.webp';
import blogCases from './assets/blog-cases.webp';

const blogs = [
 {id:'4',title:'Why Tarbiyah Matters More Than Education in the Modern World',date:'2 March 2026',tag:'Tarbiyah in Islam',image:blogTarbiyah,imageAlt:'An open book and a young green plant in a quiet, sunlit room',excerpt:'Tarbiyah is not merely education—it is holistic nurturing that develops the mind, disciplines the heart and refines character.',body:['Tarbiyah is not merely education — it is holistic nurturing. It develops the mind, disciplines the heart, and refines character. Unlike conventional learning, Tarbiyah focuses on transformation rather than information.','At Meem Tarbiya, we believe true learning should strengthen identity, cultivate purpose, refine character and prepare individuals to face real-life challenges with wisdom.','Modern society does not suffer from a lack of information — it suffers from a lack of meaning. Tarbiyah reconnects learners with Divine guidance, helping them live with confidence, clarity and balance.','Education informs. Tarbiyah transforms.']},
 {id:'5',title:'Why Learning Arabic Is Essential for Understanding the Qur’an',date:'2 March 2026',tag:'Arabic & Quran',image:blogArabic,imageAlt:'An open Quran on a wooden stand surrounded by flowing teal and gold forms',excerpt:'Arabic opens a direct path to the language, depth and beauty of the Qur’an.',body:['The Qur’an was revealed in Arabic — not by coincidence, but by Divine wisdom. Arabic is not just a language; it is the key to revelation.','Translations provide meaning, but they cannot fully capture linguistic depth, emotional nuance, rhetorical precision and spiritual power.','When learners study Arabic, they gain direct access to Allah’s words — without filters, dilution or dependence.','At Meem Tarbiya, Arabic is taught as a living language connected to Qur’anic understanding, Seerah comprehension, intellectual clarity and spiritual reflection.','Arabic strengthens identity, sharpens thinking and deepens one’s relationship with Divine guidance. To understand the Qur’an deeply, Arabic is not optional — it is essential.']},
 {id:'6',title:'The Seerah of Prophet Muhammad ﷺ: A Timeless Guide for Modern Life',date:'2 March 2026',tag:'Seerah Studies',image:blogSeerah,imageAlt:'A sunlit desert path leading through shrubs toward distant mountains',excerpt:'Seerah is more than history—it is a living guide for character, leadership and resilience.',body:['The Seerah of Prophet Muhammad ﷺ is not a historical narrative — it is a living framework for life.','Every challenge faced today — leadership crises, emotional struggles and ethical dilemmas — already has guidance within the Seerah.','Through the Prophet’s ﷺ life, we learn emotional intelligence, patience under pressure, principled leadership, compassion with strength and balance between dunya and akhirah.','At Meem Tarbiya, Seerah is taught as a practical manual — not a storybook. Learners discover how Prophetic wisdom applies to modern family life, workplaces and society.','When the Seerah is understood properly, it does not feel distant — it feels deeply relevant.']},
 {id:'7',title:'Why Life Skills Are Essential for Faith-Based Living',date:'2 March 2026',tag:'Life Skills',image:blogLife,imageAlt:'A green notebook, prayer beads and a compass arranged for thoughtful reflection',excerpt:'Practical skills help values become consistent choices in everyday life.',body:['Faith without skill often remains unused.','Life today demands more than belief — it requires emotional regulation, ethical decision-making, communication skills, conflict management and resilience.','Islam provides guidance, but skills are needed to apply that guidance effectively.','At Meem Tarbiya, life skills are integrated with Islamic principles so learners can live responsibly, communicate wisely, respond calmly and act righteously.','Life skills transform faith into action — enabling Muslims to represent Islam with wisdom, dignity and strength.']},
 {id:'8',title:'From Knowledge to Action: The Power of Case-Based Learning in Islam',date:'2 March 2026',tag:'Learning Methodology',image:blogCases,imageAlt:'Three Islamic archways opening onto different paths through a peaceful garden',excerpt:'Case-based learning turns authentic incidents into opportunities for reflection and thoughtful application.',body:['Knowledge that remains theoretical fails to change lives. Case-based learning bridges the gap between what we know and how we live.','Through real-life scenarios, learners develop analytical thinking, ethical judgment, situational wisdom and confidence in decision-making.','At Meem Tarbiya, case studies allow students to practice applying Islamic principles to modern challenges — from family issues to social responsibilities.','This approach transforms learning into lived wisdom. Islam was never meant to stay in books — it was meant to shape lives.']}
];

const coaches=[
 {slug:'spiritual',name:'Maulana Adnan Borana',role:'Spiritual Coaching',icon:Heart,summary:'Personalized guidance for spiritual development, perspective and purposeful living.',topics:['Faith and spiritual consistency','Purpose and personal direction','Values-led decision-making','Reflective habits and accountability']},
 {slug:'business-and-life',name:'Janzaib Borana',role:'Business & Life Coaching',icon:Brain,summary:'Strategic guidance for entrepreneurs, professionals and people navigating meaningful change.',topics:['Business clarity and growth','Personal effectiveness','Leadership and communication','Goals, systems and accountability']},
 {slug:'academic-counseling',name:'Sir Rizwan',role:'Professional Academic Counseling',icon:GraduationCap,summary:'Empathetic academic guidance and practical strategies for student growth and well-being.',topics:['Academic pathway planning','Study challenges and confidence','Learning habits and performance','Parent and student guidance']}
];
const blogHeroTitles={4:'Tarbiyah Matters',5:'Quranic Arabic',6:'Living Seerah',7:'Life Skills',8:'Applied Learning'};
const coachHeroTitles={spiritual:'Spiritual Coaching','business-and-life':'Life Coaching','academic-counseling':'Academic Counseling'};

function go(path){ history.pushState({},'',path); window.dispatchEvent(new Event('routechange')); window.scrollTo({top:0,behavior:'smooth'}); }
function Link({to, children, className=''}){ return <a href={to} className={className} onClick={e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();go(to)}}}>{children}</a> }
const currencyRates={PKR:{rate:1,symbol:'Rs'},USD:{rate:278,symbol:'$'},GBP:{rate:355,symbol:'£'},AED:{rate:75.7,symbol:'AED'}};
function useCurrency(){const [currency,setCurrency]=useState(()=>localStorage.getItem('meem-currency')||'PKR');useEffect(()=>{const f=e=>setCurrency(e.detail);addEventListener('currencychange',f);return()=>removeEventListener('currencychange',f)},[]);return currency}
function setSiteCurrency(code){localStorage.setItem('meem-currency',code);window.dispatchEvent(new CustomEvent('currencychange',{detail:code}))}
function Money({value}){const c=useCurrency(),n=Number(String(value).replaceAll(',','')),d=currencyRates[c];const converted=c==='PKR'?n:n/d.rate;return <>{d.symbol} {converted.toLocaleString(undefined,{maximumFractionDigits:c==='PKR'?0:2})}</>}

function Header(){
 const [open,setOpen]=useState(false); const [path,setPath]=useState(location.pathname); const currency=useCurrency();
 useEffect(()=>{const f=()=>{setPath(location.pathname);setOpen(false)}; addEventListener('popstate',f);addEventListener('routechange',f);return()=>{removeEventListener('popstate',f);removeEventListener('routechange',f)}},[]);
 const nav=[['/','Home'],['/courses','Courses'],['/blog','Insights'],['/about-us','About'],['/faculty','Faculty'],['/become-instructor','Teach']];
 return <><div className="topbar"><div className="container top-inner"><span><Phone size={14}/> +92 319 730 1071</span><span className="top-right"><Mail size={14}/> tarbiyahonline@meemacademy.org <i></i> Lahore, Pakistan <i></i><label className="currency-select">Currency <select value={currency} onChange={e=>setSiteCurrency(e.target.value)}><option>PKR</option><option>USD</option><option>GBP</option><option>AED</option></select></label><i></i><Link to="/login">Class login</Link></span></div></div>
 <header><div className="container nav"><Link to="/" className="brand"><img src={logo} width="192" height="192" alt="Meem Tarbiya circular logo"/><span className="brand-name">MEEM TARBIYA</span></Link><nav id="primary-navigation" className={open?'open':''}>{nav.map(([p,n],i)=><React.Fragment key={p}>{(i===0||i===3)&&<span className="mobile-nav-label">{i===0?'Learn':'About'}</span>}<Link to={p} className={(path===p || p!=='/'&&path.startsWith(p))?'active':''}>{n}</Link></React.Fragment>)}<Link to="/login" className="mobile-class-login">Class login</Link><label className="mobile-currency">Currency<select value={currency} onChange={e=>setSiteCurrency(e.target.value)}><option>PKR</option><option>USD</option><option>GBP</option><option>AED</option></select></label><Link to="/contact-us" className="nav-cta">Contact us <ArrowRight size={16}/></Link></nav><button className="menu" type="button" aria-label={open?'Close navigation menu':'Open navigation menu'} aria-expanded={open} aria-controls="primary-navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div></header></>
}

function MobileBar(){return <nav className="mobile-action-bar" aria-label="Quick actions"><Link to="/courses"><BookOpen/><span>Courses</span></Link><Link to="/contact-us"><Mail/><span>Contact</span></Link><Link to="/login" className="primary"><ArrowRight/><span>My Class</span></Link></nav>}

function Footer(){return <footer><div className="container footer-grid"><div className="foot-brand"><Link to="/" className="brand light"><img src={logo} width="192" height="192" alt="Meem Tarbiya circular logo"/><span className="brand-name">MEEM TARBIYA</span></Link><p>Meem Academy’s online learning initiative—deepening faith, developing skills and nurturing purposeful lives.</p><div className="socials"><a href="https://www.facebook.com/share/1M8GLrJVLb/" target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook/></a><a href="https://www.instagram.com/meemschoolsystem" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram/></a><a href="https://youtube.com/@meemschoolsystem" target="_blank" rel="noreferrer" aria-label="YouTube"><Youtube/></a></div></div><div><h4>Explore</h4><Link to="/courses">All courses</Link><Link to="/about-us">About Meem</Link><Link to="/faculty">Our faculty</Link><Link to="/coaching">Coaching</Link><Link to="/blog">Insights & articles</Link></div><div><h4>Support</h4><Link to="/sponsor-a-student">Sponsor a student</Link><Link to="/faq">FAQs</Link><Link to="/become-instructor">Teach with us</Link><Link to="/contact-us">Contact us</Link></div><div><h4>Get in touch</h4><a href="https://maps.app.goo.gl/EM1sRZowANPgKGLA8" target="_blank" rel="noreferrer"><p className="contact"><MapPin/> Commercial Market, Campus View, Plot 7/255, Johar Town, Lahore 54600</p></a><a href="tel:+923197301071"><p className="contact"><Phone/> +92 319 730 1071</p></a><a href="mailto:tarbiyahonline@meemacademy.org"><p className="contact"><Mail/> tarbiyahonline@meemacademy.org</p></a></div></div><div className="container copyright"><span>© 2026 Meem Tarbiya. All rights reserved.</span><span><Link to="/privacy-policy">Privacy</Link> · <Link to="/terms">Terms</Link> · <Link to="/accessibility">Accessibility</Link> · <Link to="/site-map">Sitemap</Link></span></div></footer>}

function SectionHead({eyebrow,title,text,center=false}){return <div className={'section-head '+(center?'center':'')}><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{text&&<p>{text}</p>}</div>}
const courseImageAlt={
 '223':'Seerah and Case Studies cover with a teal book and compass beside a winding desert path',
 '221':'Nazra Quran Majeed cover with a closed teal Quran resting on a wooden rehal',
 '208':'Arabic for Professionals cover with teal notebooks, a tablet and a gold-accented pen',
 '292':'Software Quality Assurance cover with a magnifying glass inspecting a checked workflow',
 '291':'Data Science Foundations cover with analytical charts and a tablet',
 '224':'Tarbiyah for Kids cover with books, learning blocks, a plant and a habit card',
 '226':'Seerat un Nabi cover with a teal book and compass among sunlit desert dunes',
 '219':'Islamiat cover with notebooks, learning cards and a plant beneath an arch outline',
 '218':'Urdu course cover with an open notebook, books and flowing blue forms',
 '217':'Biology cover with a microscope, leaves and a cell illustration in an open notebook',
 '216':'Chemistry cover with laboratory glassware containing blue liquids and a molecular pattern',
 '215':'Physics cover with a prism, pendulum, wave lines and measuring tools',
 '214':'Mathematics cover with geometric solids, graph paper, a ruler and compass',
 '213':'English Language cover with an open notebook, books, pencil and conversation outlines',
 '212':'Youth Seerah and Case Studies cover with branching paths, a compass and book in a desert landscape',
 '207':'Arabic Foundation Course cover with progressive teal blocks, learning cards and a notebook',
 '204':'Arabic for Young Minds cover with geometric learning tiles, an open notebook and a plant',
 '200':'Quranic Tafseer cover with a closed teal Quran on a wooden rehal and crystalline forms'
};
function CourseVisual({course}){const tone=course.category.toLowerCase().replaceAll(' ','-');return <div className={'course-visual '+tone}><img src={course.image} width="800" height="450" alt={courseImageAlt[course.id]} loading="lazy" decoding="async"/></div>}
function CourseCard({ course, compact = false }) {
  const detailPath = `/course-details/${course.id}`;
  const statusClass = course.open ? 'status-text open' : 'status-text closed';
  const statusLabel = course.open ? 'Open' : 'Closed';
  return <article className={'course-card ' + (compact ? 'compact-course-card' : '')}>
    <Link to={detailPath} className="course-img"><CourseVisual course={course}/></Link>
    <div className="course-body">
      {compact ? <div className={statusClass}>{statusLabel}</div> : <div className="card-kicker">
        <span className="category">{course.category}</span>
        <span className={statusClass}>{statusLabel}</span>
      </div>}
      <Link to={detailPath}><h3>{course.title}</h3></Link>
      {course.age && <div className="age-label">{course.age}</div>}
      {!compact && <p>{course.description}</p>}
      <div className="course-meta">
        {!compact && <><span>{course.level}</span><span><Clock/> {course.lesson}</span></>}
        <span><BookOpen/> {course.duration}</span><span><Globe2/> {course.language}</span>
      </div>
      <div className="course-foot">
        <div><small>Monthly fee</small><strong><Money value={course.price}/></strong></div>
        <Link to={detailPath} className="card-action">{course.open ? 'View course' : 'View details'} <ArrowRight/></Link>
      </div>
    </div>
  </article>;
}

function CourseCarousel(){const {courses}=useCatalog();const groups=[
 {title:'Featured',tone:'carousel-featured',items:courses.filter(c=>c.category!=='STEM'&&c.category!=='Arabic Language')},
 {title:'STEM',tone:'carousel-stem',items:courses.filter(c=>c.category==='STEM')},
 {title:'Arabic Language',tone:'carousel-arabic',items:courses.filter(c=>c.category==='Arabic Language')}
];return <div className="course-carousels">{groups.map(group=><section className={'carousel-group '+group.tone} key={group.title}><div className="carousel-heading"><h3>{group.title}</h3><Link to="/courses">View all <ArrowRight/></Link></div><div className="carousel-track" tabIndex="0" aria-label={`${group.title} course carousel`}>{group.items.map(c=><div className="carousel-slide" key={c.id}><CourseCard course={c} compact/></div>)}</div></section>)}</div>}

function Home(){const {courses,faculty}=useCatalog();return <main>
 <section className="home-banner"><picture><source media="(max-width: 600px)" srcSet={homeHeroMobile}/><img src={homeHeroDesktop} fetchPriority="high" decoding="async" alt="Books, an open notebook and a tablet on a sunlit study desk beside the message Learn with faith, grow with confidence"/></picture></section>
  <section className="stats"><div className="container stats-grid"><div><strong>{courses.length}</strong><small>Courses in the catalog</small></div><div><strong>{faculty.length}</strong><small>Faculty profiles</small></div><div><strong>{courses.filter(c=>c.open).length}</strong><small>Open for selection</small></div><div><strong>1</strong><small>Course per learner</small></div></div></section>
  <section className="section"><div className="container"><SectionHead center eyebrow={`${courses.length} courses · 3 paths`} title="Choose your course" text="Select one course. Then log in to My Class to join at the scheduled time."/><CourseCarousel/></div></section>
 <section className="section sage"><div className="container mission-grid mission-copy-only"><div><SectionHead eyebrow="Our approach" title="Rooted in guidance. Ready for the world."/><p className="lead">We nurture a global community of learners who understand Divine guidance deeply, embody Prophetic character and use their knowledge and skills to benefit the world.</p><p className="mission-support">Our vision is a generation that lives with confidence, compassion and clarity—a source of healing, wisdom and direction for humanity.</p><div className="pillars"><div><span><Brain/></span><div><h4>The Philosophy</h4><p>Every learner carries the potential to think clearly, act righteously and live purposefully.</p></div></div><div><span><GraduationCap/></span><div><h4>The Craft</h4><p>Authentic teaching, interactive learning and guided reflection turn knowledge into growth.</p></div></div><div><span><Users/></span><div><h4>The Influence</h4><p>The outcome is visible in the good learners carry into their homes, communities and world.</p></div></div></div><div className="mission-actions"><Link to="/about-us" className="btn outline">Learn more <ArrowRight/></Link></div></div></div></section>


 <section className="section"><div className="container"><SectionHead center eyebrow="Expert guidance" title="Support shaped around the person" text="One-to-one coaching for spiritual direction, life and business clarity, and academic confidence."/><div className="coaching-grid home-coaching">{coaches.map(c=>{const I=c.icon;return <Link to={'/coaching/'+c.slug} className="coach-card" key={c.slug}><div className="coach-heading"><span><I/></span><div><h2>{c.role}</h2><small>By {c.name}</small></div></div><p>{c.summary}</p><b>Discover coaching <ArrowRight/></b></Link>})}</div><div className="center-button"><Link to="/coaching" className="btn outline">View coaching services <ArrowRight/></Link></div></div></section>

 <section className="teach-home"><div className="container"><div className="teach-home-intro"><div><span className="eyebrow light-eye">Join our teaching community</span><h2>Teach with Meem</h2><p>Meem Academy is looking for educators in Arabic, Islamic Studies, school subjects, STEM, and life skills. Teach remotely, share your expertise and help learners grow with purpose.</p></div><Link to="/become-instructor" className="btn white">Apply to teach <ArrowRight/></Link></div><div className="teach-home-benefits"><div><span><Globe2/></span><h3>Global reach</h3><p>Teach learners beyond geography through live online classrooms.</p></div><div><span><GraduationCap/></span><h3>Professional growth</h3><p>Strengthen your teaching practice within a supportive academic community.</p></div><div><span><Heart/></span><h3>Meaningful work</h3><p>Use your knowledge to develop confidence, character and useful capability.</p></div></div></div></section>
 <section className="section cta-section"><div className="container cta"><div><span className="eyebrow light-eye">Start your journey</span><h2>Learn deeply. Live purposefully.</h2><p>Join a community committed to knowledge, character and meaningful contribution.</p></div><Link to="/courses" className="btn white">Find your course <ArrowRight/></Link></div></section>
 </main>}

function Courses(){const {courses}=useCatalog();const [filter,setFilter]=useState('All'),[level,setLevel]=useState('All'),[language,setLanguage]=useState('All'),[status,setStatus]=useState('All'),[query,setQuery]=useState(''),[sort,setSort]=useState('featured'),[filterOpen,setFilterOpen]=useState(false);
  const items=useMemo(()=>{const x=courses.filter(c=>(filter==='All'||c.category===filter||c.pathway===filter||(filter==='Featured'&&c.featured)||(filter==='Islamic Studies'&&['Islamic Studies','Quran','Tarbiyah'].includes(c.category)))&&(level==='All'||c.level===level)&&(language==='All'||c.language.includes(language))&&(status==='All'||(status==='Open'?c.open:!c.open))&&(c.title+' '+c.description).toLowerCase().includes(query.toLowerCase()));if(sort==='name')x.sort((a,b)=>a.title.localeCompare(b.title));if(sort==='price')x.sort((a,b)=>Number(a.price.replaceAll(',',''))-Number(b.price.replaceAll(',','')));return x},[courses,filter,level,language,status,query,sort]);
 return <main><PageHero eyebrow="Our programs" title="Choose your course" text="Select one course to attend. There’s no cart, saved list, or online checkout."/>
 <section className="section course-list"><div className="container"><button className="mobile-filter-trigger" onClick={()=>setFilterOpen(true)}><Search/> Filter courses</button><div className={'catalog-tools '+(filterOpen?'sheet-open':'')}><button className="sheet-close" onClick={()=>setFilterOpen(false)}>×</button><label className="search"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search all courses"/></label><div className="select-tools"><select aria-label="Filter courses by level" value={level} onChange={e=>setLevel(e.target.value)}><option>All</option><option>Beginner</option><option>Advanced</option></select><select aria-label="Filter courses by language" value={language} onChange={e=>setLanguage(e.target.value)}><option>All</option><option>English</option><option>Urdu</option><option>Arabic</option></select><select aria-label="Filter courses by enrollment status" value={status} onChange={e=>setStatus(e.target.value)}><option>All</option><option>Open</option><option>Closed</option></select><select aria-label="Sort courses" value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">Featured first</option><option value="name">Name A–Z</option><option value="price">Lowest price</option></select></div></div><div className="filterbar"><div className="filters">{['All','Featured','Islamic Studies','Arabic Language','Professional Skills','School Subjects'].map(f=><button className={filter===f?'selected':''} onClick={()=>setFilter(f)} key={f}>{f}</button>)}</div><b className="result-count">{items.length} {items.length===1?'course':'courses'}</b></div><div className="course-grid">{items.map(c=><CourseCard course={c} key={c.id}/>)}</div>{!items.length&&<div className="empty"><h3>No matching courses</h3><p>Try clearing a filter or searching with another term.</p><button className="btn outline" onClick={()=>{setFilter('All');setLevel('All');setLanguage('All');setStatus('All');setQuery('')}}>Clear filters</button></div>}</div></section></main>}

function PageHero({eyebrow,title,text}){const concise=String(text||'').trim().split(/\s+/).slice(0,12).join(' ');return <section className="page-hero"><div className="pattern"></div><div className="container"><span className="eyebrow light-eye">{eyebrow}</span><h1>{title}</h1><p>{concise}</p></div></section>}

function CourseDetail({ id }) {
  const { courses } = useCatalog();
  const course = courses.find(candidate => candidate.id === id);
  if (!course) return <NotFound/>;
  const related = courses.filter(candidate => candidate.id !== id && (
    candidate.category === course.category || candidate.featured === course.featured
  )).slice(0, 3);

  return <main className="record-page">
    <PageHero eyebrow={course.category} title={course.title} text={course.description}/>
    <section className="course-facts"><div className="container">
      <div><small>Level</small><b>{course.level}</b></div>
      <div><small>Course duration</small><b>{course.duration}</b></div>
      <div><small>Lecture duration</small><b>{course.lesson}</b></div>
      <div><small>Language</small><b>{course.language}</b></div>
    </div></section>
    <section className="section"><div className="container content-grid">
      <article className="prose">
        <SectionHead eyebrow="Course overview" title="Learn with clarity and purpose"/>
        <p>{course.overview}</p>
        {course.sessions && <div className="source-highlight"><b>Program structure</b><span>{course.sessions}</span></div>}
        <div className="curriculum"><h3>Course curriculum</h3>
          {course.modules.map((title, index) => <details className="module-accordion" key={title} open={index === 0}>
            <summary><span>{String(index + 1).padStart(2, '0')}</span><b>{title}</b><small>{index === 0 ? 'Foundation' : 'Core module'}</small><ChevronRight/></summary>
            <p>Explore key concepts through guided teaching, discussion, practice and reflection.</p>
          </details>)}
        </div>
        {course.books && <div className="book-list"><h3>Recommended reading</h3>
          {course.books.map((book, index) => <div key={book}><span>{index + 1}</span>{book}</div>)}
        </div>}
        <h3>Course requirements</h3>
        <div className="requirements">
          <div><Wifi/><b>Reliable internet</b><p>WiFi or cellular data with sufficient speed for live sessions.</p></div>
          <div><Languages/><b>Language readiness</b><p>Basic English or Urdu understanding for effective communication.</p></div>
          <div><Monitor/><b>Connected device</b><p>Mobile, laptop or tablet ready for the virtual classroom.</p></div>
        </div>
        <div className="detail-sponsor">
          <div><span className="eyebrow">Make a difference</span><h3>Sponsor a student</h3>
            <p>Give the gift of education and help make quality learning accessible to a deserving student.</p>
            <Link to="/sponsor-a-student" className="btn primary">Sponsor now <Heart/></Link>
          </div>
          <img src={sponsor} width="684" height="684" loading="lazy" decoding="async" alt="A person passing a stack of green books, a notebook and a pencil to a learner"/>
        </div>
      </article>
      <CourseSelection course={course}><Money value={course.price}/></CourseSelection>
    </div></section>
    <section className="section sage related-section"><div className="container">
      <SectionHead eyebrow="Continue learning" title="Related Courses" text="Explore programs connected to this learning pathway."/>
      <div className="course-grid">{related.map(candidate => <CourseCard key={candidate.id} course={candidate}/>)}</div>
    </div></section>
  </main>;
}

function About(){return <main><PageHero eyebrow="Who we are" title="About Meem" text="Purposeful online education rooted in guidance, character and useful skills."/>
<section className="section"><div className="container about-mission-copy"><SectionHead eyebrow="Meem Academy · Meem Tarbiya" title="Learning that shapes the whole person"/><p className="lead">Meem Tarbiya is the online learning initiative of Meem Academy, bringing purposeful education to learners through live, guided programs.</p><p>Our courses connect Quran and Seerah, Arabic, Islamic Studies, school subjects, STEM, and life skills with the questions and responsibilities of modern life.</p><p>Our mission is to nurture a global community of learners who understand Divine guidance deeply, embody Prophetic character, and use their knowledge and skills to benefit the world.</p><div className="mission-callout">Knowledge should become character, clarity and beneficial action.</div></div></section>
<section className="section sage"><div className="container"><SectionHead center eyebrow="Why Meem Tarbiya" title="From understanding to action" text="Information matters when it gives learners direction and changes how they live."/><div className="values-grid">{[['01','Resetting knowledge','We present timeless knowledge, skills and values in ways that remain relevant to modern life.'],['02','Reviving eloquence','Clarity and sincerity help Islamic guidance speak naturally to the mind and heart.'],['03','Meaning in struggle','Authentic perspectives give learners direction, patience and stability during difficulty.'],['04','Reconnecting purpose','Learning returns to its purpose: guiding people toward wisdom, compassion and responsible action.']].map(v=><div className="value" key={v[0]}><span>{v[0]}</span><h3>{v[1]}</h3><p>{v[2]}</p></div>)}</div></div></section>
<section className="section"><div className="container"><SectionHead center eyebrow="Our approach" title="Philosophy, craft and influence" text="A complete learning process—from human potential to practical benefit."/><div className="about-principles"><div><span><Brain/></span><h3>The Philosophy</h3><p>Every person carries the potential to think clearly, act righteously and live purposefully. Education should develop the mind, character and inner life together.</p></div><div><span><GraduationCap/></span><h3>The Craft</h3><p>Authentic teaching, interactive learning, guided reflection and practice turn lessons into a structured process of growth.</p></div><div><span><Users/></span><h3>The Influence</h3><p>The true outcome of learning is the benefit students carry into their choices, homes, communities and wider world.</p></div></div></div></section>
<section className="section"><div className="container split reverse"><div><img className="rounded-img" src={aboutImage} alt="Green and cream books arranged on a wooden table in a peaceful sunlit study room with Islamic arches"/></div><div><SectionHead eyebrow="Our vision" title="Confidence, compassion and clarity"/><p className="lead">We aim to restore the natural attraction toward knowledge, goodness and purposeful living.</p><p>We help learners reconnect with their fitrah—the natural disposition that seeks truth—through education that is intellectually satisfying, emotionally grounding and spiritually uplifting.</p><p>We envision a generation that becomes a source of healing, wisdom and direction for humanity.</p></div></div></section></main>}
function Faculty({ faculty }){return <main><PageHero eyebrow="Meet our team" title="Our Faculty" text="Caring educators guiding every learner with clarity, expertise and purpose."/><section className="section"><div className="container"><SectionHead eyebrow="Our faculty" title="Learn from people who care" text="Knowledgeable mentors who combine subject expertise with empathy and character."/><div className="faculty-grid">{faculty.map(f=><Link to={'/faculty/'+f.id} className="faculty-card" key={f.id}><div className="faculty-photo"><img src={f.image} width="800" height="800" loading="lazy" decoding="async" alt={`Faceless illustrated portrait representing ${f.name}, ${f.subject}`}/></div><div><small>{f.experience} years experience</small><h3>{f.name}</h3><p>{f.subject}</p></div></Link>)}</div></div></section><section className="section sage"><div className="container cta-light"><div><span className="eyebrow">Join the mission</span><h2>Have knowledge worth sharing?</h2><p>Inspire students worldwide and become part of a purposeful learning community.</p></div><Link to="/become-instructor" className="btn primary">Teach with us <ArrowRight/></Link></div></section></main>}

function Teach(){const [sent,setSent]=useState(false); return <main><PageHero eyebrow="Make a difference" title="Teach Online" text="Share your expertise and inspire purposeful learners around the world."/><section className="section"><div className="container"><div className="benefit-grid">{[[Clock,'Flexible scheduling','Teach around your commitments with thoughtfully planned online classes.'],[Monitor,'Remote teaching','Connect with learners from anywhere through our virtual classroom.'],[Heart,'Meaningful impact','Shape knowledge, character and confidence in the next generation.']].map(([Icon,t,p])=><div className="benefit" key={t}><span><Icon/></span><h3>{t}</h3><p>{p}</p></div>)}</div></div></section><section className="section sage"><div className="container application-grid"><div><SectionHead eyebrow="Instructor application" title="Bring your expertise to Meem"/><p className="lead">We're looking for educators who teach with clarity, sincerity and care.</p><ul className="check-list"><li><Check/>Flexible online opportunities</li><li><Check/>Supportive academic community</li><li><Check/>Purposeful, values-led work</li><li><Check/>Students from diverse backgrounds</li></ul></div>
 {sent?<FormPreviewComplete/>:<form className="apply-form" onSubmit={e=>{e.preventDefault();setSent(true)}}><p>Practice form · use sample details.</p><div className="form-row"><label>First name<input required placeholder="Your first name"/></label><label>Last name<input required placeholder="Your last name"/></label></div><label>Email address<input required type="email" placeholder="you@example.com"/></label><label>Phone number<input required placeholder="+92 300 000 0000"/></label><div className="form-row"><label>Teaching area<select required defaultValue=""><option value="" disabled>Select an area</option><option>Islamic Studies</option><option>Arabic Language</option><option>STEM Education</option><option>Life Skills</option></select></label><label>Experience<select required defaultValue=""><option value="" disabled>Select experience</option><option>1-2 years</option><option>3-5 years</option><option>6+ years</option></select></label></div><label>Why would you like to teach with Meem?<textarea rows="4" placeholder="Tell us briefly about your experience and motivation"></textarea></label><button className="btn primary wide">Submit application <ArrowRight/></button></form>}</div></section></main>}

function Blog(){const [email,setEmail]=useState(''),[done,setDone]=useState(false),[q,setQ]=useState('');const posts=blogs.filter(b=>(b.title+' '+b.tag+' '+b.excerpt).toLowerCase().includes(q.toLowerCase()));return <main><PageHero eyebrow="Meem insights" title="Latest Insights" text="Thoughtful reading on Tarbiyah, Arabic, Seerah and meaningful education."/><section className="section"><div className="container"><div className="insight-heading"><SectionHead eyebrow="Latest articles" title="Read, reflect and grow"/><label className="search"><Search/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search insights"/></label></div><div className="blog-grid">{posts.map(b=><article className="blog-card" key={b.id}><Link to={'/blog-details/'+b.id} className="blog-image"><img className="blog-cover-img" src={b.image} width="1200" height="750" alt={b.imageAlt} loading="lazy" decoding="async"/><img className="blog-logo" src={logo} width="192" height="192" alt="" aria-hidden="true" loading="lazy" decoding="async"/></Link><div><small>{b.date}</small><Link to={'/blog-details/'+b.id}><h3>{b.title}</h3></Link><p>{b.excerpt}</p><Link to={'/blog-details/'+b.id} className="text-link">Read article <ArrowRight/></Link></div></article>)}</div>{!posts.length&&<div className="empty">No insights match that search.</div>}</div></section>
 <section className="newsletter"><div className="container"><div><span className="eyebrow light-eye">Stay updated</span><h2>Thoughtful ideas, delivered.</h2><p>Preview signup · no email addresses are saved yet.</p></div>{done?<b className="subscribed" role="status"><Check/> Preview complete. No subscription was created.</b>:<form onSubmit={e=>{e.preventDefault();setDone(true)}}><input type="email" aria-label="Email for newsletter preview" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Your email address"/><button>Subscribe <ArrowRight/></button></form>}</div></section></main>}

function BlogDetail({id}){const b=blogs.find(x=>x.id===id);if(!b)return <NotFound/>;const i=blogs.indexOf(b),next=blogs[(i+1)%blogs.length];return <main><PageHero eyebrow={b.tag} title={blogHeroTitles[b.id]} text={`${b.date} · A thoughtful five-minute read.`}/><section className="article-body"><div className="container narrow"><div className="article-cover-wrap"><img className="article-cover" src={b.image} width="1200" height="750" alt={b.imageAlt} decoding="async"/><img className="blog-logo" src={logo} width="192" height="192" alt="" aria-hidden="true" loading="lazy" decoding="async"/></div><article>{b.body.map((p,i)=><p className={i===0?'intro':''} key={i}>{p}</p>)}<div className="article-quote">Knowledge reaches its purpose when it becomes character, clarity and beneficial action.</div></article><div className="next-article"><small>Read next</small><Link to={'/blog-details/'+next.id}><h3>{next.title}</h3><ArrowRight/></Link></div><Link to="/blog" className="btn outline">Back to all insights</Link></div></section></main>}

function Contact(){const [sent,setSent]=useState(false);return <main><PageHero eyebrow="Get in touch" title="Contact Us" text="Ask about courses, admissions, accounts, schedules or technical support."/><section className="section"><div className="container contact-grid"><div><SectionHead eyebrow="Contact information" title="Talk to the right team"/><div className="contact-cards"><a href="tel:+923187101071"><Phone/><span><small>General queries</small><b>0318 710 1071</b></span></a><a href="tel:+923206701616"><GraduationCap/><span><small>Admissions</small><b>0320 670 1616</b></span></a><a href="tel:+923197301071"><BookOpen/><span><small>Accounts office</small><b>0319 730 1071</b></span></a><a href="mailto:tarbiyahonline@meemacademy.org"><Mail/><span><small>Email support</small><b>tarbiyahonline@meemacademy.org</b></span></a></div><div className="office"><MapPin/><div><h4>Head Office</h4><p>Commercial Market, Campus View, Plot No. 7/255, Johar Town, Lahore 54600, Pakistan</p><a href="https://maps.app.goo.gl/EM1sRZowANPgKGLA8" target="_blank" rel="noreferrer">Open in maps <ArrowRight/></a></div></div></div>
 {sent?<FormPreviewComplete/>:<form className="apply-form contact-form" onSubmit={e=>{e.preventDefault();setSent(true)}}><h3>Send us a message</h3><p>Practice form · use sample details. For a real inquiry, use the email or phone above.</p><label>Name<input required placeholder="Your full name"/></label><div className="form-row"><label>Email<input required type="email" placeholder="you@example.com"/></label><label>Phone<input required placeholder="+92 300 0000000"/></label></div><label>Subject<select required defaultValue=""><option value="" disabled>Select a subject</option><option>Course information</option><option>Admissions</option><option>Accounts and fees</option><option>Technical support</option><option>Other</option></select></label><label>Message<textarea required rows="5" placeholder="How can we help?"/></label><button className="btn primary wide">Send message <ArrowRight/></button></form>}</div></section></main>}

const legalContent={
 terms:{eyebrow:'Legal',title:'Terms of Use',intro:'By accessing or using the Meem Tarbiya learning management system, you agree to these terms and conditions.',sections:[['Eligibility','Users must be at least 18 years old. Children may enroll in courses designed for learners under 18 with the consent and responsibility of a parent or legal guardian.'],['Intellectual property','Site content—including text, graphics, images and software—is the property of Meem Tarbiya or its licensors and is protected by applicable copyright and trademark laws.'],['Disclaimer of warranties','The learning platform is provided on an “as is” and “as available” basis without representations or warranties regarding uninterrupted availability.'],['Limitation of liability','Meem Tarbiya is not liable for indirect, incidental, punitive or consequential damages arising from use of the learning platform.'],['Governing law','These terms are governed by the laws of the Islamic Republic of Pakistan.'],['Refund policy','For pending enrollments, refunds may be requested at least 15 days before a batch begins. For enrolled learners, refunds begin from the month following notice of departure. Fifty percent of the registration fee is refundable after completing the full course.'],['Contact','Questions about these terms may be sent to tarbiyahonline@meemacademy.org.']]},
 privacy:{eyebrow:'Your privacy',title:'Privacy Policy',intro:'We are committed to protecting your personal information and explaining clearly how it is used.',sections:[['Information we collect','We may collect your name, email address, phone number, password and billing information; profile and enrollment details; course progress; and technical data such as browser, device and interaction information.'],['How we use information','Information supports account creation, course delivery, progress tracking, administrative messages, payment processing, fraud prevention and improvements to the learning experience.'],['Sharing information','We share information only with consent, to deliver services, meet legal obligations, protect rights or fulfill legitimate operational requirements. We do not sell or rent personal information.'],['Cookies','Cookies and similar technologies may be used to maintain sessions, analyze traffic and personalize content.'],['Data security','Appropriate technical and organizational safeguards are used, although no internet transmission can be guaranteed to be completely secure.'],['Your rights','You may request access to, correction of or deletion of your personal information.'],['Account and data deletion','To permanently delete your account, email tarbiyahonline@meemacademy.org from your registered address and include your username for verification. Profile information, connected-login identifiers, enrollments, learning progress, quiz history, bookmarks and favorites will be removed from active databases. Transaction, invoice and billing records may be retained where financial or legal obligations require it. Verified requests are normally completed within 14–30 business days, followed by a confirmation email.'],['Contact','Privacy questions can be sent to tarbiyahonline@meemacademy.org.']]}
};
function LegalPage({type}){const d=legalContent[type];return <main><PageHero eyebrow={d.eyebrow} title={{terms:'Usage Terms',privacy:'Privacy Policy'}[type]} text="Clear guidance about your rights, responsibilities, privacy and personal data."/><section className="section"><div className="container legal-layout"><aside><b>On this page</b>{d.sections.map((x,i)=><a href={'#legal-'+i} key={x[0]}>{x[0]}</a>)}</aside><article>{d.sections.map((x,i)=><section id={'legal-'+i} key={x[0]}><span>{String(i+1).padStart(2,'0')}</span><div><h2>{x[0]}</h2><p>{x[1]}</p></div></section>)}{type==='privacy'&&<a href="mailto:tarbiyahonline@meemacademy.org?subject=Meem%20Academy%20-%20Data%20Deletion%20Request" className="btn primary">Request account deletion <Mail/></a>}</article></div></section></main>}


function FAQ(){const qs=[['How are classes delivered?','Classes are held live online through the academy’s virtual-classroom platform. Students need a reliable internet connection and a mobile, tablet or laptop.'],['Which languages are used?','Language varies by program. Course pages show whether instruction is in English, Urdu or Arabic.'],['Can children enroll?','Yes. Programs designed for learners under 18 require the consent and supervision of a parent or legal guardian.'],['How do I select a course?','Log in and choose one open course. There is no cart or online checkout.'],['How do I join class?','Open My Class at the scheduled time. When your teacher starts, tap Join class. No meeting link is needed.'],['Can I sponsor a student?','Yes. Create an account or contact the team to express your interest in covering course fees for a deserving learner.'],['What is the refund policy?','Pending enrollments may request a refund at least 15 days before a batch starts. Additional conditions are explained on the Terms page.']];return <main><PageHero eyebrow="Help center" title="Common Questions" text="Clear answers about courses, enrollment, schedules, technology and support."/><section className="section"><div className="container faq-layout"><SectionHead eyebrow="Need to know" title="Everything before you begin"/><div className="faq-list">{qs.map((q,i)=><details key={q[0]} open={i===0}><summary><span>{q[0]}</span><b>+</b></summary><p>{q[1]}</p></details>)}</div><div className="faq-contact"><div><h3>Still have a question?</h3><p>Our team will help you choose the right learning path.</p></div><Link to="/contact-us" className="btn primary">Contact support <ArrowRight/></Link></div></div></section></main>}







function FacultyProfile({id}) {
  const { faculty, courses } = useCatalog();
  const f = faculty.find(person => person.id === id);
  if (!f) return <NotFound/>;
  const assigned = courses.filter(course => course.facultyId === f.id);
  return <main className="record-page"><PageHero eyebrow="Meet your instructor" title={f.name} text={f.subject}/>
    <section className="section faculty-profile-body"><div className="container profile-grid">
      <div className="profile-photo"><img src={f.image} width="800" height="800" loading="lazy" alt={`Illustrated portrait representing ${f.name}`}/></div>
      <div><span className="eyebrow">Instructor profile</span><h2>{f.subject}</h2><p>{f.about}</p>
        <div className="profile-facts"><span><b>{f.experience} years</b><small>Teaching experience</small></span><span><b>{f.languages}</b><small>Teaching languages</small></span></div>
        <Link to="/contact-us" className="btn primary">Ask about classes <ArrowRight/></Link></div>
    </div></section><section className="section"><div className="container"><SectionHead eyebrow="Teaching approach" title="Expertise with empathy"/>
      <div className="values-grid"><div className="value"><span>01</span><h3>Concept clarity</h3><p>Lessons are structured to help learners understand before they memorize.</p></div><div className="value"><span>02</span><h3>Guided participation</h3><p>Questions, reflection and practice make learning active.</p></div><div className="value"><span>03</span><h3>Personal growth</h3><p>Feedback supports confidence, character and steady improvement.</p></div></div>
    </div></section><section className="section sage"><div className="container">
      <SectionHead eyebrow="Teaching assignments" title={`Courses with ${f.name}`}/>
      {assigned.length ? <div className="course-grid">{assigned.map(c=><CourseCard key={c.id} course={c}/>)}</div> : <p>No courses are assigned to this instructor yet.</p>}
    </div></section></main>;
}

function Coaching(){return <main><PageHero eyebrow="Expert guidance" title="Personal Coaching" text="Focused guidance for spiritual, professional, personal and academic growth."/><section className="section"><div className="container coaching-grid">{coaches.map(c=>{const I=c.icon;return <Link to={'/coaching/'+c.slug} className="coach-card" key={c.slug}><div className="coach-heading"><span><I/></span><div><h2>{c.role}</h2><small>By {c.name}</small></div></div><p>{c.summary}</p><b>Explore coaching <ArrowRight/></b></Link>})}</div></section></main>}
function CoachingService({slug}){const c=coaches.find(x=>x.slug===slug);if(!c)return <NotFound/>;const I=c.icon;return <main><PageHero eyebrow={`Personal guidance · ${c.name}`} title={coachHeroTitles[c.slug]} text="Focused one-to-one support for clarity, confidence and purposeful growth."/><section className="section"><div className="container service-grid"><article><SectionHead eyebrow="What we can explore" title="Guidance shaped around your goals"/><div className="topic-list">{c.topics.map((x,i)=><div key={x}><span>0{i+1}</span><h3>{x}</h3></div>)}</div><h2>A thoughtful first conversation</h2><p className="lead">Your first session helps clarify your context, desired outcome and the kind of support that will be most useful.</p></article><aside className="enroll-card"><small>Coach</small><h3>{c.name}</h3><p>{c.role}</p><Link to={'/coaching/book?service='+c.slug} className="btn primary wide">Request a session <ArrowRight/></Link><Link to="/contact-us" className="btn outline wide">Ask a question</Link></aside></div></section></main>}
function CoachingBook(){const [sent,setSent]=useState(false);return <main><PageHero eyebrow="Coaching request" title="Book Coaching" text="Share your goals and request a suitable coaching conversation."/><section className="section sage"><div className="container narrow">{sent?<FormPreviewComplete/>:<form className="apply-form" onSubmit={e=>{e.preventDefault();setSent(true)}}><p>Practice form · use sample details.</p><div className="form-row"><label>Full name<input required/></label><label>Phone<input required/></label></div><label>Email<input type="email" required/></label><label>Coaching service<select required defaultValue=""><option value="" disabled>Select a service</option>{coaches.map(c=><option key={c.slug}>{c.role}</option>)}</select></label><label>What would you like support with?<textarea rows="5" required/></label><button className="btn primary wide">Send request <ArrowRight/></button></form>}</div></section></main>}

function Admissions(){return <main><PageHero eyebrow="Admissions" title="Choose your class" text="Pick one course once. Come back here to join each session."/><section className="section"><div className="container admissions-steps">{[['01','Choose','See the weekly timetable and select one open course. There is no cart or online checkout.'],['02','Log in','Your account takes you straight to My Class.'],['03','Join','When your teacher starts at class time, tap Join class.']].map(x=><div key={x[0]}><span>{x[0]}</span><h2>{x[1]}</h2><p>{x[2]}</p></div>)}</div><div className="container admissions-cta"><Link to="/learn" className="btn primary">My Class <ArrowRight/></Link></div></section></main>}
function Sponsor(){const {courses}=useCatalog();const [done,setDone]=useState(false);return <main><PageHero eyebrow="Make a difference" title="Student Sponsorship" text="Help a deserving learner access guidance, resources and live teaching."/><section className="section"><div className="container sponsor-form-grid"><div><SectionHead eyebrow="How it works" title="A simple act with lasting influence"/><div className="pillars"><div><span>1</span><div><h4>Choose a program</h4><p>Support a course or allow the team to direct your contribution.</p></div></div><div><span>2</span><div><h4>Share your details</h4><p>The team confirms the sponsorship arrangement and available options.</p></div></div><div><span>3</span><div><h4>Enable a learner</h4><p>Your contribution helps remove a financial barrier to meaningful education.</p></div></div></div></div>
  {done?<FormPreviewComplete/>:<form className="apply-form" onSubmit={e=>{e.preventDefault();setDone(true)}}><p>Practice form · use sample details.</p><label>Name<input required/></label><div className="form-row"><label>Email<input type="email" required/></label><label>Phone<input required/></label></div><label>Preferred course<select><option>Let Meem choose where needed most</option>{courses.map(c=><option key={c.id}>{c.title}{c.age?' · '+c.age:''}</option>)}</select></label><label>Message<textarea rows="4"/></label><button className="btn primary wide">Submit sponsorship interest <Heart/></button></form>}</div></section></main>}

function FormPreviewComplete(){return <div className="success" role="status"><span><Check/></span><h2>Preview complete</h2><p>This school demo validated the form. Your details were not saved or sent.</p></div>}


function Accessibility(){return <main><PageHero eyebrow="Our standard" title="Accessible Learning" text="We make learning information clear, usable and welcoming for everyone."/><section className="section"><div className="container narrow prose"><h2>Our commitment</h2><p>We are working toward clear navigation, readable contrast, responsive layouts, keyboard access, meaningful image descriptions and understandable forms.</p><h2>Continuous improvement</h2><p>Accessibility is an ongoing practice. Content, interactions and new learning experiences should be reviewed as the platform develops.</p><h2>Tell us about a barrier</h2><p>If you experience difficulty using this website, contact <a href="mailto:tarbiyahonline@meemacademy.org">tarbiyahonline@meemacademy.org</a> or call +92 319 730 1071.</p><Link to="/contact-us" className="btn primary">Contact us <ArrowRight/></Link></div></section></main>}

function SiteMap(){const {courses,faculty}=useCatalog();const groups=[
 ['Main pages',[['Home','/'],['Courses','/courses'],['About us','/about-us'],['Our faculty','/faculty'],['Coaching','/coaching'],['Teach with us','/become-instructor'],['Insights','/blog'],['Contact us','/contact-us']]],
 ['Courses',courses.map(c=>[c.title+(c.age?' — '+c.age:''),'/course-details/'+c.id])],
 ['Faculty',faculty.map(f=>[f.name,'/faculty/'+f.id])],
 ['Guidance',[...coaches.map(c=>[c.role,'/coaching/'+c.slug]),['Book coaching','/coaching/book'],['Admissions','/admissions'],['Sponsor a student','/sponsor-a-student'],['FAQs','/faq']]],
 ['Insights',blogs.map(b=>[b.title,'/blog-details/'+b.id])],
 ['Account & legal',[['Class login','/login'],['Create account','/sign-up'],['Reset password','/forget-password'],['Terms of use','/terms'],['Privacy policy','/privacy-policy'],['Accessibility','/accessibility']]]
];return <main><PageHero eyebrow="Site directory" title="Site Map" text="Explore current programs, people, services and support pages."/><section className="section"><div className="container sitemap-grid">{groups.map(([name,links])=><div key={name}><h3>{name}</h3>{links.map(([label,p])=><Link to={p} key={p}>{label}<ArrowRight/></Link>)}</div>)}</div></section></main>}

function NotFound(){return <main className="not-found"><span>404</span><h1>This page isn’t here</h1><p>Let’s help you find the right path.</p><div><Link to="/" className="btn primary">Return home</Link><Link to="/courses" className="btn outline">Explore courses</Link></div></main>}

function App(){
 const {courses,faculty,ready}=useCatalog();
 const [path,setPath]=useState(location.pathname);
 useEffect(()=>{const f=()=>setPath(location.pathname);addEventListener('popstate',f);addEventListener('routechange',f);return()=>{removeEventListener('popstate',f);removeEventListener('routechange',f)}},[]);
 useEffect(()=>{const course=path.startsWith('/course-details/')&&courses.find(c=>path.endsWith('/'+c.id));const person=path.startsWith('/faculty/')&&faculty.find(f=>path.endsWith('/'+f.id));const post=path.startsWith('/blog-details/')&&blogs.find(b=>path.endsWith('/'+b.id));const labels={'/':'Learn with Purpose','/courses':'All Courses','/about-us':'About Us','/faculty':'Our Faculty','/blog':'Insights','/contact-us':'Contact Us','/coaching':'Coaching','/admissions':'Admissions','/login':'Log in','/sign-up':'Create an account','/learn':'My Class','/teach':'My Teaching Class','/staff':'School staff'};document.title=`${course?course.title:person?person.name:post?post.title:labels[path]||'Meem Tarbiya'} — Meem Tarbiya`;const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=course?course.description:post?post.excerpt:person?person.about:'Purposeful online learning by Meem Academy for faith, character and useful skills.';let canonical=document.querySelector('link[rel="canonical"]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical)}canonical.href=location.origin+path},[path,courses,faculty]);
 useEffect(()=>{const script=document.createElement('script');script.type='application/ld+json';script.id='meem-schema';script.textContent=JSON.stringify({'@context':'https://schema.org','@type':'EducationalOrganization',name:'Meem Academy',alternateName:'Meem Tarbiya',url:location.origin,email:'tarbiyahonline@meemacademy.org',address:{'@type':'PostalAddress',addressLocality:'Lahore',addressCountry:'PK'}});document.head.appendChild(script);return()=>script.remove()},[]);let page;
 if (!ready && (['/','/courses','/faculty','/site-map'].includes(path) || /^\/(course-details|faculty)\//.test(path) || new URLSearchParams(location.search).has('course'))) return <CatalogPending/>;
 if (['/login', '/sign-up', '/forget-password', '/checkout-payment', '/learn', '/teach', '/staff'].includes(path)) {
   return <Portal key={path} path={path}/>;
 }
 if(path==='/')page=<Home/>;
 else if(path==='/courses')page=<Courses/>;
 else if(path==='/about-us')page=<About/>;
 else if(path==='/faculty')page=<Faculty faculty={faculty}/>;
 else if(path.startsWith('/faculty/'))page=<FacultyProfile id={path.split('/').pop()}/>;
 else if(path==='/coaching')page=<Coaching/>;
 else if(path==='/coaching/book')page=<CoachingBook/>;
 else if(path.startsWith('/coaching/'))page=<CoachingService slug={path.split('/').pop()}/>;
 else if(path==='/become-instructor')page=<Teach/>;
 else if(path==='/blog')page=<Blog/>;
 else if(path==='/contact-us')page=<Contact/>;
 else if(path==='/admissions')page=<Admissions/>;
 else if(path==='/sponsor-a-student')page=<Sponsor/>;
 else if(path==='/terms')page=<LegalPage type="terms"/>;
 else if(path==='/privacy-policy')page=<LegalPage type="privacy"/>;
 else if(path==='/accessibility')page=<Accessibility/>;
 else if(path==='/faq')page=<FAQ/>;
 else if(path==='/site-map')page=<SiteMap/>;
 else if(path.startsWith('/course-details/'))page=<CourseDetail id={path.split('/').pop()}/>;
 else if(path.startsWith('/blog-details/'))page=<BlogDetail id={path.split('/').pop()}/>;
 else page=<NotFound/>;
 const publicPage=<><Header/>{page}<MobileBar/><Footer/></>;
 if(['/privacy-policy','/terms','/accessibility','/contact-us','/faq'].includes(path)) return publicPage;
 return <PublicClassGate key={path}>{publicPage}</PublicClassGate>;}

createRoot(document.getElementById('root')).render(<CatalogProvider><App/></CatalogProvider>);
