/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Brain, Sparkles, TrendingUp, Search, Users, Settings, CreditCard,
  Layers, Lock, Mail, ArrowRight, Trash, RefreshCw, Play, CheckCircle2,
  AlertTriangle, Send, MessageSquare, HelpCircle, X, ChevronRight,
  Download, User, DollarSign, Award, Terminal, ShieldCheck, BarChart3, Clock, HelpCircle as HelpIcon,
  Cpu, LogOut, Copy, Archive
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, RadialBarChart, RadialBar, Legend
} from 'recharts';
import { Project, User as AuthUser, Message, AdminAnalytics, SupportTicket } from './types';

export default function App() {
  // Global States
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  
  // UI & Active Tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'research' | 'competitors' | 'pricing' | 'mvp' | 'marketing' | 'finance' | 'pitch' | 'score'>('overview');
  const [showAdmin, setShowAdmin] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  // Form Inputs
  const [ideaText, setIdeaText] = useState('');
  const [projectName, setProjectName] = useState('');
  const [projectIndustry, setProjectIndustry] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  
  // Auth Form Input
  const [authEmail, setAuthEmail] = useState('');
  const [authName, setAuthName] = useState('');
  const [authIsSignUp, setAuthIsSignUp] = useState(false);
  const [authPassword, setAuthPassword] = useState('password123');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Support Form Input
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');

  // Premium SaaS Interactive States
  const [sharedProjectId, setSharedProjectId] = useState<string | null>(null);
  const [publicProject, setPublicProject] = useState<Project | null>(null);
  const [teamInvitedEmail, setTeamInvitedEmail] = useState('');
  const [teamInvitedRole, setTeamInvitedRole] = useState<'admin' | 'editor' | 'viewer'>('editor');
  const [collaboratorInvites, setCollaboratorInvites] = useState<{ email: string; role: string; status: string }[]>(() => {
    const saved = localStorage.getItem('founder_invites');
    return saved ? JSON.parse(saved) : [
      { email: 'marcus@aifounder.com', role: 'advisor', status: 'Accepted' },
      { email: 'developer@aifounder.com', role: 'editor', status: 'Pending Invite' }
    ];
  });
  const [projectComments, setProjectComments] = useState<{ id: string; authorName: string; authorAvatar: string; content: string; createdAt: string }[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [editProjectModal, setEditProjectModal] = useState(false);
  const [editProjectName, setEditProjectName] = useState('');
  const [editProjectIdea, setEditProjectIdea] = useState('');
  const [editProjectIndustry, setEditProjectIndustry] = useState('');
  
  // High-fidelity Calculators
  const [calculatorRunwayCash, setCalculatorRunwayCash] = useState(120000);
  const [calculatorBreakEvenPrice, setCalculatorBreakEvenPrice] = useState(99);
  const [investorMultipleSlider, setInvestorMultipleSlider] = useState(8);
  const [investorEquityAsk, setInvestorEquityAsk] = useState(15);
  const [elevatorPitchGenerated, setElevatorPitchGenerated] = useState('');
  
  // Orchestration status trackers
  const [pipelineLogs, setPipelineLogs] = useState<string[]>([]);
  const [pipelineProgress, setPipelineProgress] = useState(0); // 0-100%
  const [pipelineActive, setPipelineActive] = useState(false);

  // Admin Data Live Pools
  const [adminStats, setAdminStats] = useState<AdminAnalytics | null>(null);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);

  // Auto Scroll Chat
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Load Initial Configurations and Sample Data on startup
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    if (shareId) {
      setSharedProjectId(shareId);
      fetchPublicProject(shareId);
    } else {
      fetchUserSession();
      reloadProjectsList();
      fetchAdminAnalytics();
    }
  }, []);

  const fetchPublicProject = async (id: string) => {
    try {
      const res = await fetch(`/api/public/projects/${id}`);
      const data = await res.json();
      if (data && !data.error) {
        setPublicProject(data);
        setSelectedProject(data);
      } else {
        alert("Public report is currently unavailable or set to private.");
      }
    } catch (err) {
      console.warn("Public project retrieve error:", err);
    }
  };

  const fetchProjectComments = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}/comments`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setProjectComments(data);
      }
    } catch (err) {
      console.warn("Error fetching comments:", err);
    }
  };

  const fetchProjectInvites = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}/invites`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setCollaboratorInvites(data);
      }
    } catch (err) {
      console.warn("Error fetching invites:", err);
    }
  };

  useEffect(() => {
    if (selectedProject?.id) {
      fetchProjectComments(selectedProject.id);
      fetchProjectInvites(selectedProject.id);
    }
  }, [selectedProject?.id]);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, chatOpen]);

  // Network Fetch Service Layers
  const getAuthHeaders = (extra: Record<string, string> = {}) => {
    const token = localStorage.getItem('founder_auth_token');
    const headers: Record<string, string> = { ...extra };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  };

  const fetchUserSession = async () => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.user) {
        setCurrentUser(data.user);
      }
    } catch (err) {
      console.warn("Auth check failed:", err);
    }
  };

  const reloadProjectsList = async (selectId?: string) => {
    try {
      const res = await fetch('/api/projects', {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setProjects(data);
        if (data.length > 0) {
          if (selectId) {
            const matched = data.find(p => p.id === selectId);
            setSelectedProject(matched || data[0]);
          } else if (!selectedProject) {
            setSelectedProject(data[0]);
          } else {
            const matched = data.find(p => p.id === selectedProject.id);
            setSelectedProject(matched || data[0]);
          }
        }
      } else {
        setProjects([]);
      }
    } catch (err) {
      console.error("Failed loading projects:", err);
    }
  };

  const fetchAdminAnalytics = async () => {
    try {
      const resStats = await fetch('/api/admin/analytics', {
        headers: getAuthHeaders()
      });
      const stats = await resStats.json();
      if (stats && !stats.error) {
        setAdminStats(stats);
      }

      const resTickets = await fetch('/api/admin/tickets', {
        headers: getAuthHeaders()
      });
      const tickets = await resTickets.json();
      setSupportTickets(Array.isArray(tickets) ? tickets : []);
    } catch (err) {
      console.warn("Admin fetch error:", err);
      setSupportTickets([]);
    }
  };

  // Advanced Project Management (Duplicate, Archive, Edit)
  const handleDuplicateProject = async (id: string, name: string) => {
    try {
      const res = await fetch(`/api/projects/${id}/duplicate`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data && !data.error) {
        alert(`Blueprint for "${name}" duplicated successfully!`);
        reloadProjectsList(data.id);
      }
    } catch (err) {
      alert("Failed to duplicate blueprint.");
    }
  };

  const handleArchiveProject = async (id: string, name: string) => {
    try {
      const res = await fetch(`/api/projects/${id}/archive`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data && !data.error) {
        alert(`Blueprint "${name}" archive status updated.`);
        reloadProjectsList();
      }
    } catch (err) {
      alert("Failed to update archive status.");
    }
  };

  const handleEditProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    try {
      const res = await fetch(`/api/projects/${selectedProject.id}`, {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          name: editProjectName,
          idea: editProjectIdea,
          industry: editProjectIndustry
        })
      });
      const data = await res.json();
      if (data && !data.error) {
        alert("Blueprint updated successfully!");
        setEditProjectModal(false);
        await reloadProjectsList(selectedProject.id);
      }
    } catch (err) {
      alert("Failed to save changes.");
    }
  };

  // Create Project API Request
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim() || !ideaText.trim()) return;

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          name: projectName,
          idea: ideaText,
          industry: projectIndustry || 'SaaS Technology'
        })
      });
      const newProj = await res.json();
      setProjectName('');
      setIdeaText('');
      setProjectIndustry('');
      await reloadProjectsList(newProj.id);
      setActiveTab('overview');
    } catch (err) {
      alert("Error building new plan dashboard.");
    }
  };

  // Run a single agent step sequentially
  const runAgentStep = async (projectId: string, step: string) => {
    const stepLabels: { [key: string]: string } = {
      research: 'Market Research Agent',
      competitors: 'Competitor Intelligence Agent',
      business: 'Business Model Synthesizer',
      pricing: 'Pricing Configuration Agent',
      mvp: 'MVP Roadmap Architect',
      marketing: 'Marketing Campaign Strategist',
      finance: 'Financial Forecaster Agent',
      deck: 'Pitch Deck Orchestrator',
      score: 'Score Engine Evaluator'
    };

    setPipelineLogs(prev => [...prev, `[INIT] Dispatching ${stepLabels[step]} on cluster Node...`]);
    try {
      const res = await fetch(`/api/projects/${projectId}/step`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ step })
      });
      if (!res.ok) throw new Error("Step validation failed");
      const data = await res.json();
      setPipelineLogs(prev => [...prev, `[SUCCESS] ${stepLabels[step]} generation completed successfully.`]);
      return data.project;
    } catch (err: any) {
      setPipelineLogs(prev => [...prev, `[ERROR] ${stepLabels[step]} failed: ${err.message}`]);
      throw err;
    }
  };

  // Full sequential orchestration shortcut with interactive logs and progress meter
  const runFullOrchestration = async () => {
    if (!selectedProject) return;
    setPipelineActive(true);
    setPipelineProgress(5);
    setPipelineLogs([`[START] Multi-Agent Orchestration initiated for: "${selectedProject.name}"`]);
    
    const steps = ['research', 'competitors', 'business', 'pricing', 'mvp', 'marketing', 'finance', 'deck', 'score'];
    let currentProjState = selectedProject;

    try {
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        setPipelineProgress(Math.round((i / steps.length) * 100));
        currentProjState = await runAgentStep(selectedProject.id, step);
        // Instant updates during runtime to present real SaaS reactivity
        setSelectedProject(currentProjState);
      }
      setPipelineProgress(100);
      setPipelineLogs(prev => [...prev, `[FINISH] Project completely formulated! Startup score parsed.`]);
      await reloadProjectsList(selectedProject.id);
      setActiveTab('score');
    } catch (err: any) {
      setPipelineLogs(prev => [...prev, `[CRITICAL WARNING] Copilot sequence interrupted: ${err.message}`]);
    } finally {
      setPipelineActive(false);
    }
  };

  // Reset metrics
  const resetProjectData = async () => {
    if (!selectedProject) return;
    if (!confirm("Are you sure you want to reset all computed state? This clears memory cache.")) return;
    try {
      const res = await fetch(`/api/projects/${selectedProject.id}/reset`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const resetProj = await res.json();
      setSelectedProject(resetProj);
      reloadProjectsList(resetProj.id);
      setActiveTab('overview');
      setPipelineLogs([]);
      setPipelineProgress(0);
    } catch (err) {
      console.error(err);
    }
  };

  // Vector grounded chatbot logic
  const sendChatMessage = async () => {
    if (!chatInput.trim() || !selectedProject) return;
    const userMsg: Message = {
      id: 'usr_' + Date.now(),
      role: 'user',
      content: chatInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChatHistory(prev => [...prev, userMsg]);
    setChatInput('');

    // Loader indicator
    const thinkingId = 'think_' + Date.now();
    const thinkingMsg: Message = {
      id: thinkingId,
      role: 'assistant',
      content: 'Thinking and analyzing active project workspace context...',
      timestamp: ''
    };
    setChatHistory(prev => [...prev, thinkingMsg]);

    try {
      const res = await fetch(`/api/projects/${selectedProject.id}/chat`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ message: userMsg.content })
      });
      const data = await res.json();
      
      setChatHistory(prev => prev.filter(m => m.id !== thinkingId).concat({
        id: 'copil_' + Date.now(),
        role: 'assistant',
        content: data.text || "I apologize, I've had some trouble loading the workspace contexts. How can I assist you otherwise?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }));
    } catch (err) {
      setChatHistory(prev => prev.filter(m => m.id !== thinkingId).concat({
        id: 'err_' + Date.now(),
        role: 'assistant',
        content: "Network socket timed out. We are running in high fidelity demo environments. Please try lodging the request again.",
        timestamp: ''
      }));
    }
  };

  // Simulating standard sign-up, login and verified states update
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail.trim()) return;

    try {
      const endpoint = authIsSignUp ? '/api/auth/register' : '/api/auth/login';
      const bodyPayload = authIsSignUp 
        ? { email: authEmail, name: authName || 'Early Founder', password: authPassword }
        : { email: authEmail, password: authPassword };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      });
      const data = await res.json();
      
      if (data.success) {
        if (data.token) {
          localStorage.setItem('founder_auth_token', data.token);
        }
        setCurrentUser(data.user);
        setShowAuthModal(false);
        setAuthEmail('');
        setAuthName('');
        setAuthPassword('password123'); // reset
        // Refresh views
        reloadProjectsList();
        fetchAdminAnalytics();
        alert(authIsSignUp ? "Founder Seat claimed successfully!" : "Authenticated successfully.");
      } else {
        alert(data.error || "Authentication failed.");
      }
    } catch (err) {
      alert("Error connecting with authentication routes.");
    }
  };

  const handleOAuthLogin = async (provider: 'google' | 'github') => {
    try {
      const res = await fetch('/api/auth/oauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          email: authEmail.trim() || `${provider}-founder@gmail.com`,
          name: authName.trim() || `Partner Workspace (${provider.toUpperCase()})`,
          avatarUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=${provider}`
        })
      });
      const data = await res.json();
      if (data.success) {
        if (data.token) {
          localStorage.setItem('founder_auth_token', data.token);
        }
        setCurrentUser(data.user);
        setShowAuthModal(false);
        reloadProjectsList();
        fetchAdminAnalytics();
        alert(`Successfully synchronized account with ${provider === 'google' ? 'Google Workspace SSO' : 'GitHub Partner Portal'}!`);
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert("OAuth integration authentication failed.");
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail.trim()) {
      alert("Please specify your developer email first.");
      return;
    }
    try {
      const res = await fetch('/api/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail.trim() })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || "A secure recovery link has been dispatched to your mailbox.");
        setShowForgotPassword(false);
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert("Could not process forgot password reset flow.");
    }
  };

  // Submit Support tickets
  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;

    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          email: currentUser?.email || 'guest-founder@aifounder.co',
          subject: supportSubject || 'Platform Upgrade Assistance',
          message: supportMessage
        })
      });
      if (res.ok) {
        alert("Your support request has been catalogued in our ticketing database logs.");
        setSupportSubject('');
        setSupportMessage('');
        setShowSupportModal(false);
        fetchAdminAnalytics();
      }
    } catch (err) {
      alert("Error caching support request.");
    }
  };

  // Stripe & Razorpay simulation upgrades
  const handleSubscriptionUpgrade = async (plan: 'free' | 'starter' | 'pro' | 'enterprise') => {
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ plan, gateway: 'stripe' })
      });
      const data = await res.json();
      if (data.success) {
        if (currentUser) {
          setCurrentUser({ ...currentUser, subscription: plan });
        }
        setShowUpgradeModal(false);
        alert(`Success! Simulated ${plan === 'pro' ? 'Stripe Checkout' : 'Razorpay gateway'} complete. Subscription updated to [${plan.toUpperCase()}].`);
        fetchAdminAnalytics();
      }
    } catch (err) {
      alert("Upgrade failed");
    }
  };

  // Simulated Document Exporters with dynamic downloads toasts
  const triggerExport = (format: 'PDF' | 'PPTX') => {
    alert(`Compiling high-conversion pitch deck template slides to memory...\nSuccess: Simulated download of "${selectedProject?.name || 'My_Project'}_Pitch_Deck.${format.toLowerCase()}" completed.`);
  };

  // Format charts forecast data arrays for Recharts Area
  const getForecastChartData = () => {
    if (!selectedProject || !selectedProject.financialForecast) {
      // standard placeholder curve if empty
      return [
        { name: 'Month 1', Revenue: 500, Expenses: 300, Profit: 200 },
        { name: 'Month 3', Revenue: 1800, Expenses: 800, Profit: 1000 },
        { name: 'Month 6', Revenue: 6200, Expenses: 2200, Profit: 4000 },
        { name: 'Month 12', Revenue: 21000, Expenses: 5000, Profit: 16000 }
      ];
    }
    const fc = selectedProject.financialForecast;
    return [
      { name: 'Month 1', Revenue: fc.revenue.m1, Expenses: fc.expenses.m1, Profit: fc.profit.m1 },
      { name: 'Month 3', Revenue: fc.revenue.m3, Expenses: fc.expenses.m3, Profit: fc.profit.m3 },
      { name: 'Month 6', Revenue: fc.revenue.m6, Expenses: fc.expenses.m6, Profit: fc.profit.m6 },
      { name: 'Month 12', Revenue: fc.revenue.m12, Expenses: fc.expenses.m12, Profit: fc.profit.m12 }
    ];
  };

  // Format score radar/bar charts for Score Gauges
  const getScoreChartData = () => {
    if (!selectedProject || !selectedProject.score) {
      return [
        { name: 'Market Size', value: 75, fill: '#8b5cf6' },
        { name: 'Demand', value: 80, fill: '#ec4899' },
        { name: 'Competition', value: 70, fill: '#3b82f6' },
        { name: 'Monetization', value: 85, fill: '#10b981' },
        { name: 'Growth', value: 80, fill: '#f59e0b' },
        { name: 'Feasibility', value: 90, fill: '#06b6d4' }
      ];
    }
    const fc = selectedProject.score.factors;
    return [
      { name: 'Market Size', value: fc.marketSize, fill: '#8b5cf6' },
      { name: 'Demand', value: fc.demand, fill: '#ec4899' },
      { name: 'Competition', value: fc.competition, fill: '#3b82f6' },
      { name: 'Monetization', value: fc.monetization, fill: '#10b981' },
      { name: 'Growth', value: fc.growthPotential, fill: '#f59e0b' },
      { name: 'Feasibility', value: fc.feasibility, fill: '#06b6d4' }
    ];
  };

  const currentScore = selectedProject?.score?.overallScore || 0;

  return (
    <div className="min-h-screen bg-[#05050e] text-slate-100 font-sans antialiased overflow-x-hidden relative" id="app_root">
      
      {/* Dynamic Ambient Background Sparkles & Dust Particles */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.18),rgba(255,255,255,0))] pointer-events-none" />
      <div className="absolute top-24 left-1/4 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[120px] animate-pulseGlow pointer-events-none" />
      <div className="absolute top-2/3 right-1/4 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[140px] animate-pulseGlow pointer-events-none" />

      {/* FIXED PLATFORM HEADER PANEL */}
      <header className="sticky top-0 z-40 w-full bg-[#070815]/80 backdrop-blur-md border-b border-[#202441] px-4 py-3.5 transition-all" id="main_header">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo brand */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 shadow-[0_0_20px_rgba(139,92,246,0.4)] flex items-center justify-center">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-purple-400">
                  AI FOUNDER
                </span>
                <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-purple-400 px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30">
                  COPILOT
                </span>
              </div>
              <p className="text-[10.5px] text-slate-400 font-medium">Your Multi-Agent Strategic Co-founder Workspace</p>
            </div>
          </div>

          {/* Controls, Selection & Account Options */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Active Project Dropdown */}
            {projects.length > 0 && (
              <div className="flex items-center gap-2 bg-[#0c0e22]/90 border border-[#23274c] rounded-xl px-2.5 py-1.5 shadow-inner">
                <span className="text-[11px] font-semibold text-purple-400 uppercase tracking-wider pl-1">Active:</span>
                <select 
                  className="bg-transparent text-sm text-slate-200 focus:outline-none pr-6 cursor-pointer font-medium max-w-[170px] truncate"
                  value={selectedProject?.id || ''}
                  onChange={(e) => {
                    const found = projects.find(p => p.id === e.target.value);
                    if (found) {
                      setSelectedProject(found);
                      setActiveTab('overview');
                    }
                  }}
                  id="project_dropdown"
                >
                  {projects.map(proj => (
                    <option key={proj.id} value={proj.id} className="bg-[#0c0e22] text-slate-200">
                      🏢 {proj.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Admin toggle if authorized or simple visibility */}
            <button 
              onClick={() => {
                setShowAdmin(!showAdmin);
                fetchAdminAnalytics();
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                showAdmin 
                  ? 'bg-purple-600/20 border-purple-500 text-purple-300 shadow-[0_0_12px_rgba(139,92,246,0.3)]' 
                  : 'bg-[#0f1128] border-[#25284e] text-slate-300 hover:border-slate-500'
              }`}
              id="admin_panel_toggle"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Admin Desk</span>
            </button>

            {/* Support button */}
            <button
              onClick={() => setShowSupportModal(true)}
              className="p-2 rounded-xl bg-[#0f1128] border border-[#25284e] text-slate-300 hover:border-slate-500 transition-all"
              title="Need Support?"
              id="support_modal_trigger"
            >
              <HelpIcon className="w-4 h-4" />
            </button>

            {/* Subscription Pill */}
            <button 
              onClick={() => setShowUpgradeModal(true)}
              className="relative overflow-hidden group px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-900/60 to-indigo-900/60 border border-purple-500/40 text-xs font-bold flex items-center gap-2 shadow-[0_0_15px_rgba(168,85,247,0.15)] hover:border-purple-400 hover:shadow-[0_0_20px_rgba(168,85,247,0.35)] transition-all"
              id="membership_badge"
            >
              <CreditCard className="w-3.5 h-3.5 text-purple-300 animate-pulse" />
              <span className="uppercase text-purple-200 tracking-wider">
                Subscription: {currentUser?.subscription?.toUpperCase() || 'PRO'}
              </span>
              <span className="text-[9px] bg-purple-500 text-white font-extrabold px-1.5 py-0.5 rounded ml-1 group-hover:scale-105 transition-transform">
                UPGRADE
              </span>
            </button>

            {/* User Session Handler */}
            {currentUser ? (
              <div className="flex items-center gap-2 bg-[#121535]/80 border border-[#292e5c] pl-2 pr-3 py-1 rounded-xl">
                <img 
                  src={currentUser.avatarUrl || 'https://api.dicebear.com/7.x/identicon/svg?seed=founder'} 
                  alt="avatar" 
                  className="w-6 h-6 rounded-lg object-cover ring-1 ring-purple-400"
                />
                <div className="text-left hidden sm:block">
                  <p className="text-[11px] font-bold text-slate-200 truncate max-w-[100px]">{currentUser.name}</p>
                  <p className="text-[8.5px] text-slate-400 truncate max-w-[100px]">{currentUser.email}</p>
                </div>
                <button
                  onClick={() => {
                    localStorage.removeItem('founder_auth_token');
                    setCurrentUser(null);
                    setProjects([]);
                    setSelectedProject(null);
                    alert("Logged out successfully.");
                  }}
                  className="ml-1 p-1 text-slate-400 hover:text-rose-400 transition-colors rounded hover:bg-rose-500/10"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => {
                  setAuthIsSignUp(false);
                  setShowAuthModal(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 font-bold text-xs text-white transition-all shadow-[0_4px_12px_rgba(139,92,246,0.3)]"
                id="login_trigger"
              >
                Sign In
              </button>
            )}

          </div>

        </div>
      </header>

      {/* MAIN WORKSPACE CONTENT */}
      <main className="max-w-7xl mx-auto px-4 py-6" id="workspace_container">
        
        {/* Dynamic Warning Alert for Unauthenticated Seed Simulator */}
        {!currentUser && (
          <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-amber-900/30 to-slate-900/40 border border-amber-500/30 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-200">Mock Sandbox Session Active</h4>
                <p className="text-xs text-slate-400 max-w-2xl">
                  You are exploring AI Founder Copilot in demo co-founder mode. Upgrading plans or submitting support logs is simulated directly in client cache databases. Authenticate now to keep structures persistent!
                </p>
              </div>
            </div>
            <button 
              onClick={() => {
                setAuthIsSignUp(true);
                setShowAuthModal(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shrink-0"
              id="sandbox_banner_auth"
            >
              Claim Seat
            </button>
          </div>
        )}

        {/* ADMIN WORKSPACE DRAWER PANEL */}
        {showAdmin && (
          <div className="mb-8 p-6 rounded-2xl bg-[#090b1d] border border-[#2b305c] shadow-[0_12px_36px_rgba(0,0,0,0.6)] relative overflow-hidden" id="admin_workspace">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-2xl pointer-events-none" />
            
            <div className="flex items-center justify-between border-b border-[#202341] pb-4 mb-6">
              <div className="flex items-center gap-2.5">
                <Award className="w-5 h-5 text-indigo-400" />
                <div>
                  <h2 className="font-extrabold text-lg text-white">Co-founder Live Telemetry Control</h2>
                  <p className="text-xs text-slate-400 font-medium">Monitoring cumulative subscriptions metrics and admin support queues</p>
                </div>
              </div>
              <button 
                onClick={() => setShowAdmin(false)}
                className="p-1 px-2.5 bg-[#12152f] hover:bg-[#1f234c] border border-[#272b53] rounded-lg text-slate-400 hover:text-white text-xs transition-all"
                id="close_admin"
              >
                Close Dash
              </button>
            </div>

            {/* Key Telemetry stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="p-4 rounded-xl bg-[#0d1029] border border-[#1e2246] hover:border-[#30366a] transition-all text-left">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Total Founders</span>
                <p className="text-2xl font-extrabold text-white mt-1">{adminStats?.userCount || 232} Registered</p>
                <div className="flex items-center gap-1.5 mt-1.5 text-[10px] text-emerald-400">
                  <TrendingUp className="w-3 h-3" />
                  <span>+18.4% monthly velocity</span>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#0d1029] border border-[#1e2246] hover:border-[#30366a] transition-all text-left">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Generated Roadmaps</span>
                <p className="text-2xl font-extrabold text-white mt-1">{adminStats?.projectCount || 45} Projects</p>
                <div className="flex items-center gap-1.5 mt-1.5 text-[10px] text-purple-400">
                  <Play className="w-3 h-3" />
                  <span>Avg score of 84.5%</span>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#0d1029] border border-[#1e2246] hover:border-[#30366a] transition-all text-left">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Simulated ARR</span>
                <p className="text-2xl font-extrabold text-emerald-400 mt-1">${(adminStats?.revenueTotal || 1420 * 12).toLocaleString()} ARR</p>
                <div className="flex items-center gap-1.5 mt-1.5 text-[10px] text-indigo-400">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Convert Rate: {adminStats?.conversionRate || 7.2}%</span>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#0d1029] border border-[#1e2246] hover:border-[#30366a] transition-all text-left">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Support Queue Status</span>
                <p className="text-2xl font-extrabold text-indigo-300 mt-1">{supportTickets.length || 1} Pending</p>
                <div className="flex items-center gap-1.5 mt-1.5 text-[10px] text-slate-400">
                  <Mail className="w-3 h-3" />
                  <span>Auto-sync with Gmail API</span>
                </div>
              </div>
            </div>

            {/* Graphs row with recharts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              
              {/* User growth mock statistics */}
              <div className="p-4 rounded-xl bg-[#0c0e25] border border-[#1a1e3b] text-left">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
                  <BarChart3 className="w-3.5 h-3.5 text-purple-400" />
                  Cumulative Monthly MRR growth trajectory
                </h3>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={[
                        { name: 'Jan', MRR: 4400, Users: 120 },
                        { name: 'Feb', MRR: 6200, Users: 190 },
                        { name: 'Mar', MRR: 8100, Users: 240 },
                        { name: 'Apr', MRR: 11200, Users: 310 },
                        { name: 'May', MRR: 14500, Users: 410 },
                        { name: 'Jun', MRR: 19800, Users: 520 },
                      ]}
                      margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                    >
                      <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#090b1d', borderColor: '#202341' }} />
                      <Area type="monotone" dataKey="MRR" stroke="#8b5cf6" fillOpacity={0.2} fill="url(#colorMRR)" strokeWidth={2} />
                      <defs>
                        <linearGradient id="colorMRR" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.6}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Startup distribution metrics */}
              <div className="p-4 rounded-xl bg-[#0c0e25] border border-[#1a1e3b] text-left">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  Platform Industries split metrics
                </h3>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={adminStats?.industrySplit || [
                        { name: 'Fitness Tech', value: 8 },
                        { name: 'AI & SaaS', value: 15 },
                        { name: 'FinTech', value: 6 },
                        { name: 'EduTech', value: 4 },
                        { name: 'Logistics', value: 3 }
                      ]}
                      margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                    >
                      <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#090b1d', borderColor: '#202341' }} />
                      <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                        <Cell fill="#8b5cf6" />
                        <Cell fill="#a855f7" />
                        <Cell fill="#ec4899" />
                        <Cell fill="#3b82f6" />
                        <Cell fill="#06b6d4" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

            {/* Support Logs Portal */}
            <div className="text-left bg-[#0c0e25] border border-[#191d3d] rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">Live Developer Escalation Support Desk</h3>
              {supportTickets.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">No open developer issues processed currently.</p>
              ) : (
                <div className="space-y-3.5">
                  {supportTickets.map(ticket => (
                    <div key={ticket.id} className="p-3 bg-[#131632] border border-[#232751] rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-slate-200">{ticket.subject}</span>
                          <span className="text-[9px] uppercase bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded font-extrabold border border-indigo-500/20">
                            {ticket.status.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-slate-400">{ticket.message}</p>
                        <p className="text-[10px] text-slate-500 mt-1">Sender: <span className="text-purple-400 font-mono">{ticket.email}</span> • {new Date(ticket.createdAt).toLocaleString()}</p>
                      </div>
                      <button 
                        onClick={() => {
                          const updated = supportTickets.filter(t => t.id !== ticket.id);
                          setSupportTickets(updated);
                          alert("Ticket marked resolved, archived, and sync dispatched inside cloud logs.");
                        }}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-[10px] transition-all"
                      >
                        Resolve Issue
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* WORKSPACE LAYOUT PANELS GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left" id="main_grids">
          
          {/* LEFT INTERACTIVE CONTROL BAR (3 Columns span) */}
          {!sharedProjectId && (
            <div className="lg:col-span-4 space-y-6" id="left_control_rail">
            
            {/* Create Startup Idea form */}
            <div className="p-6 rounded-2xl bg-[#090a19]/90 border border-[#202344] shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-purple-500 to-indigo-500" />
              <h3 className="font-extrabold text-slate-200 text-base mb-1.5 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400 animate-spin" />
                Forge New Idea
              </h3>
              <p className="text-xs text-slate-400 mb-4 font-medium">Explain your startup proposal to activate the co-founder agent sequence.</p>
              
              <form onSubmit={handleCreateProject} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Project / Brand Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g., FitPulse OS" 
                    className="w-full bg-[#101229] border border-[#22264d] focus:border-purple-400 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-slate-200 transition-all font-medium"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 text-left">Sector / Market</label>
                  <input 
                    type="text" 
                    placeholder="e.g., Health & Wellness Tech" 
                    className="w-full bg-[#101229] border border-[#22264d] focus:border-purple-400 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-slate-200 transition-all font-medium"
                    value={projectIndustry}
                    onChange={(e) => setProjectIndustry(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Startup Idea Synopsis</label>
                  <textarea 
                    rows={4}
                    placeholder="Describe what your SaaS, platform or product does, target audience base, core value propositions and goals..." 
                    className="w-full bg-[#101229] border border-[#22264d] focus:border-purple-400 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-slate-200 transition-all font-medium leading-relaxed"
                    value={ideaText}
                    onChange={(e) => setIdeaText(e.target.value)}
                    required
                  />
                </div>
                <button 
                  type="submit" 
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:tracking-wide font-extrabold text-sm text-white shadow-lg hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] duration-200 flex items-center justify-center gap-2"
                  id="submit_project"
                >
                  <Layers className="w-4 h-4" />
                  <span>Bootstrap Workspace</span>
                </button>
              </form>
            </div>

            {/* Multi-Agent Orchestrator workspace logger */}
            {selectedProject && (
              <div className="p-6 rounded-2xl bg-[#090a19]/90 border border-[#202344] shadow-xl text-left relative">
                
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-extrabold text-slate-200 text-sm tracking-wide flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-purple-400" />
                    Agent Orchestrator
                  </h3>
                  {selectedProject.generationStatus === 'generating' && (
                    <span className="flex h-2.5 w-2.5 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-purple-500"></span>
                    </span>
                  )}
                </div>
                
                <p className="text-xs text-slate-400 mb-4 leading-relaxed font-medium">Auto-executes sequential chains: Research ➔ Comps ➔ Pricing ➔ MVP Roadmap ➔ Marketing ➔ Forecasts.</p>

                {/* Progress bar container */}
                {pipelineProgress > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-1 font-mono">
                      <span>ORCHESTRATION PIPELINE</span>
                      <span className="text-purple-400">{pipelineProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#17193c] rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full transition-all duration-300" 
                        style={{ width: `${pipelineProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Simulated/Real Terminal logger content */}
                <div className="bg-[#03040b] rounded-xl border border-[#1b1e36] p-3 h-44 overflow-y-auto mb-4 font-mono text-[10px] text-slate-400 space-y-1.5 scrollbar-thin">
                  {pipelineLogs.length === 0 ? (
                    <div className="text-slate-500 flex flex-col items-center justify-center h-full text-center py-2">
                      <Cpu className="w-6 h-6 mb-2 text-indigo-500/40 animate-pulse" />
                      <p>Pipeline idle.</p>
                      <p className="text-[9px]">Click dispatch down below to request complete validation results report.</p>
                    </div>
                  ) : (
                    pipelineLogs.map((log, idx) => (
                      <div key={idx} className={`leading-relaxed text-left ${log.includes('[ERROR]') ? 'text-rose-400' : log.includes('[SUCCESS]') ? 'text-emerald-400' : 'text-slate-300'}`}>
                        <span className="text-indigo-400/80 mr-1">&gt;</span> {log}
                      </div>
                    ))
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <button 
                    onClick={runFullOrchestration}
                    disabled={pipelineActive}
                    className="py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 font-extrabold text-xs text-white shadow-md disabled:bg-purple-900/40 disabled:text-slate-500 transition-all flex items-center justify-center gap-1.5 hover:shadow-[0_0_12px_rgba(139,92,246,0.35)]"
                    id="dispatch_pipeline"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Run Pipeline</span>
                  </button>
                  <button 
                    onClick={resetProjectData}
                    className="py-2 px-3 rounded-xl bg-[#11132a] hover:bg-[#1a1d3f] border border-[#252a5c] font-bold text-xs text-slate-300 transition-all flex items-center justify-center gap-1.5"
                    id="reset_project_memory"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Purge Data</span>
                  </button>
                </div>

              </div>
            )}

            {/* List of Previous reports / Projects for quick toggle */}
            <div className="p-6 rounded-2xl bg-[#090a19]/90 border border-[#202344] shadow-xl text-left">
              <h3 className="font-extrabold text-slate-200 text-sm tracking-wide mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                Previous Blueprints
              </h3>
              {projects.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">No projects saved in offline storage workspace.</p>
              ) : (
                <div className="space-y-2">
                  {projects.map(proj => (
                    <div 
                      key={proj.id}
                      onClick={() => {
                        setSelectedProject(proj);
                        setActiveTab('overview');
                      }}
                      className={`group p-3 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between gap-3 ${
                        selectedProject?.id === proj.id 
                          ? 'bg-[#121535] border-purple-500/60 shadow-md' 
                          : 'bg-[#0b0c1e]/60 border-[#1c1e3a] hover:border-[#353966]'
                      }`}
                    >
                      <div className="truncate flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="text-xs font-bold text-slate-200 truncate">{proj.name}</p>
                          {proj.archived && (
                            <span className="text-[8px] font-extrabold bg-[#181d3d] text-amber-400 px-1.5 py-0.2 rounded shrink-0">Archived</span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">{proj.industry || 'Tech'}</p>
                      </div>
                      
                      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            handleDuplicateProject(proj.id, proj.name);
                          }}
                          className="p-1 rounded hover:bg-purple-500/10 text-slate-400 hover:text-purple-400 transition-colors"
                          title="Duplicate blueprint"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            handleArchiveProject(proj.id, proj.name);
                          }}
                          className={`p-1 rounded hover:bg-amber-500/10 transition-colors ${proj.archived ? 'text-amber-500' : 'text-slate-400 hover:text-amber-400'}`}
                          title={proj.archived ? "Unarchive blueprint" : "Archive blueprint"}
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (!confirm(`Are you certain you want to purge: "${proj.name}"?`)) return;
                            try {
                              await fetch(`/api/projects/${proj.id}`, {
                                method: 'DELETE',
                                headers: getAuthHeaders()
                              });
                              reloadProjectsList();
                            } catch (err) {}
                          }}
                          className="p-1 rounded hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition-colors"
                          title="Delete blueprint"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            </div>
          )}

          {/* RIGHT WORKSPACE WORK SURFACE & WORKFLOW TABS */}
          <div className={`${sharedProjectId ? 'lg:col-span-12' : 'lg:col-span-8'} space-y-6`} id="right_workspace">
            
            {/* Project status synopsis block */}
            {selectedProject ? (
              <div className="p-6 rounded-2xl bg-gradient-to-tr from-[#0a0c20] via-[#0d0f2b] to-[#12153e] border border-[#23274f] shadow-2xl relative overflow-hidden text-left">
                <div className="absolute top-0 right-0 p-5 hidden sm:block">
                  <div className="p-3.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 shadow-[0_0_15px_rgba(139,92,246,0.15)] animate-bounce">
                    <Award className="w-6 h-6" />
                  </div>
                </div>

                <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-0.5 rounded-full">
                  {selectedProject.industry || 'Incubator'}
                </span>

                <div className="flex flex-wrap items-center justify-between gap-4 mt-3 mb-1">
                  <h1 className="text-2xl font-black text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-200">
                    {selectedProject.name}
                  </h1>
                  
                  {!sharedProjectId && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditProjectName(selectedProject.name);
                          setEditProjectIdea(selectedProject.idea);
                          setEditProjectIndustry(selectedProject.industry || '');
                          setEditProjectModal(true);
                        }}
                        className="px-2.5 py-1 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/25 rounded-lg text-[10.5px] font-bold transition-all flex items-center gap-1"
                      >
                        <Settings className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '6s' }} />
                        <span>Edit Parameters</span>
                      </button>
                      
                      <button
                        onClick={() => {
                          const shareUrl = `${window.location.origin}${window.location.pathname}?share=${selectedProject.id}`;
                          navigator.clipboard.writeText(shareUrl);
                          alert(`Investor Shareable Link Generated!\nCopied to clipboard successfully:\n${shareUrl}`);
                        }}
                        className="px-2.5 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/25 rounded-lg text-[10.5px] font-bold transition-all flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Share Report</span>
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed max-w-2xl mt-2 italic font-mono bg-black/30 p-3 rounded-lg border border-[#1b1f3c]">
                  &ldquo;{selectedProject.idea}&rdquo;
                </p>

                {/* Multi-tier scorecard dashboard summaries */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5 mt-6">
                  
                  {/* SCORE CARD */}
                  <div className="p-3 bg-[#080918]/90 border border-[#1d2142] rounded-xl text-center">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Startup Score</span>
                    <p className={`text-xl font-bold mt-1 ${currentScore >= 80 ? 'text-purple-400' : 'text-indigo-400'}`}>
                      {currentScore > 0 ? `${currentScore}%` : 'N/A'}
                    </p>
                  </div>

                  {/* MARKET OPP */}
                  <div className="p-3 bg-[#080918]/90 border border-[#1d2142] rounded-xl text-center">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider font-semibold">Market Opp</span>
                    <p className="text-xl font-bold text-indigo-400 mt-1">
                      {selectedProject.score?.factors?.marketSize ? `${selectedProject.score.factors.marketSize}%` : 'Pending'}
                    </p>
                  </div>

                  {/* COMPETITION SCORE */}
                  <div className="p-3 bg-[#080918]/90 border border-[#1d2142] rounded-xl text-center">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider font-semibold">Competition</span>
                    <p className="text-xl font-bold text-rose-400 mt-1">
                      {selectedProject.score?.factors?.competition ? `${selectedProject.score.factors.competition}%` : 'Pending'}
                    </p>
                  </div>

                  {/* REVENUE FORECAST */}
                  <div className="p-3 bg-[#080918]/90 border border-[#1d2142] rounded-xl text-center">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">MRR Proj (Yr1)</span>
                    <p className="text-xl font-extrabold text-emerald-400 mt-1 truncate">
                      {selectedProject.financialForecast?.revenue?.m12 ? `$${selectedProject.financialForecast.revenue.m12.toLocaleString()}` : 'Pending'}
                    </p>
                  </div>

                  {/* READINESS SCORE */}
                  <div className="p-3 bg-[#080918]/90 border border-[#1d2142] rounded-xl text-center">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Feasibility</span>
                    <p className="text-xl font-bold text-cyan-400 mt-1">
                      {selectedProject.score?.factors?.feasibility ? `${selectedProject.score.factors.feasibility}%` : 'Pending'}
                    </p>
                  </div>

                  {/* GROWTH POTENTIAL */}
                  <div className="p-3 bg-[#080918]/90 border border-[#1d2142] rounded-xl text-center">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Growth Potential</span>
                    <p className="text-xl font-bold text-amber-400 mt-1">
                      {selectedProject.score?.factors?.growthPotential ? `${selectedProject.score.factors.growthPotential}%` : 'Pending'}
                    </p>
                  </div>

                </div>

                <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400 font-mono mt-4">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Configured: {new Date(selectedProject.createdAt).toLocaleDateString()}</span>
                  <span className="text-slate-600">•</span>
                  <span className="uppercase text-purple-400 font-bold">Workspace Memory Node: Local FS Cached</span>
                </div>

              </div>
            ) : (
              <div className="p-12 rounded-2xl bg-[#090a19]/80 border border-[#202344] text-center">
                <Brain className="w-12 h-12 mx-auto text-indigo-400 animate-pulse mb-4" />
                <h2 className="text-lg font-bold text-white mb-2">No Active Startup Blueprints</h2>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  Provide your business hypothesis or SaaS concept in the left Forge Idea card panel to generate multi-module analysis dashboards instantly.
                </p>
              </div>
            )}

            {/* TAB SELECTOR CONTROLS */}
            {selectedProject && (
              <div className="flex overflow-x-auto whitespace-nowrap bg-[#0b0c1e] border border-[#1f223f] p-1.5 rounded-xl gap-1 no-scrollbar" id="tab_bar_rails">
                
                {[
                  { key: 'overview', label: 'Dashboard Scope' },
                  { key: 'research', label: '1. Market Research' },
                  { key: 'competitors', label: '2. Competitor Matrix' },
                  { key: 'pricing', label: '3. Pricing Strategies' },
                  { key: 'mvp', label: '4. MVP Sprint Roadmap' },
                  { key: 'marketing', label: '5. Marketing Tactics' },
                  { key: 'finance', label: '6. Fin Projections' },
                  { key: 'pitch', label: '7. Pitch Deck slides' },
                  { key: 'score', label: '8. Success Validation Score' }
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setActiveTab(item.key as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                      activeTab === item.key 
                        ? 'bg-purple-600/20 border border-purple-500/40 text-purple-300 shadow-sm' 
                        : 'text-slate-400 hover:text-white hover:bg-slate-900/40 border border-transparent'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}

              </div>
            )}

            {/* TAB VIEWPORTS CONTENT */}
            {selectedProject && (
              <div className="transition-all duration-300">
                
                {/* 1. OVERVIEW GRAPHICS PANEL */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Left: General recommendations summary */}
                      <div className="p-6 rounded-2xl bg-[#090a19]/90 border border-[#202344] text-left">
                        <h3 className="font-extrabold text-sm text-white mb-3 text-left uppercase tracking-wider flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-purple-400" />
                          AI Co-founder Platform Synthesis
                        </h3>
                        
                        {selectedProject.generationStatus !== 'completed' && !selectedProject.score && (
                          <div className="py-8 text-center text-slate-500">
                            <AlertTriangle className="w-8 h-8 text-indigo-400 mx-auto mb-2 animate-bounce" />
                            <p className="text-xs font-bold text-slate-400">Analysis Metrics Pending Generation</p>
                            <p className="text-[10px] text-slate-500 mt-1 max-w-sm mx-auto">Click "Run Pipeline" in the Orchestrator panel to analyze opportunities, research target competitive features, map sprint models, and calculate margins.</p>
                          </div>
                        )}

                        {selectedProject.score && (
                          <div className="space-y-4 text-xs">
                            <p className="text-slate-300 leading-relaxed font-semibold">
                              {selectedProject.score.verdict}
                            </p>
                            <div className="border-t border-[#1a1f3c] pt-3">
                              <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[9.5px] mb-2 font-mono">RECOMMENDED CHEAT-SHEETS & TRICKS</h4>
                              <ul className="space-y-2">
                                {selectedProject.score.reasons.map((r, i) => (
                                  <li key={i} className="flex items-start gap-2 text-slate-300">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                    <span>{r}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right: Quick Action hub list & active goals */}
                      <div className="p-6 rounded-2xl bg-[#090a19]/90 border border-[#202344] text-left">
                        <h3 className="font-bold text-slate-200 text-sm tracking-wide mb-3 flex items-center gap-2 uppercase">
                          <Layers className="w-4 h-4 text-indigo-400" />
                          Critical Target Launch Milestones
                        </h3>
                        <div className="space-y-3">
                          {[
                            { title: 'Examine competitive user reviews', status: 'completed', desc: 'Identify core system weakpoints of market leaders.' },
                            { title: 'Publish initial pricing plans', status: selectedProject.pricingPlan ? 'completed' : 'pending', desc: 'Map tiered features to founder operational budgets.' },
                            { title: 'Review 4-week sprint milestones', status: selectedProject.mvpPlan ? 'completed' : 'pending', desc: 'Prioritize database setups and auth controls.' },
                            { title: 'Review marketing channels calendar', status: selectedProject.marketingPlan ? 'completed' : 'pending', desc: 'Plan LinkedIn lead generation schedules.' },
                            { title: 'Verify MRR projection calculations', status: selectedProject.financialForecast ? 'completed' : 'pending', desc: 'Audit Year-1 cash reserve outcomes.' }
                          ].map((item, idx) => (
                            <div key={idx} className="p-3 rounded-xl bg-[#0c0e22] border border-[#1b1f3c] flex items-start gap-3 text-xs leading-relaxed">
                              {item.status === 'completed' ? (
                                <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5 animate-pulse" />
                              ) : (
                                <div className="w-4 h-4 rounded-full border border-[#2b305c] shrink-0 mt-0.5" />
                              )}
                              <div>
                                <p className={`font-bold ${item.status === 'completed' ? 'text-slate-200' : 'text-slate-400'}`}>{item.title}</p>
                                <p className="text-[10.5px] text-slate-500 mt-0.5">{item.desc}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>

                    {/* Team Workspace & Advisor Comments Panel */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Left Side: Collaborator lists & Invite Form */}
                      <div className="p-6 rounded-2xl bg-[#090a19]/90 border border-[#202344] text-left">
                        <h3 className="font-extrabold text-xs text-white mb-1 uppercase tracking-wider flex items-center gap-2">
                          <Users className="w-4 h-4 text-purple-400" />
                          Team Workspace Sharing
                        </h3>
                        <p className="text-[10px] text-slate-400 mb-4 font-medium font-sans">Invite team members or active partners to audit this business model strategy.</p>
                        
                        <div className="space-y-3 mb-5">
                          {collaboratorInvites.map((member, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-[#0c0e22] border border-[#1d2042] text-xs">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-indigo-500/10 flex items-center justify-center font-bold text-indigo-400 font-mono text-[10px]">
                                  {member.email[0].toUpperCase()}
                                </div>
                                <div className="truncate">
                                  <p className="text-slate-200 font-bold max-w-[130px] sm:max-w-none truncate">{member.email}</p>
                                  <p className="text-[9px] uppercase font-bold text-slate-500 font-mono mt-0.5">{member.role}</p>
                                </div>
                              </div>
                              <span className={`text-[9.5px] font-mono px-2 py-0.5 rounded-full font-bold ${member.status === 'Accepted' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-400/10 text-amber-300 animate-pulse'}`}>
                                {member.status}
                              </span>
                            </div>
                          ))}
                        </div>

                        {!sharedProjectId && (
                          <form onSubmit={async (e) => {
                            e.preventDefault();
                            if (!teamInvitedEmail.trim()) return;
                            if (!selectedProject?.id) {
                              alert("Please select or create a project first.");
                              return;
                            }
                            try {
                              const res = await fetch(`/api/projects/${selectedProject.id}/invites`, {
                                method: 'POST',
                                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                                body: JSON.stringify({
                                  email: teamInvitedEmail.trim(),
                                  role: teamInvitedRole,
                                  status: 'Pending Invite'
                                })
                              });
                              const newInvite = await res.json();
                              if (newInvite.email) {
                                setCollaboratorInvites([...collaboratorInvites, newInvite]);
                                setTeamInvitedEmail('');
                                alert(`Team member invitation sent to ${newInvite.email}! Their status is pending activation.`);
                              } else {
                                alert(newInvite.error || "Failed to issue invitation.");
                              }
                            } catch (err) {
                              alert("Could not process collaborator workspace invitation.");
                            }
                          }} className="space-y-3">
                            <div className="flex gap-2">
                              <input 
                                type="email"
                                placeholder="co-founder@email.com"
                                value={teamInvitedEmail}
                                onChange={e => setTeamInvitedEmail(e.target.value)}
                                className="flex-1 bg-[#101229] border border-[#22264d] focus:border-purple-400 focus:outline-none rounded-xl px-3 py-1.5 text-xs text-slate-200 transition-all font-medium"
                                required
                              />
                              <select
                                value={teamInvitedRole}
                                onChange={e => setTeamInvitedRole(e.target.value as any)}
                                className="bg-[#101229] border border-[#22264d] rounded-xl px-2 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-purple-500"
                              >
                                <option value="editor">Editor</option>
                                <option value="admin">Partner</option>
                                <option value="viewer">Viewer</option>
                              </select>
                            </div>
                            <button
                              type="submit"
                              className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 font-bold text-xs text-white transition-all shadow-md hover:shadow-purple-500/20"
                            >
                              Dispatch Workspace Invite
                            </button>
                          </form>
                        )}
                      </div>

                      {/* Right Side: Advisor / Team Comments list */}
                      <div className="p-6 rounded-2xl bg-[#090a19]/90 border border-[#202344] text-left flex flex-col justify-between">
                        <div>
                          <h3 className="font-extrabold text-xs text-white mb-1 uppercase tracking-wider flex items-center gap-2">
                            <MessageSquare className="w-4 h-4 text-indigo-400" />
                            Advisor Roundtable Comments
                          </h3>
                          <p className="text-[10px] text-slate-400 mb-4 font-medium font-sans">Review ongoing feedback threads from team members and legal consultants.</p>
                          
                          <div className="space-y-3 max-h-[160px] overflow-y-auto mb-4 pr-1 scrollbar-thin">
                            {projectComments.length === 0 ? (
                                <p className="text-xs text-slate-500 italic py-4 text-center">No active team comment threads found. Type below to seed roundtable discussions.</p>
                            ) : (
                              projectComments.map((com) => (
                                <div key={com.id} className="p-2.5 rounded-xl bg-[#0c0e22] border border-[#1b1f3c] text-xs">
                                  <div className="flex justify-between items-center mb-1.5 font-sans">
                                    <div className="flex items-center gap-1.5">
                                      <img src={com.authorAvatar || 'https://api.dicebear.com/7.x/identicon/svg?seed=avatar'} className="w-4.5 h-4.5 rounded-full" />
                                      <span className="font-bold text-slate-200">{com.authorName}</span>
                                    </div>
                                    <span className="text-[8.5px] font-mono text-slate-500">
                                      {new Date(com.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                  <p className="text-slate-300 leading-relaxed font-semibold pl-6 font-sans">{com.content}</p>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        {!sharedProjectId && (
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              placeholder="Submit advisor review note..."
                              value={newCommentText}
                              onChange={e => setNewCommentText(e.target.value)}
                              onKeyDown={async (e) => {
                                if (e.key === 'Enter' && newCommentText.trim()) {
                                  if (!selectedProject?.id) {
                                    alert("Please load a project workspace first.");
                                    return;
                                  }
                                  const cText = newCommentText.trim();
                                  setNewCommentText('');
                                  const myName = currentUser ? currentUser.name || currentUser.email.split('@')[0] : 'Karthikeyan E.';
                                  const mySeed = currentUser ? currentUser.email : 'karthikeyan';
                                  try {
                                    const res = await fetch(`/api/projects/${selectedProject.id}/comments`, {
                                      method: 'POST',
                                      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                                      body: JSON.stringify({
                                        authorName: myName + ' (Founder)',
                                        authorAvatar: `https://api.dicebear.com/7.x/identicon/svg?seed=${mySeed}`,
                                        content: cText
                                      })
                                    });
                                    const savedComment = await res.json();
                                    if (savedComment.id) {
                                      setProjectComments([...projectComments, savedComment]);
                                      alert("Advisor comment catalogued successfully.");
                                    }
                                  } catch (err) {
                                    console.warn("Comment submit failed:", err);
                                  }
                                }
                              }}
                              className="flex-1 bg-[#101229] border border-[#22264d] focus:border-purple-400 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-slate-200 transition-all font-medium"
                            />
                            <button
                              onClick={async () => {
                                if (!newCommentText.trim()) return;
                                if (!selectedProject?.id) {
                                  alert("Please load a project workspace first.");
                                  return;
                                }
                                const cText = newCommentText.trim();
                                setNewCommentText('');
                                const myName = currentUser ? currentUser.name || currentUser.email.split('@')[0] : 'Karthikeyan E.';
                                const mySeed = currentUser ? currentUser.email : 'karthikeyan';
                                try {
                                  const res = await fetch(`/api/projects/${selectedProject.id}/comments`, {
                                    method: 'POST',
                                    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                                    body: JSON.stringify({
                                      authorName: myName + ' (Founder)',
                                      authorAvatar: `https://api.dicebear.com/7.x/identicon/svg?seed=${mySeed}`,
                                      content: cText
                                    })
                                  });
                                  const savedComment = await res.json();
                                  if (savedComment.id) {
                                    setProjectComments([...projectComments, savedComment]);
                                    alert("Advisor comment catalogued successfully.");
                                  }
                                } catch (err) {
                                  console.warn("Comment submit failed:", err);
                                }
                              }}
                              className="px-3 bg-[#171a36] hover:bg-[#20244d] border border-[#2a2e5c] text-white rounded-xl flex items-center justify-center transition-colors shrink-0"
                            >
                              <Send className="w-3 h-3 text-purple-400" />
                            </button>
                          </div>
                        )}
                      </div>

                    </div>

                    {/* Pre-seed Project Showcase default guides */}
                    <div className="p-6 rounded-2xl bg-[#080918] border border-[#1a1c35]">
                      <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-widest mb-3 text-left">Launch Guidelines for Entrepreneurs</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-left">
                        <div className="p-4 rounded-xl bg-slate-950 border border-[#1c203b]">
                          <p className="font-bold text-slate-300 mb-1">1. Keep Scope Narrow</p>
                          <p className="text-slate-500 leading-relaxed text-[11px]">Don't waste months building complex databases. Limit your MVP launch checklist strictly to 3 key user actions.</p>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-950 border border-[#1c203b]">
                          <p className="font-bold text-slate-300 mb-1">2. Target Organic CRM</p>
                          <p className="text-slate-500 leading-relaxed text-[11px]">Deploy direct email marketing pipelines and publish high conversion resources addressing customer challenges.</p>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-950 border border-[#1c203b]">
                          <p className="font-bold text-slate-300 mb-1">3. Keep Pricing Transparent</p>
                          <p className="text-slate-500 leading-relaxed text-[11px]">Avoid free plans models if possible. Introduce starter pilot discounts to qualify customer budget priorities.</p>
                        </div>
                      </div>
                    </div>

                  </div>
                )}

                {/* 2. MARKET RESEARCH TAB */}
                {activeTab === 'research' && (
                  <div className="space-y-6">
                    {!selectedProject.marketResearch ? (
                      <div className="p-12 text-center text-slate-500 bg-[#090a19] rounded-2xl border border-[#202344]">
                        <Search className="w-10 h-10 text-slate-500 mx-auto animate-bounce mb-3" />
                        <h4 className="font-bold text-white mb-2">Market Research Report Pending</h4>
                        <p className="text-xs max-w-sm mx-auto leading-relaxed">Let the Research Agent compile TAM calculations, growth CAGR numbers, trends, and a custom SWOT matrix.</p>
                      </div>
                    ) : (
                      <div className="space-y-6 text-left">
                        
                        {/* High level figures cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                          <div className="p-5 rounded-2xl bg-gradient-to-tr from-[#0a0c20] to-[#12153c] border border-indigo-500/20">
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Total Addressable Market</span>
                            <p className="text-3xl font-black text-white mt-1.5">{selectedProject.marketResearch.marketSize}</p>
                            <p className="text-[11px] text-indigo-400 mt-2 font-medium">Estimated global segment expenditure</p>
                          </div>
                          <div className="p-5 rounded-2xl bg-gradient-to-tr from-[#0a0c20] to-[#12153c] border border-indigo-500/20">
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Market CAGR (%)</span>
                            <p className="text-3xl font-black text-indigo-400 mt-1.5">{selectedProject.marketResearch.cagr}</p>
                            <p className="text-[11px] text-slate-400 mt-2 font-medium">Projected compound annual growth rate</p>
                          </div>
                          <div className="p-5 rounded-2xl bg-gradient-to-tr from-[#0a0c20] to-[#12153c] border border-indigo-500/20">
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Vertical Viability</span>
                            <p className="text-xl font-bold text-emerald-400 mt-3">High Intent Demand</p>
                            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">Spurred by modern automated cloud upgrades.</p>
                          </div>
                        </div>

                        {/* Dynamics / Trends and Threats */}
                        <div className="p-6 rounded-2xl bg-[#090a19] border border-[#202344]">
                          <h3 className="font-bold text-sm text-white uppercase tracking-wider mb-2">Industry Dynamics Overview</h3>
                          <p className="text-xs text-slate-300 leading-relaxed">{selectedProject.marketResearch.growthDescription}</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-left">
                          <div className="p-5 rounded-xl bg-[#0b0c1e] border border-[#1b1e36]">
                            <h4 className="font-bold text-purple-400 uppercase tracking-wider mb-2.5">Key Tech Trends</h4>
                            <ul className="space-y-2 text-slate-300">
                              {selectedProject.marketResearch.trends.map((t, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-indigo-400 font-bold">•</span>
                                  <span>{t}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="p-5 rounded-xl bg-[#0b0c1e] border border-[#1b1e36]">
                            <h4 className="font-bold text-amber-400 uppercase tracking-wider mb-2.5">Launch Opportunities</h4>
                            <ul className="space-y-2 text-slate-300">
                              {selectedProject.marketResearch.opportunities.map((o, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-amber-400 font-bold">•</span>
                                  <span>{o}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="p-5 rounded-xl bg-[#0b0c1e] border border-[#1b1e36]">
                            <h4 className="font-bold text-rose-400 uppercase tracking-wider mb-2.5">Regulatory & Tech Risks</h4>
                            <ul className="space-y-2 text-slate-300">
                              {selectedProject.marketResearch.risks.map((r, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-rose-400 font-bold">•</span>
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* SWOT Analysis Grid Component */}
                        <div className="p-6 rounded-2xl bg-[#090a19] border border-[#202344]">
                          <h3 className="font-bold text-sm text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-indigo-400" />
                            Validated SWOT Analysis Matrix
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20">
                              <h4 className="font-bold text-emerald-400 mb-2">STRENGTHS (Internal)</h4>
                              <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
                                {selectedProject.marketResearch.swot.strengths.map((s, idx) => (
                                  <li key={idx} className="list-none flex items-start gap-1.5">
                                    <span className="text-emerald-400 font-bold">✓</span>
                                    <span>{s}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div className="p-4 rounded-xl bg-orange-950/20 border border-orange-500/20">
                              <h4 className="font-bold text-orange-400 mb-2">WEAKNESSES (Internal)</h4>
                              <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
                                {selectedProject.marketResearch.swot.weaknesses.map((w, idx) => (
                                  <li key={idx} className="list-none flex items-start gap-1.5">
                                    <span className="text-orange-400 font-bold">!</span>
                                    <span>{w}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20">
                              <h4 className="font-bold text-indigo-400 mb-2">OPPORTUNITIES (External)</h4>
                              <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
                                {selectedProject.marketResearch.swot.opportunities.map((o, idx) => (
                                  <li key={idx} className="list-none flex items-start gap-1.5">
                                    <span className="text-indigo-400 font-bold">✓</span>
                                    <span>{o}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/20">
                              <h4 className="font-bold text-rose-400 mb-2">THREATS (External)</h4>
                              <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
                                {selectedProject.marketResearch.swot.threats.map((t, idx) => (
                                  <li key={idx} className="list-none flex items-start gap-1.5">
                                    <span className="text-rose-400 font-bold">⚠️</span>
                                    <span>{t}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {/* 3. COMPETITOR INTELLIGENCE TAB */}
                {activeTab === 'competitors' && (
                  <div className="space-y-6">
                    {!selectedProject.competitors ? (
                      <div className="p-12 text-center text-slate-500 bg-[#090a19] rounded-2xl border border-[#202344]">
                        <Users className="w-10 h-10 text-slate-500 mx-auto animate-bounce mb-3" />
                        <h4 className="font-bold text-white mb-2">Competitors Intelligence Matrix Pending</h4>
                        <p className="text-xs max-w-sm mx-auto leading-relaxed">Let the Competitor Agent run automated search queries, audit core software weaknesses, and find our best defensive niche.</p>
                      </div>
                    ) : (
                      <div className="space-y-6 text-left">
                        
                        {/* Dynamic Differentiator Pitch */}
                        <div className="p-5 rounded-2xl bg-purple-950/20 border border-purple-500/30 text-xs">
                          <h4 className="font-bold text-purple-400 uppercase tracking-widest mb-1">Our Core Defensive Moat优势</h4>
                          <p className="text-slate-200 mt-1">{selectedProject.competitors.ourNiche优势}</p>
                        </div>

                        {/* Competitor Grid Breakdown */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {selectedProject.competitors.competitors.map((comp, idx) => (
                            <div key={idx} className="p-6 rounded-2xl bg-[#090a19] border border-[#202344] relative overflow-hidden">
                              <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/[0.03] rounded-full blur-xl pointer-events-none" />
                              <div className="flex items-center justify-between mb-3 border-b border-[#1c1f3d] pb-3">
                                <h4 className="font-black text-white text-base">{comp.name}</h4>
                                <span className="text-xs text-rose-400 font-mono font-bold bg-rose-500/10 px-2.5 py-0.5 rounded-full">
                                  {comp.pricing}
                                </span>
                              </div>
                              <div className="space-y-3.5 text-xs">
                                <div>
                                  <p className="text-[10.5px] font-bold text-slate-400 uppercase tracking-widest">Customer Perception</p>
                                  <p className="text-slate-300 italic mt-1 leading-relaxed">
                                    &ldquo;{comp.customerReviews}&rdquo;
                                  </p>
                                </div>
                                <div className="grid grid-cols-2 gap-4 pt-2">
                                  <div className="p-3 rounded-lg bg-[#0c0d22]">
                                    <p className="text-[9.5px] font-bold text-emerald-400 uppercase tracking-wider mb-1.5">Strengths</p>
                                    <ul className="space-y-1 text-slate-300">
                                      {comp.strengths.map((s, i) => (
                                        <li key={i}>• {s}</li>
                                      ))}
                                    </ul>
                                  </div>
                                  <div className="p-3 rounded-lg bg-[#0c0d22]">
                                    <p className="text-[9.5px] font-bold text-rose-400 uppercase tracking-wider mb-1.5">Weaknesses</p>
                                    <ul className="space-y-1 text-slate-300">
                                      {comp.weaknesses.map((w, i) => (
                                        <li key={i}>• {w}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Key Differentiators tags list */}
                        <div className="p-5 rounded-2xl bg-[#090a19] border border-[#202344]">
                          <h4 className="font-bold text-sm text-white uppercase tracking-wider mb-3">Key Differentiator Strategies</h4>
                          <div className="flex flex-wrap gap-2.5">
                            {selectedProject.competitors.differentiators.map((diff, idx) => (
                              <div key={idx} className="p-3 rounded-xl bg-[#0c0d24] border border-[#1b1e36] text-xs text-slate-300 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                                <span>{diff}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {/* 4. PRICING TIER AGENT */}
                {activeTab === 'pricing' && (
                  <div className="space-y-6">
                    {!selectedProject.pricingPlan ? (
                      <div className="p-12 text-center text-slate-500 bg-[#090a19] rounded-2xl border border-[#202344]">
                        <CreditCard className="w-10 h-10 text-slate-500 mx-auto animate-bounce mb-3" />
                        <h4 className="font-bold text-white mb-2">Pricing Structure & Tiers Pending</h4>
                        <p className="text-xs max-w-sm mx-auto leading-relaxed">Let the Pricing Agent balance subscription margins and determine free/starter templates.</p>
                      </div>
                    ) : (
                      <div className="space-y-6 text-left">
                        
                        {/* Summary of Pricing logic */}
                        <div className="p-5 rounded-xl bg-[#0a0c20] border border-[#23274f] text-xs text-slate-300 leading-relaxed">
                          <h4 className="font-bold text-white uppercase tracking-wider mb-1 text-left">Strategic Pricing Rationale</h4>
                          <p>{selectedProject.pricingPlan.pricingLogic}</p>
                        </div>

                        {/* Tiers visually styled on a modern card matrix */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {selectedProject.pricingPlan.tiers.map((tier, idx) => (
                            <div 
                              key={idx} 
                              className={`rounded-2xl p-6 border relative transition-all ${
                                idx === 1 
                                  ? 'bg-[#101332]/90 border-purple-500 shadow-[0_0_24px_rgba(139,92,246,0.25)] scale-[1.02]' 
                                  : 'bg-[#090a1d]/95 border-[#212445] hover:border-slate-600'
                              }`}
                            >
                              {idx === 1 && (
                                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-purple-600 text-white font-extrabold text-[9px] uppercase tracking-widest px-3 py-1 rounded-full shadow-md">
                                  RECOMMENDED
                                </span>
                              )}
                              
                              <p className="text-slate-400 font-bold uppercase tracking-wider text-[11px] mb-1">{tier.targetAudience}</p>
                              <h3 className="text-xl font-black text-white">{tier.planName}</h3>
                              
                              <div className="my-4 flex items-baseline gap-1">
                                <span className="text-3xl font-black text-white">{tier.price}</span>
                                <span className="text-xs text-slate-400 font-medium font-mono">/ {tier.billingFrequency}</span>
                              </div>

                              <ul className="space-y-2.5 text-xs text-slate-300 mb-6 border-t border-[#1d2038] pt-4 leading-relaxed">
                                {tier.features.map((feature, fIdx) => (
                                  <li key={fIdx} className="flex items-start gap-2 text-left">
                                    <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${idx === 1 ? 'text-purple-400' : 'text-indigo-400'}`} />
                                    <span>{feature}</span>
                                  </li>
                                ))}
                              </ul>

                              <button 
                                onClick={() => {
                                  const rawPlan = tier.planName.toLowerCase();
                                  let finalPlan: 'free' | 'starter' | 'pro' | 'enterprise' = 'free';
                                  if (rawPlan.includes('starter') || rawPlan.includes('pilot')) finalPlan = 'starter';
                                  if (rawPlan.includes('pro') || rawPlan.includes('launch') || rawPlan.includes('growth')) finalPlan = 'pro';
                                  if (rawPlan.includes('enterprise') || rawPlan.includes('apex')) finalPlan = 'enterprise';
                                  
                                  handleSubscriptionUpgrade(finalPlan);
                                }}
                                className={`w-full py-2 rounded-xl text-xs font-bold transition-all shadow-md ${
                                  idx === 1 
                                    ? 'bg-purple-600 hover:bg-purple-500 text-white' 
                                    : 'bg-[#181a3d] hover:bg-[#202353] border border-[#2b2e59] text-indigo-300'
                                }`}
                              >
                                {idx === 0 ? 'Activate Plan' : `Checkout with ${idx === 1 ? 'Stripe' : 'Razorpay'}`}
                              </button>
                            </div>
                          ))}
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {/* 5. MVP ROADMAP TIMELINE */}
                {activeTab === 'mvp' && (
                  <div className="space-y-6">
                    {!selectedProject.mvpPlan ? (
                      <div className="p-12 text-center text-slate-500 bg-[#090a19] rounded-2xl border border-[#202344]">
                        <Layers className="w-10 h-10 text-slate-500 mx-auto animate-bounce mb-3" />
                        <h4 className="font-bold text-white mb-2">MVP Action Roadmap Pending</h4>
                        <p className="text-xs max-w-sm mx-auto leading-relaxed">Let the MVP Agent generate a detailed 4-week development roadmap structure.</p>
                      </div>
                    ) : (
                      <div className="space-y-6 text-left">
                        
                        {/* High level targeted features */}
                        <div className="p-5 rounded-2xl bg-[#090a19] border border-[#202344] text-left">
                          <h4 className="font-bold text-xs text-white uppercase tracking-wider mb-2.5">Scope of MVP Features</h4>
                          <div className="flex flex-wrap gap-2 text-xs">
                            {selectedProject.mvpPlan.features.map((feat, idx) => (
                              <span key={idx} className="bg-slate-950 border border-[#212443] text-indigo-300 rounded-lg py-1.5 px-3">
                                {feat}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Interactive 4 Week Roadmap Accordion Timeline */}
                        <div className="relative border-l border-[#1f2244] pl-6 ml-4 space-y-8 py-2 text-left">
                          {selectedProject.mvpPlan.weeks.map((week, idx) => (
                            <div key={idx} className="relative">
                              
                              {/* Dot status indicators */}
                              <span className="absolute -left-10 top-1.5 bg-[#050510] ring-4 ring-[#1c1f41] p-1.5 rounded-full border border-purple-500 flex items-center justify-center">
                                <span className="w-2, h-2 rounded-full bg-purple-500 font-bold font-mono text-[9px] text-white flex items-center justify-center w-4 h-4">
                                  {week.week}
                                </span>
                              </span>

                              <div className="p-5 rounded-2xl bg-[#090a1e]/90 border border-[#1d2142]">
                                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest font-mono">Week {week.week} Iteration Target</span>
                                <h4 className="font-extrabold text-sm text-slate-200 mt-1">{week.title}</h4>
                                
                                <div className="space-y-3 mt-3 border-t border-[#181a33] pt-3">
                                  {week.sprints.map((sprint, sIdx) => (
                                    <div key={sIdx} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
                                      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-[#191d3d]">
                                        <p className="font-bold text-indigo-400 text-xs">Sprints Plan</p>
                                        <p className="text-slate-300 mt-1">{sprint.description}</p>
                                      </div>
                                      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-[#191d3d]">
                                        <p className="font-bold text-amber-400 text-xs text-left">Deliverable Target</p>
                                        <p className="text-slate-300 mt-1">{sprint.deliverable}</p>
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                <div className="mt-3.5 flex flex-wrap gap-2">
                                  {week.milestones.map((mil, mIdx) => (
                                    <span key={mIdx} className="text-[10px] font-bold uppercase bg-purple-500/10 text-purple-400 py-1 px-2.5 rounded border border-purple-500/20 font-mono">
                                      ✓ {mil}
                                    </span>
                                  ))}
                                </div>

                              </div>

                            </div>
                          ))}
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {/* 6. MARKETING AGENT TAB */}
                {activeTab === 'marketing' && (
                  <div className="space-y-6">
                    {!selectedProject.marketingPlan ? (
                      <div className="p-12 text-center text-slate-500 bg-[#090a19] rounded-2xl border border-[#202344]">
                        <TrendingUp className="w-10 h-10 text-slate-500 mx-auto animate-bounce mb-3" />
                        <h4 className="font-bold text-white mb-2">Marketing Strategy Blueprint Pending</h4>
                        <p className="text-xs max-w-sm mx-auto leading-relaxed">Let the Marketing Agent map targeted search organic SEO vectors, social platforms, and content calendar schedules.</p>
                      </div>
                    ) : (
                      <div className="space-y-6 text-left text-xs">
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 leading-relaxed">
                          
                          {/* SEO keywords optimized targeting */}
                          <div className="p-5 rounded-2xl bg-[#090a19] border border-[#202344]">
                            <h4 className="font-bold text-white text-sm uppercase tracking-wider mb-3">SEO Targeting Strategy</h4>
                            <ul className="space-y-2">
                              {selectedProject.marketingPlan.seoStrategy.map((seo, idx) => (
                                <li key={idx} className="flex items-start gap-2 bg-[#0c0d23] border border-[#1a1d3c] p-2.5 rounded-xl text-slate-300">
                                  <Search className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                                  <span>{seo}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Drip sequences & Launch channels details */}
                          <div className="p-5 rounded-2xl bg-[#090a19] border border-[#202344]">
                            <h4 className="font-bold text-white text-sm uppercase tracking-wider mb-3">Launch Channels & CRM</h4>
                            <div className="space-y-4">
                              <div>
                                <p className="font-bold text-purple-400 uppercase tracking-widest text-[10px] mb-1.5 font-mono">LAUNCH PLATFORMS</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {selectedProject.marketingPlan.launchChannels.map((c, i) => (
                                    <span key={i} className="bg-[#0b0c22] border border-[#24274c] px-2.5 py-1 rounded text-slate-300">
                                      {c}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <p className="font-bold text-indigo-400 uppercase tracking-widest text-[10px] mb-1 font-mono">AUTOMATED SOCIAL BLUEPRINT</p>
                                <ul className="space-y-1.5 text-slate-400 list-disc list-inside">
                                  {selectedProject.marketingPlan.socialMediaPlan.map((p, idx) => (
                                    <li key={idx}> {p}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>

                        </div>

                        {/* Content calendar scheduling tracker */}
                        <div className="p-6 rounded-2xl bg-[#090a19] border border-[#202344] text-left">
                          <h4 className="font-bold text-sm text-slate-200 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-purple-400" />
                            Launch Content Calendar Schedule
                          </h4>
                          <table className="w-full text-left text-xs text-slate-300 border-collapse">
                            <thead>
                              <tr className="border-b border-[#282d5e] text-slate-400 font-mono text-[10px]">
                                <th className="pb-2.5">TARGET CHANNEL</th>
                                <th className="pb-2.5">EDUCATIONAL CONTENT TOPIC</th>
                                <th className="pb-2.5 text-right">PUBLISH TIMELINE</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#171a35]">
                              {selectedProject.marketingPlan.contentCalendar.map((cc, i) => (
                                <tr key={i} className="hover:bg-slate-900/10">
                                  <td className="py-3 font-mono text-purple-400 font-bold">{cc.channel}</td>
                                  <td className="py-3 text-slate-200">{cc.topic}</td>
                                  <td className="py-3 text-right font-mono font-medium text-emerald-400">{cc.publishTime}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {/* 7. FINANCIAL FORECAST TABS */}
                {activeTab === 'finance' && (
                  <div className="space-y-6">
                    {!selectedProject.financialForecast ? (
                      <div className="p-12 text-center text-slate-500 bg-[#090a19] rounded-2xl border border-[#202344]">
                        <Lock className="w-10 h-10 text-slate-500 mx-auto animate-bounce mb-3" />
                        <h4 className="font-bold text-white mb-2">Financial Predictions Locker Pending</h4>
                        <p className="text-xs max-w-sm mx-auto leading-relaxed">Let the Finance Agent simulate MRR projections, growth acquisition costs (CAC estimates), margins, and profits ratios.</p>
                      </div>
                    ) : (
                      <div className="space-y-6 text-left">
                        
                        {/* Static metrics cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-left">
                          <div className="p-5 rounded-xl bg-[#090a19] border border-[#202344] flex items-center gap-3.5">
                            <div className="w-10 h-10 rounded bg-emerald-500/10 flex items-center justify-center text-emerald-400 shrink-0">
                              <DollarSign className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Unit Acquisition Cost (CAC)</p>
                              <p className="text-lg font-bold text-white mt-0.5">{selectedProject.financialForecast.cacEstimate}</p>
                            </div>
                          </div>
                          <div className="p-5 rounded-xl bg-[#090a19] border border-[#202344] flex items-center gap-3.5">
                            <div className="w-10 h-10 rounded bg-purple-500/10 flex items-center justify-center text-purple-400 shrink-0">
                              <Award className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Calculated Lifetime Value (LTV)</p>
                              <p className="text-lg font-bold text-white mt-0.5">{selectedProject.financialForecast.ltvEstimate}</p>
                            </div>
                          </div>
                        </div>

                        {/* Financial Chart projections container */}
                        <div className="p-6 rounded-2xl bg-[#090a19] border border-[#202344]" id="financial_chart">
                          <h3 className="font-bold text-sm text-white uppercase tracking-wider mb-4 text-left">12-Month Profit Margin Projection</h3>
                          <div className="h-56 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart
                                data={getForecastChartData()}
                                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                              >
                                <defs>
                                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                  </linearGradient>
                                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                                  </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#252a4e" />
                                <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                                <YAxis stroke="#64748b" fontSize={10} />
                                <Tooltip contentStyle={{ backgroundColor: '#090b1d', borderColor: '#202341' }} />
                                <Area type="monotone" dataKey="Revenue" stroke="#10b981" fillOpacity={1} fill="url(#colorRev)" strokeWidth={2} />
                                <Area type="monotone" dataKey="Profit" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorProfit)" strokeWidth={2} />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                        {/* Assumptions list */}
                        <div className="p-5 rounded-2xl bg-[#090a19] border border-[#202344] text-xs">
                          <h4 className="font-bold text-white uppercase tracking-wider mb-2.5 text-left">Primary Model Projections Assumptions</h4>
                          <ul className="space-y-1.5 text-slate-300 pl-3 list-decimal font-medium leading-relaxed">
                            {selectedProject.financialForecast.assumptions.map((ass, i) => (
                              <li key={i}>{ass}</li>
                            ))}
                          </ul>
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {/* 8. PITCH DECK TAB CAROUSEL */}
                {activeTab === 'pitch' && (
                  <div className="space-y-6">
                    {!selectedProject.pitchDeck ? (
                      <div className="p-12 text-center text-slate-500 bg-[#090a19] rounded-2xl border border-[#202344]">
                        <Award className="w-10 h-10 text-slate-500 mx-auto animate-bounce mb-3" />
                        <h4 className="font-bold text-white mb-2">Investor Pitch Deck Structure Pending</h4>
                        <p className="text-xs max-w-sm mx-auto leading-relaxed">Let the Deck Orchestrator formulate Problem and Solution core slides vectors.</p>
                      </div>
                    ) : (
                      <div className="space-y-6 text-left">
                        
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-sm text-white uppercase tracking-wider">Early-Stage VC Pitch Slides Structure</h3>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => triggerExport('PDF')}
                              className="px-3 py-1.5 bg-[#0e102b] hover:bg-[#1a1c43] border border-[#21244f] rounded-xl text-xs text-slate-300 font-bold transition-all flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Export PDF</span>
                            </button>
                            <button 
                              onClick={() => triggerExport('PPTX')}
                              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 rounded-xl text-xs text-white font-extrabold transition-all flex items-center gap-1 shadow-sm"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              <span>Export PPTX</span>
                            </button>
                          </div>
                        </div>

                        {/* Interactive VC Slides Carousel Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {selectedProject.pitchDeck.slides.map((slide, sIdx) => (
                            <div key={sIdx} className="p-6 rounded-2xl bg-gradient-to-tr from-[#090a1b] to-[#12143a] border border-[#242851] text-left relative overflow-hidden">
                              <span className="absolute top-4 right-4 bg-purple-500/10 border border-purple-500/30 text-purple-400 font-mono font-bold text-xs px-2.5 py-0.5 rounded-full">
                                Slide #{slide.slideNumber}
                              </span>
                              
                              <p className="text-[10px] text-purple-400 uppercase tracking-widest font-extrabold font-mono mb-1">Investor Slide Outline</p>
                              <h4 className="font-black text-white text-base mb-4 tracking-tight leading-snug">{slide.title}</h4>
                              
                              <ul className="space-y-3 text-xs text-slate-300 leading-relaxed mb-4 list-disc pl-4 font-medium">
                                {slide.bullets.map((bullet, bIdx) => (
                                  <li key={bIdx}>{bullet}</li>
                                ))}
                              </ul>

                              <div className="border-t border-[#191d3e] pt-3.5 mt-4 text-[11px] font-medium font-mono text-slate-400 flex items-start gap-1.5">
                                <span className="text-purple-400 font-extrabold shrink-0">KEY TAKEAWAY:</span>
                                <span>{slide.keyTakeaway}</span>
                              </div>

                            </div>
                          ))}
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {/* 9. SUCCESS GAUGE AND VALIDATION */}
                {activeTab === 'score' && (
                  <div className="space-y-6">
                    {!selectedProject.score ? (
                      <div className="p-12 text-center text-slate-500 bg-[#090a19] rounded-2xl border border-[#202344]">
                        <Award className="w-10 h-10 text-slate-500 mx-auto animate-bounce mb-3" />
                        <h4 className="font-bold text-white mb-2">Startup Success Valuator Metrics Pending</h4>
                        <p className="text-xs max-w-sm mx-auto leading-relaxed">Let the Score Engine evaluate market size, demand, feasibility, monetization capacity, and growth indicators.</p>
                      </div>
                    ) : (
                      <div className="space-y-6 text-left">
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 leading-relaxed">
                          
                          {/* Left: Overall gauge panel */}
                          <div className="p-6 rounded-2xl bg-[#090a19]/90 border border-[#202344] relative overflow-hidden flex flex-col justify-between">
                            <h3 className="font-bold text-slate-200 text-sm tracking-wide uppercase">AI Overall Viability Index</h3>
                            
                            <div className="my-6 relative flex flex-col items-center justify-center group">
                              {/* Glowing background halo */}
                              <div className="absolute inset-0 bg-purple-500/5 rounded-full blur-xl pointer-events-none" />
                              <div className="w-48 h-48 flex items-center justify-center bg-black/45 rounded-full border border-[#1b1e3b] p-3 text-center">
                                <div>
                                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest font-mono">VALUATOR INDEX</span>
                                  <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-300 to-cyan-400 mt-1">
                                    {selectedProject.score.overallScore}%
                                  </p>
                                  <span className="text-[10px] font-bold text-emerald-400 block mt-1">Excellent Segment</span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="p-4 rounded-xl bg-[#0c0d24] border border-[#1d2044] text-xs leading-relaxed text-slate-300 font-semibold italic text-center">
                              &ldquo;{selectedProject.score.verdict}&rdquo;
                            </div>
                          </div>

                          {/* Right: Radar/Bar attributes metrics */}
                          <div className="p-6 rounded-2xl bg-[#090a19]/90 border border-[#202344]">
                            <h3 className="font-bold text-slate-200 text-sm tracking-wide mb-4 uppercase">Co-founder Factors Breakdowns</h3>
                            
                            <div className="space-y-3 text-xs leading-relaxed">
                              {[
                                { key: 'Market Size Opportunities', val: selectedProject.score.factors.marketSize, clr: 'bg-purple-500' },
                                { key: 'Organic Client Demand Metrics', val: selectedProject.score.factors.demand, clr: 'bg-indigo-500' },
                                { key: 'Niche Competitive Defensibility', val: selectedProject.score.factors.competition, clr: 'bg-rose-500' },
                                { key: 'Monetization & MRR Feasibility', val: selectedProject.score.factors.monetization, clr: 'bg-emerald-500' },
                                { key: 'Growth & Multi-unit Scalability', val: selectedProject.score.factors.growthPotential, clr: 'bg-amber-500' },
                                { key: 'Setup Regulatory & Engineering Ease', val: selectedProject.score.factors.feasibility, clr: 'bg-cyan-500' }
                              ].map((item, id) => (
                                <div key={id}>
                                  <div className="flex justify-between font-bold text-slate-300 text-[10.5px] tracking-wide mb-1">
                                    <span>{item.key}</span>
                                    <span>{item.val}%</span>
                                  </div>
                                  <div className="w-full h-1.5 bg-[#171a39] rounded-full overflow-hidden">
                                    <div className={`h-full ${item.clr}`} style={{ width: `${item.val}%` }} />
                                  </div>
                                </div>
                              ))}
                            </div>

                          </div>

                        </div>

                      </div>
                    )}
                  </div>
                )}

              </div>
            )}

          </div>

        </div>

      </main>

      {/* FLOATING PERSISTENT COPILOT CHAT SIDEBAR PANEL */}
      <div className={`fixed bottom-6 right-6 z-40 transition-all ${chatOpen ? 'w-80 sm:w-96' : 'w-auto'}`} id="floating_widgets">
        {chatOpen ? (
          <div className="rounded-2xl bg-[#090b1d] border border-[#2b305c] shadow-[0_12px_36px_rgba(0,0,0,0.7)] flex flex-col h-[450px] overflow-hidden text-left">
            
            {/* Header info bar */}
            <div className="p-4 bg-gradient-to-r from-purple-900/40 to-indigo-900/40 border-b border-[#202341] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-pink-500/10 border border-pink-500/30 text-pink-400">
                  <Brain className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">Co-founder Grounded Chat</h4>
                  <p className="text-[9.5px] text-slate-400 font-mono italic">{selectedProject ? `🏢 ${selectedProject.name}` : 'Ready for ideas'}</p>
                </div>
              </div>
              <button 
                onClick={() => setChatOpen(false)}
                className="p-1 rounded bg-[#151731] hover:bg-[#202245] border border-[#272a50] text-slate-400 hover:text-white transition-all shadow"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Chat discussion log blocks */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs font-medium scrollbar-thin">
              
              <div className="p-3 bg-[#11132e] border border-indigo-500/15 rounded-xl text-slate-300 leading-relaxed">
                <p className="font-bold text-white uppercase text-[9px] mb-1 tracking-wider font-mono">Co-founder Onboarding Partner</p>
                <span>Greetings! I am dynamically grounded with all computations inside <span className="text-purple-400 font-bold">{selectedProject?.name || 'this startup ideas'}</span> workspace variables. Ask me anything about marketing budgets, pitch strategies, target niches, and more!</span>
              </div>

              {chatHistory.map((m) => (
                <div 
                  key={m.id} 
                  className={`flex flex-col max-w-[85%] ${
                    m.role === 'user' ? 'ml-auto items-end text-right' : 'items-start text-left'
                  }`}
                >
                  <p className="text-[9px] uppercase tracking-wider text-slate-500 mb-0.5">{m.role === 'user' ? 'Founder' : 'Copilot Partner'}</p>
                  <div 
                    className={`p-3 rounded-2xl leading-relaxed font-semibold transition-all ${
                      m.role === 'user'
                        ? 'bg-purple-600/20 border border-purple-500/30 text-slate-100 rounded-tr-none'
                        : 'bg-[#10122e] border border-[#1e224e] text-slate-300 rounded-tl-none font-mono text-[11px]'
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.timestamp && <span className="text-[8px] text-slate-500 mt-1">{m.timestamp}</span>}
                </div>
              ))}

              <div ref={chatBottomRef} />
            </div>

            {/* Recommended fast queries pills */}
            <div className="px-4 py-2 bg-[#060814] border-t border-[#171a39] flex gap-1.5 overflow-x-auto whitespace-nowrap no-scrollbar shrink-0">
              {[
                "Target first 100 alpha users?",
                "Suggest key SEO triggers?",
                "What organic channels work?"
              ].map((pill, id) => (
                <button
                  key={id}
                  onClick={() => {
                    setChatInput(pill);
                  }}
                  className="px-2.5 py-1 bg-[#101332] hover:bg-[#1a1c4b] border border-[#212455] text-slate-300 rounded-lg text-[9.5px] font-bold font-mono tracking-wider transition-all cursor-pointer"
                >
                  {pill}
                </button>
              ))}
            </div>

            {/* Sticky message inputs */}
            <div className="p-3.5 bg-[#08091a] border-t border-[#1e2142] flex gap-2 shrink-0">
              <input 
                type="text" 
                placeholder="Ask co-founder for launch guidance..." 
                className="flex-1 bg-[#101229] border border-[#22264d] focus:border-purple-400 focus:outline-none rounded-xl px-3 py-1.5 text-xs text-slate-100 font-medium"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') sendChatMessage();
                }}
              />
              <button 
                onClick={sendChatMessage}
                disabled={!chatInput.trim()}
                className="p-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white transition-all disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>
        ) : (
          <button 
            onClick={() => setChatOpen(true)}
            className="p-4 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-2xl hover:shadow-[0_0_24px_rgba(139,92,246,0.55)] transition-all flex items-center justify-center gap-2 group ring-2 ring-purple-500/20"
            title="Ask your AI Co-founder"
            id="chat_trigger"
          >
            <MessageSquare className="w-5.5 h-5.5 text-white animate-pulse" />
            <span className="font-bold text-xs pr-1 select-none pointer-events-none max-w-0 overflow-hidden group-hover:max-w-[150px] transition-all whitespace-nowrap">
              Ask Co-founder
            </span>
          </button>
        )}
      </div>

      {/* FOOTER */}
      <footer className="w-full bg-[#030308]/60 border-t border-[#1a1d35] py-8 px-4 mt-12 text-center" id="main_footer">
        <p className="text-xs text-slate-500 font-medium">© 2026 AI Founder Copilot Inc. Fully compatible with Google Gemini models. Developed by <strong>CodewithK</strong>.</p>
        <p className="text-[10px] text-slate-600 mt-1">SaaS Launch Acceleration platform. High security sandboxed execution vectors cached locally in filesystem caches.</p>
      </footer>

      {/* MODAL 0: EDIT PROJECT DETAILS */}
      {editProjectModal && selectedProject && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#090b1c] border border-[#2a2f58] p-6 rounded-2xl max-w-md w-full text-left relative shadow-2xl">
            <button 
              onClick={() => setEditProjectModal(false)}
              className="absolute top-4 right-4 p-1 rounded-md bg-[#131531] border border-[#23264f] text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-extrabold text-white mb-1.5 flex items-center gap-2">
              <Settings className="w-4 h-4 text-purple-400" />
              Modify Founder Hypothesis Parameters
            </h3>
            <p className="text-xs text-slate-400 mb-4 font-sans font-medium">Redefine target market sectors, startup ideas, or brand names to pivot active AI Grounding nodes safely.</p>
            
            <form onSubmit={handleEditProjectSubmit} className="space-y-4 text-xs text-left">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Project / Brand Name</label>
                <input 
                  type="text" 
                  value={editProjectName}
                  onChange={(e) => setEditProjectName(e.target.value)}
                  className="w-full bg-[#101229] border border-[#22264d] rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-purple-400"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Niche Sector / Industry Segment</label>
                <input 
                  type="text" 
                  value={editProjectIndustry}
                  onChange={(e) => setEditProjectIndustry(e.target.value)}
                  className="w-full bg-[#101229] border border-[#22264d] rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-purple-400"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Business Statement / Elevator Idea</label>
                <textarea 
                  rows={3}
                  value={editProjectIdea}
                  onChange={(e) => setEditProjectIdea(e.target.value)}
                  className="w-full bg-[#101229] border border-[#22264d] focus:border-purple-400 focus:outline-none rounded-xl px-3 py-2 text-slate-200 leading-relaxed"
                  required
                />
              </div>
              <button 
                type="submit" 
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 rounded-xl font-bold text-white transition-all shadow-md"
              >
                Apply Pivot Statement
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 1: STRIPE & RAZORPAY BILLING UPGRADE DRAWER */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#090b1c] border border-[#2a2f58] p-6 rounded-2xl max-w-lg w-full text-left relative shadow-2xl">
            <button 
              onClick={() => setShowUpgradeModal(false)}
              className="absolute top-4 right-4 p-1 rounded-md bg-[#131531] border border-[#23264f] text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-xl font-extrabold text-white mb-1.5 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-purple-400" />
              Upgrade Co-founder Seat
            </h3>
            <p className="text-xs text-slate-400 mb-6">Choose any plan below to simulate real payment workflows. This instantly activates Pro/Enterprise permissions on our local server variables!</p>
            <div className="space-y-3">
              {[
                { name: 'Starter Plan', price: '$49/mo', gate: 'Razorpay Gate', planKey: 'starter', desc: 'Best for single independent builders or boot camp founders.' },
                { name: 'Pro Launch', price: '$99/mo', gate: 'Stripe Sandbox Checkout', planKey: 'pro', desc: 'Unlock access to Unlimited API chains, Churn ML warnings, and complete pitch cards.' },
                { name: 'Enterprise Apex', price: '$249/mo', gate: 'Instant Bank Transfer SIM', planKey: 'enterprise', desc: 'Secure custom workspace limits and multi-tenant admin telemetry modules.' }
              ].map((tier, tid) => (
                <div 
                  key={tid}
                  onClick={() => handleSubscriptionUpgrade(tier.planKey as any)}
                  className="p-3.5 rounded-xl bg-[#0e102b] hover:bg-[#1a1c43] border border-[#212450] hover:border-purple-500/50 cursor-pointer transition-all flex items-center justify-between gap-4"
                >
                  <div className="text-xs">
                    <p className="font-extrabold text-white text-sm">{tier.name} — <span className="text-purple-400">{tier.price}</span></p>
                    <p className="text-slate-400 mt-1 text-[11px] leading-relaxed">{tier.desc}</p>
                    <span className="text-[9.5px] uppercase font-bold text-indigo-400 bg-indigo-500/10 rounded px-1.5 py-0.5 mt-2 inline-block font-mono">
                      Via {tier.gate}
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: AUTH MODAL DRAWER */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#090b1c] border border-[#2a2f58] p-6 rounded-2xl max-w-sm w-full text-left relative shadow-2xl">
            <button 
              onClick={() => {
                setShowAuthModal(false);
                setShowForgotPassword(false);
              }}
              className="absolute top-4 right-4 p-1 rounded-md bg-[#131531] border border-[#23264f] text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
            
            {showForgotPassword ? (
              <div>
                <h3 className="text-lg font-black text-white mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-purple-400 animate-pulse" />
                  Vault Key Retrieval
                </h3>
                <p className="text-xs text-slate-400 mb-4 font-medium">Specify your registered founder email address to receive secure OTP reset configurations.</p>
                <form onSubmit={handleForgotPasswordSubmit} className="space-y-4 text-xs text-left">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Registered Email</label>
                    <input 
                      type="email" 
                      placeholder="name@company.com"
                      className="w-full bg-[#101229] border border-[#22264d] rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-purple-400 font-medium"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      required
                    />
                  </div>
                  <button 
                    type="submit" 
                    className="w-full py-2 bg-purple-600 hover:bg-purple-500 rounded-xl font-bold text-white transition-all shadow"
                  >
                    Send OTP Reset Sequence
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                    className="w-full py-1.5 bg-[#141630] hover:bg-[#1a1c3b] rounded-xl font-semibold text-slate-400 text-[10.5px] transition-colors border border-[#242852]"
                  >
                    Go Back to Login
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <h3 className="text-md font-black text-white mb-1">
                  {authIsSignUp ? 'Claim Founder Workspace' : 'Secure Co-founder Verification'}
                </h3>
                <p className="text-[10.5px] text-slate-400 mb-3.5 font-medium">Gain priority access to GPU-grounded analysis pipelines instantly.</p>
                
                <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs text-left">
                  {authIsSignUp && (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Full Name</label>
                      <input 
                        type="text" 
                        placeholder="e.g., Karthikeyan E."
                        className="w-full bg-[#101229] border border-[#22264d] rounded-xl px-3 py-1.5 text-slate-200 focus:outline-none focus:border-purple-400"
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        required
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Email Address</label>
                    <input 
                      type="email" 
                      placeholder="name@company.com"
                      className="w-full bg-[#101229] border border-[#22264d] rounded-xl px-3 py-1.5 text-slate-200 focus:outline-none focus:border-purple-400"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Secret Vault Password</label>
                      {!authIsSignUp && (
                        <button
                          type="button"
                          onClick={() => setShowForgotPassword(true)}
                          className="text-[9.5px] text-purple-400 hover:underline"
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>
                    <input 
                      type="password" 
                      placeholder="••••••••"
                      className="w-full bg-[#101229] border border-[#22264d] rounded-xl px-3 py-1.5 text-slate-200 focus:outline-none focus:border-purple-400"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      required
                    />
                  </div>
                  
                  <button 
                    type="submit" 
                    className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl font-bold text-white transition-all shadow-lg hover:shadow-purple-500/10 mt-1"
                    id="submit_auth"
                  >
                    {authIsSignUp ? 'Generate Secure Workspace Token' : 'Authenticate Credentials'}
                  </button>
                </form>

                {/* Secure SSO Google/GitHub auth integration separators */}
                <div className="my-3.5 flex items-center justify-between text-[9px] uppercase tracking-widest font-extrabold text-slate-500">
                  <span className="w-1/4 h-px bg-[#181d3d]" />
                  <span>Integrate OAuth 2.0 Identity Server</span>
                  <span className="w-1/4 h-px bg-[#181d3d]" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleOAuthLogin('google')}
                    className="py-1.5 px-3 bg-[#0f112a] border border-[#212652] hover:bg-[#181a3d] rounded-xl text-[10px] font-bold text-slate-300 transition-all flex items-center justify-center gap-1.5"
                  >
                    <img src="https://api.dicebear.com/7.x/identicon/svg?seed=google" className="w-3.5 h-3.5 rounded-full" />
                    <span>Google Secure Log</span>
                  </button>
                  <button
                    onClick={() => handleOAuthLogin('github')}
                    className="py-1.5 px-3 bg-[#0f112a] border border-[#212652] hover:bg-[#181a3d] rounded-xl text-[10px] font-bold text-slate-300 transition-all flex items-center justify-center gap-1.5"
                  >
                    <img src="https://api.dicebear.com/7.x/identicon/svg?seed=github" className="w-3.5 h-3.5 rounded-full" />
                    <span>GitHub Partner SSO</span>
                  </button>
                </div>

                <div className="border-t border-[#1e2140] pt-3 mt-3.5 text-center">
                  <button 
                    onClick={() => setAuthIsSignUp(!authIsSignUp)}
                    className="text-[10px] text-slate-400 hover:text-white font-bold underline"
                    id="toggle_auth_path"
                  >
                    {authIsSignUp ? 'Already own a co-founder vault? Sign In' : 'Claim a brand new founder sandbox? Sign Up'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 3: PLATFORM CUSTOM SUPPORT TICKET MODAL */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#090b1c] border border-[#2a2f58] p-6 rounded-2xl max-w-md w-full text-left relative shadow-2xl">
            <button 
              onClick={() => setShowSupportModal(false)}
              className="absolute top-4 right-4 p-1 rounded-md bg-[#131531] border border-[#23264f] text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-extrabold text-white mb-1.5 flex items-center gap-2">
              <Mail className="w-5 h-5 text-indigo-400" />
              Lodge Support Escalation Ticket
            </h3>
            <p className="text-xs text-slate-400 mb-4">Have an integration question or need specialized server-side capabilities? Describe your issue to sync log entries to our Admin desk.</p>
            
            <form onSubmit={handleSupportSubmit} className="space-y-3.5 text-xs text-left font-medium">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Ticket Subject</label>
                <input 
                  type="text" 
                  placeholder="e.g. Custom Payment Options Help"
                  className="w-full bg-[#101229] border border-[#22264d] focus:border-purple-400 focus:outline-none rounded-xl px-3 py-2 text-slate-200"
                  value={supportSubject}
                  onChange={(e) => setSupportSubject(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Query / Inquiry Message</label>
                <textarea 
                  rows={4}
                  placeholder="Provide precise details of the help needed, features requested, or bug reports encountered..."
                  className="w-full bg-[#101229] border border-[#22264d] focus:border-purple-400 focus:outline-none rounded-xl px-3 py-2 text-xs text-slate-200 leading-relaxed"
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  required
                />
              </div>
              <button 
                type="submit" 
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-extrabold text-white transition-all shadow"
                id="submit_support_ticket"
              >
                Log Ticket Entry
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
