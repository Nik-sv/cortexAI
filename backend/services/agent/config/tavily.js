import { TavilySearch } from "@langchain/tavily";

let _searchTool = null;

export function getSearchTool() {
  if (!_searchTool) {
    _searchTool = new TavilySearch({
      maxResults: 5,
      topic: "general",
      includeImages: true,
    });
  }
  return _searchTool;
}

export const searchTool = new Proxy(
  {},
  {
    get(_, prop) {
      const target = getSearchTool();
      const value = target[prop];
      return typeof value === "function" ? value.bind(target) : value;
    },
  }
);
