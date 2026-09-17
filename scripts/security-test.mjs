import {
  hostAllowed,
  sanitizeFilename, validateUpload, validEmail, safeUrl, field, subjectSafe,
  honeypotTripped, RESUME_EXTENSIONS, ENQUIRY_EXTENSIONS, MAX_UPLOAD_BYTES,
} from "../server/security.js";

let pass = 0, fail = 0;
const ok = (name, cond, got) => {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; console.log(`  FAIL  ${name} -> got ${JSON.stringify(got)}`); }
};

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
const MZ  = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]); // Windows PE
const file = (name, bytes, size) => ({
  name, size: size ?? bytes.length, arrayBuffer: async () => bytes.buffer,
});

console.log("\n-- filename sanitisation (attacker controls file.name) --");
for (const [input, why] of [
  ["../../../../etc/passwd.pdf", "path traversal"],
  ["..\\..\\windows\\system32\\cv.pdf", "windows traversal"],
  ["resume.pdf.exe", "double extension"],
  ["<img src=x onerror=alert(1)>.pdf", "html in filename"],
]) {
  const out = sanitizeFilename(input, "pdf");
  ok(`${why}: ${JSON.stringify(input)} -> ${JSON.stringify(out)}`,
     !/[\\/]/.test(out) && out.endsWith(".pdf") && !/[<>]/.test(out), out);
}

console.log("\n-- magic-byte validation --");
let r = await validateUpload(file("cv.pdf", PDF), RESUME_EXTENSIONS);
ok("real PDF accepted", r.ok === true, r);

r = await validateUpload(file("cv.pdf", MZ), RESUME_EXTENSIONS);
ok("Windows .exe renamed to cv.pdf REJECTED", r.ok === false && r.tag.includes("signature"), r);

r = await validateUpload(file("payload.exe", MZ), RESUME_EXTENSIONS);
ok(".exe by extension rejected", r.ok === false && r.tag.includes("upload-ext"), r);

r = await validateUpload(file("drawings.zip", MZ), ENQUIRY_EXTENSIONS);
ok("zip extension w/ wrong bytes rejected", r.ok === false, r);

r = await validateUpload(file("huge.pdf", PDF, MAX_UPLOAD_BYTES + 1), RESUME_EXTENSIONS);
ok("oversize rejected before buffering", r.ok === false && r.tag === "upload-too-large", r);

r = await validateUpload(file("noext", PDF), RESUME_EXTENSIONS);
ok("no extension rejected", r.ok === false, r);

console.log("\n-- email / header injection --");
ok("valid email", validEmail("a.b@example.co.uk") === true);
ok("CRLF header injection rejected", validEmail("a@b.com\r\nBcc: victim@x.com") === false);
ok("angle brackets rejected", validEmail("<script>@b.com") === false);
ok("overlong rejected", validEmail("a".repeat(250) + "@b.com") === false);

console.log("\n-- url / subject / honeypot --");
ok("javascript: url stripped", safeUrl("javascript:alert(1)") === "", safeUrl("javascript:alert(1)"));
ok("https url kept", safeUrl("https://linkedin.com/in/x").startsWith("https://"));
ok("subject CRLF flattened", !/[\r\n]/.test(subjectSafe("Acme\r\nBcc: x@y.com")));
const f = new Map([["message", "hi\r\nthere"], ["website", "spam"]]);
ok("field strips control chars", !/[\r\n]/.test(field(f, "message", 100)));
ok("honeypot trips when filled", honeypotTripped(f) === true);
ok("honeypot passes when empty", honeypotTripped(new Map([["website", ""]])) === false);

console.log("\n-- preview-host bypass (WAF rules scoped to the apex domain) --");
const req = (url) => ({ url, headers: new Map() });
ok("production host allowed",
   hostAllowed(req("https://www.candtengineers.com/api/enquiry"), {}) === true);
ok("c-and-t.pages.dev BLOCKED",
   hostAllowed(req("https://c-and-t.pages.dev/api/enquiry"), {}) === false);
ok("per-commit preview BLOCKED",
   hostAllowed(req("https://abc123.c-and-t.pages.dev/api/enquiry"), {}) === false);
ok("preview allowed when explicitly opted in",
   hostAllowed(req("https://c-and-t.pages.dev/api/enquiry"), { ALLOW_PREVIEW_FORMS: "1" }) === true);

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
