#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { createNoteTools } from "./utils/note.js";
import { createSearchTools } from "./utils/search.js";
import { createMetadataTools } from "./utils/metadata.js";
import { VaultManager } from "./utils/vault.js";

class ObsidianMCPServer {
  private server: Server;
  private vault: VaultManager;

  constructor(vaultPath: string) {
    this.vault = new VaultManager(vaultPath); // 👈 使用 VaultManager
    
    this.server = new Server(
      {
        name: "obsidian-mcp-server",
        version: "0.1.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          ...createNoteTools(),
          ...createSearchTools(),
          ...createMetadataTools(),
        ],
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case "create_note":
            return await this.handleCreateNote(args);
          case "read_note":
            return await this.handleReadNote(args);
          case "update_note":
            return await this.handleUpdateNote(args);
          case "delete_note":
            return await this.handleDeleteNote(args);
          case "search_notes":
            return await this.handleSearchNotes(args);
          case "list_notes":
            return await this.handleListNotes(args);
          case "get_note_metadata":
            return await this.handleGetNoteMetadata(args);
          case "list_notes_sorted":
            return await this.handleListNotesSorted(args);
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `Error: ${errorMessage}` }],
          isError: true,
        };
      }
    });
  }

  // 👇 实现各个工具处理函数

  private async handleCreateNote(args: any) {
    const { filename, content, path } = args;
    const createdPath = await this.vault.createNote(filename, content, path);
    return {
      content: [{ 
        type: "text", 
        text: `✅ Note created successfully: ${createdPath}` 
      }],
    };
  }

  private async handleReadNote(args: any) {
    const { filepath } = args;
    const { content, frontmatter } = await this.vault.readNote(filepath);
    
    let response = `# ${filepath}\n\n`;
    if (Object.keys(frontmatter).length > 0) {
      response += `**Frontmatter:**\n\`\`\`yaml\n${JSON.stringify(frontmatter, null, 2)}\n\`\`\`\n\n`;
    }
    response += `**Content:**\n${content}`;
    
    return {
      content: [{ type: "text", text: response }],
    };
  }

  private async handleUpdateNote(args: any) {
    const { filepath, content, append } = args;
    await this.vault.updateNote(filepath, content, append);
    return {
      content: [{ 
        type: "text", 
        text: `✅ Note updated: ${filepath}` 
      }],
    };
  }

  private async handleDeleteNote(args: any) {
    const { filepath } = args;
    await this.vault.deleteNote(filepath);
    return {
      content: [{ 
        type: "text", 
        text: `✅ Note deleted: ${filepath}` 
      }],
    };
  }

  private async handleSearchNotes(args: any) {
    const { query, path } = args;
    const results = await this.vault.searchNotes(query, path);
    
    if (results.length === 0) {
      return {
        content: [{ type: "text", text: `No notes found matching: "${query}"` }],
      };
    }

    let response = `Found ${results.length} note(s) matching "${query}":\n\n`;
    for (const result of results) {
      response += `**${result.path}**\n`;
      result.matches.forEach((match) => {
        response += `  - ${match.trim()}\n`;
      });
      response += "\n";
    }

    return {
      content: [{ type: "text", text: response }],
    };
  }

  private async handleListNotes(args: any) {
    const { path = "", recursive = true } = args;
    const notes = await this.vault.listNotes(path, recursive);

    const response = `Found ${notes.length} note(s):\n\n${notes.map(n => `- ${n}`).join("\n")}`;

    return {
      content: [{ type: "text", text: response }],
    };
  }

  private async handleGetNoteMetadata(args: any) {
    const { filepath, includeTags = true } = args;
    const metadata = await this.vault.getNoteMetadata(filepath, includeTags);

    let response = `# Metadata for ${filepath}\n\n`;
    response += `**File Size:** ${metadata.sizeFormatted} (${metadata.size} bytes)\n`;
    response += `**Created:** ${new Date(metadata.createdAt).toLocaleString()}\n`;
    response += `**Modified:** ${new Date(metadata.modifiedAt).toLocaleString()}\n\n`;

    if (metadata.tags.length > 0) {
      response += `**Tags:** ${metadata.tags.map(t => `#${t}`).join(", ")}\n\n`;
    }

    if (Object.keys(metadata.frontmatter).length > 0) {
      response += `**Frontmatter:**\n\`\`\`yaml\n${JSON.stringify(metadata.frontmatter, null, 2)}\n\`\`\`\n`;
    }

    return {
      content: [{ type: "text", text: response }],
    };
  }

  private async handleListNotesSorted(args: any) {
    const {
      path = "",
      recursive = true,
      sortBy = "modified",
      order = "desc",
      includeMetadata = true,
      limit,
    } = args;

    const notes = await this.vault.listNotesSorted(
      path,
      recursive,
      sortBy,
      order,
      includeMetadata,
      limit
    );

    const limitInfo = limit ? ` (showing ${Math.min(limit, notes.length)} of ${notes.length})` : "";
    let response = `Found ${notes.length} note(s) sorted by ${sortBy} (${order})${limitInfo}:\n\n`;

    for (const note of notes) {
      response += `- **${note.path}**`;

      if (note.metadata) {
        response += `\n  - Size: ${note.metadata.sizeFormatted}`;
        response += `\n  - Created: ${new Date(note.metadata.createdAt).toLocaleString()}`;
        response += `\n  - Modified: ${new Date(note.metadata.modifiedAt).toLocaleString()}`;
      }

      response += "\n\n";
    }

    return {
      content: [{ type: "text", text: response }],
    };
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("Obsidian MCP Server running on stdio");
  }
}

async function main() {
  const vaultPath = process.env.OBSIDIAN_VAULT_PATH;
  
  if (!vaultPath) {
    console.error("❌ Error: OBSIDIAN_VAULT_PATH environment variable is required");
    process.exit(1);
  }

  const server = new ObsidianMCPServer(vaultPath);
  await server.start();
}

main().catch((error) => {
  console.error("💥 Fatal error:", error);
  process.exit(1);
});