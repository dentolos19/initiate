import { logError } from "#/lib/http.server.js";
import {
  OPENROUTER_API_KEY,
  OPENROUTER_EMBEDDING_DIMENSIONS,
  OPENROUTER_EMBEDDING_MODEL,
} from "#/lib/server/environment.js";
import { attributionHeaders } from "#/lib/server/integrations/ai.js";

type Embedding = {
  content: string;
  vector: number[];
};

// Embedding models accept about 8,000 tokens, and rich text can be far longer.
function toInput(text: string) {
  return text.replace(/\n/g, " ").slice(0, 20_000);
}

async function createEmbeddings(inputs: string[]): Promise<number[][]> {
  const response = await fetch("https://openrouter.ai/api/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      ...attributionHeaders,
    },
    body: JSON.stringify({
      input: inputs,
      model: OPENROUTER_EMBEDDING_MODEL,
      dimensions: OPENROUTER_EMBEDDING_DIMENSIONS,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) throw new Error(`OpenRouter embeddings request failed (${response.status}).`);

  const result = (await response.json()) as { data: Array<{ embedding: number[]; index: number }> };
  return result.data.toSorted((left, right) => left.index - right.index).map((item) => item.embedding);
}

export async function generateEmbedding(text: string): Promise<Embedding> {
  const input = toInput(text);

  const [embedding] = await createEmbeddings([input]);

  return {
    content: input,
    vector: embedding,
  };
}

export async function generateEmbeddings(...texts: unknown[]): Promise<Embedding[]> {
  const inputs = texts
    .filter((text): text is string => typeof text === "string")
    .map((text) => toInput(text))
    .filter((text) => !!text.trim());

  if (inputs.length === 0) return [];
  const embeddings = await createEmbeddings(inputs);

  return embeddings.map((embedding, index) => {
    return {
      content: inputs[index],
      vector: embedding,
    };
  });
}

export async function aggregateEmbeddings(embeddings: Embedding[]): Promise<Embedding> {
  const averageVector = embeddings[0].vector.map(
    (_, i) => embeddings.reduce((sum, embedding) => sum + embedding.vector[i], 0) / embeddings.length,
  );

  return {
    content: embeddings.map((e) => e.content).join(" "),
    vector: averageVector,
  };
}

export async function indexEmbeddings(index: (vector: number[]) => Promise<void>, ...texts: unknown[]) {
  try {
    const embeddings = await generateEmbeddings(...texts);
    if (!embeddings.length) return;
    const aggregate = await aggregateEmbeddings(embeddings);
    await index(aggregate.vector);
  } catch (error) {
    logError("embedding_index_failed", error);
  }
}
