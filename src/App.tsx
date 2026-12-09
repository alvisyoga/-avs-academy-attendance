import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase, configured, Profile } from './lib';
import { Activity, Users, CalendarDays, LayoutDashboard, LogOut, Plus, ShieldCheck, Volleyball, ClipboardList, BarChart3, Menu, X, RefreshCw, Pencil, Trash2, Download, Printer, UserCog, Wallet, DollarSign, ChevronRight, ArrowLeft, CheckCircle2 } from 'lucide-react';

type Klass={id:string;name:string;coach_id:string|null;coach_name?:string};
type Student={id:string;student_no:string|null;full_name:string;class_id:string|null;status:'aktif'|'keluar'|'nonaktif'};
type Session={id:string;class_id:string;training_date:string;created_at:string};
type RecordRow={id:string;session_id:string;student_id:string;status:'HADIR'|'IZIN'|'SAKIT'|'ALPA';student?:Student};
type Coach={id:string;full_name:string;role:string;is_active:boolean};
type StudentPayment={id:string;student_id:string;class_id:string;coach_id:string;payment_month:string;status:'lunas'|'belum_lunas';amount:number;confirmed_by:string|null;confirmed_at:string|null};
const statusList=['HADIR','IZIN','SAKIT','ALPA'] as const;
const today=()=>new Date().toLocaleDateString('en-CA');
const csv=(rows:string[][])=>'\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
function download(name:string,rows:string[][]){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8;'}));a.download=name;a.click();URL.revokeObjectURL(a.href)}
export default function App(){
 const [profile,setProfile]=useState<Profile|null>(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [page,setPage]=useState('Dashboard'),[classes,setClasses]=useState<Klass[]>([]),[students,setStudents]=useState<Student[]>([]),[sessions,setSessions]=useState<Session[]>([]),[records,setRecords]=useState<RecordRow[]>([]),[allRecords,setAllRecords]=useState<RecordRow[]>([]),[coaches,setCoaches]=useState<Coach[]>([]);
 const [dashboardDate,setDashboardDate]=useState(today());
  const [paymentMonth,setPaymentMonth]=useState(today().slice(0,7));
  const [payments,setPayments]=useState<StudentPayment[]>([]);
  const [financeCoachId,setFinanceCoachId]=useState('');
  const [financeClassId,setFinanceClassId]=useState('');
  const [paymentDrafts,setPaymentDrafts]=useState<Record<string,{status:'lunas'|'belum_lunas';amount:string}>>({});
 const [selectedClass,setSelectedClass]=useState(''),[date,setDate]=useState(today()),[search,setSearch]=useState(''),[mobileOpen,setMobileOpen]=useState(false);
 const [newClass,setNewClass]=useState(''),[newStudent,setNewStudent]=useState(''),[newNo,setNewNo]=useState(''),[newCoach,setNewCoach]=useState('');
 const [newCoachName,setNewCoachName]=useState('');
const [newCoachEmail,setNewCoachEmail]=useState('');
const [newCoachPassword,setNewCoachPassword]=useState('');
 const [newManagerName,setNewManagerName]=useState('');
 const [newManagerEmail,setNewManagerEmail]=useState('');
 const [newManagerPassword,setNewManagerPassword]=useState('');
 const [managers,setManagers]=useState<Coach[]>([]);
const [editStudent,setEditStudent]=useState<Student|null>(null),[editClass,setEditClass]=useState<Klass|null>(null),[reportFrom,setReportFrom]=useState(''),[reportTo,setReportTo]=useState('');
const [reportPeriod,setReportPeriod]=useState('all');
 const isManager=profile?.role==='manager';
 const isPrimaryManager=profile?.id==='f48cdd57-ba33-48d8-b7ae-abbe47cb4d09';
 const activeStudents=useMemo(()=>students.filter(s=>s.status==='aktif'),[students]);
 const selected=classes.find(c=>c.id===selectedClass);
 const classStudents=activeStudents.filter(s=>s.class_id===selectedClass);
 const filteredStudents=students.filter(s=>(!selectedClass||s.class_id===selectedClass)&&s.full_name.toLowerCase().includes(search.toLowerCase()));
 const loadData=useCallback(async(p:Profile)=>{if(!supabase)return;setBusy(true);try{
  let cq=supabase.from('classes').select('id,name,coach_id,profiles:coach_id(full_name)').order('name');if(p.role==='pelatih')cq=cq.eq('coach_id',p.id);const {data:c,error:ce}=await cq;if(ce)throw ce;
  const cls=(c||[]).map((x:any)=>({...x,coach_name:x.profiles?.full_name||'Belum ditugaskan'})) as Klass[];setClasses(cls);const ids=cls.map(x=>x.id);
  let sq=supabase.from('students').select('*').order('full_name');if(p.role==='pelatih')sq=ids.length?sq.in('class_id',ids):sq.eq('id','00000000-0000-0000-0000-000000000000');const {data:s,error:se}=await sq;if(se)throw se;setStudents((s||[]) as Student[]);
  let aq=supabase.from('attendance_sessions').select('*').order('training_date',{ascending:false}).limit(1000);if(p.role==='pelatih')aq=ids.length?aq.in('class_id',ids):aq.eq('id','00000000-0000-0000-0000-000000000000');const {data:a,error:ae}=await aq;if(ae)throw ae;setSessions((a||[]) as Session[]);
  const sessionIds=(a||[]).map(x=>x.id);if(sessionIds.length){const {data:r,error:re}=await supabase.from('attendance_records').select('id,session_id,student_id,status').in('session_id',sessionIds);if(re)throw re;setRecords((r||[]) as RecordRow[]);setAllRecords((r||[]) as RecordRow[])}else{setRecords([]);setAllRecords([])};
   const monthStart=paymentMonth+'-01';
   const {data:pay,error:payError}=await supabase.from('student_payments').select('*').eq('payment_month',monthStart);
   if(payError)throw payError;
   setPayments((pay||[]) as StudentPayment[]);
  if(p.role==='manager'){
    const {data:co,error:coe}=await supabase.from('profiles').select('id,full_name,role,is_active').eq('role','pelatih').order('full_name');
    if(coe)throw coe;
    setCoaches((co||[]).map((x:any)=>({...x,is_active:x.is_active!==false})) as Coach[]);
    const {data:ma,error:mae}=await supabase.from('profiles').select('id,full_name,role,is_active').eq('role','manager').order('full_name');
    if(mae)throw mae;
    setManagers((ma||[]).map((x:any)=>({...x,is_active:x.is_active!==false})) as Coach[]);
   }
 }catch(e:any){setNotice('Gagal memuat data: '+(e.message||'Kesalahan tidak diketahui'))}finally{setBusy(false)}},[paymentMonth]);
 const loadProfile=useCallback(async(id:string)=>{if(!supabase)return;setBusy(true);const {data,error}=await supabase.from('profiles').select('id,full_name,role,is_active').eq('id',id).single();if(error){setNotice('Gagal membaca profil: '+error.message);setBusy(false);return}if((data as any).is_active===false){await supabase.auth.signOut();setNotice('Akun Anda sedang dinonaktifkan. Hubungi manager akademi.');setBusy(false);return}const p=data as Profile;setProfile(p);await loadData(p);setBusy(false)},[loadData]);
 useEffect(()=>{if(!supabase)return;supabase.auth.getSession().then(({data})=>{if(data.session)void loadProfile(data.session.user.id)});const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>{if(s)void loadProfile(s.user.id);else{setProfile(null);setClasses([]);setStudents([]);setSessions([]);setRecords([]);setAllRecords([]);setCoaches([]);setManagers([])}});return()=>subscription.unsubscribe()},[loadProfile]);
 async function login(e:React.FormEvent){e.preventDefault();if(!supabase)return;setBusy(true);setNotice('');const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error){setNotice(error.message);setBusy(false);return}if(data.user)await loadProfile(data.user.id);setBusy(false)}
 async function logout(){await supabase?.auth.signOut();setProfile(null);setPage('Dashboard')}
 async function refresh(){if(profile)await loadData(profile)}
 async function createCoach(e:React.FormEvent){
  e.preventDefault();
  if(!supabase)return;

  if(newCoachPassword.length<8){
    setNotice('Kata sandi minimal 8 karakter.');
    return;
  }

  setBusy(true);
  setNotice('');

  const {data,error}=await supabase.functions.invoke('manage-coach',{
    body:{
      action:'create',
      full_name:newCoachName.trim(),
      email:newCoachEmail.trim(),
      password:newCoachPassword
    }
  });

  setBusy(false);

  if(error){
    let detail=error.message;

    try{
      const response=(error as any).context as Response;
      if(response){
        const result=await response.clone().json();
        detail=result?.error||detail;
      }
    }catch{}

    setNotice('Gagal membuat akun pelatih: '+detail);
    return;
  }

  if(data?.error){
    setNotice('Gagal membuat akun pelatih: '+data.error);
    return;
  }

  setNewCoachName('');
  setNewCoachEmail('');
  setNewCoachPassword('');

  setNotice(data?.message||'Akun pelatih berhasil dibuat.');
  await refresh();
}
 async function createManager(e:React.FormEvent){
  e.preventDefault();
  if(!supabase||!isPrimaryManager)return;
  if(newManagerPassword.length<8){
   setNotice('Kata sandi minimal 8 karakter.');
   return;
  }
  setBusy(true);
  setNotice('');
  const {data,error}=await supabase.functions.invoke('manage-coach',{
   body:{action:'create_manager',full_name:newManagerName.trim(),email:newManagerEmail.trim(),password:newManagerPassword}
  });
  setBusy(false);
  if(error){
   let detail=error.message;
   try{
    const response=(error as any).context as Response;
    if(response){
     const result=await response.clone().json();
     detail=result?.error||detail;
    }
   }catch{}
   setNotice('Gagal membuat akun Manager: '+detail);
   return;
  }
  if(data?.error){
   setNotice('Gagal membuat akun Manager: '+data.error);
   return;
  }
  setNewManagerName('');
  setNewManagerEmail('');
  setNewManagerPassword('');
  setNotice(data?.message||'Akun Manager berhasil dibuat.');
  await refresh();
 }
 async function toggleCoach(coach:Coach){
  if(!supabase)return;
  const next=!coach.is_active;
  if(!confirm(`${next?'Aktifkan':'Nonaktifkan'} akun ${coach.full_name}?`))return;
  setBusy(true);
  const {data,error}=await supabase.functions.invoke('manage-coach',{body:{action:'set_active',coach_id:coach.id,is_active:next}});
  setBusy(false);
  if(error||data?.error){setNotice('Gagal mengubah status pelatih: '+(data?.error||error?.message));return}
  setNotice(data?.message||'Status pelatih diperbarui.');await refresh();
 }
 async function renameCoach(coach:Coach){
  if(!supabase)return;
  const name=prompt('Nama lengkap pelatih:',coach.full_name)?.trim();
  if(!name||name===coach.full_name)return;
  const {error}=await supabase.from('profiles').update({full_name:name}).eq('id',coach.id);
  if(error){setNotice('Gagal mengubah nama pelatih: '+error.message);return}
  setNotice('Nama pelatih berhasil diperbarui.');await refresh();
 }
 async function addClass(){if(!supabase||!newClass.trim())return;setBusy(true);const {error}=await supabase.from('classes').insert({name:newClass.trim(),coach_id:isManager?(newCoach||null):profile!.id});setBusy(false);if(error){setNotice('Gagal menambah kelas: '+error.message);return}setNewClass('');setNewCoach('');setNotice('Kelas berhasil ditambahkan.');await refresh()}
 async function saveClass(){if(!supabase||!editClass)return;const {error}=await supabase.from('classes').update({name:editClass.name.trim(),coach_id:editClass.coach_id||null}).eq('id',editClass.id);if(error){setNotice('Gagal memperbarui kelas: '+error.message);return}setEditClass(null);setNotice('Kelas berhasil diperbarui.');await refresh()}
 async function deleteClass(c:Klass){if(!supabase||!confirm(`Hapus kelas ${c.name}? Kelas yang sudah memiliki riwayat latihan tidak dapat dihapus.`))return;const {error}=await supabase.from('classes').delete().eq('id',c.id);setNotice(error?'Gagal menghapus kelas: '+error.message:'Kelas berhasil dihapus.');await refresh()}
 async function addStudent(){if(!supabase||!newStudent.trim()||!selectedClass)return;const {error}=await supabase.from('students').insert({full_name:newStudent.trim(),student_no:newNo.trim()||null,class_id:selectedClass,status:'aktif'});if(error){setNotice('Gagal menambah siswa: '+error.message);return}setNewStudent('');setNewNo('');setNotice('Siswa berhasil ditambahkan.');await refresh()}
 async function saveStudent(){if(!supabase||!editStudent)return;const {error}=await supabase.from('students').update({full_name:editStudent.full_name.trim(),student_no:editStudent.student_no||null,class_id:editStudent.class_id||null,status:editStudent.status}).eq('id',editStudent.id);if(error){setNotice('Gagal memperbarui siswa: '+error.message);return}setEditStudent(null);setNotice('Data siswa diperbarui.');await refresh()}
 async function deleteStudent(s:Student){if(!supabase||!confirm(`Hapus ${s.full_name}? Jika sudah memiliki riwayat absensi, ubah status menjadi keluar/nonaktif agar riwayat tetap tersimpan.`))return;const {error}=await supabase.from('students').delete().eq('id',s.id);setNotice(error?'Gagal menghapus siswa: '+error.message:'Siswa dihapus.');await refresh()}
 async function loadAttendance(classId:string,day:string){if(!supabase)return;setSelectedClass(classId);setDate(day);const {data:session,error}=await supabase.from('attendance_sessions').select('id').eq('class_id',classId).eq('training_date',day).maybeSingle();if(error){setNotice(error.message);return}if(!session){setRecords([]);return}const {data,error:re}=await supabase.from('attendance_records').select('id,session_id,student_id,status').eq('session_id',session.id);if(re){setNotice(re.message);return}setRecords((data||[]) as RecordRow[])}
 function setStatus(studentId:string,status:RecordRow['status']){setRecords(old=>[...old.filter(r=>r.student_id!==studentId),{id:'',session_id:'',student_id:studentId,status}])}
 async function saveAttendance(){if(!supabase||!selectedClass||!date){setNotice('Pilih kelas dan tanggal latihan.');return}const roster=classStudents;if(!roster.length){setNotice('Belum ada siswa aktif pada kelas ini.');return}setBusy(true);const {data:session,error}=await supabase.from('attendance_sessions').upsert({class_id:selectedClass,training_date:date,created_by:profile!.id},{onConflict:'class_id,training_date'}).select().single();if(error){setNotice('Gagal menyimpan sesi: '+error.message);setBusy(false);return}const payload=roster.map(s=>({session_id:session.id,student_id:s.id,status:records.find(r=>r.student_id===s.id)?.status||'ALPA'}));const {error:err}=await supabase.from('attendance_records').upsert(payload,{onConflict:'session_id,student_id'});setBusy(false);if(err){setNotice('Gagal menyimpan catatan: '+err.message);return}setNotice('Absensi berhasil disimpan.');await refresh();await loadAttendance(selectedClass,date)}
 async function saveStudentPayment(student:Student){
   if(!supabase||!profile||isManager)return;
   const draft=paymentDrafts[student.id]||{status:'belum_lunas' as const,amount:''};
   const amount=draft.status==='lunas'?Number(draft.amount):0;
   if(draft.status==='lunas'&&(!Number.isFinite(amount)||amount<=0)){setNotice('Masukkan nominal pembayaran lebih dari 0 untuk status Lunas.');return}
   const klass=classes.find(c=>c.id===student.class_id);
   if(!klass){setNotice('Kelas siswa tidak ditemukan.');return}
   setBusy(true);
   setNotice('');
   const now=new Date().toISOString();
   const payload={student_id:student.id,class_id:klass.id,coach_id:profile.id,payment_month:paymentMonth+'-01',status:draft.status,amount,confirmed_by:profile.id,confirmed_at:now,updated_at:now};
   try{
     const {data,error}=await supabase.from('student_payments').upsert(payload,{onConflict:'student_id,payment_month'}).select('*').single();
     if(error)throw error;
     if(!data)throw new Error('Supabase tidak mengembalikan data pembayaran setelah penyimpanan.');
     setPayments(old=>[...old.filter(p=>p.student_id!==student.id||p.payment_month!==paymentMonth+'-01'),data as StudentPayment]);
     setPaymentDrafts(old=>({...old,[student.id]:{status:draft.status,amount:draft.status==='lunas'?String(amount):''}}));
     setNotice(`Pembayaran ${student.full_name} berhasil disimpan.`);
   }catch(e:any){
     setNotice('Gagal menyimpan pembayaran: '+(e.message||'Kesalahan tidak diketahui'));
   }finally{
     setBusy(false);
   }
 }
 function paymentFor(studentId:string){return payments.find(p=>p.student_id===studentId)}
 function paymentDraft(student:Student){
   const saved=paymentFor(student.id);
   return paymentDrafts[student.id]||{status:(saved?.status||'belum_lunas') as 'lunas'|'belum_lunas',amount:saved&&saved.amount>0?String(saved.amount):''};
 }
 const paymentMonthLabel=new Date(paymentMonth+'-01T00:00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'});
 const reportRange=useMemo(()=>{
 const now=new Date();
 const start=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 const end=new Date(now.getFullYear(),now.getMonth(),now.getDate());

 if(reportPeriod==='daily'){
  // Hari ini
 }
 if(reportPeriod==='weekly'){
  const day=(start.getDay()+6)%7;
  start.setDate(start.getDate()-day);
  end.setDate(start.getDate()-day+6);
 }
 if(reportPeriod==='monthly'){
  start.setDate(1);
  end.setMonth(end.getMonth()+1,0);
 }
 if(reportPeriod==='yearly'){
  start.setMonth(0,1);
  end.setMonth(11,31);
 }

 const format=(d:Date)=>d.toLocaleDateString('en-CA');
 return {
  from:reportPeriod==='custom'?reportFrom:reportPeriod==='all'?'':format(start),
  to:reportPeriod==='custom'?reportTo:reportPeriod==='all'?'':format(end)
 };
},[reportPeriod,reportFrom,reportTo]);

