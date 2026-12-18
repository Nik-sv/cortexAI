import axios from "axios";

function normalizeMessages(input) {
  if (typeof input === "string") {
    return [{ role: "user", content: input }];
  }
  if (!Array.isArray(input)) {
    return [{ role: "user", content: String(input || "") }];
  }
  return input.map((msg) => {
    if (msg && typeof msg._getType === "function") {
      const t = msg._getType();
      const role = t === "human" ? "user" : t === "ai" ? "assistant" : t;
      return { role, content: msg.content };
    }
    return {
      role: msg?.role || "user",
      content: msg?.content ?? "",
    };
  });
}

export class OpenAICompatibleChatModel {
  constructor({ baseUrl, apiKey = "", model, temperature = 0.2, maxTokens = 2048 }) {
    this.baseUrl = String(baseUrl || "http://localhost:11434/v1").replace(/\/+$/, "");
    this.apiKey = apiKey;
    this.model = model;
    this.temperature = temperature;
    this.maxTokens = maxTokens;
  }

  async invoke(input) {
    const messages = normalizeMessages(input);
    const headers = { "Content-Type": "application/json" };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }

    const { data } = await axios.post(
      `${this.baseUrl}/chat/completions`,
      {
        model: this.model,
        messages,
        temperature: this.temperature,
        max_tokens: this.maxTokens,
      },
      { headers, timeout: 60000 }
    );

    const content = data?.choices?.[0]?.message?.content ?? "";
    const usage = data?.usage || {};
    return {
      content,
      usage_metadata: {
        input_tokens: usage.prompt_tokens || 0,
        output_tokens: usage.completion_tokens || 0,
        total_tokens: usage.total_tokens || (usage.prompt_tokens || 0) + (usage.completion_tokens || 0),
      },
      response_metadata: {
        model: data?.model || this.model,
        tokenUsage: usage,
      },
    };
  }
}

export class OpenAICompatibleEmbeddings {
  constructor({ baseUrl, apiKey = "", model }) {
    this.baseUrl = String(baseUrl || "http://localhost:11434/v1").replace(/\/+$/, "");
    this.apiKey = apiKey;
    this.model = model;
  }

  async embedDocuments(texts) {
    const headers = { "Content-Type": "application/json" };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }
    const { data } = await axios.post(
      `${this.baseUrl}/embeddings`,
      { model: this.model, input: texts },
      { headers, timeout: 60000 }
    );
    return (data?.data || []).map((d) => d.embedding);
  }

  async embedQuery(text) {
    const vectors = await this.embedDocuments([text]);
    return vectors[0] || [];
  }
}
