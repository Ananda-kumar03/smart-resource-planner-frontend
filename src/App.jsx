import { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { toast } from 'sonner'

function App() {

  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [isLandingPage, setIsLandingPage] = useState(!token)

  const [employees, setEmployees] = useState([])
  const [projects, setProjects] = useState([])
  const [showPassword, setShowPassword] = useState(false)

  // Employee Form States
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [skills, setSkills] = useState('')
  const [experience, setExperience] = useState('Intermediate')
  const [empStatus, setEmpStatus] = useState('')
  const [editEmpId, setEditEmpId] = useState(null)

  // Project Form States
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [reqSkills, setReqSkills] = useState('')
  const [hours, setHours] = useState('')
  const [projStatus, setProjStatus] = useState('')
  const [editProjId, setEditProjId] = useState(null)

  // Allocation States
  const [selectedProject, setSelectedProject] = useState(null)
  const [recommendations, setRecommendations] = useState([])
  const [assignHours, setAssignHours] = useState(20)
  const [allocStatus, setAllocStatus] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [missingSkills, setMissingSkills] = useState([])

  const [authEmail, setAuthEmail] = useState(localStorage.getItem('authEmail') || '')
  const [isLoginView, setIsLoginView] = useState(true)
  const [authFormEmail, setAuthFormEmail] = useState('')
  const [authFormPassword, setAuthFormPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authName, setAuthName] = useState(localStorage.getItem('authName') || '')
  const [authFormName, setAuthFormName] = useState('')

  const [activeTab, setActiveTab] = useState('overview')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const staffRef = useRef(null)
  const projectsRef = useRef(null)
  const aiRef = useRef(null)
  const formsRef = useRef(null)
  const archivesRef = useRef(null)

  const scrollTo = (ref) => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const getAuthConfig = () => ({ headers: { Authorization: `Bearer ${token}` } })

  const fetchData = () => {
    if (!token) return;
    axios.get(`${import.meta.env.VITE_API_URL}/api/employees`, getAuthConfig()).then(res => setEmployees(res.data)).catch(() => handleLogout())
    axios.get(`${import.meta.env.VITE_API_URL}/api/projects`, getAuthConfig()).then(res => setProjects(res.data)).catch(() => handleLogout())
  }

  const handleAuthSubmit = (e) => {
    e.preventDefault()
    setAuthError('')
    const endpoint = isLoginView ? 'login' : 'signup'
    const payload = isLoginView
      ? { email: authFormEmail, password: authFormPassword }
      : { name: authFormName, email: authFormEmail, password: authFormPassword }
    axios.post(`${import.meta.env.VITE_API_URL}/api/auth/${endpoint}`, payload)
      .then(res => {
        if (isLoginView) {
          localStorage.setItem('token', res.data.token)
          localStorage.setItem('authEmail', res.data.email)
          localStorage.setItem('authName', res.data.name)
          setToken(res.data.token)
          setAuthEmail(res.data.email)
          setAuthName(res.data.name)
          setIsLandingPage(false)
          setAuthFormEmail(''); setAuthFormPassword('');
          toast.success(`Welcome back, ${res.data.name}! Session securely encrypted.`)
        } else {
          toast.success("HR Profile created successfully! Please log in.")
          setAuthFormName('')
          setIsLoginView(true)
        }
      })
      .catch(err => {
        const errorMsg = err.response?.data?.message || 'Authentication error.'
        setAuthError(errorMsg)
        toast.error(errorMsg)
      })
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('authEmail')
    localStorage.removeItem('authName')
    setToken(''); setAuthEmail(''); setAuthName(''); setEmployees([]); setProjects([]); setSelectedProject(null); setIsLandingPage(true);
    toast.success("Logged out successfully. See you next time!")
  }

  useEffect(() => { if (token) { fetchData() } }, [token])

  const totalMaxCapacity = employees.reduce((sum, emp) => sum + (emp.max_capacity_weeks || 40), 0)
  const totalAllocatedHours = employees.reduce((sum, emp) => sum + (emp.current_allocated_hours || 0), 0)
  const globalUtilizationRate = totalMaxCapacity > 0 ? Math.round((totalAllocatedHours / totalMaxCapacity) * 100) : 0
  const overallocatedStaff = employees.filter(emp => emp.current_allocated_hours > (emp.max_capacity_weeks || 40))
  const completelyBenchStaff = employees.filter(emp => (emp.current_allocated_hours || 0) === 0)
  const partiallyAssignedStaff = employees.filter(emp => {
    const hours = emp.current_allocated_hours || 0;
    const maxCap = emp.max_capacity_weeks || 40;
    return hours > 0 && hours <= maxCap;
  })

  const handleRemoveAllocation = (employeeId, projectString) => {
    axios.post(`${import.meta.env.VITE_API_URL}/api/allocations/remove`, { employee_id: employeeId, project_string: projectString }, getAuthConfig())
      .then(() => {
        toast.info("Staff member released. Available capacity updated.")
        setAllocStatus('Staff member released from project.')
        fetchData()
        if (selectedProject) {
          axios.get(`${import.meta.env.VITE_API_URL}/api/projects/${selectedProject._id}/recommendations`).then(res => setRecommendations(res.data))
        }
      })
      .catch(() => toast.error("Could not release employee allocation."))
  }

  const handleStatusChange = (projectId, newStatus) => {
    axios.put(`${import.meta.env.VITE_API_URL}/api/projects/${projectId}/status`, { status: newStatus }, getAuthConfig())
      .then(() => {
        toast.success(`Project state set to ${newStatus}.`)
        setProjStatus(`Project state set to ${newStatus}.`)
        fetchData()
        if (selectedProject && selectedProject._id === projectId) {
          if (newStatus === "Completed") { setSelectedProject(null); setRecommendations([]) }
          else { axios.get(`${import.meta.env.VITE_API_URL}/api/projects/${projectId}/recommendations`).then(res => setRecommendations(res.data)) }
        }
        
      })
      .catch(() => toast.error("Failed to update project execution status."))
  }

  const handleExportCSV = () => {
    axios({ url: `${import.meta.env.VITE_API_URL}/api/exports/csv`, method: 'GET', headers: { Authorization: `Bearer ${token}` }, responseType: 'blob' })
      .then((response) => {
        const href = URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = href;
        link.setAttribute('download', 'agency_resource_forecast.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(href);
        toast.success("CSV export initiated! Check your downloads folder shortly.")
      })
      .catch(err => {
        console.error("Export failed:", err)
        toast.error("Failed to compile resource export sheet.")
      })
      
  }

  const handleUnarchiveProject = (projectId) => {
    axios.put(`${import.meta.env.VITE_API_URL}/api/projects/${projectId}/unarchive`, {}, getAuthConfig())
      .then(() => { setProjStatus('Project restored from archives.'); fetchData() })
      .catch(err => console.error("Error unarchiving project:", err))
      toast.success("Project restored from archives.")
  }

  const handleEmployeeSubmit = (e) => {
    e.preventDefault()
    const skillsArray = skills.split(',').map(s => s.trim()).filter(s => s !== '')
    const payload = { name, email, skills: skillsArray, experience_level: experience }
    if (editEmpId) {
      axios.put(`${import.meta.env.VITE_API_URL}/api/employees/${editEmpId}`, payload, getAuthConfig())
        .then(() => { toast.success(`Updated engineer record for ${name} successfully!`); setEmpStatus('Employee updated successfully!'); setEditEmpId(null); setName(''); setEmail(''); setSkills(''); fetchData() })
        .catch(() => toast.error("Failed to modify employee profile."))
    } else {
      axios.post(`${import.meta.env.VITE_API_URL}/api/employees`, payload, getAuthConfig())
        .then(() => { toast.success(`Created engineer record for ${name} successfully!`); setEmpStatus('Employee saved successfully!'); setName(''); setEmail(''); setSkills(''); fetchData() })
        .catch(() => toast.error("Error writing new employee profile."))
    }
  }

  const handleArchiveProject = (projectId) => {
    if (window.confirm("Are you sure you want to archive this completed project? It will be hidden from the active board but saved in historical logs.")) {
      axios.put(`${import.meta.env.VITE_API_URL}/api/projects/${projectId}/archive`, {}, getAuthConfig())
        .then(() => {
          setProjStatus('Project moved to historical archives.')
          if (selectedProject && selectedProject._id === projectId) { setSelectedProject(null); setRecommendations([]); setMissingSkills([]) }
          fetchData()
        })
        .catch(err => console.error("Error archiving project:", err))
        toast.success("Project moved to historical archives.")
    }
  }

  const getSkillBadgeColor = (skill) => {
  const s = skill.toLowerCase();
  if (['react', 'vue', 'nextjs', 'figma', 'flutter'].some(t => s.includes(t))) {
    return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'; // Frontend/Design
  }
  if (['python', 'node', 'java', 'graphql', 'go'].some(t => s.includes(t))) {
    return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'; // Backend/Core
  }
  if (['docker', 'aws', 'kubernetes', 'cloud'].some(t => s.includes(t))) {
    return 'bg-purple-500/10 text-purple-400 border-purple-500/20'; // DevOps/Cloud
  }
  if (['solidity', 'rust', 'cryptography'].some(t => s.includes(t))) {
    return 'bg-amber-500/10 text-amber-400 border-amber-500/20'; // Web3/Security
  }
  return 'bg-blue-500/10 text-blue-300 border-blue-500/10'; // Default
};


  const handleProjectSubmit = (e) => {
    e.preventDefault()
    const skillsArray = reqSkills.split(',').map(s => s.trim()).filter(s => s !== '')
    const payload = { title, description, required_skills: skillsArray, estimated_hours_required: parseInt(hours) || 0, start_date: startDate, end_date: endDate }
    if (editProjId) {
      axios.put(`${import.meta.env.VITE_API_URL}/api/projects/${editProjId}`, payload, getAuthConfig())
        .then(() => { toast.success(`Saved changes to project roadmap: "${title}"`); setProjStatus('Project updated successfully!'); setEditProjId(null); setTitle(''); setDescription(''); setReqSkills(''); setHours(''); fetchData() })
        .catch(() => toast.error("Failed to apply project modifications."))
    } else {
      axios.post(`${import.meta.env.VITE_API_URL}/api/projects`, payload, getAuthConfig())
        .then(() => { toast.success(`Successfully deployed new project pipeline: "${title}" 🚀`); setProjStatus('Project created successfully!'); setTitle(''); setDescription(''); setReqSkills(''); setHours(''); fetchData() })
        .catch(() => toast.error("Failed to register project requirements."))
    }
  }

  const startEditEmployee = (emp) => {
    setEditEmpId(emp._id); setName(emp.name); setEmail(emp.email); setSkills(emp.skills.join(', ')); setExperience(emp.experience_level)
    scrollTo(formsRef)
    toast.info(`Editing profile for ${emp.name}. Scroll down to apply changes.`)
  }

  const startEditProject = (proj) => {
    setEditProjId(proj._id); setTitle(proj.title); setDescription(proj.description); setReqSkills(proj.required_skills.join(', ')); setHours(proj.estimated_hours_required)
    setStartDate(proj.start_date || ''); setEndDate(proj.end_date || '')
    scrollTo(formsRef)
    toast.info(`Editing roadmap for "${proj.title}". Scroll down to apply changes.`)
  }

  const handleFindTalent = (project) => {
    setSelectedProject(project); setRecommendations([]); setMissingSkills([]); setAllocStatus('')
    axios.get(`${import.meta.env.VITE_API_URL}/api/projects/${project._id}/recommendations`, getAuthConfig())
      .then(res => { toast.success(`Successfully fetched recommendations for ${project.title}.`); setRecommendations(res.data.recommendations); setMissingSkills(res.data.missing_skills); setAllocStatus(''); scrollTo(aiRef) })
      .catch(err => toast.error("Failed to fetch project recommendations."))
  }

  const handleAllocate = (emp) => {
    const requestedHours = parseInt(assignHours)
    if (emp.current_allocated_hours + requestedHours > 40) {
      const confirmProceed = window.confirm(`⚠️ Soft Warning: Booking this resource pushes ${emp.name} over the standard 40-hour limit. Proceed anyway?`)
      if (!confirmProceed) return;
    }
    axios.post(`${import.meta.env.VITE_API_URL}/api/allocations`, { employee_id: emp._id, project_id: selectedProject._id, allocated_hours_per_week: requestedHours }, getAuthConfig())
      .then(() => {
        toast.success(`Booked ${emp.name} for ${requestedHours}h/week onto ${selectedProject.title}! 🟢`)
        setAllocStatus('Success! Allocation assigned.')
        fetchData()
        axios.get(`${import.meta.env.VITE_API_URL}/api/projects/${selectedProject._id}/recommendations`).then(res => { setRecommendations(res.data.recommendations); setMissingSkills(res.data.missing_skills) })
      })
      .catch(err => { if (err.response?.data?.error === "mentorship_required") { toast.error(`Mentorship Blocked: ${err.response.data.message} 🛑`) } })
  }

  const inputCls = "w-full px-3 py-2.5 bg-[#0a0a14] text-white border border-white/10 rounded-lg text-sm focus:outline-none focus:border-blue-500 placeholder-gray-600 transition-colors"
  const labelCls = "text-xs text-gray-500 mb-1 block font-medium"

  // ─── LANDING PAGE ───────────────────────────────────────────────────────────
  if (!token && isLandingPage) {
    return (
      <div className="min-h-screen bg-[#080810] text-white font-sans overflow-x-hidden">
        {/* Nav */}
        <nav className="sticky top-0 z-50 flex justify-between items-center px-6 md:px-16 py-4 bg-[#0d0d18]/90 backdrop-blur-md border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🤖</span>
            <span className="text-lg font-black text-white tracking-tight">Smart<span className="text-blue-500">Planner</span></span>
            <span className="hidden md:inline text-[10px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20 font-mono ml-1">AI v2</span>
          </div>
          {/* ⚓ NAVIGATION JUMP-LINKS TRACKER */}
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
            <span onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-white cursor-pointer transition-colors">Features</span>
            <span onClick={() => document.getElementById('workflow')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-white cursor-pointer transition-colors">How it Works</span>
            <span onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-white cursor-pointer transition-colors">Use Cases</span>
          </div>
          
          <div className="flex gap-3">
            <button onClick={() => { setIsLandingPage(false); setIsLoginView(true); }}
              className="text-gray-300 hover:text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-white/5 transition-colors border-none bg-transparent cursor-pointer">Sign In</button>
            <button onClick={() => { setIsLandingPage(false); setIsLoginView(false); }}
              className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-5 py-2 rounded-lg cursor-pointer transition-all shadow-lg shadow-blue-500/25 border-none">Get Started Free →</button>
          </div>
        </nav>

        {/* Hero */}
        {/* ── HERO HEADER: UPDATED FOR PERFECT CENTERING ── */}
        <section className="relative overflow-hidden w-full">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-[-20%] left-[20%] w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px]"></div>
            <div className="absolute top-[10%] right-[10%] w-[400px] h-[400px] bg-violet-600/8 rounded-full blur-[100px]"></div>
          </div>
          
          {/* 🔄 CHANGED: Added flex flex-col items-center here */}
          <div className="relative max-w-6xl mx-auto px-6 py-24 md:py-32 flex flex-col items-center text-center">
            
            {/* 🔄 CHANGED: Added self-center here */}
            <div className="inline-flex items-center gap-2 bg-blue-500/10 text-blue-400 px-4 py-2 rounded-full text-xs font-bold border border-blue-500/20 mb-8 self-center">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
              Next-Gen Human Capital Optimization Platform
            </div>
            
            <h1 className="text-4xl md:text-6xl font-black leading-tight mb-6 tracking-tight text-center">
              Stop Guessing.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-500 to-violet-500">Allocate Smarter.</span>
            </h1>
            
            <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed mb-10 text-center">
              Automate project resource planning, track real-time talent bench capacities, surface skill deficiencies, and lock delivery timelines through AI-weighted recommendation cascades.
            </p>
            
            <div className="flex flex-col sm:flex-row justify-center gap-4 mt-10 mb-16 w-full max-w-md">
              <button onClick={() => { setIsLandingPage(false); setIsLoginView(false); }}
                className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-xl text-base font-bold cursor-pointer transition-all shadow-xl shadow-blue-500/30 border-none">Deploy Your Workspace ➕</button>
              <button onClick={() => { setIsLandingPage(false); setIsLoginView(true); }}
                className="bg-white/5 hover:bg-white/10 text-white border border-white/10 px-8 py-4 rounded-xl text-base font-bold cursor-pointer transition-all">HR Portal Login 🔒</button>
            </div>
            
            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 max-w-md mx-auto w-full">
              {[['98%', 'Allocation Accuracy'], ['3x', 'Faster Planning'], ['40h', 'Weekly Cap Guard']].map(([val, lbl]) => (
                <div key={lbl} className="bg-white/5 border border-white/8 rounded-xl p-4 text-center">
                  <p className="text-2xl font-black text-blue-400">{val}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{lbl}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dashboard Mockup */}
        <section className="max-w-6xl mx-auto px-6 mb-24">
          <div className="relative bg-[#0d0d18] rounded-2xl border border-white/8 shadow-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 bg-[#13131e] border-b border-white/5">
              <span className="w-3 h-3 rounded-full bg-[#ff5f56]"></span>
              <span className="w-3 h-3 rounded-full bg-[#ffbd2e]"></span>
              <span className="w-3 h-3 rounded-full bg-[#27c93f]"></span>
              <div className="flex-1 mx-4 bg-white/5 rounded-md px-3 py-1 text-xs text-gray-600 font-mono">smartplanner.ai/dashboard</div>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[['Global Utilization', '74%', 'border-blue-500'], ['Active Engineers', '12', 'border-emerald-500'], ['Overload Alerts', '2', 'border-red-500']].map(([lbl, val, bdr]) => (
                  <div key={lbl} className={`bg-white/5 rounded-xl p-4 border-t-4 ${bdr}`}>
                    <p className="text-gray-500 text-xs mb-2">{lbl}</p>
                    <p className="text-3xl font-black">{val}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[['Cloud Migration', 'python, react', 65, 'In Progress'], ['Blockchain Ledger', 'solidity, rust', 12, 'Planned'], ['Mobile Redesign', 'figma, flutter', 88, 'In Progress'], ['API Gateway v3', 'node, graphql', 100, 'Completed']].map(([pt, stk, pct, st]) => (
                  <div key={pt} className="bg-white/5 rounded-xl p-3 border border-white/5">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-bold">{pt}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${st === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' : st === 'Planned' ? 'bg-amber-500/20 text-amber-400' : 'bg-blue-500/20 text-blue-400'}`}>{st}</span>
                    </div>
                    <p className="text-gray-600 text-xs mb-2">{stk}</p>
                    <div className="w-full bg-white/5 rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full ${st === 'Completed' ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${pct}%` }}></div>
                    </div>
                    <p className="text-gray-600 text-xs mt-1 text-right">{pct}%</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#080810] to-transparent pointer-events-none"></div>
          </div>
          <p className="text-center text-gray-600 text-xs mt-4 italic">Live dashboard preview — your actual data populates here after login</p>
        </section>

        {/* Features */}
        {/* ── FEATURES SECTION: UPDATED FOR BALANCE ── */}
        <section id="features" className="max-w-6xl mx-auto px-6 mb-24 w-full flex flex-col items-center">
          
          {/* 🔄 CHANGED: Added flex flex-col items-center to the title header block */}
          <div className="text-center mb-14 flex flex-col items-center justify-center">
            <p className="text-blue-400 text-sm font-bold uppercase tracking-widest mb-3 text-center">Platform Capabilities</p>
            <h2 className="text-3xl md:text-4xl font-black text-center">Everything your HR team needs</h2>
            <p className="text-gray-500 mt-3 max-w-xl mx-auto text-center">Built for modern agency workflows where speed, accuracy, and visibility are non-negotiable.</p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 w-full">
            {[
              ['🛰️', 'AI Stack Matching', 'Ranks engineers by skill overlap, experience, and available hours instantly.', 'from-blue-500/10 to-transparent'],
              ['🛡️', 'Mentorship Guardrails', 'Blocks unassisted junior assignments at database level before they slip.', 'from-violet-500/10 to-transparent'],
              ['📉', 'Skill Gap Analysis', 'Surfaces training gaps when project demands exceed current agency coverage.', 'from-amber-500/10 to-transparent'],
              ['📋', 'Bench Intelligence', 'Segments talent into idle, optimal, and overloaded tiers for instant reads.', 'from-emerald-500/10 to-transparent'],
              ['📅', 'Timeline Tracking', 'Date-bound projects with visual progress and start/end milestones.', 'from-cyan-500/10 to-transparent'],
              ['⚠️', 'Overload Warnings', 'Intercepts planning errors before they become burnout incidents.', 'from-red-500/10 to-transparent'],
              ['📁', 'Archive & Restore', 'Full history — archive completed projects, restore with one click.', 'from-gray-500/10 to-transparent'],
              ['📊', 'CSV Export', 'One-click agency resource forecast for stakeholder reporting.', 'from-green-500/10 to-transparent'],
            ].map(([icon, feat, desc, grad]) => (
              <div key={feat} className={`bg-gradient-to-b ${grad} border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-colors text-left`}>
                <span className="text-2xl mb-3 block">{icon}</span>
                <h3 className="font-bold text-white mb-2 text-sm">{feat}</h3>
                <p className="text-gray-500 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="workflow" className="max-w-4xl mx-auto px-6 mb-24">
          <div className="text-center mb-12">
            <p className="text-blue-400 text-sm font-bold uppercase tracking-widest mb-3">Workflow</p>
            <h2 className="text-3xl font-black">Three steps to optimized teams</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              ['01', 'Register Your Team', 'Add employees with skills and experience. The system builds a live capacity map automatically.', '🧑‍💼'],
              ['02', 'Create Projects', 'Define projects with required skills, hours, and dates. Track status as they progress.', '📋'],
              ['03', 'Let AI Match', 'Click "Match Talent Stack" — the engine ranks best-fit engineers by skill overlap and availability.', '🤖'],
            ].map(([num, step, desc, icon]) => (
              <div key={step} className="relative bg-[#0d0d18] border border-white/8 rounded-2xl p-6">
                <div className="text-5xl font-black text-white/5 absolute top-4 right-5 select-none">{num}</div>
                <span className="text-3xl mb-4 block">{icon}</span>
                <h3 className="font-bold text-white mb-2">{step}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Testimonial-style trust bar */}
        <section className="max-w-5xl mx-auto px-6 mb-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              ['"Finally a tool that prevents over-booking. Our burnout rate dropped noticeably in the first quarter."', 'Sarah K.', 'Head of Delivery, TechAgency'],
              ['"The AI matching is surprisingly accurate — it picks engineers I would have chosen myself, but in seconds."', 'Raj M.', 'Engineering Manager, DevStudio'],
              ['"Bench visibility alone was worth the switch. We stopped paying for idle engineers we forgot about."', 'Priya L.', 'HR Director, CloudFirm'],
            ].map(([quote, author, role]) => (
              <div key={author} className="bg-[#0d0d18] border border-white/5 rounded-2xl p-6">
                <p className="text-gray-400 text-sm leading-relaxed mb-4 italic">{quote}</p>
                <div>
                  <p className="text-white font-bold text-sm">{author}</p>
                  <p className="text-gray-600 text-xs">{role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-3xl mx-auto px-6 mb-24 text-center">
          <div className="bg-gradient-to-br from-blue-600/20 to-violet-600/10 border border-blue-500/20 rounded-3xl p-12">
            <h2 className="text-3xl font-black mb-4">Ready to fix your resource chaos?</h2>
            <p className="text-gray-400 mb-8">Join HR teams who've eliminated bench waste and project overruns with intelligent allocation.</p>
            <button onClick={() => { setIsLandingPage(false); setIsLoginView(false); }}
              className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-4 rounded-xl text-base font-bold cursor-pointer transition-all shadow-xl shadow-blue-500/30 border-none">
              Start Free Today →
            </button>
          </div>
        </section>

        <footer className="border-t border-white/5 py-8 text-center text-gray-600 text-xs">
          © 2026 SmartPlanner AI Systems Corp. Internal Management Suite Infrastructure. All rights reserved.
        </footer>
      </div>
    )
  }

  // ─── AUTH GATEWAY ───────────────────────────────────────────────────────────
  if (!token && !isLandingPage) {
    return (
      <div className="min-h-screen bg-[#080810] flex items-center justify-center font-sans text-white px-4">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-[30%] left-[30%] w-[500px] h-[500px] bg-blue-600/8 rounded-full blur-[100px]"></div>
        </div>
        <div className="relative w-full max-w-md bg-[#0d0d18] p-8 rounded-2xl shadow-2xl border border-white/8">
          <span onClick={() => setIsLandingPage(true)} className="text-gray-500 text-xs cursor-pointer font-semibold inline-flex items-center gap-1 mb-6 hover:text-white transition-colors">← Return to Home</span>
          <div className="text-center mb-7">
            <span className="text-4xl block mb-3">🤖</span>
            <h2 className="text-2xl font-black">SmartPlanner AI</h2>
            <p className="text-gray-500 text-sm mt-1">{isLoginView ? 'HR Personnel Login' : 'Create HR Manager Profile'}</p>
          </div>
          <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4">
            {!isLoginView && (
              <div>
                <label className={labelCls}>Full Name</label>
                <input type="text" value={authFormName} onChange={e => setAuthFormName(e.target.value)} required placeholder="Your full name" className={inputCls} />
              </div>
            )}
            <div>
              <label className={labelCls}>Email Address</label>
              <input type="email" value={authFormEmail} onChange={e => setAuthFormEmail(e.target.value)} required placeholder="you@company.com" className={inputCls} />
            </div>
            <div className="relative">
  <label className={labelCls}>Password</label>
  <input type={showPassword ? "text" : "password"} value={authFormPassword} onChange={e => setAuthFormPassword(e.target.value)} required placeholder="••••••••" className={inputCls} />
  <span 
    onClick={() => setShowPassword(!showPassword)} 
    className="absolute right-3 top-8 text-gray-500 hover:text-white cursor-pointer select-none text-xs font-semibold"
  >
    {showPassword ? "HIDE 👁️" : "SHOW 👁️"}
  </span>
</div>
            {authError && <p className="text-red-400 text-xs text-center bg-red-500/10 py-2 rounded-lg">{authError}</p>}
            <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-sm cursor-pointer transition-all shadow-lg shadow-blue-500/20 border-none mt-1">
              {isLoginView ? 'Log In Securely 🔒' : 'Register Account ✅'}
            </button>
          </form>
          <p className="text-center text-xs text-gray-500 mt-5">
            {isLoginView ? "Don't have an HR profile?" : "Already have an account?"}
            <span onClick={() => { setIsLoginView(!isLoginView); setAuthError(''); }} className="text-blue-400 ml-1.5 cursor-pointer font-bold hover:underline">
              {isLoginView ? 'Sign Up' : 'Log In'}
            </span>
          </p>
        </div>
      </div>
    )
  }

  // ─── MAIN DASHBOARD ─────────────────────────────────────────────────────────
  const navTabs = [
    { id: 'overview', label: 'Overview', icon: '📊', ref: null },
    { id: 'forms', label: 'Add / Edit', icon: '➕', ref: formsRef },
    { id: 'projects', label: 'Projects', icon: '📋', ref: projectsRef },
    { id: 'staff', label: 'Staff', icon: '👥', ref: staffRef },
    { id: 'archives', label: 'Archives', icon: '📁', ref: archivesRef },
  ]

  return (
    <div className="min-h-screen bg-[#080810] text-white font-sans">

      {/* ── Top Nav ── */}
      <header className="sticky top-0 z-50 bg-[#0d0d18]/95 backdrop-blur-md border-b border-white/5">
        <div className="max-w-[1400px] mx-auto px-4 md:px-6 flex items-center justify-between h-14 gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-lg font-black">🤖 Smart<span className="text-blue-500">Planner</span></span>
            <span className="hidden md:inline text-[10px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20 font-mono">AI</span>
          </div>
          {/* Desktop tabs */}
          <nav className="hidden lg:flex items-center gap-1 flex-1 justify-center">
            {navTabs.map(tab => (
              <button key={tab.id} onClick={() => { setActiveTab(tab.id); if (tab.ref) scrollTo(tab.ref); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border-none transition-all ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'bg-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}>
                <span>{tab.icon}</span><span className="hidden xl:inline">{tab.label}</span>
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex text-xs text-gray-400 bg-white/5 px-3 py-1.5 rounded-full border border-white/5 items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <strong className="text-blue-400">{authName}</strong>
            </div>
            <button onClick={handleExportCSV} className="hidden sm:flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg cursor-pointer font-bold text-xs transition-colors border-none">
              <span>📊</span><span className="hidden md:inline">Export CSV</span>
            </button>
            <button onClick={handleLogout} className="bg-red-600/70 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg cursor-pointer font-bold text-xs transition-colors border-none">🚪</button>
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="lg:hidden bg-white/5 hover:bg-white/10 text-white px-2.5 py-1.5 rounded-lg cursor-pointer font-bold text-sm transition-colors border-none">
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>
        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0d0d18] border-t border-white/5 px-4 py-3 grid grid-cols-5 gap-2">
            {navTabs.map(tab => (
              <button key={tab.id} onClick={() => { setActiveTab(tab.id); if (tab.ref) scrollTo(tab.ref); setMobileMenuOpen(false); }}
                className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg text-xs font-semibold cursor-pointer border-none transition-all ${activeTab === tab.id ? 'bg-blue-600 text-white' : 'bg-white/5 text-gray-400'}`}>
                <span className="text-base">{tab.icon}</span>
                <span className="text-[10px]">{tab.label}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="max-w-[1400px] mx-auto px-4 md:px-6 py-6 space-y-8">

        {/* Welcome */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-gradient-to-r from-blue-600/15 to-violet-600/10 border border-blue-500/15 rounded-2xl px-6 py-4">
          <div>
            <h2 className="text-lg font-black">Welcome back, {authName}! 👋</h2>
            <p className="text-gray-500 text-sm mt-0.5">Internal Agency Resource Dashboard</p>
          </div>
          <button onClick={handleExportCSV} className="sm:hidden bg-emerald-600 text-white px-4 py-2 rounded-lg cursor-pointer font-bold text-xs border-none">📊 Export CSV</button>
        </div>

        {/* ── Metric Cards ── */}
        <section>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Global Utilization', value: `${globalUtilizationRate}%`, sub: `${totalAllocatedHours} / ${totalMaxCapacity} hours booked`, color: 'border-blue-500', pct: globalUtilizationRate, barColor: 'from-blue-500 to-blue-400' },
              { label: 'Active Talent Pool', value: String(employees.length), sub: 'Total registered personnel', color: 'border-emerald-500', pct: null },
              { label: 'Overallocated Alerts', value: String(overallocatedStaff.length), sub: 'Exceeding 40 hours/week cap', color: 'border-red-500', pct: null, red: overallocatedStaff.length > 0 },
            ].map(card => (
              <div key={card.label} className={`bg-[#0d0d18] rounded-2xl p-5 text-center border-t-4 ${card.color} shadow-xl border-x border-b border-white/5`}>
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest mb-3">{card.label}</p>
                <p className={`text-5xl font-black mb-1 ${card.red ? 'text-red-400' : 'text-white'}`}>{card.value}</p>
                {card.pct !== null && (
                  <div className="w-full bg-white/5 rounded-full h-2 mt-3 overflow-hidden">
                    <div className={`h-2 rounded-full bg-gradient-to-r ${card.barColor}`} style={{ width: `${card.pct}%` }}></div>
                  </div>
                )}
                <p className="text-gray-600 text-xs mt-2">{card.sub}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Bench Segmentation ── */}
        <section className="bg-[#0d0d18] rounded-2xl border border-white/5 shadow-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5 flex items-center gap-3">
            <div className="w-1 h-6 bg-amber-400 rounded-full"></div>
            <h3 className="font-bold text-base">📋 Strategic Workspace Bench Segmentation</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/5">
            {[
              { dot: 'bg-red-500', title: 'Idle Bench Pool', count: completelyBenchStaff.length, titleColor: 'text-red-400', badgeColor: 'bg-red-500/10 text-red-400', empty: 'No employees completely unassigned.', names: completelyBenchStaff.map(e => e.name).join(', '), note: 'Incurring non-billable bench costs' },
              { dot: 'bg-emerald-500', title: 'Optimized Allocations', count: partiallyAssignedStaff.length, titleColor: 'text-emerald-400', badgeColor: 'bg-emerald-500/10 text-emerald-400', empty: 'No employees optimally assigned.', names: partiallyAssignedStaff.map(e => e.name).join(', '), note: 'Balanced load <= 40 hours/week' },
              { dot: 'bg-amber-500', title: 'Critical Overload Risks', count: overallocatedStaff.length, titleColor: 'text-amber-400', badgeColor: 'bg-amber-500/10 text-amber-400', empty: 'No resource crunch risks flagged.', names: overallocatedStaff.map(e => e.name).join(', '), note: 'High burnout vulnerability profiles' },
            ].map(seg => (
              <div key={seg.title} className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className={`w-2.5 h-2.5 rounded-full ${seg.dot}`}></span>
                  <h5 className={`${seg.titleColor} font-bold text-sm`}>{seg.title}</h5>
                  <span className={`ml-auto ${seg.badgeColor} text-xs px-2 py-0.5 rounded-full font-bold`}>{seg.count}</span>
                </div>
                <p className="text-gray-400 text-xs leading-relaxed">{seg.count === 0 ? seg.empty : seg.names}</p>
                <p className="text-gray-600 text-xs mt-3">{seg.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Forms ── */}
        <section ref={formsRef} className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-1 h-6 bg-blue-500 rounded-full"></div>
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Add &amp; Edit Records</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Employee Form */}
            <div className={`bg-[#0d0d18] rounded-2xl border shadow-xl overflow-hidden transition-all ${editEmpId ? 'border-amber-500/50 shadow-amber-500/5' : 'border-white/5'}`}>
  <div className={`px-6 py-4 border-b flex justify-between items-center ${editEmpId ? 'border-amber-500/20 bg-amber-500/5' : 'border-white/5 bg-blue-600/5'}`}>
    <h3 className="font-bold text-sm">{editEmpId ? '📝 Edit Employee Profile' : '➕ Add New Employee'}</h3>
    {editEmpId && <span className="bg-amber-400 text-black text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">Active Edit</span>}
  </div>
              <div className="p-6">
                <form onSubmit={handleEmployeeSubmit} className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div><label className={labelCls}>Full Name</label><input type="text" placeholder="e.g. Alice Chen" value={name} onChange={e => setName(e.target.value)} required className={inputCls} /></div>
                    <div><label className={labelCls}>Email Address</label><input type="email" placeholder="alice@company.com" value={email} onChange={e => setEmail(e.target.value)} required className={inputCls} /></div>
                  </div>
                  <div><label className={labelCls}>Skills <span className="text-gray-600">(comma separated)</span></label><input type="text" placeholder="react, python, docker" value={skills} onChange={e => setSkills(e.target.value)} required className={inputCls} /></div>
                  <div><label className={labelCls}>Experience Level</label>
                    <select value={experience} onChange={e => setExperience(e.target.value)} className={inputCls}>
                      <option value="Junior">Junior</option><option value="Intermediate">Intermediate</option><option value="Senior">Senior</option>
                    </select>
                  </div>
                  <div className="flex gap-3 mt-1">
                    <button type="submit" className={`flex-1 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition-all border-none shadow-lg ${editEmpId ? 'bg-amber-400 text-black hover:bg-amber-300' : 'bg-blue-600 text-white hover:bg-blue-500 shadow-blue-500/20'}`}>
                      {editEmpId ? '✅ Update Profile' : '💾 Save Employee'}
                    </button>
                    {editEmpId && <button type="button" onClick={() => { setEditEmpId(null); setName(''); setEmail(''); setSkills(''); }} className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-gray-400 text-xs rounded-xl cursor-pointer border border-white/10 transition-colors font-semibold">Cancel</button>}
                  </div>
                </form>
                {empStatus && <p className="text-emerald-400 text-sm mt-3 bg-emerald-500/10 px-3 py-2 rounded-lg">{empStatus}</p>}
              </div>
            </div>
            {/* Project Form */}
            <div className={`bg-[#0d0d18] rounded-2xl border shadow-xl overflow-hidden transition-all ${editProjId ? 'border-amber-500/50 shadow-amber-500/5' : 'border-white/5'}`}>
              <div className={`px-6 py-4 border-b flex justify-between items-center ${editProjId ? 'border-amber-500/20 bg-amber-500/5' : 'border-white/5 bg-emerald-600/5'}`}>
                <h3 className="font-bold text-sm">{editProjId ? '📝 Edit Project Details' : '➕ Create New Project'}</h3>
                {editProjId && (
                  <span className="bg-amber-400 text-black text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                    Active Edit
                  </span>
                )}
              </div>
              <div className="p-6">
                <form onSubmit={handleProjectSubmit} className="flex flex-col gap-3">
                  <div><label className={labelCls}>Project Title</label><input type="text" placeholder="e.g. Mobile App Redesign" value={title} onChange={e => setTitle(e.target.value)} required className={inputCls} /></div>
                  <div><label className={labelCls}>Description</label><textarea placeholder="Brief project overview..." value={description} onChange={e => setDescription(e.target.value)} required className={`${inputCls} h-16 resize-none`} /></div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div><label className={labelCls}>Required Skills</label><input type="text" placeholder="react, node, aws" value={reqSkills} onChange={e => setReqSkills(e.target.value)} required className={inputCls} /></div>
                    <div><label className={labelCls}>Estimated Hours</label><input type="number" placeholder="80" value={hours} onChange={e => setHours(e.target.value)} required className={inputCls} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className={labelCls}>📅 Start Date</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required className={inputCls} /></div>
                    <div><label className={labelCls}>🏁 End Date</label><input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required className={inputCls} /></div>
                  </div>
                  <div className="flex gap-3 mt-1">
                    <button type="submit" className={`flex-1 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition-all border-none shadow-lg ${editProjId ? 'bg-amber-400 text-black hover:bg-amber-300' : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-emerald-500/20'}`}>
                      {editProjId ? '✅ Update Project' : '🚀 Create Project'}
                    </button>
                    {editProjId && <button type="button" onClick={() => { setEditProjId(null); setTitle(''); setDescription(''); setReqSkills(''); setHours(''); }} className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-gray-400 text-xs rounded-xl cursor-pointer border border-white/10 transition-colors font-semibold">Cancel</button>}
                  </div>
                </form>
                {projStatus && <p className="text-emerald-400 text-sm mt-3 bg-emerald-500/10 px-3 py-2 rounded-lg">{projStatus}</p>}
              </div>
            </div>
          </div>
        </section>

        {/* ── Projects + AI Side by Side (wide layout) ── */}
        <section ref={projectsRef} className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-1 h-6 bg-emerald-500 rounded-full"></div>
            <h2 className="font-bold text-base">📋 Project Board &amp; AI Engine</h2>
            <span className="ml-auto text-xs text-gray-600 hidden sm:block">Click "Match Talent Stack" → activates AI Engine panel</span>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {/* Projects — 2/3 width */}
            <div className="xl:col-span-2 bg-[#0d0d18] rounded-2xl border border-white/5 shadow-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
                <h3 className="font-bold text-sm">Project Execution Progress</h3>
                <span className="text-xs text-gray-600 bg-white/5 px-2 py-1 rounded-lg">{projects.filter(p => p.status !== 'Archived').length} active</span>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[680px] overflow-y-auto">
                {projects.filter(proj => proj.status !== 'Archived').map(proj => {
                  const bookedHours = proj.total_allocated_hours || 0;
                  const progressPercent = proj.estimated_hours_required > 0 ? Math.min(Math.round((bookedHours / proj.estimated_hours_required) * 100), 100) : 0;
                  const isSelected = selectedProject?._id === proj._id;
                  return (
                    <div key={proj._id} className={`rounded-xl p-4 border transition-all ${isSelected ? 'border-blue-500 bg-blue-500/5' : 'border-white/5 bg-white/2 hover:border-white/10'}`}>
                      <div className="flex justify-between items-start gap-2 mb-3">
                        <h4 className="font-bold text-sm leading-snug flex-1">{proj.title}</h4>
                        <div className="flex items-center gap-1 flex-wrap justify-end shrink-0">
                          {proj.status === 'Completed' && (
                            <button onClick={() => handleArchiveProject(proj._id)} className="bg-gray-700 hover:bg-gray-600 text-white border-none rounded-lg px-2 py-1 text-xs font-bold cursor-pointer transition-colors">Archive 📁</button>
                          )}
                          <button onClick={() => startEditProject(proj)} className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-1 rounded-lg text-xs cursor-pointer hover:bg-amber-500/20 transition-colors">Edit ✏️</button>
                          <select value={proj.status || "In Progress"} onChange={(e) => handleStatusChange(proj._id, e.target.value)}
                            className={`bg-[#1a1a28] border border-white/10 rounded-lg px-2 py-1 text-xs font-bold cursor-pointer ${proj.status === 'Completed' ? 'text-emerald-400' : proj.status === 'Planned' ? 'text-amber-400' : 'text-blue-400'}`}>
                            <option value="Planned">Planned</option><option value="In Progress">In Progress</option><option value="Completed">Completed ✅</option>
                          </select>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-bold mb-3 ${proj.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-400' : proj.status === 'Planned' ? 'bg-amber-500/15 text-amber-400' : 'bg-blue-500/15 text-blue-400'}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>{proj.status || 'In Progress'}
                      </span>
                      <div className="flex flex-wrap gap-3 text-xs text-gray-500 mb-2">
                        <span>📅 <strong className="text-gray-400">Start:</strong> {proj.start_date || "Not set"}</span>
                        <span>🏁 <strong className="text-gray-400">End:</strong> {proj.end_date || "Not set"}</span>
                      </div>
                      <p className="text-gray-500 text-xs mt-3 mb-3 line-clamp-2">{proj.description}</p>
                      <div className="flex flex-wrap gap-1.5 mt-3 mb-3">
                        {proj.required_skills.map((sk, i) => (
  <span 
    key={i} 
    className={`inline-block border text-xs px-2 py-0.5 rounded-md font-medium transition-colors ${getSkillBadgeColor(sk)}`}
  >
    {sk}
  </span>
))}
                      </div>
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>Resource Progress</span>
                        <span className="font-semibold text-gray-400">{bookedHours} / {proj.estimated_hours_required} hrs <span className="text-blue-400">({progressPercent}%)</span></span>
                      </div>
                      <div className="w-full bg-white/5 rounded-full h-2 mb-3 overflow-hidden">
                        <div className={`h-2 rounded-full transition-all ${proj.status === 'Completed' ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : 'bg-gradient-to-r from-blue-600 to-blue-400'}`} style={{ width: `${progressPercent}%` }}></div>
                      </div>
                      {proj.status !== 'Completed' && (
                        <button onClick={() => handleFindTalent(proj)} className="w-full bg-blue-600 hover:bg-blue-500 text-white border-none py-2 rounded-lg cursor-pointer text-xs font-bold transition-all shadow-lg shadow-blue-500/15">Match Talent Stack 🔍</button>
                      )}
                    </div>
                  );
                })}
                {projects.filter(p => p.status !== 'Archived').length === 0 && (
  <div className="col-span-2 border border-dashed border-white/5 bg-white/2 rounded-2xl py-16 flex flex-col items-center justify-center text-center gap-2">
    <span className="text-4xl opacity-40">📋</span>
    <p className="text-gray-400 font-bold text-sm">Active Execution Board Clear</p>
    <p className="text-gray-600 text-xs max-w-xs">No project pipelines currently running. Deploy a fresh requirement framework to begin tracking metrics.</p>
  </div>
)}
              </div>
            </div>

            {/* AI Engine — 1/3 width */}
            <div ref={aiRef} className="scroll-mt-20 bg-[#0d0d18] rounded-2xl border border-white/5 shadow-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-white/5 bg-gradient-to-r from-violet-600/10 to-transparent">
                <h3 className="font-bold text-sm">🤖 AI Allocation Engine</h3>
              </div>
              <div className="p-5">
                {selectedProject ? (
                  <div className="flex flex-col gap-4">
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3">
                      <p className="text-xs text-gray-500 mb-0.5">Targeting project</p>
                      <p className="text-emerald-400 font-bold text-sm">{selectedProject.title}</p>
                    </div>
                    {missingSkills.length > 0 && (
                      <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-xl text-xs">
                        <p className="text-red-400 font-bold mb-1">❌ Talent Gap Alert</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {missingSkills.map(sk => <span key={sk} className="bg-red-500/20 text-red-300 px-2 py-0.5 rounded text-xs font-bold">{sk}</span>)}
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-3 bg-white/3 border border-white/5 rounded-xl px-4 py-3">
                      <label className="text-xs text-gray-400 font-semibold shrink-0">Weekly Load (hrs)</label>
                      <input type="number" value={assignHours} onChange={e => setAssignHours(e.target.value)} className="flex-1 min-w-0 px-2 py-1.5 bg-[#0a0a14] text-white border border-white/10 rounded-lg text-sm focus:outline-none focus:border-blue-500 text-center font-bold" />
                    </div>
                    {allocStatus && (
                      <div className={`text-xs px-3 py-2 rounded-lg ${allocStatus.startsWith('❌') ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'}`}>{allocStatus}</div>
                    )}
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                      <p className="text-xs text-gray-600 font-semibold uppercase tracking-widest">{recommendations.length} Match{recommendations.length !== 1 ? 'es' : ''} Found</p>
                      {recommendations.length === 0 ? (
                        <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl text-amber-300 text-xs text-center"><p className="text-2xl mb-2">⚠️</p>No available personnel match this skill stack with unbooked slots.</div>
                      ) : recommendations.map(emp => (
                        <div key={emp._id} className="bg-[#1a1a28] border border-emerald-500/20 p-4 rounded-xl">
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <strong className="text-sm block truncate">{emp.name}</strong>
                              <div className="flex flex-wrap gap-1 mt-1.5 mb-1">
                                {emp.matching_skills.map(sk => (
  <span 
    key={sk} 
    className={`text-[11px] px-1.5 py-0.5 rounded border font-medium ${getSkillBadgeColor(sk)}`}
  >
    {sk}
  </span>
))}
                              </div>
                              <p className="text-emerald-400 text-xs font-bold">{emp.available_hours}h available</p>
                            </div>
                            <button onClick={() => handleAllocate(emp)} className="shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white border-none px-3 py-2 rounded-lg cursor-pointer text-xs font-bold transition-colors">Book</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-3xl">🤖</div>
                    <div>
                      <p className="text-white font-bold text-sm mb-1">AI Engine Ready</p>
                      <p className="text-gray-600 text-xs max-w-[180px] leading-relaxed">Select a project and click "Match Talent Stack" to find the best engineers.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── Staff Directory (full-width card grid) ── */}
        <section ref={staffRef} className="scroll-mt-20">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-1 h-6 bg-blue-500 rounded-full"></div>
              <h2 className="font-bold text-base">👥 Staff Directory &amp; Capacity</h2>
            </div>
            <span className="text-xs text-gray-600 bg-white/5 px-3 py-1 rounded-full border border-white/5">{employees.length} employees</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {employees.map(emp => {
              const freeHours = 40 - emp.current_allocated_hours;
              const pct = Math.min(100, Math.round((emp.current_allocated_hours / 40) * 100));
              const isOver = freeHours < 0;
              return (
                <div key={emp._id} className={`bg-[#0d0d18] rounded-2xl border overflow-hidden shadow-xl ${isOver ? 'border-red-500/30' : 'border-white/5'}`}>
                  <div className={`px-5 py-4 border-b ${isOver ? 'border-red-500/20 bg-red-500/5' : 'border-white/5'}`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <strong className="text-base block">{emp.name}</strong>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold mt-1 inline-block ${emp.experience_level === 'Senior' ? 'bg-violet-500/15 text-violet-400' : emp.experience_level === 'Junior' ? 'bg-blue-500/15 text-blue-400' : 'bg-amber-500/15 text-amber-400'}`}>
                          {emp.experience_level}
                        </span>
                      </div>
                      <button onClick={() => startEditEmployee(emp)} className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-1 rounded-lg text-xs cursor-pointer hover:bg-amber-500/20 transition-colors shrink-0">Edit ✏️</button>
                    </div>
                  </div>
                  <div className="px-5 py-4">
                    <div className="flex flex-wrap gap-1 mb-4">
                      {emp.skills.map(sk => (
  <span key={sk} className={`text-xs px-2 py-0.5 rounded-full border font-medium ${getSkillBadgeColor(sk)}`}>
    {sk}
  </span>
))}
                    </div>
                    <div className="mb-1 flex justify-between items-center">
                      <span className="text-xs text-gray-600">Capacity used</span>
                      <span className={`text-xs font-bold ${isOver ? 'text-red-400' : 'text-emerald-400'}`}>{freeHours < 0 ? `${Math.abs(freeHours)}h over` : `${freeHours}h free`}</span>
                    </div>
                    <div className="w-full bg-white/5 rounded-full h-2 mb-4 overflow-hidden">
                      <div className={`h-2 rounded-full transition-all ${isOver ? 'bg-gradient-to-r from-red-500 to-red-400' : pct > 75 ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-blue-600 to-blue-400'}`} style={{ width: `${Math.min(100, pct)}%` }}></div>
                    </div>
                    <p className="text-xs text-gray-500 font-semibold mb-2">Active Roles</p>
                    {emp.assigned_projects && emp.assigned_projects.length > 0 ? (
                      <div className="space-y-1.5">
                        {emp.assigned_projects.map((projStr, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-white/3 border border-white/5 px-3 py-2 rounded-lg gap-2">
                            <span className="text-white text-xs flex-1 min-w-0 truncate">{projStr}</span>
                            <button onClick={() => handleRemoveAllocation(emp._id, projStr)} className="bg-red-600 hover:bg-red-500 text-white border-none rounded-md px-2 py-0.5 cursor-pointer text-xs transition-colors shrink-0">Release</button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-700 text-xs italic">None — currently on bench</p>
                    )}
                  </div>
                </div>
              );
            })}
            {employees.length === 0 && (
              <div className="col-span-full text-center py-16 text-gray-600"><p className="text-4xl mb-3">👥</p><p className="text-sm">No employees yet. Add one using the form above.</p></div>
            )}
          </div>
        </section>

        {/* ── Historical Archives ── */}
        <section ref={archivesRef} className="scroll-mt-20 bg-[#0d0d18] rounded-2xl border border-white/5 shadow-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5 flex items-center gap-3">
            <h3 className="font-bold text-sm flex items-center gap-3">
              📁 Historical Project Archives
              <span className="bg-white/5 text-gray-400 text-xs px-2 py-0.5 rounded-full border border-white/5">{projects.filter(p => p.status === 'Archived').length} records</span>
            </h3>
          </div>
          <div className="p-6">
            {projects.filter(p => p.status === 'Archived').length === 0 ? (
  <div className="w-full border border-dashed border-white/5 bg-white/2 rounded-2xl py-12 flex flex-col items-center justify-center text-center gap-2">
    <span className="text-3xl opacity-40">🗄️</span>
    <p className="text-gray-400 font-bold text-sm">Historical Index Clear</p>
    <p className="text-gray-600 text-xs max-w-xs">No records currently archived in historical index collections.</p>
  </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {projects.filter(proj => proj.status === 'Archived').map(proj => (
                  <div key={proj._id} className="bg-white/3 p-5 rounded-xl border border-white/5 opacity-70 hover:opacity-100 transition-opacity">
                    <div className="flex justify-between items-start mb-3">
                      <strong className="text-gray-500 line-through text-sm leading-snug flex-1 mr-3">{proj.title}</strong>
                      <button onClick={() => handleUnarchiveProject(proj._id)} className="bg-blue-600 hover:bg-blue-500 text-white border-none rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors shrink-0">Restore 🔄</button>
                    </div>
                    <p className="text-gray-600 text-xs mb-3">{proj.description}</p>
                    <div className="flex flex-wrap gap-1 mb-3">
                      {proj.required_skills.map(sk => <span key={sk} className="bg-white/5 text-gray-600 text-xs px-2 py-0.5 rounded-full">{sk}</span>)}
                    </div>
                    <p className="text-gray-700 text-xs">{proj.estimated_hours_required} total resource hours</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

      </main>

      <footer className="border-t border-white/5 mt-8 py-5 text-center text-gray-700 text-xs">
        SmartPlanner AI — Internal Agency Resource Dashboard · © 2026
      </footer>
    </div>
  )
}

export default App