const reportSessions=sessions.filter(s=>
 (!selectedClass||s.class_id===selectedClass)&&
 (!reportRange.from||s.training_date>=reportRange.from)&&
 (!reportRange.to||s.training_date<=reportRange.to)
);
 const reportRecords=allRecords.filter(r=>reportSessions.some(s=>s.id===r.session_id));
 const summary=statusList.map(st=>({status:st,count:reportRecords.filter(r=>r.status===st).length}));
 const studentPerformance = students.map(student => {
  const records = reportRecords.filter(
    r => r.student_id === student.id
  );

  const total = records.length;
  const hadir = records.filter(r => r.status === 'HADIR').length;
  const izin = records.filter(r => r.status === 'IZIN').length;
  const sakit = records.filter(r => r.status === 'SAKIT').length;
  const alpa = records.filter(r => r.status === 'ALPA').length;

  const percentage = total > 0
    ? (hadir / total) * 100
    : 0;

  return {
    ...student,
    total,
    hadir,
    izin,
    sakit,
    alpa,
    percentage
  };
})
.filter(student => student.total > 0)
.sort((a, b) =>
  b.percentage - a.percentage || b.hadir - a.hadir
);
 function exportReport(){const rows=[['Tanggal','Kelas','Nama Siswa','Nomor Induk','Status'],...reportSessions.flatMap(s=>{const c=classes.find(x=>x.id===s.class_id);return reportRecords.filter(r=>r.session_id===s.id).map(r=>{const st=students.find(x=>x.id===r.student_id);return [s.training_date,c?.name||'',st?.full_name||'',st?.student_no||'',r.status]})})];download('rekap-kehadiran-avs.csv',rows)}
 if(!configured)return <div className="setup"><div className="setup-card"><div className="brand-mark avs-logo">
  <Volleyball className="avs-logo-ball" />
  <span className="avs-logo-text">AVS</span>
