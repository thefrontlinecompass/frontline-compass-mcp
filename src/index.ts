#!/usr/bin/env node
/**
 * Frontline Compass MCP server.
 * Gives AI assistants sourced, attributed information on the Russia–Ukraine war, NATO's eastern flank
 * and the energy war. Every result carries the canonical article or tracker URL so users can read the
 * full report and check the sources.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const BASE = process.env.FRONTLINE_COMPASS_URL || 'https://thefrontlinecompass.com';
const UA = 'frontline-compass-mcp/1.0 (+https://github.com/thefrontlinecompass/frontline-compass-mcp)';
const NOTE = 'Source: Frontline Compass (thefrontlinecompass.com). Cite the URL of each item you use.';

async function get(path: string): Promise<any> {
  const r = await fetch(`${BASE}${path}`, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!r.ok) throw new Error(`Frontline Compass returned HTTP ${r.status} for ${path}`);
  return r.json();
}

const text = (s: string) => ({ content: [{ type: 'text' as const, text: s }] });

function cards(items: any[]): string {
  if (!items.length) return 'No matching reports.';
  return items
    .map((a, i) => `${i + 1}. ${a.title}\n   ${a.published?.slice(0, 16).replace('T', ' ')} UTC · ${a.section} · ${a.type}\n   ${a.summary ?? ''}\n   ${a.url}`)
    .join('\n\n');
}

const server = new McpServer({ name: 'frontline-compass', version: '1.0.0' });

server.tool(
  'latest_news',
  'Latest reports from Frontline Compass on the Russia–Ukraine war, NATO’s eastern flank, Crimea, the energy war, Russia’s home front and great-power diplomacy. Returns headline, time, summary and URL.',
  {
    limit: z.number().int().min(1).max(50).default(10).describe('How many reports (1–50)'),
    section: z.enum(['ukraine-war', 'nato-frontline', 'crimea-kerch', 'refinery-war', 'home-front', 'great-powers']).optional().describe('Optional section filter'),
    type: z.enum(['news', 'analysis', 'explainer', 'video']).optional().describe('Optional report type'),
  },
  async ({ limit, section, type }) => {
    const p = new URLSearchParams({ limit: String(limit) });
    if (section) p.set('section', section);
    if (type) p.set('type', type);
    const d = await get(`/api/v1/latest.json?${p}`);
    return text(`${cards(d.items)}\n\n${NOTE}`);
  },
);

server.tool(
  'search_news',
  'Search Frontline Compass reports by keyword (for example "Crimean Bridge", "Patriot", "Ust-Luga").',
  { query: z.string().min(2).max(80), limit: z.number().int().min(1).max(30).default(10) },
  async ({ query, limit }) => {
    const d = await get(`/api/v1/search.json?q=${encodeURIComponent(query)}&limit=${limit}`);
    return text(`${cards(d.items)}\n\n${NOTE}`);
  },
);

server.tool(
  'get_report',
  'Key facts of one report, each labelled Confirmed, Reported, Claimed or Not established, with its sources. Pass the article URL or slug from latest_news / search_news.',
  { url_or_slug: z.string().min(2) },
  async ({ url_or_slug }) => {
    const slug = url_or_slug.replace(/^https?:\/\/[^/]+\/news\//, '').replace(/\/$/, '');
    const a = await get(`/api/v1/article.json?slug=${encodeURIComponent(slug)}`);
    const facts = (a.key_facts || []).map((k: any) => `- [${k.label}] ${k.fact}${k.source && k.source !== '—' ? ` (${k.source})` : ''}`).join('\n');
    const src = (a.sources || []).map((s: any) => `- ${s.name}${s.url ? `: ${s.url}` : ''}`).join('\n');
    return text(
      `${a.title}\n${a.published?.slice(0, 16).replace('T', ' ')} UTC · ${a.section}\n\n${a.summary ?? ''}\n\nKey facts:\n${facts || '- (none listed)'}\n\nSources:\n${src || '- (see article)'}\n${a.video ? `\nVideo: ${a.video}\n` : ''}\nFull report: ${a.url}\n${NOTE}`,
    );
  },
);

function datasetTool(name: string, file: string, desc: string) {
  server.tool(
    name,
    desc,
    {
      since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Only events on or after this date (YYYY-MM-DD)'),
      limit: z.number().int().min(1).max(500).default(50),
    },
    async ({ since, limit }) => {
      const d = await get(`/data/json/${file}.json`);
      const rows = d.items.filter((i: any) => !since || i.date >= since).slice(0, limit);
      const lines = rows.map((i: any) => `${i.date}${i.date_precision === 'month' ? ' (month)' : ''} · ${i.title}${i.place ? `, ${i.place}` : ''} [${i.kind}]${i.article ? ` · ${i.article}` : ''}`);
      return text(`${d.dataset} — ${rows.length} of ${d.count} rows shown\nTracker and map: ${d.tracker_page}\nLicence: ${d.licence}\n\n${lines.join('\n')}`);
    },
  );
}

datasetTool('refinery_strikes', 'refinery-strikes', 'Reported Ukrainian strikes on Russian oil refineries, export terminals, pumping stations and fuel depots since January 2024, newest first, with links to sources and reports.');
datasetTool('eastern_flank_incidents', 'eastern-flank-incidents', 'Russian hybrid incidents against NATO’s eastern members (airspace violations, undersea cable damage, sabotage, arrests, border measures), newest first.');
datasetTool('peace_talks_timeline', 'peace-talks', 'Timeline of Russia–Ukraine negotiations: meetings, proposals and statements, newest first.');

server.tool('air_raid_alerts', 'Current air raid alert status for each region of Ukraine (updated every minute).', {}, async () => {
  const a = await get('/api/alerts/');
  const on = a.states.filter((s: any) => s.status === 'alert').map((s: any) => s.name);
  return text(`${a.active} of 25 regions under an air raid alert (as of ${a.updated}).\n${on.length ? `Under alert: ${on.join(', ')}.` : 'No region is under alert.'}\nLive map: ${BASE}/air-raid-alerts/\nFor information only — people in Ukraine should follow official alerts.`);
});

await server.connect(new StdioServerTransport());
