'use strict';

const config = require('../../config/env');

/**
 * Date/time helper, Asia/Dhaka aware (config.timezone).
 * Understands: "now", "today", "tomorrow", "in 3 days", "after 2 weeks",
 * "next Friday", and plain day counts. Deterministic given a clock.
 */

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function formatInZone(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  return {
    weekday: get('weekday'),
    date: `${get('day')} ${get('month')} ${get('year')}`,
    time: `${get('hour')}:${get('minute')} ${get('dayPeriod') || ''}`.trim(),
  };
}

function dhakaParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short',
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  return { year: Number(get('year')), month: Number(get('month')), day: Number(get('day')) };
}

/** Add whole days to a calendar date in the zone, returned as a Date at zone noon-ish. */
function addDays(date, days, timeZone) {
  const { year, month, day } = dhakaParts(date, timeZone);
  // Anchor at UTC noon of the zone calendar date so DST/offset never shifts the day.
  const anchor = new Date(Date.UTC(year, month - 1, day, 6, 0, 0)); // 12:00 in Dhaka (UTC+6)
  anchor.setUTCDate(anchor.getUTCDate() + days);
  return anchor;
}

function parseOffsetDays(query, now, timeZone) {
  const q = String(query || '').toLowerCase();
  if (/\btomorrow\b/.test(q)) return 1;
  if (/\bday after tomorrow\b/.test(q)) return 2;
  const inMatch = q.match(/\b(?:in|after)\s+(\d+)\s*(day|days|week|weeks|month|months)\b/);
  if (inMatch) {
    const n = Number(inMatch[1]);
    const unit = inMatch[2];
    return unit.startsWith('week') ? n * 7 : unit.startsWith('month') ? n * 30 : n;
  }
  const nextMatch = q.match(/\bnext\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
  if (nextMatch) {
    const target = WEEKDAYS.indexOf(nextMatch[1]);
    const todayName = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' })
      .format(now).toLowerCase();
    const today = WEEKDAYS.indexOf(todayName);
    let diff = (target - today + 7) % 7;
    if (diff === 0) diff = 7;
    return diff;
  }
  return 0;
}

function run(input = {}, now = new Date()) {
  const query = String(input.query || input.text || input.goal || 'now').trim() || 'now';
  const timeZone = input.timezone || config.timezone;
  const offsetDays = parseOffsetDays(query, now, timeZone);
  const target = offsetDays === 0 ? now : addDays(now, offsetDays, timeZone);
  const formatted = formatInZone(target, timeZone);
  const label = offsetDays === 0 ? 'Now' : offsetDays === 1 ? 'Tomorrow' : `In ${offsetDays} days`;

  return {
    query,
    timezone: timeZone,
    offsetDays,
    label,
    weekday: formatted.weekday,
    date: formatted.date,
    time: offsetDays === 0 ? formatted.time : null,
    iso: target.toISOString(),
    summary: offsetDays === 0
      ? `It is ${formatted.weekday}, ${formatted.date}, ${formatted.time} in ${timeZone}.`
      : `${label} is ${formatted.weekday}, ${formatted.date} (${timeZone}).`,
  };
}

module.exports = {
  id: 'datetime',
  name: 'Date & Time Helper',
  description: 'Asia/Dhaka aware date answers: now, tomorrow, "in 3 days", "after 2 weeks", "next Friday".',
  category: 'utility',
  inputHint: 'A query like "tomorrow", "in 5 days" or "next Friday"',
  example: { query: 'in 5 days' },
  run,
  parseOffsetDays,
};
