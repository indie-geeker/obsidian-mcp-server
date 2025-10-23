/*
 * @Author: indiegeeker indiegeeker@gmail.com
 * @Date: 2025-10-23 11:37:18
 * @LastEditors: indiegeeker indiegeeker@gmail.com
 * @LastEditTime: 2025-10-23 11:37:21
 * @Description: 
 */
import { Tool } from "@modelcontextprotocol/sdk/types.js";

/**
 * 📝 定义笔记相关的工具
 */
export function createNoteTools(): Tool[] {
  return [
    {
      name: "create_note",
      description: "Create a new note in the Obsidian vault",
      inputSchema: {
        type: "object",
        properties: {
          filename: {
            type: "string",
            description: "Name of the note file (without .md extension)",
          },
          content: {
            type: "string",
            description: "Content of the note in Markdown format",
          },
          path: {
            type: "string",
            description: "Optional folder path within the vault (e.g., 'Projects/Work')",
          },
        },
        required: ["filename", "content"],
      },
    },
    {
      name: "read_note",
      description: "Read the content of an existing note",
      inputSchema: {
        type: "object",
        properties: {
          filepath: {
            type: "string",
            description: "Path to the note file relative to vault root (e.g., 'Daily/2024-01-01.md')",
          },
        },
        required: ["filepath"],
      },
    },
    {
      name: "update_note",
      description: "Update an existing note's content",
      inputSchema: {
        type: "object",
        properties: {
          filepath: {
            type: "string",
            description: "Path to the note file",
          },
          content: {
            type: "string",
            description: "New content for the note",
          },
          append: {
            type: "boolean",
            description: "If true, append to existing content instead of replacing",
            default: false,
          },
        },
        required: ["filepath", "content"],
      },
    },
    {
      name: "delete_note",
      description: "Delete a note from the vault",
      inputSchema: {
        type: "object",
        properties: {
          filepath: {
            type: "string",
            description: "Path to the note file to delete",
          },
        },
        required: ["filepath"],
      },
    },
  ];
}