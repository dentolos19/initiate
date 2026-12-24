import { logError } from "#/lib/http.server";
import {
  OPENROUTER_API_KEY,
  OPENROUTER_EMBEDDING_DIMENSIONS,
  OPENROUTER_EMBEDDING_MODEL,
} from "#/lib/server/environment";
import { attributionHeaders } from "#/lib/server/integrations/ai";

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

/** Embeds texts as one vector, which is their average. */
export async function generateEmbedding(...texts: unknown[]) {
  const inputs = texts
    .filter((text) => typeof text === "string")
    .map(toInput)
    .filter((text) => text.trim());
  if (!inputs.length) throw new Error("There is no text to embed.");

  const vectors = await createEmbeddings(inputs);
  return vectors[0].map((_, index) => vectors.reduce((sum, vector) => sum + vector[index], 0) / vectors.length);
}

/** Updates what search knows about a record. A failure is logged and never fails the change itself. */
export async function indexEmbeddings(index: (vector: number[]) => Promise<void>, ...texts: unknown[]) {
  if (!texts.some((text) => typeof text === "string" && text.trim())) return;
  try {
    await index(await generateEmbedding(...texts));
  } catch (error) {
    logError("embedding_index_failed", error);
  }
}
