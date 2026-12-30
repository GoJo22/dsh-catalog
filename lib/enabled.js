// enabled.js — 技能启停（DSH 原生 disable-model-invocation）

import fs from "node:fs";

const KEY = "disable-model-invocation";
const LINE_RE = /^\s*disable-model-invocation\s*:\s*(.*)$/;

// 对齐 DSH frontmatterBoolean：只有显式真值才算关闭
export function isDisabledValue(v) {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1") return true;
  if (v === 0 || v === "0") return false;
  if (typeof v !== "string") return false;
  const s = v.trim().replace(/^["']|["']$/g, "").toLowerCase();
  return s === "true" || s === "yes" || s === "on";
}

export function frontmatterDisabled(fm) {
  return Object.prototype.hasOwnProperty.call(fm, KEY) && isDisabledValue(fm[KEY]);
}

export function setSkillEnabled(filePath, enabled) {
  const raw = fs.readFileSync(filePath, "utf8");
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  const m = raw.match(/^---[ \t]*(\r?\n)([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/);
  if (!m) throw new Error("SKILL.md 缺少合法 frontmatter");

  const lines = m[2].split(/\r?\n/);
  const next = lines.filter((l) => !LINE_RE.test(l));
  if (!enabled) {
    const idx = lines.findIndex((l) => LINE_RE.test(l));
    const insertAt = idx >= 0 ? Math.min(idx, next.length) : next.length;
    next.splice(insertAt, 0, KEY + ": true");
  }
  const updated = "---" + m[1] + next.join(eol) + eol + "---" + m[3] + raw.slice(m[0].length);
  if (updated !== raw) fs.writeFileSync(filePath, updated, "utf8");

  const check = fs.readFileSync(filePath, "utf8");
  const cm = check.match(/^---[ \t]*(\r?\n)([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/);
  const disabled = cm
    ? cm[2].split(/\r?\n/).some((l) => {
        const mm = l.match(LINE_RE);
        return mm && isDisabledValue(mm[1]);
      })
    : false;
  if (enabled ? disabled : !disabled) throw new Error("写入后状态校验失败");
  return { changed: updated !== raw, enabled: !disabled };
}
