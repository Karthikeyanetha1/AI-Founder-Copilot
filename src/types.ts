/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// User & Auth Structures
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  subscription: 'free' | 'starter' | 'pro' | 'enterprise';
  verified: boolean;
  avatarUrl?: string;
  createdAt: string;
}

// Subscription pricing structures
export interface PricingPlan {
  id: 'free' | 'starter' | 'pro' | 'enterprise';
  name: string;
  price: string;
  period: string;
  features: string[];
  stripePriceId?: string;
}

// 4. AI Research Agent Structures
export interface MarketResearch {
  marketSize: string; // e.g. "$12.4B"
  cagr: string; // e.g. "14.2%"
  growthDescription: string;
  trends: string[];
  opportunities: string[];
  risks: string[];
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
}

// 5. Competitor Structures
export interface Competitor {
  name: string;
  pricing: string;
  features: string[];
  funding: string;
  customerReviews: string; // e.g. "4.5/5 (High customer satisfaction)"
  strengths: string[];
  weaknesses: string[];
}

export interface CompetitorMatrix {
  ourNiche优势: string;
  competitors: Competitor[];
  differentiators: string[];
}

// 6. Business Model
export interface BusinessModelOption {
  type: 'B2B' | 'B2C' | 'Marketplace' | 'Subscription' | 'Freemium';
  feasibility: number; // 1-100
  pros: string[];
  cons: string[];
  revenueStreams: string[];
}

export interface BusinessModelAnalysis {
  models: BusinessModelOption[];
  recommendedModel: string;
  recommendationReason: string;
}

// 7. Pricing Tiers
export interface PriceTier {
  planName: string; // Free, Starter, Pro, Enterprise
  price: string;
  billingFrequency: string; // monthly, annual
  features: string[];
  targetAudience: string;
}

export interface PricingPlanAgentOutput {
  tiers: PriceTier[];
  pricingLogic: string;
}

// 8. MVP Roadmap
export interface WeekPlan {
  week: number;
  title: string;
  sprints: {
    id: string;
    description: string;
    deliverable: string;
  }[];
  milestones: string[];
}

export interface MvpPlan {
  features: string[];
  weeks: WeekPlan[];
  milestonesSummary: string[];
}

// 9. Marketing Plan
export interface MarketingStrategy {
  seoStrategy: string[];
  socialMediaPlan: string[];
  emailMarketing: string[];
  launchChannels: string[];
  contentCalendar: {
    topic: string;
    channel: string;
    publishTime: string;
  }[];
}

// 10. Pitch Deck Slides
export interface Slide {
  slideNumber: number;
  title: string;
  bullets: string[];
  keyTakeaway: string;
}

export interface PitchDeck {
  slides: Slide[];
}

// 11. Financial Forecast
export interface FinancialForecastMetrics {
  m1: number;
  m3: number;
  m6: number;
  m12: number;
}

export interface FinancialForecast {
  revenue: FinancialForecastMetrics;
  expenses: FinancialForecastMetrics;
  profit: FinancialForecastMetrics;
  mrr: FinancialForecastMetrics;
  cacEstimate: string;
  ltvEstimate: string;
  assumptions: string[];
}

// 12. Startup Score
export interface StartupScoreFactors {
  marketSize: number; // 0-100
  demand: number; // 0-100
  competition: number; // 0-100
  monetization: number; // 0-100
  growthPotential: number; // 0-100
  feasibility: number; // 0-100
}

export interface StartupScore {
  overallScore: number; // 0-100
  factors: StartupScoreFactors;
  verdict: string;
  reasons: string[];
}

// Complete Project Document
export interface Project {
  id: string;
  userId: string;
  idea: string;
  name: string;
  industry: string;
  createdAt: string;
  
  // Computed state
  score?: StartupScore;
  marketResearch?: MarketResearch;
  competitors?: CompetitorMatrix;
  businessModel?: BusinessModelAnalysis;
  pricingPlan?: PricingPlanAgentOutput;
  mvpPlan?: MvpPlan;
  marketingPlan?: MarketingStrategy;
  pitchDeck?: PitchDeck;
  financialForecast?: FinancialForecast;
  
  // Status check for agents
  generationStatus: 'idle' | 'generating' | 'completed' | 'failed';
  currentGeneratingAgent?: string;
}

// AI Message (Memory/Copilot)
export interface Message {
  id: string;
  projectId?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

// System-wide Analytics (Admin Panel)
export interface AdminAnalytics {
  userCount: number;
  projectCount: number;
  revenueTotal: number;
  conversionRate: number; // e.g. 5.4%
  industrySplit: { name: string; value: number }[];
  scoreDist: { range: string; count: number }[];
}

// Support ticket (Admin Panel)
export interface SupportTicket {
  id: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}
