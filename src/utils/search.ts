/*
 * @Author: indiegeeker indiegeeker@gmail.com
 * @Date: 2025-10-23 11:37:42
 * @LastEditors: indiegeeker indiegeeker@gmail.com
 * @LastEditTime: 2025-10-23 15:26:18
 * @Description: 
 */
import { Tool } from "@modelcontextprotocol/sdk/types.js";

/**
 * 🔍 定义搜索相关的工具
 */
export function createSearchTools(): Tool[] {
  return [
    {
      name: "search_notes",
      description: "Search notes by content or filename",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search query string",
          },
          path: {
            type: "string",
            description: "Optional path to limit search scope",
          },
        },
        required: ["query"],
      },
    },
    {
      name: "list_notes",
      description: "List all notes in the vault or a specific folder",
      inputSchema: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Folder path to list (empty for root)",
            default: "",
          },
          recursive: {
            type: "boolean",
            description: "Include subfolders",
            default: true,
          },
        },
      },
    },
  ];
}