</div><h1>AVS <span>ACADEMY</span></h1><h2>Attendance Management</h2><p>Konfigurasikan URL dan publishable key Supabase pada file .env.</p></div></div>;
 if(!profile)return <div className="login-wrap">
<form className="login-card" onSubmit={login}>
  <div className="brand-mark avs-logo">
  <Volleyball className="avs-logo-ball" />
  <span className="avs-logo-text">AVS</span>
</div>
  <div className="eyebrow">VOLLEYBALL ACADEMY</div>
  <h1>AVS <span>VAMS</span></h1>
  <p>Volleyball Academy Management System</p>

  <label>Email
    <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/>
  </label>

  <label>Password
    <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/>
  </label>

  <button className="primary full" disabled={busy}>
    {busy?'Memproses...':'Masuk'}
  </button>

  {notice&&<small className="notice">{notice}</small>}
</form>
</div>;
 const nav:any[]=[['Dashboard',LayoutDashboard],['Kelas & Siswa',Users],...(isManager?[['Manajemen Pelatih',UserCog],['Manajemen Keuangan',Wallet]]:[['Pembayaran Siswa',Wallet]]),...(isPrimaryManager?[['Manajemen Akun',ShieldCheck]]:[]),['Absensi',ClipboardList],['Rekap Kehadiran',BarChart3]];
 return <div className="app-shell"><aside className={mobileOpen?'sidebar open':'sidebar'}><div className="brand"><div className="brand-mark"><Volleyball/></div><div><b>AVS <span>VAMS</span></b><small>VOLLEYBALL ACADEMY MANAGEMENT SYSTEM</small></div><button className="close-nav" onClick={()=>setMobileOpen(false)}><X/></button></div><div className="role-pill"><ShieldCheck size={15}/>{isManager?'MANAGER':'PELATIH'}</div><nav>{nav.map(([n,I]:any)=><button key={n} className={page===n?'nav-item active':'nav-item'} onClick={()=>{setPage(n);setMobileOpen(false)}}><I size={18}/>{n}</button>)}</nav><div className="side-bottom"><div className="user-mini"><div className="avatar">{profile.full_name?.[0]||'A'}</div><div><b>{profile.full_name}</b><small>{profile.role}</small></div></div><button className="nav-item logout" onClick={logout}><LogOut size={18}/>Keluar</button></div></aside>
 <main className="main"><header className="topbar"><button className="hamb" onClick={()=>setMobileOpen(true)}><Menu/></button><div><span className="eyebrow">ACADEMY MANAGEMENT</span><h2>{page}</h2></div><div className="top-actions"><button className="secondary" onClick={refresh} disabled={busy}><RefreshCw size={15}/>Muat ulang</button><div className="top-date"><CalendarDays size={17}/>{new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}</div></div></header>
 {notice&&<div className="notice-banner" onClick={()=>setNotice('')}>{notice}<b>×</b></div>}
 ```tsx
{page==='Dashboard'&&<>
  {/* WELCOME */}
  <section className="welcome avs-dashboard-hero">
    <div>
      <span className="eyebrow">AVS VAMS • ACADEMY OVERVIEW</span>
      <h1>Selamat datang, {profile.full_name.split(' ')[0]}!</h1>
      <p>
        Pantau perkembangan siswa, kehadiran, aktivitas latihan,
        dan pembayaran akademi bola voli AVS.
      </p>
      <div className="avs-dashboard-status">
        <span className="status-dot"></span>
        Sistem Akademi Aktif
      </div>
    </div>
    <div className="welcome-icon">
      <Volleyball size={48}/>
    </div>
  </section>

  {/* STATISTIK UTAMA */}
  <div className="stat-grid avs-stat-grid">
    <Stat icon={<Users/>} label="Siswa Aktif" value={students.filter(s=>s.status==='aktif').length}/>
    <Stat icon={<Volleyball/>} label="Jumlah Kelas" value={classes.length}/>
    <Stat icon={<UserCog/>} label={isManager?'Jumlah Pelatih':'Kelas Saya'} value={isManager?coaches.length:classes.length}/>
    <Stat icon={<CalendarDays/>} label="Sesi Latihan" value={sessions.length}/>
  </div>

  {/* STATUS SISWA */}
  <section className="panel">
    <div className="panel-head">
      <div>
        <h3>Status Siswa</h3>
        <p>Ringkasan status seluruh siswa dalam kelas yang dapat diakses.</p>
      </div>
    </div>
    <div className="stat-grid compact">
      <Stat icon={<Users/>} label="Aktif" value={students.filter(s=>s.status==='aktif').length}/>
      <Stat icon={<Users/>} label="Keluar" value={students.filter(s=>s.status==='keluar').length}/>
      <Stat icon={<Users/>} label="Nonaktif" value={students.filter(s=>s.status==='nonaktif').length}/>
    </div>
  </section>

  {/* RINGKASAN KEUANGAN */}
  <section className="panel">
    <div className="panel-head">
      <div>
        <h3>Ringkasan Pembayaran</h3>
        <p>Rekap pembayaran siswa periode {paymentMonthLabel}.</p>
      </div>
      <button className="secondary" onClick={()=>setPage(isManager?'Manajemen Keuangan':'Pembayaran Siswa')}>
        Kelola Pembayaran
      </button>
    </div>
    <div className="stat-grid compact">
      <Stat icon={<CheckCircle2/>} label="Lunas" value={payments.filter(p=>p.status==='lunas').length}/>
      <Stat icon={<ClipboardList/>} label="Belum Lunas" value={payments.filter(p=>p.status==='belum_lunas').length}/>
      <Stat
        icon={<DollarSign/>}
        label="Total Uang Diterima"
        value={payments.filter(p=>p.status==='lunas').reduce((sum,p)=>sum+Number(p.amount||0),0)}
      />
    </div>
  </section>

  {/* PEMANTAUAN KEHADIRAN MANAGER */}
  {isManager&&<section className="panel">
    <div className="panel-head">
      <div>
        <h3>Pemantauan Kehadiran Seluruh Kelas</h3>
        <p>Pantau kehadiran setiap kelas berdasarkan tanggal latihan.</p>
      </div>
      <label>Tanggal pemantauan
        <input type="date" value={dashboardDate} onChange={e=>setDashboardDate(e.target.value)}/>
      </label>
    </div>

    <div className="stat-grid compact">
      {statusList.map(st=>{
        const count=classes.reduce((sum,c)=>{
          const session=sessions.find(x=>x.class_id===c.id&&x.training_date===dashboardDate);
          return sum+(session?allRecords.filter(r=>r.session_id===session.id&&r.status===st).length:0);
        },0);
        return <Stat key={st} icon={<ClipboardList/>} label={st} value={count}/>;
      })}
    </div>

    <div className="attendance-tools">
      <b>Absensi kelas</b>
      <strong>
        {classes.filter(c=>sessions.some(x=>x.class_id===c.id&&x.training_date===dashboardDate)).length}
        {' / '}{classes.length} kelas sudah mengisi
      </strong>
    </div>

    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nama Kelas</th><th>Pelatih</th><th>Total Siswa</th>
            <th>Hadir</th><th>Izin</th><th>Sakit</th><th>Alpa</th>
            <th>Persentase Hadir</th><th>Status Absensi</th>
          </tr>
        </thead>
        <tbody>
          {classes.map(c=>{
            const roster=students.filter(st=>st.class_id===c.id&&st.status==='aktif');
            const session=sessions.find(x=>x.class_id===c.id&&x.training_date===dashboardDate);
            const classRecords=session?allRecords.filter(r=>r.session_id===session.id):[];
            const count=(status:RecordRow['status'])=>classRecords.filter(r=>r.status===status).length;
            const percentage=roster.length?(count('HADIR')/roster.length)*100:0;
            const complete=!!session&&classRecords.length>=roster.length;

            return <tr key={c.id}>
              <td><b>{c.name}</b></td>
              <td>{c.coach_name||'—'}</td>
              <td>{roster.length}</td>
              <td>{count('HADIR')}</td>
              <td>{count('IZIN')}</td>
              <td>{count('SAKIT')}</td>
              <td>{count('ALPA')}</td>
              <td><b>{session?percentage.toFixed(1)+'%':'—'}</b></td>
              <td>
                {!session?<span className="tag red">BELUM ABSENSI</span>:
                  complete?<span className="tag green">SUDAH ABSENSI</span>:
                  <span className="tag red">BELUM LENGKAP</span>}
              </td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    {!classes.length&&<Empty text="Belum ada kelas untuk dipantau."/>}
  </section>}

  {/* RINGKASAN KEHADIRAN */}
  <section className="panel">
    <div className="panel-head">
      <div>
        <h3>Ringkasan Kehadiran Akademi</h3>
        <p>Statistik berdasarkan seluruh catatan absensi tersimpan.</p>
      </div>
    </div>

    <div className="stat-grid compact">
      {statusList.map(st=>(
        <Stat
          key={st}
          icon={<ClipboardList/>}
          label={st}
          value={allRecords.filter(r=>r.status===st).length}
        />
      ))}
    </div>

    <div className="attendance-tools">
      <b>Persentase Kehadiran</b>
      <strong>
        {(()=>{
          const total=allRecords.length;
          const hadir=allRecords.filter(r=>r.status==='HADIR').length;
          return total?((hadir/total)*100).toFixed(1)+'%':'0%';
        })()}
      </strong>
    </div>
  </section>

  {/* TOP 5 KEHADIRAN SISWA */}
  <section className="panel">
    <div className="panel-head">
      <div>
        <h3>Top 5 Kehadiran Siswa</h3>
        <p>Siswa dengan persentase kehadiran tertinggi.</p>
      </div>
      <button className="secondary" onClick={()=>setPage('Rekap Kehadiran')}>
        Lihat Rekap
      </button>
    </div>

    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Peringkat</th><th>Nama Siswa</th><th>Kelas</th><th>Hadir</th><th>Total Catatan</th><th>Kehadiran</th></tr>
        </thead>
        <tbody>
          {students.filter(s=>s.status==='aktif').map(student=>{
            const records=allRecords.filter(r=>r.student_id===student.id);
            const total=records.length;
            const hadir=records.filter(r=>r.status==='HADIR').length;
            return {...student,total,hadir,percentage:total?(hadir/total)*100:0};
          }).filter(s=>s.total>0).sort((a,b)=>b.percentage-a.percentage||b.hadir-a.hadir).slice(0,5).map((s,i)=>(
            <tr key={s.id}>
              <td><b>#{i+1}</b></td>
              <td>{s.full_name}</td>
              <td>{classes.find(c=>c.id===s.class_id)?.name||'—'}</td>
              <td>{s.hadir}</td>
              <td>{s.total}</td>
              <td><b>{s.percentage.toFixed(1)}%</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>

  {/* STATISTIK KELAS */}
  <section className="panel">
    <div className="panel-head">
      <div>
        <h3>Statistik Setiap Kelas</h3>
        <p>Pantau jumlah siswa dan tingkat kehadiran masing-masing kelas.</p>
      </div>
      <button className="secondary" onClick={()=>setPage('Kelas & Siswa')}>
        Kelola Kelas
      </button>
    </div>

    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Nama Kelas</th><th>Pelatih</th><th>Siswa Aktif</th><th>Total Catatan</th><th>Kehadiran</th></tr>
        </thead>
        <tbody>
          {classes.map(c=>{
            const classSessions=sessions.filter(s=>s.class_id===c.id);
            const classRecords=allRecords.filter(r=>classSessions.some(s=>s.id===r.session_id));
            const hadir=classRecords.filter(r=>r.status==='HADIR').length;
            const percentage=classRecords.length?(hadir/classRecords.length)*100:0;
            return <tr key={c.id}>
              <td><b>{c.name}</b></td>
              <td>{c.coach_name||'—'}</td>
              <td>{students.filter(s=>s.class_id===c.id&&s.status==='aktif').length}</td>
              <td>{classRecords.length}</td>
              <td><b>{percentage.toFixed(1)}%</b></td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    {!classes.length&&<Empty text="Belum ada kelas."/>}
  </section>

  {/* AKTIVITAS TERBARU */}
  <section className="panel">
    <div className="panel-head">
      <div>
        <h3>Aktivitas Absensi Terbaru</h3>
        <p>Lima sesi latihan terakhir yang tercatat.</p>
      </div>
    </div>

    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Tanggal Latihan</th><th>Nama Kelas</th><th>Total Catatan</th><th>Hadir</th></tr>
        </thead>
        <tbody>
          {sessions.slice().sort((a,b)=>b.training_date.localeCompare(a.training_date)).slice(0,5).map(s=>{
            const records=allRecords.filter(r=>r.session_id===s.id);
            return <tr key={s.id}>
              <td>{s.training_date}</td>
              <td>{classes.find(c=>c.id===s.class_id)?.name||'—'}</td>
              <td>{records.length}</td>
              <td>{records.filter(r=>r.status==='HADIR').length}</td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    {!sessions.length&&<Empty text="Belum ada aktivitas absensi."/>}
  </section>
</>}
```
 {page==='Kelas & Siswa'&&<><section className="panel"><div className="panel-head"><div><h3>Manajemen Kelas</h3><p>Satu pelatih dapat menangani beberapa kelas.</p></div></div><div className="inline-form"><input value={newClass} onChange={e=>setNewClass(e.target.value)} placeholder="Nama kelas baru"/><select value={newCoach} onChange={e=>setNewCoach(e.target.value)} disabled={!isManager}><option value="">{isManager?'Pilih pelatih (opsional)':'Pelatih saat ini'}</option>{coaches.filter(c=>c.is_active).map(c=><option key={c.id} value={c.id}>{c.full_name}</option>)}</select><button className="primary" onClick={addClass} disabled={busy}><Plus size={16}/>Tambah kelas</button></div><div className="table-wrap"><table><thead><tr><th>Nama Kelas</th><th>Pelatih</th><th>Jumlah Siswa Aktif</th>{isManager&&<th>Aksi</th>}</tr></thead><tbody>{classes.map(c=><tr key={c.id}><td>{c.name}</td><td>{c.coach_name}</td><td>{students.filter(s=>s.class_id===c.id&&s.status==='aktif').length}</td>{isManager&&<td><button className="text-btn" onClick={()=>setEditClass(c)}><Pencil size={14}/> Edit</button> <button className="text-btn danger" onClick={()=>deleteClass(c)}><Trash2 size={14}/> Hapus</button></td>}</tr>)}</tbody></table></div>{!classes.length&&<Empty text="Belum ada kelas."/>}</section><section className="panel"><div className="panel-head"><div><h3>Manajemen Siswa</h3><p>Tambah, ubah data, pindahkan kelas, atau ubah status siswa.</p></div></div><div className="filters"><label>Pilih kelas<select value={selectedClass} onChange={e=>setSelectedClass(e.target.value)}><option value="">Semua kelas</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Cari nama<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nama siswa"/></label></div><div className="inline-form"><input value={newNo} onChange={e=>setNewNo(e.target.value)} placeholder="Nomor induk (opsional)"/><input value={newStudent} onChange={e=>setNewStudent(e.target.value)} placeholder="Nama lengkap siswa"/><button className="primary" onClick={addStudent} disabled={!selectedClass||busy}><Plus size={16}/>Tambah siswa</button></div><div className="table-wrap"><table><thead><tr><th>No.</th><th>Nomor Induk</th><th>Nama Siswa</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{filteredStudents.map((s,i)=><tr key={s.id}><td>{i+1}</td><td>{s.student_no||'—'}</td><td>{s.full_name}</td><td>{classes.find(c=>c.id===s.class_id)?.name||'Belum ada kelas'}</td><td><span className="tag green">{s.status.toUpperCase()}</span></td><td><button className="text-btn" onClick={()=>setEditStudent(s)}><Pencil size={14}/> Edit</button> <button className="text-btn danger" onClick={()=>deleteStudent(s)}><Trash2 size={14}/> Hapus</button></td></tr>)}</tbody></table></div>{!filteredStudents.length&&<Empty text="Belum ada siswa yang sesuai."/>}</section></>}
 {page==='Manajemen Pelatih'&&isManager&&<section className="panel">
  <div className="panel-head"><div><h3>Manajemen Pelatih</h3><p>Buat akun, ubah nama, dan atur status akses pelatih.</p></div></div>
  <form className="inline-form" onSubmit={createCoach}>
   <input value={newCoachName} onChange={e=>setNewCoachName(e.target.value)} placeholder="Nama lengkap pelatih" required/>
   <input type="email" value={newCoachEmail} onChange={e=>setNewCoachEmail(e.target.value)} placeholder="Email login" required/>
   <input type="password" value={newCoachPassword} onChange={e=>setNewCoachPassword(e.target.value)} placeholder="Password (min. 8 karakter)" minLength={8} required/>
   <button className="primary" disabled={busy}><Plus size={16}/>Buat akun pelatih</button>
  </form>
  <div className="table-wrap"><table><thead><tr><th>No.</th><th>Nama Pelatih</th><th>Kelas Ditangani</th><th>Status Akun</th><th>Aksi</th></tr></thead>
   <tbody>{coaches.map((c,i)=><tr key={c.id}><td>{i+1}</td><td>{c.full_name}</td><td>{classes.filter(k=>k.coach_id===c.id).map(k=>k.name).join(', ')||'Belum ada kelas'}</td><td><span className={`tag ${c.is_active?'green':'red'}`}>{c.is_active?'AKTIF':'NONAKTIF'}</span></td><td><button type="button" className="text-btn" onClick={()=>renameCoach(c)}><Pencil size={14}/> Ubah nama</button> <button type="button" className={`text-btn ${c.is_active?'danger':''}`} disabled={busy} onClick={()=>toggleCoach(c)}>{c.is_active?'Nonaktifkan':'Aktifkan'}</button></td></tr>)}</tbody>
  </table></div>
  {!coaches.length&&<Empty text="Belum ada akun pelatih."/>}
 </section>}
 {page==='Manajemen Akun'&&isPrimaryManager&&<section className="panel">
  <div className="panel-head"><div><h3>Manajemen Akun Manager</h3><p>Buat akun Manager tambahan. Hanya Manager utama yang dapat mengakses fitur ini.</p></div></div>
  <form className="inline-form" onSubmit={createManager}>
   <input value={newManagerName} onChange={e=>setNewManagerName(e.target.value)} placeholder="Nama lengkap Manager" required/>
   <input type="email" value={newManagerEmail} onChange={e=>setNewManagerEmail(e.target.value)} placeholder="Email login" required/>
   <input type="password" value={newManagerPassword} onChange={e=>setNewManagerPassword(e.target.value)} placeholder="Password (min. 8 karakter)" minLength={8} required/>
   <button className="primary" disabled={busy}><Plus size={16}/>Buat akun Manager</button>
  </form>
  <div className="table-wrap"><table><thead><tr><th>No.</th><th>Nama Manager</th><th>Hak Akses</th><th>Status Akun</th></tr></thead>
   <tbody>{managers.map((m,i)=><tr key={m.id}><td>{i+1}</td><td>{m.full_name}</td><td>Manager</td><td><span className={`tag ${m.is_active?'green':'red'}`}>{m.is_active?'AKTIF':'NONAKTIF'}</span></td></tr>)}</tbody>
  </table></div>
  {!managers.length&&<Empty text="Belum ada akun Manager."/>}
 </section>}
 {page==='Manajemen Keuangan'&&isManager&&<section className="panel">
  <div className="panel-head"><div><h3>Manajemen Keuangan Siswa</h3><p>Pantau status pembayaran siswa berdasarkan pelatih, kelas, dan bulan.</p></div><label>Periode pembayaran<input type="month" value={paymentMonth} onChange={e=>{setPaymentMonth(e.target.value);setPaymentDrafts({});setFinanceCoachId('');setFinanceClassId('')}}/></label></div>
  <div className="attendance-tools"><b>Periode: {paymentMonthLabel}</b><span>{payments.filter(p=>p.status==='lunas').length} lunas • {payments.filter(p=>p.status==='belum_lunas').length} belum lunas</span></div>
  {!financeCoachId?<><h3 style={{margin:'18px 0 12px'}}>Pilih Pelatih</h3><div className="stat-grid">{coaches.map(c=><button key={c.id} className="stat-card" style={{textAlign:'left',cursor:'pointer'}} onClick={()=>{setFinanceCoachId(c.id);setFinanceClassId('')}}><div className="stat-icon"><UserCog/></div><div><small>Pelatih</small><strong style={{fontSize:16}}>{c.full_name}</strong><small>{classes.filter(k=>k.coach_id===c.id).length} kelas</small></div><ChevronRight/></button>)}</div>{!coaches.length&&<Empty text="Belum ada pelatih terdaftar."/>}</>:
  <><button className="secondary" onClick={()=>{setFinanceCoachId('');setFinanceClassId('')}}><ArrowLeft size={15}/> Kembali ke daftar pelatih</button><h3 style={{margin:'18px 0 12px'}}>{coaches.find(c=>c.id===financeCoachId)?.full_name||'Pelatih'}</h3>
   {!financeClassId?<div className="stat-grid">{classes.filter(k=>k.coach_id===financeCoachId).map(c=><button key={c.id} className="stat-card" style={{textAlign:'left',cursor:'pointer'}} onClick={()=>setFinanceClassId(c.id)}><div className="stat-icon"><Users/></div><div><small>Kelas</small><strong style={{fontSize:16}}>{c.name}</strong><small>{students.filter(s=>s.class_id===c.id&&s.status==='aktif').length} siswa aktif</small></div><ChevronRight/></button>)}</div>:
   <><button className="secondary" onClick={()=>setFinanceClassId('')}><ArrowLeft size={15}/> Kembali ke kelas</button><div className="panel-head" style={{marginTop:16}}><div><h3>{classes.find(c=>c.id===financeClassId)?.name}</h3><p>Status pembayaran siswa untuk {paymentMonthLabel}.</p></div></div>
    <div className="table-wrap"><table><thead><tr><th>No.</th><th>Nama Siswa</th><th>Status Pembayaran</th><th>Nominal Diterima</th><th>Waktu Konfirmasi</th></tr></thead><tbody>{students.filter(s=>s.class_id===financeClassId&&s.status==='aktif').map((st,i)=>{const pay=paymentFor(st.id);return <tr key={st.id}><td>{i+1}</td><td><b>{st.full_name}</b></td><td>{pay?.status==='lunas'?<span className="tag green">LUNAS</span>:<span className="tag red">BELUM LUNAS</span>}</td><td>{pay?.status==='lunas'?Number(pay.amount).toLocaleString('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}):'—'}</td><td>{pay?.confirmed_at?new Date(pay.confirmed_at).toLocaleString('id-ID'):'—'}</td></tr>})}</tbody></table></div>
    {!students.some(s=>s.class_id===financeClassId&&s.status==='aktif')&&<Empty text="Belum ada siswa aktif pada kelas ini."/>}</>}
  </>}
 </section>}
 {page==='Pembayaran Siswa'&&!isManager&&<section className="panel">
  <div className="panel-head"><div><h3>Konfirmasi Pembayaran Siswa</h3><p>Pilih kelas, lalu perbarui status dan nominal yang diterima pada bulan pilihan.</p></div><label>Periode pembayaran<input type="month" value={paymentMonth} onChange={e=>{setPaymentMonth(e.target.value);setPaymentDrafts({})}}/></label></div>
  <div className="attendance-tools"><b>{paymentMonthLabel}</b><span>{payments.filter(p=>p.status==='lunas').length} lunas • {payments.filter(p=>p.status==='belum_lunas').length} belum lunas</span></div>
  <div className="filters"><label>Kelas<select value={financeClassId} onChange={e=>setFinanceClassId(e.target.value)}><option value="">Pilih kelas</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
  {financeClassId&&<><div className="table-wrap"><table><thead><tr><th>No.</th><th>Nama Siswa</th><th>Status Pembayaran</th><th>Nominal Diterima (Rp)</th><th>Aksi</th></tr></thead><tbody>{students.filter(s=>s.class_id===financeClassId&&s.status==='aktif').map((st,i)=>{const draft=paymentDraft(st);return <tr key={st.id}><td>{i+1}</td><td><b>{st.full_name}</b></td><td><select value={draft.status} onChange={e=>setPaymentDrafts(old=>({...old,[st.id]:{...draft,status:e.target.value as 'lunas'|'belum_lunas',amount:e.target.value==='belum_lunas'?'':draft.amount}}))}><option value="belum_lunas">Belum Lunas</option><option value="lunas">Lunas</option></select></td><td><input type="number" min="1" step="1000" placeholder="Masukkan nominal" disabled={draft.status!=='lunas'} value={draft.amount} onChange={e=>setPaymentDrafts(old=>({...old,[st.id]:{...draft,amount:e.target.value}}))} style={{maxWidth:160}}/></td><td><button className="primary" disabled={busy} onClick={()=>saveStudentPayment(st)}><CheckCircle2 size={15}/> Simpan</button></td></tr>})}</tbody></table></div>{!students.some(s=>s.class_id===financeClassId&&s.status==='aktif')&&<Empty text="Belum ada siswa aktif pada kelas ini."/>}</>}
 </section>}
 {page==='Absensi'&&<section className="panel"><div className="panel-head"><div><h3>Absensi Harian</h3><p>Pilih kelas dan tanggal latihan, lalu tandai kehadiran siswa.</p></div></div><div className="filters">
  <label>Kelas
    <select value={selectedClass} onChange={e=>{setSelectedClass(e.target.value);setRecords([])}}>
      <option value="">Pilih kelas</option>
      {classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  </label>

  <label>Tanggal latihan
    <input type="date" value={date} onChange={e=>setDate(e.target.value)}/>
  </label>

  <button className="secondary" onClick={()=>selectedClass&&loadAttendance(selectedClass,date)}>
    Muat absensi
  </button>
</div>{selectedClass&&<><div className="attendance-tools"><b>{selected?.name} <span>•</span> {date}</b><span>{classStudents.length} siswa aktif</span></div>{classStudents.map((s,i)=><div className="attendance-row" key={s.id}><div className="student-name"><span>{i+1}</span><b>{s.full_name}</b></div><div className="status-buttons">{statusList.map(st=><button key={st} className={`status-btn ${st.toLowerCase()} ${records.find(r=>r.student_id===s.id)?.status===st?'selected':''}`} onClick={()=>setStatus(s.id,st)}>{st}</button>)}</div></div>)}<button className="primary save-btn" disabled={busy||!classStudents.length} onClick={saveAttendance}>{busy?'Menyimpan...':'Simpan Absensi'}</button></>}</section>}
 {page==='Rekap Kehadiran'&&<><section className="panel"><div className="panel-head"><div><h3>Rekap Kehadiran</h3><p>Ringkasan berdasarkan catatan absensi yang tersimpan.</p></div><div className="export-actions"><button className="secondary" onClick={exportReport}><Download size={15}/>Ekspor Excel/CSV</button><button className="secondary" onClick={()=>window.print()}><Printer size={15}/>Cetak / PDF</button></div></div>
<div className="filters">
  <label>Periode
    <select value={reportPeriod} onChange={e=>setReportPeriod(e.target.value)}>
      <option value="all">Semua Periode</option>
      <option value="daily">Harian</option>
      <option value="weekly">Mingguan</option>
      <option value="monthly">Bulanan</option>
      <option value="yearly">Tahunan</option>
      <option value="custom">Rentang Tanggal</option>
    </select>
  </label>

  <label>Kelas
    <select value={selectedClass} onChange={e=>setSelectedClass(e.target.value)}>
      <option value="">Semua kelas</option>
      {classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  </label>

  {reportPeriod==='custom'&&<>
    <label>Dari tanggal
      <input type="date" value={reportFrom} onChange={e=>setReportFrom(e.target.value)}/>
    </label>
    <label>Sampai tanggal
      <input type="date" value={reportTo} onChange={e=>setReportTo(e.target.value)}/>
    </label>
  </>}

  <label>Cari siswa
    <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nama siswa"/>
  </label>
</div>
<div className="stat-grid compact">{summary.map(x=><Stat key={x.status} icon={<ClipboardList/>} label={x.status} value={x.count}/>)}</div><section className="panel">
  <div className="panel-head">
    <div>
      <h3>Performa Kehadiran Siswa</h3>
      <p>Peringkat berdasarkan persentase kehadiran.</p>
    </div>
  </div>

  <div className="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Peringkat</th>
          <th>Nama Siswa</th>
          <th>Kelas</th>
          <th>Total Sesi</th>
          <th>Hadir</th>
          <th>Izin</th>
          <th>Sakit</th>
          <th>Alpa</th>
          <th>Kehadiran</th>
        </tr>
      </thead>

      <tbody>
        {studentPerformance
          .filter(s =>
            s.full_name.toLowerCase().includes(search.toLowerCase())
          )
          .map((s, i) => (
            <tr key={s.id}>
              <td><b>#{i + 1}</b></td>
              <td>{s.full_name}</td>
              <td>
                {classes.find(c => c.id === s.class_id)?.name || '—'}
              </td>
              <td>{s.total}</td>
              <td>{s.hadir}</td>
              <td>{s.izin}</td>
              <td>{s.sakit}</td>
              <td>{s.alpa}</td>
              <td>
                <b>{s.percentage.toFixed(1)}%</b>
              </td>
            </tr>
          ))}
      </tbody>
    </table>
  </div>

  {!studentPerformance.length && (
    <Empty text="Belum ada data performa kehadiran."/>
  )}
</section><div className="table-wrap"><table><thead><tr><th>Tanggal</th><th>Kelas</th><th>Nama Siswa</th><th>Nomor Induk</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{reportSessions.flatMap(s=>reportRecords.filter(r=>r.session_id===s.id).map(r=>{const st=students.find(x=>x.id===r.student_id);return {...r,day:s.training_date,className:classes.find(c=>c.id===s.class_id)?.name||'—',studentName:st?.full_name||'—',studentNo:st?.student_no||'—'}})).filter(r=>r.studentName.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>b.day.localeCompare(a.day)).map(r=><tr key={r.id}><td>{r.day}</td><td>{r.className}</td><td>{r.studentName}</td><td>{r.studentNo}</td><td><span className="tag green">{r.status}</span></td><td><button className="text-btn" onClick={()=>{void loadAttendance(r.session_id? sessions.find(s=>s.id===r.session_id)?.class_id||'':'',r.day);setPage('Absensi')}}>Lihat</button></td></tr>)}</tbody></table></div>{!reportRecords.length&&<Empty text="Belum ada data absensi pada filter ini."/>}</section></>}
<footer>AVS VAMS <span>•</span> Volleyball Academy Management System</footer></main>
 {editStudent&&<Modal title="Edit Data Siswa" onClose={()=>setEditStudent(null)}><label>Nama lengkap<input value={editStudent.full_name} onChange={e=>setEditStudent({...editStudent,full_name:e.target.value})}/></label><label>Nomor induk<input value={editStudent.student_no||''} onChange={e=>setEditStudent({...editStudent,student_no:e.target.value})}/></label><label>Kelas<select value={editStudent.class_id||''} onChange={e=>setEditStudent({...editStudent,class_id:e.target.value||null})}><option value="">Belum ada kelas</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Status<select value={editStudent.status} onChange={e=>setEditStudent({...editStudent,status:e.target.value as Student['status']})}><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option><option value="keluar">Keluar</option></select></label><button className="primary" onClick={saveStudent}>Simpan perubahan</button></Modal>}
 {editClass&&<Modal title="Edit Kelas" onClose={()=>setEditClass(null)}><label>Nama kelas<input value={editClass.name} onChange={e=>setEditClass({...editClass,name:e.target.value})}/></label><label>Pelatih<select value={editClass.coach_id||''} onChange={e=>setEditClass({...editClass,coach_id:e.target.value||null})}><option value="">Belum ditugaskan</option>{coaches.filter(c=>c.is_active).map(c=><option key={c.id} value={c.id}>{c.full_name}</option>)}</select></label><button className="primary" onClick={saveClass}>Simpan perubahan</button></Modal>}
 </div>;
}
function Stat({icon,label,value}:{icon:any;label:string;value:number}){return <div className="stat-card"><div className="stat-icon">{icon}</div><div><small>{label}</small><strong>{value}</strong></div></div>}
function Empty({text}:{text:string}){return <div className="empty">{text}</div>}
function Modal({title,children,onClose}:{title:string;children:any;onClose:()=>void}){return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal-card" onMouseDown={e=>e.stopPropagation()}><div className="panel-head"><h3>{title}</h3><button className="icon-button" onClick={onClose}><X size={18}/></button></div>{children}</div></div>}
