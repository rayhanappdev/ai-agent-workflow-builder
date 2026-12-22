'use strict';

const { contentWords, titleCase, truncate } = require('../../utils/text');

/**
 * Deterministic task planner. Detects the kind of goal (study, job,
 * content, support, research, general) from keywords and breaks it into
 * ordered, estimated, prioritised steps. Same input -> same plan.
 */

const PLAYBOOKS = [
  {
    kind: 'study',
    label: 'Study plan',
    keywords: ['study', 'exam', 'learn', 'course', 'chapter', 'revision', 'prepare for', 'syllabus', 'math', 'physics', 'chemistry', 'biology', 'english grammar'],
    phases: [
      ['Assess current level', 'List what you already know and mark the weak topics honestly.', 30],
      ['Collect materials', 'Gather notes, textbook chapters and past questions in one place.', 30],
      ['Learn the core concepts', 'Study one topic at a time and write a short summary after each.', 120],
      ['Practice with problems', 'Solve practice questions under time pressure, then review mistakes.', 90],
      ['Revise and self-test', 'Re-read summaries, attempt a mock test and fix the remaining gaps.', 60],
    ],
  },
  {
    kind: 'job',
    label: 'Job application plan',
    keywords: ['job', 'cv', 'resume', 'interview', 'apply', 'career', 'internship', 'vacancy'],
    phases: [
      ['Research the role', 'Read the circular carefully and note required skills and deadline.', 30],
      ['Tailor the CV', 'Match your CV keywords and highlights to this specific role.', 45],
      ['Write the cover letter', 'One page: why you, why this company, one concrete achievement.', 30],
      ['Submit and track', 'Apply through the official channel and log date, role and contact.', 15],
      ['Prepare for interview', 'Revise core skills, prepare answers and questions to ask them.', 90],
    ],
  },
  {
    kind: 'content',
    label: 'Content plan',
    keywords: ['video', 'content', 'post', 'youtube', 'facebook', 'instagram', 'reel', 'shorts', 'blog', 'caption', 'thumbnail'],
    phases: [
      ['Research the trend', 'Check what is performing now in this niche and note 3 angles.', 30],
      ['Write the hook and script', 'First 3 seconds decide everything — write the hook before the body.', 45],
      ['Produce the content', 'Record/design with clean visuals and readable text.', 90],
      ['Edit and polish', 'Tight cuts, captions, cover/thumbnail and a clear call to action.', 60],
      ['Publish and engage', 'Post at peak time, reply to early comments, pin the best one.', 20],
    ],
  },
  {
    kind: 'support',
    label: 'Customer support plan',
    keywords: ['customer', 'support', 'complaint', 'refund', 'ticket', 'issue', 'problem with order', 'delivery'],
    phases: [
      ['Understand the issue', 'Read the message fully and restate the problem in one line.', 10],
      ['Check the facts', 'Verify order/account details before promising anything.', 15],
      ['Reply with a solution', 'Apologise briefly, give the fix and a clear next step.', 15],
      ['Follow up', 'Confirm the customer is satisfied and close the loop politely.', 10],
    ],
  },
  {
    kind: 'research',
    label: 'Research plan',
    keywords: ['research', 'compare', 'analysis', 'report', 'market', 'survey', 'investigate', 'find out'],
    phases: [
      ['Define the question', 'Write the exact question and what a good answer looks like.', 20],
      ['Collect sources', 'Gather reliable sources and note where each fact came from.', 60],
      ['Compare and analyse', 'Build a comparison table; look for patterns and contradictions.', 60],
      ['Summarise findings', 'Write the conclusion first, then the evidence behind it.', 40],
      ['Review and present', 'Check numbers once more and format for the reader.', 30],
    ],
  },
];

const GENERAL = {
  kind: 'general',
  label: 'Action plan',
  phases: [
    ['Clarify the goal', 'Write the exact outcome and how you will know it is done.', 15],
    ['Break it into parts', 'Split the goal into small tasks you can finish one by one.', 20],
    ['Do the hardest part first', 'Start with the highest-impact task while energy is fresh.', 60],
    ['Review progress', 'Check what is done, what is blocked and adjust the plan.', 20],
    ['Finish and document', 'Complete the remaining tasks and note lessons for next time.', 30],
  ],
};

function detectKind(goal) {
  const lower = ` ${String(goal).toLowerCase()} `;
  let best = null;
  let bestScore = 0;
  for (const playbook of PLAYBOOKS) {
    const score = playbook.keywords.reduce(
      (sum, kw) => sum + (lower.includes(kw) ? kw.split(' ').length : 0), 0,
    );
    if (score > bestScore) { bestScore = score; best = playbook; }
  }
  return best || GENERAL;
}

function run(input = {}) {
  const goal = String(input.goal || input.text || '').trim();
  if (!goal) throw new Error('Task planner needs a "goal" to break down.');
  const playbook = detectKind(goal);
  const focus = titleCase(contentWords(goal).slice(0, 4).join(' ')) || 'your goal';

  const steps = playbook.phases.map(([title, detail, minutes], index) => ({
    order: index + 1,
    title,
    detail: index === 0 ? `${detail} Focus: ${truncate(goal, 120)}` : detail,
    estimateMinutes: minutes,
    priority: index === 0 ? 'high' : index === playbook.phases.length - 1 ? 'medium' : 'normal',
  }));

  const totalMinutes = steps.reduce((sum, s) => sum + s.estimateMinutes, 0);
  return {
    goal,
    kind: playbook.kind,
    planLabel: playbook.label,
    focus,
    steps,
    totalEstimateMinutes: totalMinutes,
    totalEstimate: totalMinutes >= 60
      ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60 ? `${totalMinutes % 60}m` : ''}`.trim()
      : `${totalMinutes}m`,
    summary: `${playbook.label} for "${truncate(goal, 80)}": ${steps.length} steps, about ${totalMinutes} minutes total. First step: ${steps[0].title}.`,
  };
}

module.exports = {
  id: 'task_planner',
  name: 'Task Planner',
  description: 'Breaks a goal into ordered steps with time estimates. Detects study, job, content, support and research goals.',
  category: 'planning',
  inputHint: 'A goal like "Prepare for my CSE database exam in 7 days"',
  example: { goal: 'Prepare for my database exam in 7 days' },
  run,
  detectKind,
};
