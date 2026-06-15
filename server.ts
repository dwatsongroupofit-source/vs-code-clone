/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { spawn } from "child_process";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client server-side lazily
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required to prompt the AI Copilot.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Configure workspace paths safely
const WORKSPACE_DIR = path.resolve(process.cwd(), "workspace");

// Safety checker to prevent path traversal vulnerability
function ensureSafePath(relativePath: string): string {
  const resolved = path.resolve(WORKSPACE_DIR, relativePath);
  if (!resolved.startsWith(WORKSPACE_DIR)) {
    throw new Error("Path traversal blocked. Access outside workspace forbidden.");
  }
  return resolved;
}

// Seed helper: Creates default workspace if empty
function initializeWorkspace() {
  if (!fs.existsSync(WORKSPACE_DIR)) {
    fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
  }

  const defaultFiles = {
    "README.md": `# Welcome to Cloud IDE ⚡

This is a fully-functional, high-fidelity VS Code clone offering modern IDE features running in direct sync with a Node.js container environment.

### Core Features:
- 📁 **Modular File Explorer**: Create, rename, delete, and view nested folder trees.
- 💻 **Active Run Terminal**: Right-click or press \`Run Code\` to run \`.js\` scripts on the live server container.
- 👁️ **Live Split-Screen Browser Preview**: Launch and interact with web assemblies (e.g., HTML, CSS, JavaScript files) side-by-side.
- 🤖 **AI Copilot Assistant**: Refactor code, explain errors, write test suites, and generate new directories wirelessly with the built-in Gemini AI model.
- 🎨 **Multi-Theme Extensions**: Toggle classic Dark VS Code styles, Light Mode, Monokai, Synthwave, and cyber terminals.
- 📊 **Source Control**: Compare Git changes, view historic modified states, stage files, and check log timelines.

---

### Run Test:
Open \`algorithms.js\` and click the **Run Code** play button in the top-right toolbar or the bottom terminal header. Let's explore!
`,
    "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cloud IDE Interactive Sandbox</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="card">
    <h2>Cloud IDE Sandbox 🌊</h2>
    <p>This is a live-rendered application running from your custom workspace tree! Make edits, save, and watch it live.</p>
    
    <div class="interactive-box">
      <div id="counter-value">0</div>
      <button id="btn-increment">Increment Counter</button>
    </div>
  </div>

  <script src="app.js"></script>
</body>
</html>
`,
    "styles.css": `body {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  background: radial-gradient(circle at top right, #1d1b26, #0e0d13);
  color: #fff;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}

.card {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
  max-width: 400px;
  text-align: center;
}

h2 {
  color: #00fa9a;
  margin-top: 0;
}

.interactive-box {
  margin-top: 25px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  align-items: center;
}

#counter-value {
  font-size: 4rem;
  font-weight: 800;
  color: #fff;
}

button {
  background: #007acc;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 6px;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

button:hover {
  background: #0098ff;
  transform: translateY(-2px);
}
`,
    "app.js": `// Interactive script for the live split-screen sandbox view
let count = 0;
const valueEl = document.getElementById('counter-value');
const btnEl = document.getElementById('btn-increment');

if (btnEl && valueEl) {
  btnEl.addEventListener('click', () => {
    count++;
    valueEl.textContent = count;
    // Cool visual pop
    valueEl.style.transform = 'scale(1.15)';
    setTimeout(() => {
      valueEl.style.transform = 'scale(1)';
    }, 100);
  });
}
`,
    "algorithms.js": `/**
 * Core Algorithm Suite
 * Run this code to evaluate outputs inside the container terminal!
 */

console.log("🚀 Initializing execution runner...");

// 1. Let's calculate Fibonacci Sequence
function fibonacci(n) {
  const seq = [0, 1];
  for (let i = 2; i < n; i++) {
    seq.push(seq[i - 1] + seq[i - 2]);
  }
  return seq;
}

const fibCount = 10;
console.log(\`\n📊 Fibonacci sequence (first \${fibCount} figures):\`);
console.log(fibonacci(fibCount));

// 2. Compute factorial recursively
function factorial(v) {
  if (v <= 1) return 1;
  return v * factorial(v - 1);
}

const factNumber = 6;
console.log(\`\n🧬 Recursive Factorial of \${factNumber}:\`);
console.log(\`\${factNumber}! = \${factorial(factNumber)}\`);

console.log("\n✅ Script compilation evaluated successfully with exit code 0.");
`
  };

  Object.entries(defaultFiles).forEach(([name, content]) => {
    const filePath = path.join(WORKSPACE_DIR, name);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, content, "utf8");
    }
  });
}

initializeWorkspace();

// Helper: Recursively read a directory tree to serve JSON representation
function readDirTree(dirPath: string, rootDir: string = WORKSPACE_DIR): any[] {
  const items = fs.readdirSync(dirPath, { withFileTypes: true });
  const result: any[] = [];

  for (const item of items) {
    const itemPath = path.join(dirPath, item.name);
    const itemRelativePath = path.relative(rootDir, itemPath);

    // Skip node_modules or system files
    if (item.name === "node_modules" || item.name === ".DS_Store" || item.name === ".git") {
      continue;
    }

    if (item.isDirectory()) {
      result.push({
        name: item.name,
        path: itemRelativePath,
        type: "directory",
        children: readDirTree(itemPath, rootDir),
      });
    } else {
      result.push({
        name: item.name,
        path: itemRelativePath,
        type: "file",
      });
    }
  }

  // Sort: directories first, then alphabetically
  return result.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === "directory" ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

// REST endpoints: File CRUD

// Retrieve tree
app.get("/api/workspace/files", (req, res) => {
  try {
    const tree = readDirTree(WORKSPACE_DIR);
    res.json({ success: true, tree });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Retrieve file content
app.get("/api/file", (req, res) => {
  const relativePath = req.query.path as string;
  if (!relativePath) {
    return res.status(400).json({ success: false, error: "Path query parameter is required." });
  }

  try {
    const fullPath = ensureSafePath(relativePath);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, error: "File not found on disk." });
    }
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      return res.status(400).json({ success: false, error: "Path is a directory." });
    }
    const content = fs.readFileSync(fullPath, "utf8");
    res.json({ success: true, content });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Save file
app.post("/api/file/save", (req, res) => {
  const { path: relativePath, content } = req.body;
  if (relativePath === undefined || content === undefined) {
    return res.status(400).json({ success: false, error: "Path and content are required in request body." });
  }

  try {
    const fullPath = ensureSafePath(relativePath);
    
    // Ensure parent folders exist
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    
    fs.writeFileSync(fullPath, content, "utf8");
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create item
app.post("/api/file/create", (req, res) => {
  const { path: relativePath, type } = req.body;
  if (!relativePath || !type) {
    return res.status(400).json({ success: false, error: "Path and type ('file' | 'directory') are required." });
  }

  try {
    const fullPath = ensureSafePath(relativePath);
    if (fs.existsSync(fullPath)) {
      return res.status(400).json({ success: false, error: "Item already exists at this path." });
    }

    if (type === "directory") {
      fs.mkdirSync(fullPath, { recursive: true });
    } else {
      // Ensure parent directory exists first
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, "", "utf8");
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete item
app.post("/api/file/delete", (req, res) => {
  const { path: relativePath } = req.body;
  if (!relativePath) {
    return res.status(400).json({ success: false, error: "Path to delete is required." });
  }

  try {
    const fullPath = ensureSafePath(relativePath);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, error: "Item not found." });
    }

    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      fs.rmSync(fullPath, { recursive: true, force: true });
    } else {
      fs.unlinkSync(fullPath);
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Rename item
app.post("/api/file/rename", (req, res) => {
  const { oldPath, newPath } = req.body;
  if (!oldPath || !newPath) {
    return res.status(400).json({ success: false, error: "oldPath and newPath are required." });
  }

  try {
    const fullOldPath = ensureSafePath(oldPath);
    const fullNewPath = ensureSafePath(newPath);

    if (!fs.existsSync(fullOldPath)) {
      return res.status(404).json({ success: false, error: "Source path does not exist." });
    }
    if (fs.existsSync(fullNewPath)) {
      return res.status(400).json({ success: false, error: "Destination path already exists." });
    }

    // Ensure parent directory of new location exists
    fs.mkdirSync(path.dirname(fullNewPath), { recursive: true });

    fs.renameSync(fullOldPath, fullNewPath);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Live execution endpoint: Runs a JS script safely inside the container process
app.post("/api/terminal/run", (req, res) => {
  const { path: relativePath } = req.body;
  if (!relativePath) {
    return res.status(400).json({ success: false, error: "Path is required to run." });
  }

  try {
    const fullPath = ensureSafePath(relativePath);
    if (!fs.existsSync(fullPath)) {
      return res.status(440).json({ success: false, error: "File does not exist." });
    }

    // Only allow .js scripts for security and container stability
    if (!relativePath.endsWith(".js") && !relativePath.endsWith(".mjs")) {
      return res.json({
        success: false,
        logs: [`Only JavaScript (.js) scripts can be directly executed in standard container mode. For HTML pages, please use the live 'Web Preview' tab instead.`]
      });
    }

    const outputLogs: string[] = [];
    outputLogs.push(`$ node ${relativePath}`);

    const docSpawn = spawn("node", [fullPath], {
      cwd: WORKSPACE_DIR,
      timeout: 10000, // 10 seconds timeout safeguard
    });

    docSpawn.stdout.on("data", (data) => {
      outputLogs.push(data.toString().trim());
    });

    docSpawn.stderr.on("data", (data) => {
      outputLogs.push(`Error: ${data.toString().trim()}`);
    });

    docSpawn.on("close", (code) => {
      outputLogs.push(`Process completed with exit code ${code}`);
      res.json({ success: true, logs: outputLogs });
    });

    docSpawn.on("error", (err) => {
      outputLogs.push(`Process crashed: ${err.message}`);
      res.json({ success: false, logs: outputLogs });
    });

  } catch (err: any) {
    res.status(500).json({ success: false, logs: [`System Error: ${err.message}`] });
  }
});

// Serves the live-preview items so that index.html loading app.js works nicely inside iframe.
app.use("/preview-fs", express.static(WORKSPACE_DIR));

// AI Copilot endpoint: proxies prompt to Gemini using official @google/genai guidelines
app.post("/api/copilot/chat", async (req, res) => {
  const { message, activeFile, activeContent, fullWorkspaceTree } = req.body;
  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  try {
    const systemPrompt = `You are VS Code AI Copilot, a helpful developer companion integrated into an interactive web IDE clone.
You can read the currently open file, compile context, write code, refactor lines, and output precise responses.

If the user wants you to generate code, complete a script, create files, or fix bugs, offer clear explanations and structured code snippets.
Format any code suggestions in markdown code blocks mentioning the file extension clearly (e.g. \`\`\`tsx or \`\`\`js or \`\`\`html) so the IDE can render them with visual syntax styling, copy-paste capabilities, and direct "Write to File" actions.

Contextual Details:
- Active File: ${activeFile || "None"}
- Active Content: 
\`\`\`
${activeContent || "Empty file content"}
\`\`\`
- Workspace tree overview: [${JSON.stringify(fullWorkspaceTree || [])}]

Focus strictly on the developer's instructions and maintain a friendly, humble, and technical dialogue. Make your output visually clear, concise, and focused.`;

    const response = await getGeminiClient().models.generateContent({
      model: "gemini-3.5-flash",
      contents: message,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      }
    });

    res.json({ reply: response.text });
  } catch (error: any) {
    console.error("Gemini proxy helper failed: ", error);
    res.status(500).json({ error: "Unable to prompt Gemini assistant. Verify GEMINI_API_KEY is configured in your secrets." });
  }
});

// Setup server integration with Vite middleware in dev and static files in prod
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[VS Code Clone Engine] Ready. Server running on port ${PORT}`);
  });
}

startServer();
