import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

async function postMessage(payload) {
  const response = await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, unfurl_links: false }),
  });

  if (response.ok) return true;

  const body = await response.text();
  console.error(`❌ Slack error: ${response.status} ${body}`);

  if (body.includes('invalid_blocks') && payload.blocks) {
    console.error('    Retrying section with plain-text fallback...');
    const retry = await fetch(process.env.SLACK_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: payload.text ?? 'Standup section', unfurl_links: false }),
    });
    if (retry.ok) return true;
    console.error('❌ Fallback also failed:', retry.status, await retry.text());
  }
  return false;
}

let messages;
try {
  const raw = fs.readFileSync('briefing.json', 'utf8');
  const parsed = JSON.parse(raw);

  messages = Array.isArray(parsed) ? parsed : [parsed];

  messages = messages.map(msg => {
    if (!Array.isArray(msg.blocks)) throw new Error('A message is missing a "blocks" array');
    return { ...msg, blocks: msg.blocks.slice(0, 50) };
  });
} catch (err) {
  console.error('⚠️  Could not parse briefing.json:', err.message);
  console.error('    Falling back to plain-text mode using briefing.txt');

  let fallbackText;
  try {
    fallbackText = fs.readFileSync('briefing.txt', 'utf8');
  } catch {
    fallbackText = '⚠️ Daily briefing could not be generated. Check Claude Code logs.';
  }
  messages = [{ text: fallbackText }];
}

let sent = 0;
for (const [i, msg] of messages.entries()) {
  const ok = await postMessage(msg);
  if (ok) {
    sent++;
    console.log(`✅ Section ${i + 1}/${messages.length} sent`);
  }
  if (i < messages.length - 1) {
    await new Promise(r => setTimeout(r, 300));
  }
}

if (sent === messages.length) {
  console.log(`✅ Briefing complete — ${sent} sections sent to Slack`);
} else {
  console.error(`⚠️  ${sent}/${messages.length} sections sent — check errors above`);
  process.exit(1);
}
