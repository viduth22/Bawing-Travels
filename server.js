"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { loadEnvFile } = require("./lib/inquiry");
const submitInquiryHandler = require("./api/submit-inquiry");

const ROOT_DIR = path.resolve(__dirname);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8"
};

const BLOCKED_TOP_SEGMENTS = new Set([
  ".git",
  ".env",
  ".env.example",
  ".gitignore",
  "api",
  "lib",
  "node_modules",
  "package.json",
  "package-lock.json",
  "server.js",
  "tests"
]);

function isPathAllowed(relativePath) {
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized) {
    return true;
  }

  const segments = normalized.split("/");
  if (segments.some((seg) => seg.startsWith("."))) {
    return false;
  }

  return !BLOCKED_TOP_SEGMENTS.has(segments[0]);
}

function serveStaticFile(req, res, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    res.statusCode = 400;
    res.end("Bad Request");
    return;
  }

  const relPath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
  if (!isPathAllowed(relPath)) {
    res.statusCode = 404;
    res.end("Not Found");
    return;
  }

  let filePath = path.resolve(ROOT_DIR, relPath);
  if (!filePath.startsWith(ROOT_DIR)) {
    res.statusCode = 403;
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr) {
      res.statusCode = 404;
      res.end("Not Found");
      return;
    }

    if (stats.isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.statusCode = 404;
        res.end("Not Found");
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.statusCode = 200;
      res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
      res.end(data);
    });
  });
}

function createServer() {
  loadEnvFile();

  return http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = requestUrl.pathname;

    if (pathname === "/api/submit-inquiry") {
      try {
        await submitInquiryHandler(req, res);
      } catch (err) {
        console.error("[server] Unexpected handler error:", err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ ok: false, error: "Internal server error." }));
        }
      }
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      res.statusCode = 405;
      res.end("Method Not Allowed");
      return;
    }

    serveStaticFile(req, res, pathname);
  });
}

if (require.main === module) {
  loadEnvFile();
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || "127.0.0.1";
  const server = createServer();

  server.listen(port, host, () => {
    console.log(`Bawing Travels server listening at http://${host}:${port}`);
  });
}

module.exports = { createServer };
