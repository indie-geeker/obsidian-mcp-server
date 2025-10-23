import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";
import fg from "fast-glob";
import { NoteMetadata, NoteInfo } from "./metadata.js";

/**
 * 📚 Obsidian Vault 操作核心类
 */
export class VaultManager {
  constructor(private vaultPath: string) {}

  /**
   * ✅ 验证路径安全性（防止路径遍历攻击）
   */
  private validatePath(filepath: string): string {
    const fullPath = path.resolve(this.vaultPath, filepath);
    if (!fullPath.startsWith(this.vaultPath)) {
      throw new Error("Invalid path: attempted directory traversal");
    }
    return fullPath;
  }

  /**
   * 📝 创建笔记
   */
  async createNote(filename: string, content: string, folderPath?: string): Promise<string> {
    // 确保文件名有 .md 扩展名
    if (!filename.endsWith(".md")) {
      filename += ".md";
    }

    const targetPath = folderPath
      ? path.join(folderPath, filename)
      : filename;

    const fullPath = this.validatePath(targetPath);

    // 创建目录（如果不存在）
    await fs.mkdir(path.dirname(fullPath), { recursive: true });

    // 写入文件
    await fs.writeFile(fullPath, content, "utf-8");

    return targetPath;
  }

  /**
   * 📖 读取笔记
   */
  async readNote(filepath: string): Promise<{ content: string; frontmatter: any }> {
    const fullPath = this.validatePath(filepath);
    const rawContent = await fs.readFile(fullPath, "utf-8");

    // 解析 frontmatter
    const { data, content } = matter(rawContent);

    return {
      content,
      frontmatter: data,
    };
  }

  /**
   * ✏️ 更新笔记
   */
  async updateNote(filepath: string, content: string, append: boolean = false): Promise<void> {
    const fullPath = this.validatePath(filepath);

    if (append) {
      const existing = await fs.readFile(fullPath, "utf-8");
      content = existing + "\n" + content;
    }

    await fs.writeFile(fullPath, content, "utf-8");
  }

  /**
   * 🗑️ 删除笔记
   */
  async deleteNote(filepath: string): Promise<void> {
    const fullPath = this.validatePath(filepath);
    await fs.unlink(fullPath);
  }

  /**
   * 🔍 搜索笔记
   */
  async searchNotes(query: string, searchPath?: string): Promise<Array<{ path: string; matches: string[] }>> {
    const searchRoot = searchPath
      ? this.validatePath(searchPath)
      : this.vaultPath;

    // 查找所有 .md 文件
    const files = await fg("**/*.md", {
      cwd: searchRoot,
      absolute: true,
    });

    const results = [];
    const queryLower = query.toLowerCase();

    for (const file of files) {
      const content = await fs.readFile(file, "utf-8");
      const lines = content.split("\n");
      const matches = lines.filter((line) =>
        line.toLowerCase().includes(queryLower)
      );

      if (matches.length > 0) {
        results.push({
          path: path.relative(this.vaultPath, file),
          matches: matches.slice(0, 3), // 最多返回 3 个匹配行
        });
      }
    }

    return results;
  }

  /**
   * 📋 列出笔记
   */
  async listNotes(folderPath: string = "", recursive: boolean = true): Promise<string[]> {
    const searchRoot = folderPath
      ? this.validatePath(folderPath)
      : this.vaultPath;

    const pattern = recursive ? "**/*.md" : "*.md";
    const files = await fg(pattern, {
      cwd: searchRoot,
      absolute: true,
    });

    return files.map((file) => path.relative(this.vaultPath, file));
  }

  /**
   * 📊 获取笔记元数据
   */
  async getNoteMetadata(filepath: string, includeTags: boolean = true): Promise<NoteMetadata> {
    const fullPath = this.validatePath(filepath);

    // 获取文件系统元数据
    const stats = await fs.stat(fullPath);

    // 读取并解析文件内容
    const rawContent = await fs.readFile(fullPath, "utf-8");
    const { data: frontmatter, content } = matter(rawContent);

    // 提取标签
    let tags: string[] = [];
    if (includeTags) {
      tags = this.extractTags(frontmatter, content);
    }

    return {
      filepath,
      size: stats.size,
      sizeFormatted: this.formatFileSize(stats.size),
      createdAt: stats.birthtime.toISOString(),
      modifiedAt: stats.mtime.toISOString(),
      frontmatter,
      tags,
    };
  }

  /**
   * 📋 按条件排序列出笔记
   */
  async listNotesSorted(
    folderPath: string = "",
    recursive: boolean = true,
    sortBy: "created" | "modified" | "size" | "name" = "modified",
    order: "asc" | "desc" = "desc",
    includeMetadata: boolean = true,
    limit?: number
  ): Promise<NoteInfo[]> {
    const searchRoot = folderPath
      ? this.validatePath(folderPath)
      : this.vaultPath;

    const pattern = recursive ? "**/*.md" : "*.md";
    const files = await fg(pattern, {
      cwd: searchRoot,
      absolute: true,
    });

    // 获取文件信息
    const noteInfos: NoteInfo[] = await Promise.all(
      files.map(async (file) => {
        const relativePath = path.relative(this.vaultPath, file);

        if (!includeMetadata && sortBy === "name") {
          return { path: relativePath };
        }

        const stats = await fs.stat(file);

        return {
          path: relativePath,
          metadata: {
            size: stats.size,
            sizeFormatted: this.formatFileSize(stats.size),
            createdAt: stats.birthtime.toISOString(),
            modifiedAt: stats.mtime.toISOString(),
          },
        };
      })
    );

    // 排序
    noteInfos.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case "created":
          comparison = new Date(a.metadata!.createdAt).getTime() - new Date(b.metadata!.createdAt).getTime();
          break;
        case "modified":
          comparison = new Date(a.metadata!.modifiedAt).getTime() - new Date(b.metadata!.modifiedAt).getTime();
          break;
        case "size":
          comparison = a.metadata!.size - b.metadata!.size;
          break;
        case "name":
          comparison = a.path.localeCompare(b.path);
          break;
      }

      return order === "asc" ? comparison : -comparison;
    });

    // 应用限制
    const result = limit ? noteInfos.slice(0, limit) : noteInfos;

    // 如果不需要元数据，移除它
    if (!includeMetadata) {
      result.forEach((info) => delete info.metadata);
    }

    return result;
  }

  /**
   * 🏷️ 从 frontmatter 和内容中提取标签
   */
  private extractTags(frontmatter: Record<string, any>, content: string): string[] {
    const tags = new Set<string>();

    // 从 frontmatter 提取标签
    if (frontmatter.tags) {
      if (Array.isArray(frontmatter.tags)) {
        frontmatter.tags.forEach((tag) => tags.add(String(tag)));
      } else if (typeof frontmatter.tags === "string") {
        // 处理逗号分隔的标签
        frontmatter.tags.split(",").forEach((tag) => tags.add(tag.trim()));
      }
    }

    // 从内容中提取 #标签 (支持中文、字母、数字、下划线、连字符)
    const tagRegex = /#([\p{L}\p{N}_-]+)/gu;
    const matches = content.matchAll(tagRegex);
    for (const match of matches) {
      tags.add(match[1]);
    }

    return Array.from(tags);
  }

  /**
   * 📏 格式化文件大小
   */
  private formatFileSize(bytes: number): string {
    if (bytes === 0) return "0 B";

    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  }
}