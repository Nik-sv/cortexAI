import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import dotenv from "dotenv";
dotenv.config();

let _defaultEmbeddings = null;

export function getDefaultEmbeddings() {
  if (!_defaultEmbeddings) {
    _defaultEmbeddings = new GoogleGenerativeAIEmbeddings({
      model: "gemini-embedding-001",
    });
  }
  return _defaultEmbeddings;
}

export const embeddings = new Proxy(
  {},
  {
    get(_, prop) {
      const target = getDefaultEmbeddings();
      const value = target[prop];
      return typeof value === "function" ? value.bind(target) : value;
    },
  }
);
