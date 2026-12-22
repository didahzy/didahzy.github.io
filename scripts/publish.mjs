#!/usr/bin/env node
/**
 * 一键发布：git add -A → git commit → git push
 * 用法：npm run publish ["提交说明"]
 * 推送到 main 后，GitHub Actions 会自动构建并部署到 GitHub Pages。
 */
import { spawnSync } from 'node:child_process';

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { stdio: 'inherit', ...opts });
}

function git(args, opts = {}) {
  return spawnSync('git', args, { encoding: 'utf8', ...opts });
}

const inside = git(['rev-parse', '--is-inside-work-tree']);
if (inside.status !== 0) {
  console.error('✗ 当前目录不是 git 仓库');
  process.exit(1);
}

run('git', ['add', '-A']);

const staged = git(['diff', '--cached', '--quiet']);
if (staged.status === 0) {
  console.log('✓ 没有需要提交的更改');
  process.exit(0);
}

const message = process.argv.slice(2).join(' ').trim() || 'post: 更新文章与站点内容';
const commit = run('git', ['commit', '-m', message]);
if (commit.status !== 0) {
  console.error('✗ git commit 失败');
  process.exit(commit.status ?? 1);
}

const hasUpstream = git(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']).status === 0;
const push = hasUpstream ? run('git', ['push']) : run('git', ['push', '-u', 'origin', 'HEAD']);

if (push.status !== 0) {
  console.error('\n✗ 推送失败。如果是还没有配置远程仓库，请先执行：');
  console.error('  git remote add origin git@github.com:didahzy/didahzy.github.io.git');
  process.exit(push.status ?? 1);
}

console.log('\n✓ 已推送。GitHub Actions 会自动构建并部署，几分钟后生效。');
