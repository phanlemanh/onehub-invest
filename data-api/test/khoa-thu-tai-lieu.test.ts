/**
 * PB31 (`_acceptance/data-api-khoa-thu-du-lieu-mau`, E9): tài liệu khai đủ khoá thử — `/openapi.json`, README, docker-compose.
 *
 * Test THUẦN, không DB: đọc tài liệu do `taoTaiLieuOpenapi` dựng và hai tệp trên đĩa. Mỗi vế có chiều đỏ chạy trên BẢN CHÉP đã
 * bỏ đúng phần cần (không sửa tệp thật) và phải trả đúng thông điệp ghim «PB31 tài liệu thiếu: …».
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

process.env.DATABASE_URL = "postgres://127.0.0.1:1/pb31_khong_dung";
process.env.NODE_ENV = "test";

const { taoTaiLieuOpenapi } = await import("../src/contract/openapi.js");

const DAPI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const README = readFileSync(path.join(DAPI, "README.md"), "utf8");
const COMPOSE = readFileSync(path.join(DAPI, "docker-compose.yml"), "utf8");

type Doc = any;
const chep = (d: Doc): Doc => JSON.parse(JSON.stringify(d));

function kiemOpenapi(doc: Doc): string[] {
  const loi: string[] = [];
  const s = doc.components?.securitySchemes ?? {};
  const moTaKhoa = `${s.bearerAuth?.description ?? ""} ${s.apiKeyAuth?.description ?? ""}`;
  if (!moTaKhoa.includes("vnre_test_") || !/\bvnre_live_…/.test(moTaKhoa)) loi.push("PB31 tài liệu thiếu: hai loại khoá trong securitySchemes");
  const r = doc.components?.responses ?? {};
  if (!String(r.Unauthorized?.description ?? "").includes("KEY_ENVIRONMENT_MISMATCH")) loi.push("PB31 tài liệu thiếu: 401 KEY_ENVIRONMENT_MISMATCH");
  if (!/^503 DATASET_MISMATCH\b/.test(String(r.DatasetMismatch?.description ?? ""))) loi.push("PB31 tài liệu thiếu: 503 DATASET_MISMATCH");
  const env = doc.components?.schemas?.Me?.properties?.data?.properties?.environment;
  const req = doc.components?.schemas?.Me?.properties?.data?.required ?? [];
  if (env?.type !== "string" || JSON.stringify(env?.enum) !== JSON.stringify(["test", "live"]) || !req.includes("environment"))
    loi.push("PB31 tài liệu thiếu: Me.environment");
  return loi;
}

function kiemReadme(readme: string): string[] {
  const loi: string[] = [];
  if (!readme.split("\n").some((l) => l.startsWith("| `DATA_API_ENVIRONMENT` |"))) loi.push("PB31 tài liệu thiếu: README DATA_API_ENVIRONMENT");
  if (!readme.split("\n").some((l) => l.includes("npm run khoa:tao -- ") && /--thu\b/.test(l))) loi.push("PB31 tài liệu thiếu: README khoa:tao --thu");
  if (!readme.includes("KEY_ENVIRONMENT_MISMATCH")) loi.push("PB31 tài liệu thiếu: README KEY_ENVIRONMENT_MISMATCH");
  if (!readme.includes("DATASET_MISMATCH")) loi.push("PB31 tài liệu thiếu: README DATASET_MISMATCH");
  return loi;
}

function kiemCompose(compose: string): string[] {
  return /^\s+DATA_API_ENVIRONMENT:\s*test\s*$/m.test(compose) ? [] : ["PB31 tài liệu thiếu: docker-compose DATA_API_ENVIRONMENT"];
}

test("PB31-AC-9 tài liệu khai hai loại khoá, hai mã lỗi, trường environment, biến môi trường", () => {
  const doc = taoTaiLieuOpenapi({ NODE_ENV: "test" });
  assert.deepEqual(kiemOpenapi(doc), []);
  assert.deepEqual(kiemReadme(README), []);
  assert.deepEqual(kiemCompose(COMPOSE), []);
});

test("PB31-AC-9 chiều đỏ: bản chép thiếu từng vế thì đỏ đúng thông điệp", () => {
  const doc = taoTaiLieuOpenapi({ NODE_ENV: "test" });
  const boEnum = chep(doc);
  delete boEnum.components.schemas.Me.properties.data.properties.environment.enum;
  assert.deepEqual(kiemOpenapi(boEnum), ["PB31 tài liệu thiếu: Me.environment"]);
  const boMa = chep(doc);
  boMa.components.responses.Unauthorized.description = "UNAUTHORIZED — invalid or missing API key";
  assert.deepEqual(kiemOpenapi(boMa), ["PB31 tài liệu thiếu: 401 KEY_ENVIRONMENT_MISMATCH"]);
  const boDau = chep(doc);
  delete boDau.components.responses.DatasetMismatch;
  assert.deepEqual(kiemOpenapi(boDau), ["PB31 tài liệu thiếu: 503 DATASET_MISMATCH"]);

  const readmeBo = README.split("\n").filter((l) => !l.startsWith("| `DATA_API_ENVIRONMENT` |")).join("\n");
  assert.deepEqual(kiemReadme(readmeBo), ["PB31 tài liệu thiếu: README DATA_API_ENVIRONMENT"]);
  const readmeBoThu = README.split("\n").map((l) => l.replace(/ --thu\b/, "")).join("\n");
  assert.deepEqual(kiemReadme(readmeBoThu), ["PB31 tài liệu thiếu: README khoa:tao --thu"]);

  const composeBo = COMPOSE.split("\n").filter((l) => !l.includes("DATA_API_ENVIRONMENT")).join("\n");
  assert.deepEqual(kiemCompose(composeBo), ["PB31 tài liệu thiếu: docker-compose DATA_API_ENVIRONMENT"]);
});
