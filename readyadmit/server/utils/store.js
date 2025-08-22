// server/utils/store.js
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, "..", "data");

const usersFile = path.join(dataDir, "users.json");
const ecsFile = path.join(dataDir, "ecs.json");
const appsFile = path.join(dataDir, "applications.json");
const counselorFile = path.join(dataDir, "counselor.json");

function ensure(file, fallback = "[]") {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, fallback, { encoding: "utf-8" });
}

export function ensureDataFiles() {
  ensure(usersFile, "[]");
  ensure(ecsFile, "[]");
  ensure(appsFile, "[]");
  ensure(counselorFile, "[]");
}

export function readUsers() {
  ensureDataFiles();
  return JSON.parse(fs.readFileSync(usersFile, "utf-8"));
}
export function writeUsers(v) {
  ensureDataFiles();
  fs.writeFileSync(usersFile, JSON.stringify(v, null, 2), "utf-8");
}

export function readECs() {
  ensureDataFiles();
  return JSON.parse(fs.readFileSync(ecsFile, "utf-8"));
}
export function writeECs(v) {
  ensureDataFiles();
  fs.writeFileSync(ecsFile, JSON.stringify(v, null, 2), "utf-8");
}

export function readApps() {
  ensureDataFiles();
  return JSON.parse(fs.readFileSync(appsFile, "utf-8"));
}
export function writeApps(v) {
  ensureDataFiles();
  fs.writeFileSync(appsFile, JSON.stringify(v, null, 2), "utf-8");
}

export function readCounselor() {
  ensureDataFiles();
  return JSON.parse(fs.readFileSync(counselorFile, "utf-8"));
}
export function writeCounselor(v) {
  ensureDataFiles();
  fs.writeFileSync(counselorFile, JSON.stringify(v, null, 2), "utf-8");
}
