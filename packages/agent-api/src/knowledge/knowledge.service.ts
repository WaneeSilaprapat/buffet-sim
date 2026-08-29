import { Injectable } from "@nestjs/common";
import { readdir, readFile } from "fs/promises";
import { join, extname } from "path";
import { existsSync } from "fs";

// Vault is at docs/vault/ relative to the project root
const VAULT_ROOT = join(__dirname, "../../../../docs/vault");

// Which vault sections are relevant per agent
const AGENT_KNOWLEDGE_MAP: Record<string, string[]> = {
  jess:           ["agents", "decisions"],
  niran:          ["domain-knowledge", "decisions"],
  maya:           ["agents", "decisions"],
  dao:            ["domain-knowledge", "decisions"],
  lena:           ["agents"],
  priya:          ["domain-knowledge", "agents"],
  aran:           ["decisions", "domain-knowledge"],
  "advisor-tuner": ["domain-knowledge", "sim-runs"],
  "sim-validator": ["domain-knowledge", "sim-runs"],
};

export interface KnowledgeEntry {
  path: string;
  content: string;
}

@Injectable()
export class KnowledgeService {
  // Read all .md files from a vault subfolder
  private async readFolder(subfolder: string): Promise<KnowledgeEntry[]> {
    const folderPath = join(VAULT_ROOT, subfolder);
    if (!existsSync(folderPath)) return [];

    const files = await readdir(folderPath);
    const entries: KnowledgeEntry[] = [];

    for (const file of files) {
      if (extname(file) !== ".md") continue;
      const filePath = join(folderPath, file);
      const content = await readFile(filePath, "utf-8");
      entries.push({ path: `${subfolder}/${file}`, content });
    }
    return entries;
  }

  // Get knowledge entries relevant to a specific agent
  async getAgentKnowledge(agentName: string): Promise<KnowledgeEntry[]> {
    const folders = AGENT_KNOWLEDGE_MAP[agentName] ?? ["domain-knowledge"];
    const allEntries: KnowledgeEntry[] = [];

    for (const folder of folders) {
      const entries = await this.readFolder(folder);
      allEntries.push(...entries);
    }
    return allEntries;
  }

  // Format knowledge entries into a single system prompt block
  formatForPrompt(entries: KnowledgeEntry[]): string {
    if (entries.length === 0) return "";
    const sections = entries.map(
      (e) => `### ${e.path}\n${e.content}`
    );
    return `## Knowledge Base (Obsidian Vault)\n\n${sections.join("\n\n---\n\n")}`;
  }

  // List all available vault notes
  async listAll(): Promise<{ path: string; size: number }[]> {
    const results: { path: string; size: number }[] = [];
    const subfolders = ["agents", "domain-knowledge", "decisions", "sim-runs"];

    for (const folder of subfolders) {
      const entries = await this.readFolder(folder);
      for (const e of entries) {
        results.push({ path: e.path, size: e.content.length });
      }
    }
    return results;
  }
}
