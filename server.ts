import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface StoredState {
  quotes: Record<string, unknown>[];
  updates: Record<string, unknown>[];
}

const STORE_FILE = path.join(os.tmpdir(), 'yahya-logistics-store.json');

function readStore(): StoredState {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      return {
        quotes: Array.isArray(parsed.quotes) ? parsed.quotes : [],
        updates: Array.isArray(parsed.updates) ? parsed.updates : [],
      };
    }
  } catch {
    // fallback to empty store
  }
  return { quotes: [], updates: [] };
}

function writeStore(next: StoredState): void {
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(next), 'utf8');
  } catch {
    // ignore read-only tmpfs issues
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'yahya-logistics' });
});

app.get('/api/quotes', (_req, res) => {
  const store = readStore();
  res.json({ quotes: store.quotes, updates: store.updates });
});

app.post('/api/quotes', (req, res) => {
  try {
    const q = req.body ?? {};
    if (!q.id || !q.trackingCode || !q.originCity || !q.destinationCity) {
      return res.status(400).json({ error: 'Missing required quote fields.' });
    }
    const store = readStore();
    const cleanQuote = {
      id: String(q.id).slice(0, 64),
      trackingCode: String(q.trackingCode).slice(0, 16),
      ownerId: String(q.ownerId || 'guest').slice(0, 64),
      customerName: String(q.customerName || 'Guest').slice(0, 100),
      serviceTier: ['express', 'freight', 'assembly'].includes(q.serviceTier) ? q.serviceTier : 'assembly',
      status: ['confirmed', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered'].includes(q.status)
        ? q.status
        : 'confirmed',
      originCity: String(q.originCity).slice(0, 120),
      destinationCity: String(q.destinationCity).slice(0, 120),
      originAddress: String(q.originAddress || q.originCity).slice(0, 200),
      destinationAddress: String(q.destinationAddress || q.destinationCity).slice(0, 200),
      originCoords: q.originCoords && typeof q.originCoords.lat === 'number' ? q.originCoords : undefined,
      destinationCoords:
        q.destinationCoords && typeof q.destinationCoords.lat === 'number' ? q.destinationCoords : undefined,
      distanceKm: Math.max(0, Number(q.distanceKm) || 0),
      weightKg: Math.max(1, Number(q.weightKg) || 1),
      assemblyRequired: Boolean(q.assemblyRequired),
      assemblyPackage: String(q.assemblyPackage || '').slice(0, 80),
      estimatedCostGbp: Math.max(1, Number(q.estimatedCostGbp) || 1),
      paymentStatus: q.paymentStatus === 'paid' ? 'paid' : 'pending',
      paymentRef: String(q.paymentRef || 'ESTIMATE-ONLY').slice(0, 40),
      quoteStatus: q.quoteStatus || 'estimate_pending',
      driverId: String(q.driverId || 'drv-tariq').slice(0, 64),
      driverName: String(q.driverName || 'Tariq Al-Mansoor').slice(0, 100),
      progressPct: Math.min(100, Math.max(0, Number(q.progressPct) || 0)),
      etaMinutes: Math.max(0, Number(q.etaMinutes) || 0),
      notes: String(q.notes || 'Guest estimate request').slice(0, 300),
      createdAtIso: String(q.createdAtIso || new Date().toISOString()),
      updatedAtIso: new Date().toISOString(),
    };

    const nextQuotes = [cleanQuote, ...store.quotes.filter((item) => item.id !== cleanQuote.id)].slice(0, 100);
    const newUpdate = {
      id: `upd-${Date.now()}`,
      ownerId: 'guest',
      shipmentId: cleanQuote.id,
      trackingCode: cleanQuote.trackingCode,
      title: `New Guest Estimate · ${cleanQuote.trackingCode}`,
      message: `${cleanQuote.customerName} requested an estimate (£${cleanQuote.estimatedCostGbp.toFixed(2)}) from ${cleanQuote.originCity} to ${cleanQuote.destinationCity}.`,
      channel: 'order',
      read: false,
      createdAtIso: new Date().toISOString(),
    };
    const nextUpdates = [newUpdate, ...store.updates].slice(0, 100);

    writeStore({ quotes: nextQuotes, updates: nextUpdates });
    return res.status(201).json({ quote: cleanQuote, update: newUpdate });
  } catch (error) {
    return res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to save quote' });
  }
});

app.patch('/api/quotes/:id', (req, res) => {
  const { id } = req.params;
  const patch = req.body ?? {};
  const store = readStore();
  let updatedItem: Record<string, unknown> | null = null;

  const nextQuotes = store.quotes.map((item) => {
    if (item.id !== id) return item;
    updatedItem = {
      ...item,
      ...(typeof patch.estimatedCostGbp === 'number'
        ? { estimatedCostGbp: Math.min(500000, Math.max(1, patch.estimatedCostGbp)) }
        : {}),
      ...(patch.paymentStatus === 'paid' || patch.paymentStatus === 'pending'
        ? { paymentStatus: patch.paymentStatus }
        : {}),
      ...(typeof patch.paymentRef === 'string' ? { paymentRef: patch.paymentRef.slice(0, 40) } : {}),
      ...(typeof patch.quoteStatus === 'string' ? { quoteStatus: patch.quoteStatus } : {}),
      ...(typeof patch.status === 'string' ? { status: patch.status } : {}),
      ...(typeof patch.progressPct === 'number' ? { progressPct: patch.progressPct } : {}),
      ...(typeof patch.etaMinutes === 'number' ? { etaMinutes: patch.etaMinutes } : {}),
      ...(typeof patch.driverId === 'string' ? { driverId: patch.driverId } : {}),
      ...(typeof patch.driverName === 'string' ? { driverName: patch.driverName } : {}),
      ...(typeof patch.notes === 'string' ? { notes: patch.notes.slice(0, 300) } : {}),
      updatedAtIso: new Date().toISOString(),
    };
    return updatedItem;
  });

  writeStore({ quotes: nextQuotes, updates: store.updates });
  return res.json({ quote: updatedItem });
});

app.delete('/api/quotes/:id', (req, res) => {
  const { id } = req.params;
  const store = readStore();
  const nextQuotes = store.quotes.filter((item) => item.id !== id);
  writeStore({ quotes: nextQuotes, updates: store.updates });
  return res.json({ deleted: true });
});

app.post('/api/updates', (req, res) => {
  const u = req.body ?? {};
  if (!u.title || !u.message) {
    return res.status(400).json({ error: 'Missing update title or message.' });
  }
  const store = readStore();
  const newUpdate = {
    id: String(u.id || `upd-${Date.now()}`),
    ownerId: String(u.ownerId || 'all'),
    shipmentId: String(u.shipmentId || ''),
    trackingCode: String(u.trackingCode || 'YL-000000').slice(0, 16),
    title: String(u.title).slice(0, 120),
    message: String(u.message).slice(0, 280),
    channel: ['order', 'driver', 'payment', 'system'].includes(u.channel) ? u.channel : 'system',
    read: false,
    createdAtIso: new Date().toISOString(),
  };
  const nextUpdates = [newUpdate, ...store.updates].slice(0, 100);
  writeStore({ quotes: store.quotes, updates: nextUpdates });
  return res.status(201).json({ update: newUpdate });
});

app.post('/api/gemini/ad-script', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    }
    const { language = 'en', focus = 'Delivery & Assembly Experts', tone = 'Executive & Bold' } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Write a crisp 30-second commercial script divided into 5 exact 6-second scenes for "Yahya Logistics Ltd" (slogan: "You Name It, We Deliver It.", tagline: "Delivery and Assembly Experts", phone: "07518363221"). Language code: ${String(language)}. Focus: ${String(focus)}. Tone: ${String(tone)}. Each scene needs a punchy headline (max 5 words), a 1-sentence subtitle (max 12 words), and a voiceover line (12-16 words).`,
      system_instruction: 'You are an award-winning commercial director for luxury logistics brands. Keep every line punchy, concrete, and broadcast-ready.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  headline: { type: 'string' },
                  subtitle: { type: 'string' },
                  voiceover: { type: 'string' },
                },
                required: ['headline', 'subtitle', 'voiceover'],
              },
            },
          },
          required: ['title', 'scenes'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(raw);
    return res.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate ad script';
    return res.status(500).json({ error: message });
  }
});

app.post('/api/gemini/route-advice', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    }
    const { originCity, destinationCity, weightKg, assemblyPackage, serviceTier } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Provide a concise logistics dispatch advisory for a ${String(serviceTier)} shipment from ${String(originCity)} to ${String(destinationCity)}, weight ${Number(weightKg)}kg, assembly option: ${String(assemblyPackage)}. Return recommended vehicle type, packaging/assembly checklist (3 short items), and corridor transit note.`,
      system_instruction: 'You are the senior dispatch coordinator at Yahya Logistics Ltd. Be concise, practical, and authoritative.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendedVehicle: { type: 'string' },
            corridorNote: { type: 'string' },
            checklist: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['recommendedVehicle', 'corridorNote', 'checklist'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{}';
    return res.json(JSON.parse(raw));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate dispatch advisory';
    return res.status(500).json({ error: message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const http = await import('http');
    const httpServer = http.createServer(app);
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    httpServer.listen(port, '0.0.0.0', () => {
      console.log(`Yahya Logistics server running on http://0.0.0.0:${port}`);
    });
    return;
  }

  const distPath = path.resolve(__dirname, 'dist');
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`Yahya Logistics server running on http://0.0.0.0:${port}`);
  });
}

startServer();
