import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config/config';

let client: Anthropic;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: config.anthropic.apiKey });
  }
  return client;
}

const MODEL = 'claude-opus-4-8';
const THINKING = { type: 'enabled' as const, budget_tokens: 8000 };

export async function generateTweet(topic: string, recentTopics: string[]): Promise<string> {
  const avoidTopics = recentTopics.length > 0
    ? `\nAvoid repeating these recent topics: ${recentTopics.join(', ')}.`
    : '';

  const stream = await getClient().messages.stream({
    model: MODEL,
    max_tokens: 8300,
    thinking: THINKING,
    messages: [{
      role: 'user',
      content: `You are posting on behalf of this X (Twitter) account: ${config.agent.persona}

Write a single engaging tweet about: ${topic}${avoidTopics}

Rules:
- Maximum 280 characters
- No hashtag spam (max 2 relevant hashtags)
- Conversational, authentic tone — not corporate
- Include a hook or thought-provoking angle
- Do NOT use emojis excessively (max 1-2 if natural)
- Return ONLY the tweet text, nothing else`,
    }],
  });

  const msg = await stream.finalMessage();
  const textBlock = msg.content.find(b => b.type === 'text');
  return (textBlock?.text ?? '').trim().slice(0, 280);
}

export async function generateReply(
  mentionText: string,
  authorId: string,
  conversationContext?: string,
): Promise<string> {
  const contextPart = conversationContext
    ? `\nConversation context:\n${conversationContext}`
    : '';

  const stream = await getClient().messages.stream({
    model: MODEL,
    max_tokens: 8200,
    thinking: THINKING,
    messages: [{
      role: 'user',
      content: `You are replying to a tweet on X as this account: ${config.agent.persona}

User (id: ${authorId}) said: "${mentionText}"${contextPart}

Write a genuine, helpful reply. Rules:
- Maximum 250 characters
- Friendly and on-brand tone
- Add value — insight, humor, or a question to continue conversation
- Do NOT start with "Hi" or "Hey" — get straight to the point
- Return ONLY the reply text, nothing else`,
    }],
  });

  const msg = await stream.finalMessage();
  const textBlock = msg.content.find(b => b.type === 'text');
  return (textBlock?.text ?? '').trim().slice(0, 250);
}

export async function selectTweetTopic(
  nicheKeywords: string[],
  recentTopics: string[],
): Promise<string> {
  const msg = await getClient().messages.create({
    model: MODEL,
    max_tokens: 8100,
    thinking: THINKING,
    messages: [{
      role: 'user',
      content: `Given these niche keywords: ${nicheKeywords.join(', ')}
And these recently posted topics to avoid repeating: ${recentTopics.join(', ') || 'none'}

Suggest ONE specific tweet topic that would be engaging and timely for this niche.
Return ONLY the topic (1 short sentence), nothing else.`,
    }],
  });

  const textBlock = msg.content.find(b => b.type === 'text');
  return (textBlock?.text ?? nicheKeywords[0]).trim();
}

export async function assessEngagementOpportunity(
  tweetText: string,
  authorId: string,
): Promise<boolean> {
  const msg = await getClient().messages.create({
    model: MODEL,
    max_tokens: 10,
    messages: [{
      role: 'user',
      content: `Should we engage with this tweet to grow our following organically?

Tweet by user ${authorId}: "${tweetText}"

Our niche: ${config.agent.nicheKeywords.join(', ')}

Answer ONLY "yes" or "no".`,
    }],
  });

  const textBlock = msg.content.find(b => b.type === 'text');
  return (textBlock?.text ?? '').toLowerCase().includes('yes');
}

export async function generateGrowthComment(tweetText: string, authorId: string): Promise<string> {
  const stream = await getClient().messages.stream({
    model: MODEL,
    max_tokens: 8150,
    thinking: THINKING,
    messages: [{
      role: 'user',
      content: `You are engaging with influential accounts to grow followers as: ${config.agent.persona}

User (id: ${authorId}) posted: "${tweetText}"

Write a thoughtful, value-adding comment that will make others want to follow us.
Rules:
- Max 200 characters
- Insightful or adds a fresh perspective
- NOT sycophantic ("Great post!")
- Natural, not salesy
- Return ONLY the comment text`,
    }],
  });

  const msg = await stream.finalMessage();
  const textBlock = msg.content.find(b => b.type === 'text');
  return (textBlock?.text ?? '').trim().slice(0, 200);
}
