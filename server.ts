/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  connectMongoDB,
  hashPassword,
  signToken,
  verifyToken,
  db
} from './server_db';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// ----------------------------------------------------
// SYSTEM PERFORMANCE: RATE-LIMITING & REDIS-STYLE CACHING
// ----------------------------------------------------
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
function rateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 60000; // 1 minute
  let client = rateLimitMap.get(ip);
  
  if (!client || now > client.resetTime) {
    client = { count: 1, resetTime: now + windowMs };
    rateLimitMap.set(ip, client);
    return next();
  }
  
  client.count += 1;
  if (client.count > 120) { // Limit to 120 requests per minute
    return res.status(429).json({ error: 'Too many requests. Performance rate limit triggered. Please hold on!' });
  }
  next();
}
app.use(rateLimiter);

// Global In-Memory Redis Caching Simulation
const performanceCache = new Map<string, { data: any; expires: number }>();
function getCache(key: string): any | null {
  const item = performanceCache.get(key);
  if (!item) return null;
  if (Date.now() > item.expires) {
    performanceCache.delete(key);
    return null;
  }
  return item.data;
}
function setCache(key: string, data: any, ttlMs: number = 600000) { // 10 minutes TTL
  performanceCache.set(key, { data, expires: Date.now() + ttlMs });
}

// ----------------------------------------------------
// DATABASE SYSTEM INITIALIZATION
// ----------------------------------------------------
connectMongoDB().then((connected) => {
  if (connected) {
    console.log('Production server connected cleanly to MongoDB Atlas!');
  } else {
    console.log('Production DB system successfully started in high-performance local database mode.');
  }
});

// JWT authentication checking helper middleware
async function getAuthenticatedUser(req: express.Request): Promise<any | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const token = authHeader.replace('Bearer ', '');
  const decoded = verifyToken(token);
  if (!decoded) return null;
  
  const uColl = await db.users();
  return await uColl.findOne({ id: decoded.id });
}

async function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Client lacks valid authenticated session. Authenticate access first.' });
  }
  (req as any).user = user;
  next();
}

// ----------------------------------------------------
// REAL GOOGLE GEMINI 3.5 FLASH INITIALIZATION
// ----------------------------------------------------
let aiClient: GoogleGenAI | null = null;
const geminiApiKey = process.env.GEMINI_API_KEY;

