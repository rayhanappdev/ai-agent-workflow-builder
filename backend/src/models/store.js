'use strict';

/**
 * In-memory data store with seed data.
 * Deliberately dependency-free: swap this module for a real database
 * (SQLite/Postgres) later without touching services or controllers —
 * they only use the small collection API below.
 */

function createCollection() {
  const items = new Map();
  return {
    all: () => [...items.values()],
    get: (id) => items.get(id) || null,
    has: (id) => items.has(id),
    insert(item) { items.set(item.id, item); return item; },
    update(id, patch) {
      const current = items.get(id);
      if (!current) return null;
      const updated = { ...current, ...patch, id: current.id };
      items.set(id, updated);
      return updated;
    },
    remove: (id) => items.delete(id),
    clear: () => items.clear(),
    count: () => items.size,
  };
}

const store = {
  templates: createCollection(),
  agents: createCollection(),
  runs: createCollection(),
};

const TONES = ['friendly', 'professional', 'concise', 'motivational', 'formal'];

function seedTemplates() {
  const now = new Date().toISOString();
  const templates = [
    {
      id: 'tpl_study_assistant',
      name: 'Study Assistant',
      goal: 'Help a student plan study sessions, summarise notes and find key topics before an exam.',
      instructions: 'Break study goals into a realistic timetable. Summarise long notes into key points and highlight the most important keywords for revision.',
      tone: 'motivational',
      tools: ['task_planner', 'summarizer', 'keyword_extractor', 'datetime'],
      category: 'Education',
      icon: 'book',
    },
    {
      id: 'tpl_job_helper',
      name: 'Job Application Helper',
      goal: 'Help a job seeker plan applications, track deadlines and prepare for interviews.',
      instructions: 'Turn a job goal into clear application steps. Calculate salary or budget numbers when given, and always surface the deadline date.',
      tone: 'professional',
      tools: ['task_planner', 'calculator', 'datetime', 'keyword_extractor'],
      category: 'Career',
      icon: 'briefcase',
    },
    {
      id: 'tpl_content_planner',
      name: 'Content Planner',
      goal: 'Plan social media content: hooks, scripts, captions, keywords and posting schedule.',
      instructions: 'Plan content step by step, extract strong keywords and hashtags from drafts, and suggest the posting date.',
      tone: 'friendly',
      tools: ['task_planner', 'keyword_extractor', 'summarizer', 'datetime'],
      category: 'Marketing',
      icon: 'megaphone',
    },
    {
      id: 'tpl_customer_support',
      name: 'Customer Support',
      goal: 'Handle customer questions and complaints with a clear, polite resolution plan.',
      instructions: 'Understand the issue, summarise long complaints, calculate refunds or totals when numbers appear, and reply in a calm professional tone.',
      tone: 'formal',
      tools: ['task_planner', 'summarizer', 'calculator'],
      category: 'Business',
      icon: 'headset',
    },
    {
      id: 'tpl_research_assistant',
      name: 'Research Assistant',
      goal: 'Research a topic: plan the work, summarise sources and extract the key themes.',
      instructions: 'Define the research question, summarise source text faithfully, and pull out keywords and repeated phrases as themes.',
      tone: 'concise',
      tools: ['task_planner', 'summarizer', 'keyword_extractor', 'calculator', 'datetime'],
      category: 'Research',
      icon: 'search',
    },
  ];
  for (const template of templates) {
    store.templates.insert({ ...template, isTemplate: true, createdAt: now, updatedAt: now });
  }
}

function seedDemoAgentsAndRuns() {
  const now = Date.now();
  const agent = {
    id: 'agent_demo_study',
    name: 'My Exam Coach',
    goal: 'Keep my CSE exam preparation on track every week.',
    instructions: 'Make a realistic study plan, summarise my notes and remind me of dates.',
    tone: 'motivational',
    tools: ['task_planner', 'summarizer', 'keyword_extractor', 'datetime'],
    templateId: 'tpl_study_assistant',
    isTemplate: false,
    createdAt: new Date(now - 86400000).toISOString(),
    updatedAt: new Date(now - 86400000).toISOString(),
  };
  store.agents.insert(agent);
}

function seed() {
  if (store.templates.count() === 0) seedTemplates();
  if (store.agents.count() === 0) seedDemoAgentsAndRuns();
}

/** Test helper: wipe everything and re-seed templates only. */
function reset({ withDemoAgent = false } = {}) {
  store.templates.clear();
  store.agents.clear();
  store.runs.clear();
  seedTemplates();
  if (withDemoAgent) seedDemoAgentsAndRuns();
}

seed();

module.exports = { store, seed, reset, TONES };
