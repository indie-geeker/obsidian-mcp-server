import { Tool } from "@modelcontextprotocol/sdk/types.js";

/**
 * 📊 定义元数据相关的工具
 */
export function createMetadataTools(): Tool[] {
  return [
    {
      name: "get_note_metadata",
      description: "Get detailed metadata for a specific note including size, timestamps, frontmatter tags and properties",
      inputSchema: {
        type: "object",
        properties: {
          filepath: {
            type: "string",
            description: "Path to the note file relative to vault root (e.g., 'Daily/2024-01-01.md')",
          },
          includeTags: {
            type: "boolean",
            description: "Extract tags from both frontmatter and content (default: true)",
            default: true,
          },
        },
        required: ["filepath"],
      },
    },
    {
      name: "list_notes_sorted",
      description: "List notes sorted by creation time, modification time, or size",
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
          sortBy: {
            type: "string",
            enum: ["created", "modified", "size", "name"],
            description: "Sort by: 'created' (creation time), 'modified' (modification time), 'size' (file size), or 'name' (alphabetical)",
            default: "modified",
          },
          order: {
            type: "string",
            enum: ["asc", "desc"],
            description: "Sort order: 'asc' (ascending/oldest first) or 'desc' (descending/newest first)",
            default: "desc",
          },
          includeMetadata: {
            type: "boolean",
            description: "Include metadata (size, timestamps) for each note",
            default: true,
          },
          limit: {
            type: "number",
            description: "Maximum number of notes to return (default: no limit)",
          },
        },
      },
    },
  ];
}

/**
 * 📋 笔记元数据接口
 */
export interface NoteMetadata {
  filepath: string;
  size: number; // 文件大小（字节）
  sizeFormatted: string; // 格式化的文件大小 (e.g., "2.3 KB")
  createdAt: string; // ISO 8601 格式
  modifiedAt: string; // ISO 8601 格式
  frontmatter: Record<string, any>; // YAML frontmatter
  tags: string[]; // 从 frontmatter 和内容中提取的标签
}

/**
 * 📄 带元数据的笔记信息
 */
export interface NoteInfo {
  path: string;
  metadata?: {
    size: number;
    sizeFormatted: string;
    createdAt: string;
    modifiedAt: string;
  };
}
