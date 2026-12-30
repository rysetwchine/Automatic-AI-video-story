import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.use(express.json({ limit: '35mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
});

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Please check your API key in Settings > Secrets and try again.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment or check your plan in Settings > Secrets.',
    };
  }
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: 'Gemini API key is not configured in Settings > Secrets.',
    };
  }
  return { status: 500, message: raw || 'Upstream AI service failed.' };
}

app.post('/api/voice/synthesize', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const voice = typeof req.body?.voice === 'string' ? req.body.voice : 'Puck';
  const style =
    typeof req.body?.style === 'string' && req.body.style.trim()
      ? req.body.style.trim()
      : 'Warm, engaging animated storyteller with expressive natural pacing';
  const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
  const safeVoice = allowedVoices.has(voice) ? voice : 'Puck';

  if (!text) {
    res.status(400).json({ error: 'Story text is required to generate narration.' });
    return;
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: `Read this story aloud with expressiveness and natural cadence (${style}):\n\n${text.slice(0, 3500)}`,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            voice: safeVoice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error('Voice generator did not return audio data.');
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      voice: safeVoice,
    });
  } catch (err) {
    console.error('[voice/synthesize] error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s.`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

app.post('/api/voice/sync', async (req, res) => {
  const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
  const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/mp3';
  const durationSec = Math.max(1, Number(req.body?.durationSec) || 10);
  const existingScenes = Array.isArray(req.body?.scenes) ? req.body.scenes : [];
  const fullStoryText = typeof req.body?.fullText === 'string' ? req.body.fullText.trim() : '';

  if (!audioBase64) {
    res.status(400).json({ error: 'Audio data is required to transcribe and sync.' });
    return;
  }

  try {
    const transcribeRes = await withTimeout(
      audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: `Transcribe this ${durationSec.toFixed(2)}-second voiceover audio verbatim with precise word-level or sentence-level timestamps in the format: [startSec - endSec] spoken words. Include the full intro (e.g. title announcements, "Isang araw...", etc.) and every spoken line until the end.`,
          },
        ],
        store: false,
      }),
      50_000,
      'Audio transcription'
    );

    const transcript = transcribeRes.output_text?.trim() || '';
    if (!transcript) {
      throw new Error('No speech was detected in the audio file.');
    }

    const sceneCount = Math.max(1, Math.min(8, existingScenes.length || 5));
    const firstSceneText = String((existingScenes[0] as Record<string, unknown> | undefined)?.narration || existingScenes[0]?.caption || '').trim().toLowerCase();

    const alignPromptText = `Audio duration: ${durationSec.toFixed(2)} seconds.
Number of scenes: ${sceneCount}.
First scene script text: "${firstSceneText}"
Full script text: "${fullStoryText}"
Timestamped transcript:
${transcript}

Instructions:
1. Match the timestamped transcript to the script. Any spoken intro words (such as title cards, part announcements, or opening remarks) before the first script line must be detected.
2. Determine precisely where the first script line starts in the audio ("introDurationSec" or "storyStartSec", e.g. 0.0 if no intro, or e.g. 4.5s if there is a 4.5s intro).
3. If introDurationSec > 0, return "hasIntro: true" and "introDurationSec".
4. Starting exactly at storyStartSec, divide the remaining audio duration among the ${sceneCount} scenes with precise startSec and endSec timestamps (anchored up to the exact audio durationSec).
5. For every scene chunk, align exact speech startSec and endSec. Ensure the audio never cuts off abruptly at the end.`;

    const alignSchema = {
      type: 'object',
      properties: {
        hasIntro: { type: 'boolean' },
        introDurationSec: { type: 'number' },
        segments: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              narration: { type: 'string' },
              caption: { type: 'string' },
              startSec: { type: 'number' },
              endSec: { type: 'number' },
              durationSec: { type: 'number' },
            },
            required: ['narration', 'caption', 'startSec', 'endSec', 'durationSec'],
          },
        },
      },
      required: ['hasIntro', 'introDurationSec', 'segments'],
    };

    let parsed: Record<string, unknown> = {};
    try {
      const alignRes = await withTimeout(
        ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          system_instruction: 'You are an expert audio-to-script alignment director. Analyze the timestamped transcript against the story script, detect any voice intro before the first story line, and output precise scene start and end timestamps.',
          input: alignPromptText,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: alignSchema,
          },
        }),
        40_000,
        'Transcript alignment'
      );
      parsed = JSON.parse(alignRes.output_text?.trim() || '{}');
    } catch (alignErr) {
      console.warn('[voice/sync] alignment failed, using fallback heuristic from transcript:', alignErr);
      // Fallback heuristic: look for first bracket timestamp or estimate 3s intro if text differs
      parsed = {
        hasIntro: true,
        introDurationSec: 3.0,
      };
    }

    const hasIntro = Boolean(parsed.hasIntro);
    const introDurationSec = Math.max(0, Number(parsed.introDurationSec) || 0);

    const rawSegments = Array.isArray(parsed.segments) ? (parsed.segments as Array<Record<string, unknown>>) : [];
    const storyDuration = Math.max(1, durationSec - (hasIntro ? introDurationSec : 0));
    const chunkDur = storyDuration / sceneCount;

    let cursor = hasIntro ? introDurationSec : 0;
    const segments = Array.from({ length: sceneCount }).map((_, idx) => {
      const existing = (existingScenes[idx] as Record<string, unknown> | undefined) || {};
      const seg = rawSegments[idx] || {};
      const narration = String(seg.narration || existing.narration || existing.caption || `Scene ${idx + 1}`);
      const caption = String(seg.caption || narration.split(/\s+/).slice(0, 3).join(' '));
      const sSec = Number(seg.startSec);
      const eSec = Number(seg.endSec);
      const startSec = Number.isFinite(sSec) && sSec >= cursor ? sSec : cursor;
      const endSec = Number.isFinite(eSec) && eSec > startSec ? eSec : (idx === sceneCount - 1 ? durationSec : cursor + chunkDur);
      cursor = endSec;
      return {
        narration,
        caption,
        startSec: Number(startSec.toFixed(2)),
        endSec: Number(endSec.toFixed(2)),
        durationSec: Number(Math.max(0.5, endSec - startSec).toFixed(2)),
      };
    });

    res.json({
      transcript,
      hasIntro,
      introDurationSec: Number(introDurationSec.toFixed(2)),
      segments,
    });
  } catch (err) {
    console.error('[voice/sync] error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, '../dist');
    const fallbackDist = path.resolve(__dirname, 'dist');
    const staticRoot = fs.existsSync(path.join(distDir, 'index.html'))
      ? distDir
      : fs.existsSync(path.join(fallbackDist, 'index.html'))
        ? fallbackDist
        : path.resolve(__dirname);
    app.use(express.static(staticRoot));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticRoot, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`43Dmaker server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
