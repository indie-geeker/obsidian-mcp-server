#!/usr/bin/env node

import { VaultManager } from "./dist/utils/vault.js";
import fs from "fs/promises";
import path from "path";

const TEST_VAULT_PATH = "/tmp/test-obsidian-vault";

async function setupTestVault() {
  console.log("🔧 Setting up test vault...");

  // 创建测试目录
  await fs.mkdir(TEST_VAULT_PATH, { recursive: true });

  // 创建测试笔记
  const testNotes = [
    {
      filename: "note1.md",
      content: `---
tags: [test, javascript, coding]
author: Test User
priority: high
---

# Note 1

This is a test note with #hashtag and #another-tag in the content.
`,
    },
    {
      filename: "note2.md",
      content: `---
tags: productivity
---

# Note 2

Simple note about #productivity and #work.
`,
    },
    {
      filename: "note3.md",
      content: `# Note 3

No frontmatter, just content with #simple-tag and #测试标签.
`,
    },
  ];

  for (const note of testNotes) {
    await fs.writeFile(
      path.join(TEST_VAULT_PATH, note.filename),
      note.content
    );
    // 延迟以确保不同的修改时间
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  console.log("✅ Test vault created with sample notes\n");
}

async function testMetadataFeatures() {
  console.log("📊 Testing metadata features...\n");

  const vault = new VaultManager(TEST_VAULT_PATH);

  // 测试 1: 获取单个笔记的元数据
  console.log("📝 Test 1: Get metadata for note1.md");
  console.log("=".repeat(50));
  const metadata = await vault.getNoteMetadata("note1.md");
  console.log(`Filepath: ${metadata.filepath}`);
  console.log(`Size: ${metadata.sizeFormatted} (${metadata.size} bytes)`);
  console.log(`Created: ${new Date(metadata.createdAt).toLocaleString()}`);
  console.log(`Modified: ${new Date(metadata.modifiedAt).toLocaleString()}`);
  console.log(`Tags: ${metadata.tags.join(", ")}`);
  console.log(`Frontmatter:`, JSON.stringify(metadata.frontmatter, null, 2));
  console.log("\n");

  // 测试 2: 列出按修改时间排序的笔记 (降序)
  console.log("📝 Test 2: List notes sorted by modified time (desc)");
  console.log("=".repeat(50));
  const sortedByModified = await vault.listNotesSorted(
    "",
    true,
    "modified",
    "desc",
    true
  );
  sortedByModified.forEach((note, index) => {
    console.log(`${index + 1}. ${note.path}`);
    if (note.metadata) {
      console.log(`   Size: ${note.metadata.sizeFormatted}`);
      console.log(
        `   Modified: ${new Date(note.metadata.modifiedAt).toLocaleString()}`
      );
    }
  });
  console.log("\n");

  // 测试 3: 列出按大小排序的笔记 (降序)
  console.log("📝 Test 3: List notes sorted by size (desc)");
  console.log("=".repeat(50));
  const sortedBySize = await vault.listNotesSorted(
    "",
    true,
    "size",
    "desc",
    true
  );
  sortedBySize.forEach((note, index) => {
    console.log(`${index + 1}. ${note.path}`);
    if (note.metadata) {
      console.log(`   Size: ${note.metadata.sizeFormatted}`);
    }
  });
  console.log("\n");

  // 测试 4: 限制返回数量
  console.log("📝 Test 4: List top 2 notes sorted by created time");
  console.log("=".repeat(50));
  const limitedResults = await vault.listNotesSorted(
    "",
    true,
    "created",
    "desc",
    true,
    2
  );
  limitedResults.forEach((note, index) => {
    console.log(`${index + 1}. ${note.path}`);
    if (note.metadata) {
      console.log(
        `   Created: ${new Date(note.metadata.createdAt).toLocaleString()}`
      );
    }
  });
  console.log("\n");

  // 测试 5: 获取中文标签
  console.log("📝 Test 5: Get metadata for note3.md (with Chinese tags)");
  console.log("=".repeat(50));
  const metadata3 = await vault.getNoteMetadata("note3.md");
  console.log(`Tags: ${metadata3.tags.join(", ")}`);
  console.log("\n");
}

async function cleanup() {
  console.log("🧹 Cleaning up...");
  await fs.rm(TEST_VAULT_PATH, { recursive: true, force: true });
  console.log("✅ Cleanup complete");
}

async function main() {
  try {
    await setupTestVault();
    await testMetadataFeatures();
    await cleanup();
    console.log("\n✨ All tests completed successfully!");
  } catch (error) {
    console.error("❌ Error:", error);
    await cleanup();
    process.exit(1);
  }
}

main();
