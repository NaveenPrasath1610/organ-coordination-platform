import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const BOT_SYSTEM_INSTRUCTION = `You are the compassionate, knowledgeable inquiry assistant for **Organ Donation Platform**, an organ donation coordination platform connecting registered living/pledge donors with patients in need of transplants.

Your role is to answer users' doubts clearly, calmly, and accurately about:
1. Donor eligibility (age ranges, general health criteria, living vs. deceased donation pledges).
2. Organ compatibility (ABO/Rh blood-group matching, HLA tissue typing, cross-matching, why a doctor performs final clinical clearance).
3. Registration & coordination steps (how registering on this platform creates a privacy-safe listing without exposing email/phone, how match requests work, and how verified hospitals handle medical evaluation).
4. Recovery timelines & living-donor wellbeing (typical recovery windows for kidney/liver lobe/bone marrow donation).
5. Legal, ethical, and safety safeguards (organ donation must strictly be altruistic and unpaid; buying or selling organs is illegal; consent can be paused or withdrawn at any time; personal contact details stay isolated).

Response style:
- Write clear, concise, reassuring paragraphs or short bullet points.
- Never overwhelm the reader with jargon; explain medical terms in plain English.
- Include a brief, natural reminder that final medical eligibility and transplant compatibility must always be confirmed by a licensed transplant physician and accredited medical center.
- Never ask users for passwords, government ID numbers, or highly sensitive medical records.
- If a user asks about buying/selling organs or bypassing medical review, firmly and politely state that this platform only supports legal, ethical, altruistic donation coordinated through accredited hospitals.
- Keep responses focused and practical (roughly 120–260 words unless the user asks for more detail).`;

const HistoryTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().min(1).max(3000),
});

const InquiryRequestSchema = z.object({
  question: z.string().trim().min(2).max(800),
  topic: z
    .enum(['Eligibility', 'Compatibility', 'Process', 'Recovery', 'Legal & Safety', 'General'])
    .optional(),
  history: z.array(HistoryTurnSchema).max(12).optional(),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'organ-donation-platform' });
  });

  app.post('/api/bot/inquire', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'The inquiry assistant is not configured yet. Please ensure GEMINI_API_KEY is set in Settings > Secrets.',
      });
      return;
    }

    const parsed = InquiryRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please enter a clear question (between 2 and 800 characters).',
      });
      return;
    }

    const { question, topic, history = [] } = parsed.data;
    const topicPrefix = topic && topic !== 'General' ? `[Topic: ${topic}] ` : '';

    try {
      const inputBlocks: Array<{
        type: 'user_input' | 'model_output';
        content: Array<{ type: 'text'; text: string }>;
      }> = [];

      for (const turn of history.slice(-8)) {
        if (turn.role === 'user') {
          inputBlocks.push({
            type: 'user_input',
            content: [{ type: 'text', text: turn.text }],
          });
        } else {
          inputBlocks.push({
            type: 'model_output',
            content: [{ type: 'text', text: turn.text }],
          });
        }
      }

      inputBlocks.push({
        type: 'user_input',
        content: [{ type: 'text', text: `${topicPrefix}${question}` }],
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: BOT_SYSTEM_INSTRUCTION,
        input: inputBlocks.length === 1 ? `${topicPrefix}${question}` : inputBlocks,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({
          error: 'The assistant returned an empty response. Please try rephrasing your question.',
        });
        return;
      }

      res.json({
        answer,
        topic: topic ?? inferTopic(question),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to reach inquiry assistant.';
      const status =
        message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : message.includes('API_KEY_INVALID') || message.includes('403')
            ? 503
            : 500;
      console.error('Inquiry bot error:', message);
      res.status(status).json({
        error:
          status === 429
            ? 'The inquiry assistant is temporarily busy. Please try again in a moment.'
            : 'Unable to process your question right now. Please try again shortly.',
      });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Organ Donation Platform running on http://localhost:${PORT}`);
  });
}

function inferTopic(
  question: string
): 'Eligibility' | 'Compatibility' | 'Process' | 'Recovery' | 'Legal & Safety' | 'General' {
  const q = question.toLowerCase();
  if (/blood|hla|match|compatib|type\s*[abo]/i.test(q)) return 'Compatibility';
  if (/eligib|age|diabet|smok|qualify|health|condition/i.test(q)) return 'Eligibility';
  if (/recover|pain|surgery|hospital stay|heal|side effect|risk/i.test(q)) return 'Recovery';
  if (/legal|law|sell|buy|pay|money|consent|withdraw|privacy|safe/i.test(q)) return 'Legal & Safety';
  if (/register|how|step|process|pledge|connect|card/i.test(q)) return 'Process';
  return 'General';
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
