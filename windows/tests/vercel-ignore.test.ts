import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../scripts/vercel-ignore.sh", import.meta.url));

function git(repo: string, ...args: string[]) {
	const result = spawnSync("git", args, { cwd: repo, encoding: "utf8" });
	if (result.status !== 0) {
		throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
	}
	return result.stdout.trim();
}

function write(repo: string, path: string, content: string) {
	const target = join(repo, path);
	mkdirSync(dirname(target), { recursive: true });
	writeFileSync(target, content);
}

function commit(repo: string, message: string) {
	git(repo, "add", ".");
	git(repo, "commit", "-q", "-m", message);
	return git(repo, "rev-parse", "HEAD");
}

function makeRepo(t: TestContext) {
	const repo = mkdtempSync(join(tmpdir(), "bloom-vercel-ignore-"));
	t.after(() => rmSync(repo, { recursive: true, force: true }));
	git(repo, "init", "-q", "-b", "main");
	git(repo, "config", "user.name", "Bloom Test");
	git(repo, "config", "user.email", "test@example.com");
	git(repo, "config", "commit.gpgsign", "false");
	mkdirSync(join(repo, "windows", "scripts"), { recursive: true });
	cpSync(SCRIPT, join(repo, "windows", "scripts", "vercel-ignore.sh"));
	write(repo, "windows/index.html", "windows v1");
	write(repo, "mac/index.html", "mac v1");
	const base = commit(repo, "base");
	return { repo, base };
}

function ignore(repo: string, previousSha?: string) {
	const env = { ...process.env };
	if (previousSha === undefined) delete env.VERCEL_GIT_PREVIOUS_SHA;
	else env.VERCEL_GIT_PREVIOUS_SHA = previousSha;
	const result = spawnSync("bash", ["scripts/vercel-ignore.sh"], {
		cwd: join(repo, "windows"),
		env,
		encoding: "utf8"
	});
	return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

test("first deployment builds without a previous deployment", (t) => {
	const { repo } = makeRepo(t);
	assert.equal(ignore(repo).status, 1);
	assert.equal(ignore(repo, "").status, 1);
});

test("same-commit redeploy builds", (t) => {
	const { repo, base } = makeRepo(t);
	const result = ignore(repo, base);
	assert.equal(result.status, 1);
	assert.match(result.stdout, /Same-commit redeploy/);
});

test("skips when only another site changed since the last deployment", (t) => {
	const { repo, base } = makeRepo(t);
	write(repo, "mac/index.html", "mac v2");
	commit(repo, "mac only");
	const result = ignore(repo, base);
	assert.equal(result.status, 0);
	assert.match(result.stdout, /skipping the build/);
});

test("builds when this site changed under a later unrelated commit", (t) => {
	const { repo, base } = makeRepo(t);
	write(repo, "windows/index.html", "windows v2");
	commit(repo, "windows change");
	write(repo, "mac/index.html", "mac v2");
	commit(repo, "mac change on top");
	const result = ignore(repo, base);
	assert.equal(result.status, 1);
	assert.match(result.stdout, /Changes in this site/);
});

test("builds when the previous deployment is missing or not an ancestor", (t) => {
	const { repo } = makeRepo(t);
	assert.equal(ignore(repo, "0".repeat(40)).status, 1);

	git(repo, "checkout", "-q", "-b", "other");
	write(repo, "windows/index.html", "windows on other branch");
	const other = commit(repo, "other branch");
	git(repo, "checkout", "-q", "main");

	const result = ignore(repo, other);
	assert.equal(result.status, 1);
	assert.match(result.stdout, /not an ancestor/);
});