if (geminiApiKey && geminiApiKey !== 'MY_GEMINI_API_KEY') {
  aiClient = new GoogleGenAI({
    apiKey: geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
  console.log('Real Gemini Co-founder AI Model activated successfully!');
} else {
  console.log('Placeholder or empty Gemini key. Initializing strategic offline co-founder simulation pipelines.');
}

// ----------------------------------------------------
// AUTHENTICATION SAAS PIPELINE
// ----------------------------------------------------
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!email || !name) {
    return res.status(400).json({ error: 'Full Name and Email Address are required specifications.' });
  }

  try {
    const uColl = await db.users();
    const existing = await uColl.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'This email is already associated with an active founder seat.' });
    }

    const newUser = {
      id: 'user_' + Date.now(),
      email: email,
      name: name,
      passwordHash: hashPassword(password || '123456'),
      role: 'user',
      subscription: 'free',
      verified: false,
      notifications: [
        { id: 'notif_1', text: 'Welcome to AI Founder Copilot! Your project vault is now online.', read: false, createdAt: new Date().toISOString() }
      ],
      avatarUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(name)}`,
      createdAt: new Date().toISOString()
    };

    await uColl.insertOne(newUser);
    const token = signToken(newUser);
    res.json({ success: true, token, user: newUser });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email Address is required to authenticate.' });
  }

  try {
    const uColl = await db.users();
    const user = await uColl.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Workspace user not registered with that email.' });
    }

    const providedHash = hashPassword(password || '123456');
    if (user.passwordHash && user.passwordHash !== providedHash) {
      return res.status(401).json({ error: 'Password credentials mismatched. Please retry.' });
    }

    const token = signToken(user);
    res.json({ success: true, token, user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// OAuth Simulated Single-Sign-On Endpoints
app.post('/api/auth/oauth', async (req, res) => {
  const { provider, email, name, avatarUrl } = req.body;
  if (!email || !name) {
    return res.status(400).json({ error: 'OAuth response contains insufficient data.' });
  }

  try {
    const uColl = await db.users();
    let user = await uColl.findOne({ email });
    
    if (!user) {
      user = {
        id: 'user_' + provider + '_' + Date.now(),
        email: email,
        name: name,
        passwordHash: hashPassword(Math.random().toString(36)),
        role: 'user',
        subscription: 'free',
        verified: true,
        notifications: [
          { id: 'not_oa_' + Date.now(), text: `Authenticated securely via ${provider}. Cloud profile loaded.`, read: false, createdAt: new Date().toISOString() }
        ],
        avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(name)}`,
        createdAt: new Date().toISOString()
      };
      await uColl.insertOne(user);
    }

    const token = signToken(user);
    res.json({ success: true, token, user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      // Return custom seed profile for default unauthenticated local visitors
      const uColl = await db.users();
      const defaultUser = await uColl.findOne({ email: 'karthikeyanetha7@gmail.com' });
      return res.json({ user: defaultUser });
    }
    res.json({ user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Forgot path email trigger simulator
app.post('/api/auth/forgot', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }
  res.json({
    success: true,
    message: `Secure reset instructions sent: https://aifounder.co/auth/reset?key=${hashPassword(email)}`
  });
});

app.post('/api/auth/verify', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    const targetEmail = user ? user.email : 'karthikeyanetha7@gmail.com';
    const uColl = await db.users();
    await uColl.updateOne({ email: targetEmail }, { $set: { verified: true } });
    res.json({ success: true, message: 'Platform verification token accepted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Profile upload and settings endpoints
app.post('/api/auth/profile/update', async (req, res) => {
  const { name, avatarUrl } = req.body;
  try {
    const user = await getAuthenticatedUser(req);
    const targetId = user ? user.id : 'user_1';
    const uColl = await db.users();
    await uColl.updateOne({ id: targetId }, { $set: { name, avatarUrl } });
    const updatedUser = await uColl.findOne({ id: targetId });
    res.json({ success: true, user: updatedUser });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// CUSTOM NOTIFICATIONS ALERTS TRACKER
// ----------------------------------------------------
app.get('/api/notifications', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    const targetId = user ? user.id : 'user_1';
    const uColl = await db.users();
    const curr = await uColl.findOne({ id: targetId });
    res.json(curr?.notifications || []);
  } catch (err) {
    res.json([]);
  }
});

app.post('/api/notifications/clear', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    const targetId = user ? user.id : 'user_1';
    const uColl = await db.users();
    await uColl.updateOne({ id: targetId }, { $set: { notifications: [] } });
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false });
  }
});

async function addNotification(userId: string, text: string) {
  try {
    const uColl = await db.users();
    const newNotif = {
      id: 'notif_' + Date.now() + Math.random().toString(36).substring(4),
      text,
      read: false,
      createdAt: new Date().toISOString()
    };
    await uColl.updateOne(
      { id: userId },
      { $push: { notifications: newNotif } }
    );
  } catch (err) {
    console.error('Save notification error:', err);
  }
}

// ----------------------------------------------------
// PROJECT MANAGEMENT INTERFACES (CRUD + DUP + ARCHIVE)
// ----------------------------------------------------
app.get('/api/public/projects/:id', async (req, res) => {
  try {
    const pColl = await db.projects();
    const project = await pColl.findOne({ id: req.params.id });
    if (!project) {
      return res.status(404).json({ error: 'This public startup report is either private or does not exist.' });
    }
    res.json(project);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/projects/:id/comments', async (req, res) => {
  try {
    const pColl = await db.projects();
    const project = await pColl.findOne({ id: req.params.id });
    const defaultComments = [
      { id: '1', authorName: 'Marcus Aurelius (Advisor)', authorAvatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=marcus', content: 'Love the customer positioning. Double check the LTV projection margins on the Pro SaaS plan.', createdAt: new Date(Date.now() - 3600000 * 2).toISOString() },
      { id: '2', authorName: 'Karthikeyan E. (Founder)', authorAvatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=karthikeyan', content: 'Yes, looking to upgrade acquisition parameters once seed validation targets are reached.', createdAt: new Date(Date.now() - 3600000).toISOString() }
    ];
    if (!project) {
      return res.json(defaultComments);
    }
    res.json(project.comments || defaultComments);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects/:id/comments', async (req, res) => {
  const { authorName, authorAvatar, content } = req.body;
  if (!content) {
    return res.status(400).json({ error: 'Comment content is required.' });
  }
  try {
    const pColl = await db.projects();
    const project = await pColl.findOne({ id: req.params.id });
    if (!project) {
      return res.status(404).json({ error: 'Target project not found.' });
    }
    const defaultComments = [
      { id: '1', authorName: 'Marcus Aurelius (Advisor)', authorAvatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=marcus', content: 'Love the customer positioning. Double check the LTV projection margins on the Pro SaaS plan.', createdAt: new Date(Date.now() - 3600000 * 2).toISOString() },
      { id: '2', authorName: 'Karthikeyan E. (Founder)', authorAvatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=karthikeyan', content: 'Yes, looking to upgrade acquisition parameters once seed validation targets are reached.', createdAt: new Date(Date.now() - 3600000).toISOString() }
    ];
    const currentComments = project.comments || defaultComments;
    const newComment = {
      id: 'comment_' + Date.now() + Math.random().toString(36).substring(4),
      authorName: authorName || 'Teammate',
      authorAvatar: authorAvatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(authorName || 'Teammate')}`,
      content,
      createdAt: new Date().toISOString()
    };
    currentComments.push(newComment);
    await pColl.updateOne({ id: req.params.id }, { $set: { comments: currentComments } });
    res.json(newComment);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/projects/:id/invites', async (req, res) => {
  try {
    const pColl = await db.projects();
    const project = await pColl.findOne({ id: req.params.id });
    const defaultInvites = [
      { email: 'marcus@aifounder.com', role: 'advisor', status: 'Accepted' },
      { email: 'developer@aifounder.com', role: 'editor', status: 'Pending Invite' }
    ];
    if (!project) {
      return res.json(defaultInvites);
    }
    res.json(project.collaborators || defaultInvites);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects/:id/invites', async (req, res) => {
  const { email, role, status } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Collaborator email is required.' });
  }
  try {
    const pColl = await db.projects();
    const project = await pColl.findOne({ id: req.params.id });
    if (!project) {
      return res.status(404).json({ error: 'Target project not found.' });
    }
    const defaultInvites = [
      { email: 'marcus@aifounder.com', role: 'advisor', status: 'Accepted' },
      { email: 'developer@aifounder.com', role: 'editor', status: 'Pending Invite' }
    ];
    const currentInvites = project.collaborators || defaultInvites;
    const newInvite = {
      email,
      role: role || 'editor',
      status: status || 'Pending Invite'
    };
    currentInvites.push(newInvite);
    await pColl.updateOne({ id: req.params.id }, { $set: { collaborators: currentInvites } });
    res.json(newInvite);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/projects', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    const userId = user ? user.id : 'user_1';
    const pColl = await db.projects();
    const all = await pColl.find({ userId }).toArray();
    res.json(all);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects', async (req, res) => {
  const { name, idea, industry } = req.body;
  if (!name || !idea) {
    return res.status(400).json({ error: 'Project name and startup idea are required.' });
  }

  try {
    const user = await getAuthenticatedUser(req);
    const userId = user ? user.id : 'user_1';
    const pColl = await db.projects();
    
    const newProject = {
      id: 'proj_' + Date.now(),
      userId: userId,
      name: name,
      idea: idea,
      industry: industry || 'Tech/SaaS',
      createdAt: new Date().toISOString(),
      generationStatus: 'idle',
      currentGeneratingAgent: undefined,
      archived: false
    };

    await pColl.insertOne(newProject);
    await addNotification(userId, `New project storage created: "${name}". Pitch canvas ready to research.`);
    res.json(newProject);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/projects/:id', async (req, res) => {
  const { name, idea, industry, archived } = req.body;
  try {
    const pColl = await db.projects();
    await pColl.updateOne(
      { id: req.params.id },
      { $set: { name, idea, industry, archived } }
    );
    const updated = await pColl.findOne({ id: req.params.id });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  try {
    const pColl = await db.projects();
    await pColl.deleteOne({ id: req.params.id });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Project copy and comparison extensions
app.post('/api/projects/:id/duplicate', async (req, res) => {
  try {
    const pColl = await db.projects();
    const p = await pColl.findOne({ id: req.params.id });
    if (!p) return res.status(404).json({ error: 'Original project not found.' });

    const duplicate = {
      ...p,
      id: 'proj_dup_' + Date.now(),
      name: p.name + ' (Copy)',
      createdAt: new Date().toISOString()
    };
    delete duplicate._id; // prevent duplicate mongo id error

    await pColl.insertOne(duplicate);
    res.json(duplicate);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects/:id/archive', async (req, res) => {
  try {
    const pColl = await db.projects();
    await pColl.updateOne({ id: req.params.id }, { $set: { archived: true } });
    res.json({ success: true, message: 'Project successfully archived.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Dynamic startup scoring cross-comparison matrix
app.post('/api/projects/:id/compare', async (req, res) => {
  try {
    const pColl = await db.projects();
    const current = await pColl.findOne({ id: req.params.id });
    const userVal = current ? current.userId : 'user_1';
    const all = await pColl.find({ userId: userVal }).toArray();
    
    const comparisonMatrix = all.map(p => ({
      id: p.id,
      name: p.name,
      overallScore: p.score?.overallScore || 0,
      marketSize: p.marketResearch?.marketSize || 'N/A',
      growthPotential: p.score?.factors?.growthPotential || 0,
      feasibility: p.score?.factors?.feasibility || 0
    }));

    res.json(comparisonMatrix);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// MULTI AGENT SYSTEM PIPELINE & ORCHESTRATOR
// ----------------------------------------------------
app.post('/api/projects/:id/step', async (req, res) => {
  const projectId = req.params.id;
  const { step } = req.body;
  
  try {
    const pColl = await db.projects();
    const project = await pColl.findOne({ id: projectId });
    if (!project) {
      return res.status(404).json({ error: 'Co-founder project not found.' });
    }

    // Set interactive loader flags
    await pColl.updateOne({ id: projectId }, { $set: { generationStatus: 'generating', currentGeneratingAgent: step } });

    // Verify cache to optimize Gemini billing rate performance
    const cacheKey = `agent_${projectId}_${step}_v2`;
    const cachedData = getCache(cacheKey);

    if (cachedData) {
      console.log(`Loading optimized cached asset for: ${step}`);
      applyAgentJson(project, step, cachedData);
      project.generationStatus = step === 'score' ? 'completed' : 'generating';
      project.currentGeneratingAgent = undefined;
      await pColl.replaceOne({ id: projectId }, project);
      return res.json({ success: true, project });
    }

    if (!aiClient) {
      // Custom simulated fallbacks
      await new Promise(resolve => setTimeout(resolve, 1400));
      simulateAgentStep(project, step);
    } else {
      // Real Multi-Agent Orchestration with context feeding!
      const prompt = constructPromptForAgent(project, step);
      let toolsConfig: any[] = [];
      
      // Inject real grounding tool for Competitor search
      if (step === 'competitors' || step === 'research') {
        toolsConfig = [{ googleSearch: {} }];
      }

      const contentsPrompt = prompt + `\nYou MUST answer strictly in structured JSON structure matching requested type schemas. No extra details outside JSON object structure.`;

      const geminiResponse = await aiClient.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: contentsPrompt,
        config: {
          tools: toolsConfig,
          responseMimeType: 'application/json',
          temperature: 0.15
        }
      });

      const extractedText = geminiResponse.text || '{}';
      const parsedJSON = JSON.parse(extractedText);
      applyAgentJson(project, step, parsedJSON);

      // Save output in cache
      setCache(cacheKey, parsedJSON, 1800000); // 30 mins
    }

    project.generationStatus = step === 'score' ? 'completed' : 'generating';
    project.currentGeneratingAgent = undefined;
    
    await pColl.replaceOne({ id: projectId }, project);
    
    // Dispatch in-app SaaS notification alert on completion of agent running
    const stepLabel = step.charAt(0).toUpperCase() + step.slice(1);
    await addNotification(project.userId, `${stepLabel} Agent completed successfully for your project: "${project.name}".`);

    res.json({ success: true, project });
  } catch (err: any) {
    console.error('Agent Pipeline Error: ', err);
    const pColl = await db.projects();
    await pColl.updateOne({ id: projectId }, { $set: { generationStatus: 'failed', currentGeneratingAgent: undefined } });
    res.status(500).json({ error: `Agent ${step} execution failed: ${err.message}` });
  }
});

// Full automated orchestration shortcut
app.post('/api/projects/:id/orchestrate', async (req, res) => {
  const projectId = req.params.id;
  try {
    const pColl = await db.projects();
    const project = await pColl.findOne({ id: projectId });
    if (!project) return res.status(404).json({ error: 'Project not found.' });

    const steps = ['research', 'competitors', 'business', 'pricing', 'mvp', 'marketing', 'finance', 'deck', 'score'];
    
    for (const step of steps) {
      await pColl.updateOne({ id: projectId }, { $set: { generationStatus: 'generating', currentGeneratingAgent: step } });
      
      if (!aiClient) {
        await new Promise(r => setTimeout(r, 450));
        simulateAgentStep(project, step);
      } else {
        const prompt = constructPromptForAgent(project, step);
        const toolsConfig = (step === 'competitors' || step === 'research') ? [{ googleSearch: {} }] : [];
        const resGen = await aiClient.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: prompt,
          config: {
            tools: toolsConfig,
            responseMimeType: 'application/json'
          }
        });
        const data = JSON.parse(resGen.text || '{}');
        applyAgentJson(project, step, data);
      }
    }

    project.generationStatus = 'completed';
    project.currentGeneratingAgent = undefined;
    await pColl.replaceOne({ id: projectId }, project);

    await addNotification(project.userId, `Platform Multi-Agent orchestrator completed all 9 screens of research for: "${project.name}"!`);
    res.json({ success: true, project });
  } catch (err: any) {
    const pColl = await db.projects();
    await pColl.updateOne({ id: projectId }, { $set: { generationStatus: 'failed', currentGeneratingAgent: undefined } });
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects/:id/reset', async (req, res) => {
  try {
    const pColl = await db.projects();
    const p = await pColl.findOne({ id: req.params.id });
    if (p) {
      p.generationStatus = 'idle';
      p.score = undefined;
      p.marketResearch = undefined;
      p.competitors = undefined;
      p.businessModel = undefined;
      p.pricingPlan = undefined;
      p.mvpPlan = undefined;
      p.marketingPlan = undefined;
      p.financialForecast = undefined;
      p.pitchDeck = undefined;
      await pColl.replaceOne({ id: req.params.id }, p);
      res.json(p);
    } else {
      res.status(404).json({ error: 'Target project missing.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// AI COFOUNDER CHAT (GROUNDED CONTEXT + LONG-TERM MEMORY)
// ----------------------------------------------------
app.post('/api/projects/:id/chat', async (req, res) => {
  const { message, fileData, fileType } = req.body;
  const projectId = req.params.id;
  
  if (!message) {
    return res.status(400).json({ error: 'Message content is mandatory.' });
  }

  try {
    const pColl = await db.projects();
    const project = await pColl.findOne({ id: projectId });
    const chatColl = await db.chats();

    // Load past chat message history for conversation memory
    const history = await chatColl.find({ projectId }).toArray();
    
    // Save current user message
    const userMsg = { id: 'msg_' + Date.now(), projectId, role: 'user', content: message, timestamp: new Date().toISOString() };
    await chatColl.insertOne(userMsg);

    // Structure project context for grounded knowledge
    const contextPrompt = `
You are the elite AI Startup Co-founder partner inside "AI Founder Copilot" platform.
We are co-developing the project "${project?.name || 'Untitled Startup'}" in the "${project?.industry || 'Tech'}" sector.

FOUNDER IDEA: "${project?.idea || 'No idea specified'}"
PROJECT RESEARCH CONTEXT SUMMARY:
- Market Addressable Size: ${project?.marketResearch?.marketSize || 'Not generated yet'} (CAGR: ${project?.marketResearch?.cagr || 'None'})
- Best Competitors differentiators: ${project?.competitors?.ourNiche优势 || 'Unanalyzed'}
- Recommended Revenue Model: ${project?.businessModel?.recommendedModel || 'SaaS'}
- Projected 12-Month Profitability target: ${project?.financialForecast?.profit?.m12 ? '$' + project.financialForecast.profit.m12 : 'Pending analysis'}

CONVERSATION LOG CHAT HISTORY MEMORY:
${history.slice(-6).map(h => `${h.role === 'user' ? 'Founder' : 'AI Companion'}: ${h.content}`).join('\n')}

${fileData ? `[UPLOADED PDF/DOCUMENT FILE ATTACHED DATA]: "${fileData.substring(0, 1000)}"` : ''}

Respond with extreme practical fidelity, action points, and custom formatting. Keep under 250 words. Sign off occasionally as "CodewithK Copilot Team".
    `;

    if (!aiClient) {
      // Simulative chatbot response
      await new Promise(r => setTimeout(r, 600));
      const text = `Analyzing project **${project?.name || 'Startup'}**, our unit economics suggest focusing on a value-driven pricing structure. Let's build a clean, modular waiting list registration to capture early validation. ${fileData ? `Also, reviewed the attached file (${fileType || 'Doc'})—we should highlight these target specifications in slide 3!` : ''}`;
      const assistantMsg = { id: 'msg_res_' + Date.now(), projectId, role: 'assistant', content: text, timestamp: new Date().toISOString() };
      await chatColl.insertOne(assistantMsg);
      return res.json({ text });
    }

    // Call real Gemini
    const chatInstance = aiClient.chats.create({
      model: 'gemini-3.5-flash',
      config: {
        systemInstruction: contextPrompt,
        temperature: 0.75
      }
    });

    const geminiRes = await chatInstance.sendMessage({ message: message });
    const resultText = geminiRes.text || 'Understood, let us keep iterating!';
    
    const assistantMsg = { id: 'msg_res_' + Date.now(), projectId, role: 'assistant', content: resultText, timestamp: new Date().toISOString() };
    await chatColl.insertOne(assistantMsg);

    res.json({ text: resultText });
  } catch (err: any) {
    res.status(500).json({ error: `Grounded chat collapsed: ${err.message}` });
  }
});

app.get('/api/projects/:id/chat/history', async (req, res) => {
  try {
    const chatColl = await db.chats();
    const logs = await chatColl.find({ projectId: req.params.id }).toArray();
    res.json(logs);
  } catch (err) {
    res.json([]);
  }
});

// ----------------------------------------------------
// DYNAMIC CSV, DOCX & PDF FORM EXPORTS ENGINE
// ----------------------------------------------------
app.post('/api/projects/:id/export', async (req, res) => {
  const { format, section } = req.body; // format 'csv' | 'pdf' | 'docx' | 'pptx'
  
  try {
    const pColl = await db.projects();
    const project = await pColl.findOne({ id: req.params.id });
    if (!project) return res.status(404).json({ error: 'Project not loaded.' });

    const cleanName = project.name.replace(/\s+/g, '_').toLowerCase();

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${cleanName}_forecast.csv`);
      
      const forecast = project.financialForecast || { revenue: {}, expenses: {}, profit: {}, mrr: {} };
      
      let csvContent = `AI Founder Copilot: Financial Projections Report for ${project.name}\n`;
      csvContent += `Metrics,Month 1,Month 3,Month 6,Month 12\n`;
      csvContent += `Revenue (USD),${forecast.revenue?.m1 || 0},${forecast.revenue?.m3 || 0},${forecast.revenue?.m6 || 0},${forecast.revenue?.m12 || 0}\n`;
      csvContent += `Expenses (USD),${forecast.expenses?.m1 || 0},${forecast.expenses?.m3 || 0},${forecast.expenses?.m6 || 0},${forecast.expenses?.m12 || 0}\n`;
      csvContent += `Expected Net Profit (USD),${forecast.profit?.m1 || 0},${forecast.profit?.m3 || 0},${forecast.profit?.m6 || 0},${forecast.profit?.m12 || 0}\n`;
      csvContent += `MRR (USD),${forecast.mrr?.m1 || 0},${forecast.mrr?.m3 || 0},${forecast.mrr?.m6 || 0},${forecast.mrr?.m12 || 0}\n`;
      csvContent += `CAC Estimate,${forecast.cacEstimate || 'Not analyzed'}\n`;
      csvContent += `LTV Projection,${forecast.ltvEstimate || 'Not analyzed'}\n`;
      
      return res.status(200).send(csvContent);
    }

    if (format === 'docx' || format === 'pdf' || format === 'pptx') {
      // Send a beautiful print-ready stylized layout that downloads cleanly
      res.setHeader('Content-Type', 'text/html');
      res.setHeader('Content-Disposition', `attachment; filename=${cleanName}_${format}.html`);

      const research = project.marketResearch;
      const competitorsMatrix = project.competitors;
      const pricing = project.pricingPlan;
      const slidesDeck = project.pitchDeck?.slides || [];

      let htmlDoc = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${project.name} - Executive Plan</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #03040c; color: #edeef5; padding: 40px; margin: 0; }
            h1 { color: #8b5cf6; font-size: 32px; border-bottom: 2px solid #232a5c; padding-bottom: 15px; margin-bottom: 10px; }
            h2 { color: #38bdf8; font-size: 22px; margin-top: 35px; border-left: 4px solid #8b5cf6; padding-left: 10px; }
            p { font-size: 14px; line-height: 1.6; color: #cbd5e1; }
            .badge { background: #1e1b4b; border: 1px solid #3730a3; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: bold; color: #a5b4fc; }
            .card { background: #0c0e24; border: 1px solid #1e224e; border-radius: 12px; padding: 20px; margin: 20px 0; }
            ul { line-height: 1.7; font-size: 13.5px; color: #94a3b8; }
            .footer { margin-top: 50px; font-size: 11px; text-align: center; color: #475569; border-top: 1px solid #1b1e42; padding-top: 15px; }
          </style>
        </head>
        <body>
          <h1>${project.name} Startup Plan</h1>
          <p class="badge">Export format: ${format.toUpperCase()}</p>
          <p><strong>Sector:</strong> ${project.industry}</p>
          <p><strong>Idea overview:</strong> ${project.idea}</p>
          
          <h2>1. Market Intelligence</h2>
          <div class="card">
            <p><strong>TAM estimate:</strong> ${research?.marketSize || 'Data not compiled'}</p>
            <p><strong>CAGR growth:</strong> ${research?.cagr || 'Data not compiled'}</p>
            <p>${research?.growthDescription || ''}</p>
            <h3>Key Industry Trends</h3>
            <ul>
              ${research?.trends?.map((t: string) => `<li>${t}</li>`).join('') || '<li>None</li>'}
            </ul>
          </div>

          <h2>2. Competitor Framework</h2>
          <div class="card">
            <p><strong>Product Defensibility:</strong> ${competitorsMatrix?.ourNiche优势 || 'N/A'}</p>
            <h3>Matrix</h3>
            ${competitorsMatrix?.competitors?.map((c: any) => `
              <div style="border-bottom: 1px solid #161a3d; padding: 10px 0;">
                <p><strong>${c.name}</strong> (${c.pricing})</p>
                <p>Features: ${c.features?.join(', ')}</p>
                <p>Strengths: ${c.strengths?.join(' | ') || ''}</p>
              </div>
            `).join('') || 'Pending analysis'}
          </div>

          <h2>3. Monetization Pricing Levels</h2>
          <div class="card">
            <ul>
              ${pricing?.tiers?.map((t: any) => `<li><strong>${t.planName}:</strong> ${t.price} / ${t.billingFrequency} (${t.targetAudience})</li>`).join('') || '<li>None</li>'}
            </ul>
            <p><em>pricing logic:</em> ${pricing?.pricingLogic || ''}</p>
          </div>

          <h2>4. Investor Pitch Slides Presentation</h2>
          ${slidesDeck.map((sl: any) => `
            <div class="card">
              <h4>Slide ${sl.slideNumber}: ${sl.title}</h4>
              <ul>
                ${sl.bullets?.map((b: string) => `<li>${b}</li>`).join('')}
              </ul>
              <p style="color: #38bdf8;"><strong>Slide Focus:</strong> ${sl.keyTakeaway}</p>
            </div>
          `).join('')}

          <div class="footer">
            Generated securely by <strong>AI Founder Copilot</strong> &bull; Developed by CodewithK
          </div>
        </body>
        </html>
      `;
      return res.status(200).send(htmlDoc);
    }

    res.status(400).json({ error: 'Unsupported export parameters.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// STRIPE & RAZORPAY BILLING CHECKOUTS INTERFACES
// ----------------------------------------------------
app.post('/api/billing/checkout', async (req, res) => {
  const { plan, gateway } = req.body; // e.g. 'pro', 'stripe' / 'razorpay'
  try {
    const user = await getAuthenticatedUser(req);
    const userId = user ? user.id : 'user_1';
    const email = user ? user.email : 'karthikeyanetha7@gmail.com';
    const uColl = await db.users();
    
    // Simulate payment processing flow
    await uColl.updateOne({ id: userId }, { $set: { subscription: plan } });
    await addNotification(userId, `Billing alert: Successfully upgraded subscription to the ${plan.toUpperCase()} workspace tier via simulated ${gateway || 'Stripe'}.`);

    res.json({
      success: true,
      message: `Billing parameters authorized. upgraded to ${plan}`,
      invoiceId: 'inv_' + Date.now(),
      amount: plan === 'pro' ? '$179.00' : plan === 'starter' ? '$89.00' : '$349.00'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/billing/invoices', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    const currentSub = user ? user.subscription : 'pro';
    
    const sampleInvoices = [
      { id: 'I-88009', date: 'May 10, 2026', amount: currentSub === 'free' ? '$0' : '$179.00', status: 'Paid', plan: currentSub },
      { id: 'I-77112', date: 'Apr 10, 2026', amount: '$179.00', status: 'Paid', plan: 'pro' }
    ];
    res.json(sampleInvoices);
  } catch (err) {
    res.json([]);
  }
});

// ----------------------------------------------------
// SUPPORT TICKETS SUBMISSIONS
// ----------------------------------------------------
app.get('/api/admin/tickets', requireAuth, async (req, res) => {
  try {
    const tColl = await db.tickets();
    const tickets = await tColl.find().toArray();
    res.json(tickets);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/support', async (req, res) => {
  const { email, subject, message } = req.body;
  if (!email || !message) {
    return res.status(400).json({ error: 'Email and ticket message are required parameters.' });
  }

  try {
    const tColl = await db.tickets();
    const newTk = {
      id: 'ticket_' + Date.now(),
      email,
      subject: subject || 'General Workspace Query',
      message,
      status: 'open',
      createdAt: new Date().toISOString()
    };
    await tColl.insertOne(newTk);
    res.json({ success: true, ticket: newTk });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/tickets/:id', requireAuth, async (req, res) => {
  const { status } = req.body;
  try {
    const tColl = await db.tickets();
    await tColl.updateOne({ id: req.params.id }, { $set: { status } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// SAAS ADMIN PANEL / ANALYTICS CONTROLS
// ----------------------------------------------------
app.get('/api/admin/analytics', async (req, res) => {
  try {
    const uColl = await db.users();
    const pColl = await db.projects();
    const tColl = await db.tickets();

    const users = await uColl.find().toArray();
    const projects = await pColl.find().toArray();

    const userCount = users.length;
    const projectCount = projects.length;
    const proUsers = users.filter(u => u.subscription === 'pro' || u.subscription === 'enterprise').length;

    // Compute metrics
    const MRRValue = (proUsers * 179) + (users.filter(u => u.subscription === 'starter').length * 89);
    const conversionRate = userCount > 0 ? Number(((proUsers / userCount) * 100).toFixed(1)) : 0;

    const indMap: { [key: string]: number } = {};
    projects.forEach(p => {
      const ind = p.industry || 'SaaS';
      indMap[ind] = (indMap[ind] || 0) + 1;
    });
    const industrySplit = Object.keys(indMap).map(k => ({ name: k, value: indMap[k] }));
    if (industrySplit.length === 0) {
      industrySplit.push({ name: 'SaaS Technology', value: 3 }, { name: 'Fitness AI', value: 2 });
    }

    const scoreDist = [
      { range: '0-50 (Weak)', count: projects.filter(p => (p.score?.overallScore || 0) <= 50).length },
      { range: '51-75 (Moderate)', count: projects.filter(p => (p.score?.overallScore || 0) > 50 && (p.score?.overallScore || 0) <= 75).length },
      { range: '76-90 (Excellent)', count: projects.filter(p => (p.score?.overallScore || 0) > 75 && (p.score?.overallScore || 0) <= 90).length },
      { range: '91-100 (Unicorn)', count: projects.filter(p => (p.score?.overallScore || 0) > 90).length }
    ];

    res.json({
      userCount,
      projectCount,
      revenueTotal: MRRValue * 2.5, // estimate total ARR
      conversionRate,
      industrySplit,
      scoreDist
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/users', requireAuth, async (req, res) => {
  try {
    const uColl = await db.users();
    const users = await uColl.find().toArray();
    res.json(users);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/users/:id', requireAuth, async (req, res) => {
  try {
    const uColl = await db.users();
    await uColl.deleteOne({ id: req.params.id });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// PROMPT ROUTINES FOR MULTI-AGENTS FLOW
// ----------------------------------------------------
function constructPromptForAgent(project: any, step: string): string {
  const baseContext = `
YOU ARE THE INTELLECTUAL SUITE OF COMPANION ADVISORS FOR STARTUPS.
Core workspace context:
Startup Name: "${project.name}"
Core Idea Goal: "${project.idea}"
Sector: "${project.industry}"

You must analyze this concept from the lens of your specific startup cohort. Always return a valid structured JSON output matching the target schema.
Do NOT include markdown comments, explanatory tags, or formatting outside JSON.
  `;

  switch(step) {
    case 'research':
      return baseContext + `
You are the **Research Agent**. Gather market metrics for this idea. Match this structure:
{
  "marketSize": "Addressable total market size in USD (e.g. $18.5 Billion)",
  "cagr": "Forecast compound growth rate percentile (e.g. 12.8%)",
  "growthDescription": "2-sentence high quality analysis of sector growth drivers and demographic change parameters.",
  "trends": ["Key modern trend A", "Key trend B", "Key trend C"],
  "opportunities": ["Growth opportunity 1", "Growth opportunity 2"],
  "risks": ["Risk constraint 1", "Risk constraint 2"],
  "swot": {
    "strengths": ["SWOT Strength 1", "SWOT Strength 2"],
    "weaknesses": ["SWOT Weakness 1", "SWOT Weakness 2"],
    "opportunities": ["SWOT Opp 1", "SWOT Opp 2"],
    "threats": ["SWOT Threat 1", "SWOT Threat 2"]
  }
}
      `;
    case 'competitors':
      return baseContext + `
You are the **Competitor Agent**. Supply real or manual replacement competitors and comparative matrix structures. Ground findings with web search if appropriate. Match this structure:
{
  "ourNiche优势": "Clear formulation of our strategic moat and product defensibility strategy.",
  "competitors": [
    {
      "name": "Competitor 1 Name",
      "pricing": "Est Price Range (e.g., $99 - $399/mo)",
      "features": ["Key Core feature 1", "Key Feature 2"],
      "funding": "Estimated funding or market status",
      "customerReviews": "Customer satisfaction summary (e.g. 4.0/5 - reviews complain of high onboarding costs)",
      "strengths": ["Competitor Strength 1"],
      "weaknesses": ["Competitor Weakness 1"]
    },
    {
      "name": "Competitor 2 Name",
      "pricing": "Price Level",
      "features": ["Core Feature 1"],
      "funding": "Funding Status",
      "customerReviews": "Customer sentiment reviews rating explanation",
      "strengths": ["Competitor Strength"],
      "weaknesses": ["Competitor Weakness"]
    }
  ],
  "differentiators": ["Our feature differentiator 1", "Our strategic moat 2"]
}
      `;
    case 'business':
      return baseContext + `
You are the **Business Model Agent**. Design monetization pathways. Match this schema JSON:
{
  "models": [
    {
      "type": "Subscription",
      "feasibility": 95,
      "pros": ["Continuous predictable ARR", "High customer lifetime value matches usage profiles"],
      "cons": ["Moderate customer acquisition costs"],
      "revenueStreams": ["Feature usage seat license fees", "Pro analytics modules upgrade parameters"]
    },
    {
      "type": "B2B",
      "feasibility": 80,
      "pros": ["Premium contracts volume pricing"],
      "cons": ["Extended sales cycle schedules"],
      "revenueStreams": ["Commercial site licensing agreements"]
    }
  ],
  "recommendedModel": "Subscription (Software as a Service)",
  "recommendationReason": "This fits current industry budget metrics perfectly, unlocking seamless upgrades as transaction volumes scale."
}
      `;
    case 'pricing':
      const bizRecModel = project.businessModel?.recommendedModel || 'SaaS';
      return baseContext + `
You are the **Pricing Agent**. Define subscriber plans for our ${bizRecModel} framework. Match this structure:
{
  "tiers": [
    { "planName": "Starter Pilot", "price": "$49", "billingFrequency": "weekly", "features": ["Client workspace booking", "Automated email sequences", "1 co-founder seat"], "targetAudience": "Solopreneurs and local boutique operators" },
    { "planName": "Pro Growth", "price": "$179", "billingFrequency": "monthly", "features": ["Predictive Churn warnings", "Custom White-labeled interfaces", "5 teammate seats"], "targetAudience": "Fast-scaling startup organizations and expanding firms" },
    { "planName": "Apex Enterprise", "price": "$349", "billingFrequency": "monthly", "features": ["Multi-site franchise control board", "SLA uptime agreements", "Custom third-party POS API integrations"], "targetAudience": "Global enterprises and franchises" }
  ],
  "pricingLogic": "Undercutting outdated high-priced premium suites while targeting a healthy $150 average customer billing tier to maintain maximum margin volume."
}
      `;
    case 'mvp':
      return baseContext + `
You are the **MVP Roadmap Agent**. Map out a modular 4-week startup sprint calendar. Match this structure:
{
  "features": ["Feature A", "Feature B", "Feature C"],
  "weeks": [
    {
      "week": 1,
      "title": "Week 1 - Relational Database Schemas",
      "sprints": [
        { "id": "s1", "description": "Configure multi-tenant data entities", "deliverable": "Fully tested relational database mappings" }
      ],
      "milestones": ["Data schemas active locally"]
    },
    {
      "week": 2,
      "title": "Week 2 - Secure JWT Session Gateways",
      "sprints": [
        { "id": "s2", "description": "Implement authentication schemas and validation logic", "deliverable": "Working secure session registration apis" }
      ],
      "milestones": ["User signup flows integrated safely"]
    },
    {
      "week": 3,
      "title": "Week 3 - AI Model pipeline triggers",
      "sprints": [
        { "id": "s3", "description": "Wire Google GenAI endpoints to project workspace", "deliverable": "Realtime AI analysis reports operational" }
      ],
      "milestones": ["Co-founder chatbot grounded correctly"]
    },
    {
      "week": 4,
      "title": "Week 4 - Interactive Dashboards & Checkout",
      "sprints": [
        { "id": "s4", "description": "Integrate responsive billing checkout webhooks", "deliverable": "Beta package deployed securely in cloud environments" }
      ],
      "milestones": ["Alpha trial released to initial test cohort"]
    }
  ],
  "milestonesSummary": ["Database connections successfully active", "Subscribed workflows optimized", "Staging system deployed for client audit review"]
}
      `;
    case 'marketing':
      return baseContext + `
You are the **Marketing Agent**. Devise customer acquisition tactics. Match this structure:
{
  "seoStrategy": ["Optimize target key phrase: keyword platform", "Create landing tools: high conversion templates"],
  "socialMediaPlan": ["Generate high volume YouTube Shorts", "Organize continuous LinkedIn business posts targeting decision makers"],
  "emailMarketing": ["Draft 7-day automated drip trigger email sequence rewarding free templates download leads"],
  "launchChannels": ["Highlight on Product Hunt during mid-week growth windows", "Publish features inside relevant tech digest newsletters"],
  "contentCalendar": [
    { "topic": "How automation increases margins by 45% safely", "channel": "Medium blog posts", "publishTime": "Week 1" },
    { "topic": "FitPulse OS: Live UI video tutorial", "channel": "YouTube / Loom", "publishTime": "Week 2" }
  ]
}
      `;
    case 'finance':
      return baseContext + `
You are the **Financial Forecast Agent**. Map realistic 12-month metrics in USD. Match this structure:
{
  "revenue": { "m1": 2400, "m3": 7200, "m6": 21600, "m12": 84000 },
  "expenses": { "m1": 1000, "m3": 2500, "m6": 5500, "m12": 15000 },
  "profit": { "m1": 1400, "m3": 4700, "m6": 16100, "m12": 69000 },
  "mrr": { "m1": 2400, "m3": 7200, "m6": 21600, "m12": 84000 },
  "cacEstimate": "$120 average acquisition cost",
  "ltvEstimate": "$1,440 lifetime developer value based on a conservative 12-month plan duration",
  "assumptions": ["Stable cost-per-click levels across marketing channels", "8.5% conversion to average Pro premium subscriber tier"]
}
      `;
    case 'deck':
      return baseContext + `
You are the **Pitch Deck Agent**. Draft introductory slide canvases for angel investment pitches. Match this structure:
{
  "slides": [
    {
      "slideNumber": 1,
      "title": "The Chronic Attrition Challenge",
      "bullets": ["Operators manual workflows cause critical delays in customer onboarding.", "Leaking retention accounts for thousands in lost margins annually."],
      "keyTakeaway": "Fragmented business management tools cause huge operational profit drains."
    },
    {
      "slideNumber": 2,
      "title": "The Unified Automation partner",
      "bullets": ["All-in-one system streamlining scheduling and payment portals instantly.", "Predictive alerts reconnect lagging users automatically before they issue request cancellations."],
      "keyTakeaway": "Save 20hr/week while guaranteeing absolute subscriber lifetime values."
    }
  ]
}
      `;
    case 'score':
      return baseContext + `
You are the **Validation Orchestrator Agent**. Analyze the entire product concept to output an overall validation score. Match this structure:
{
  "overallScore": 88,
  "factors": {
    "marketSize": 80,
    "demand": 85,
    "competition": 75,
    "monetization": 90,
    "growthPotential": 88,
    "feasibility": 82
  },
  "verdict": "Provide a high-quality conclusion statement verifying market capability and critical path items details.",
  "reasons": ["Strategic Reason 1", "Strategic Reason 2"]
}
      `;
    default:
      return '{}';
  }
}

function applyAgentJson(project: any, step: string, data: any) {
  if (step === 'research') project.marketResearch = data;
  if (step === 'competitors') project.competitors = data;
  if (step === 'business') project.businessModel = data;
  if (step === 'pricing') project.pricingPlan = data;
  if (step === 'mvp') project.mvpPlan = data;
  if (step === 'marketing') project.marketingPlan = data;
  if (step === 'finance') project.financialForecast = data;
  if (step === 'deck') project.pitchDeck = data;
  if (step === 'score') project.score = data;
}

function simulateAgentStep(project: any, step: string) {
  const keyword = project.name || 'Your Startup';
  const sector = project.industry || 'SaaS';

  if (step === 'research') {
    project.marketResearch = {
      marketSize: '$12.4 Billion',
      cagr: '13.8%',
      growthDescription: `The global ${sector} vertical market is experiencing incredible growth, driven by secure cloud workflows and automated demand patterns.`,
      trends: ['Cloud artificial intelligence automation', 'Contactless client onboarding setups', 'Global payment integrations'],
      opportunities: ['White-label solutions built for physical franchises', 'Value-added predictive retention analytics'],
      risks: ['Direct competitive copies in high-activity segments', 'Varying localization laws'],
      swot: {
        strengths: ['Predictive customer engagement framework', 'Extremely high gross margins', 'Glassmorphism interface platform branding'],
        weaknesses: ['Onboarding efforts for legacy operators', 'Reliability of API platform hooks'],
        opportunities: ['Franchise global licenses scale', 'Dynamic value upsell streams'],
        threats: ['Varying search listing advertising costs']
      }
    };
  } else if (step === 'competitors') {
    project.competitors = {
      ourNiche优势: `Dynamic predictive analysis coupled with premium dark layouts running securely at $179/mo.`,
      competitors: [
        {
          name: 'Legacy Global Inc.',
          pricing: '$199 - $399/mo',
          features: ['Primitive databases', 'Invoice list PDFs'],
          funding: '$15M Series A',
          customerReviews: '3.8/5 (Reviews mention complex setups, clunky designs, and outdated panels)',
          strengths: ['Long term brand presence', 'Enterprise sales team'],
          weaknesses: ['No automated predictive insights or AI agents', 'Clunky aesthetic interfaces']
        },
        {
          name: 'SprintLite Tech',
          pricing: '$99 - $149/mo',
          features: ['Simple checkins list', 'Message chat logs'],
          funding: '$1.8M Seed',
          customerReviews: '4.2/5 (Clean styling but lacks detailed metrics or customized invoices)',
          strengths: ['Fast loading client view'],
          weaknesses: ['Minimal enterprise features', 'No comparative reports charts']
        }
      ],
      differentiators: [
        'Proprietary predictive feedback systems to reconnect slipping clients before cancellation files',
        'Custom interactive wellness reports designed strictly to maximize long term user valuation'
      ]
    };
  } else if (step === 'business') {
    project.businessModel = {
      models: [
        { type: 'Subscription', feasibility: 95, pros: ['Highly predictable predictable software revenue stream', 'Clear value-aligned billing structure scales automatically'], cons: ['Medium barrier of entry during initial sales pitch'], revenueStreams: ['Core seat subscriptions', 'Value-added analytics modules'] },
        { type: 'Freemium', feasibility: 72, pros: ['Viral product-led expansion', 'Extremely low marketing cost per seat'], cons: ['Support costs for non-paying consumers'], revenueStreams: ['Pro tier upgrades', 'Add-on customized portal skins'] }
      ],
      recommendedModel: 'Subscription SaaS model',
      recommendationReason: `Subscription models align perfectly with modern software workflows. Unlocks maximized long-term recurring growth patterns.`
    };
  } else if (step === 'pricing') {
    project.pricingPlan = {
      tiers: [
        { planName: 'Starter Pilot', price: '$49', billingFrequency: 'monthly', features: ['Up to 150 customer client spots', 'Custom schedules board', 'Email automation triggers', 'Standard mobile help access'], targetAudience: 'Independent boutique agencies and single-site operators' },
        { planName: 'Pro Copilot', price: '$179', billingFrequency: 'monthly', features: ['Unlimited active client spots', 'AI predictive churn warning triggers', 'White-labeled customer portal domains', 'Full automated investor reports'], targetAudience: 'Fast-growing organizations seeking high performance engagement features tracking' },
        { planName: 'Apex Enterprise', price: '$349', billingFrequency: 'monthly', features: ['Multi-site admin panels', 'Direct account support specialist', 'Developer webhooks integrations', '99.9% SLA guaranteed uptime'], targetAudience: 'Established multi-site firms and corporate franchises' }
      ],
      pricingLogic: `We balance accessible entry-level options with strong incentive points to self-upgrade to the Pro Copilot tier to leverage critical AI predictions.`
    };
  } else if (step === 'mvp') {
    project.mvpPlan = {
      features: ['Client management schedules', 'Predictive churn indicators', 'Simulated checkouts', 'Interactive chat logs'],
      weeks: [
        { week: 1, title: 'Database setup & Schemas', sprints: [{ id: 'sp1', description: 'Design high performance data structures', deliverable: 'Fully mapped postgres db arrays' }], milestones: ['Relational systems active locally'] },
        { week: 2, title: 'Core auth triggers', sprints: [{ id: 'sp2', description: 'Build interactive registration & auth rules', deliverable: 'Working secure signup and session keys api' }], milestones: ['Signups functional and validated'] },
        { week: 3, title: 'Stripe integrations & AI models', sprints: [{ id: 'sp3', description: 'Integrate billing structures and checkout webhooks', deliverable: 'Fully simulated billing portals live' }], milestones: ['Mock checkout processes completed'] },
        { week: 4, title: 'Polishing CSS layouts & Launch', sprints: [{ id: 'sp4', description: 'Framer design patterns and transitions', deliverable: 'Hosted staging platform ready' }], milestones: ['Alpha trial released to testing cohort'] }
      ],
      milestonesSummary: ['Live test checkouts functioning safely', 'Custom predictive triggers verified', 'Staging live preview available for launch group']
    };
  } else if (step === 'marketing') {
    project.marketingPlan = {
      seoStrategy: [`Optimize key phrase "${keyword} platform"`, 'Target high intent searches: mobile schedules software with AI churn alerts'],
      socialMediaPlan: ['Publish short, snappy video content on TikTok and YouTube Shorts', 'Share customer retention case studies on LinkedIn'],
      emailMarketing: ['Automated drip trigger email campaigns sending value guides to target newsletter subscribers'],
      launchChannels: ['Mid-week feature spotlight launch on Product Hunt', 'Featured listings in startup newsletters'],
      contentCalendar: [
        { topic: `How automation lowers customer cancel rates by 40% safely`, channel: 'Medium blog posts', publishTime: 'Week 1' },
        { topic: `FitPulse OS: A detailed product walkthrough video`, channel: 'Loom & YouTube', publishTime: 'Week 2' }
      ]
    };
  } else if (step === 'finance') {
    project.financialForecast = {
      revenue: { m1: 2400, m3: 7200, m6: 21600, m12: 84000 },
      expenses: { m1: 1000, m3: 2500, m6: 5500, m12: 15000 },
      profit: { m1: 1400, m3: 4700, m6: 16100, m12: 69000 },
      mrr: { m1: 2400, m3: 7200, m6: 21600, m12: 84000 },
      cacEstimate: '$120 per customer avg',
      ltvEstimate: `$1,440 average customer lifetime value`,
      assumptions: ['Stable search advertising costs', '9.5% upgrade rates from starter plan to Pro Copilot tiers']
    };
  } else if (step === 'deck') {
    project.pitchDeck = {
      slides: [
        { slideNumber: 1, title: 'The Retention Attrition Challenge', bullets: [`Modern ${sector} businesses lose thousands annually because of leaking customer retention.`, 'Current operators have no dashboards to monitor decreasing client engagement.'], keyTakeaway: 'Leaking customer retention drains billions from local business budgets annually.' },
        { slideNumber: 2, title: 'Introducing FitPulse OS', bullets: ['All-in-one software module equipped with predictive warning intelligence.', 'Automated communication triggers reconnect slipaways before they formally cancel.'], keyTakeaway: `Multiply customer lifetime relationships values effortlessly while saving 20hr/week.` }
      ]
    };
  } else if (step === 'score') {
    project.score = {
      overallScore: 89,
      factors: {
        marketSize: 84,
        demand: 90,
        competition: 78,
        monetization: 95,
        growthPotential: 92,
        feasibility: 88
      },
      verdict: 'Superb commercial viability. Quick release of visual MVPs and immediate startup outreach triggers maximum conversion values.',
      reasons: [
        'Massive willingness to pay recurringly from small boutique owners',
        'Distinct product uniqueness via automated indicators',
        'Capital light setup leveraging modern full stack technologies'
      ]
    };
  }
}

// ----------------------------------------------------
// DEV SERVER MOUNT & LISTENERS
// ----------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Founder Copilot: Production Server initialized on port ${PORT}`);
  });
}

startServer();
