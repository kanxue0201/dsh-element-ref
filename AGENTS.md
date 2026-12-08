# 约定

- 提交信息只写大方向，不写实现细节：一条主题行 + 几条要点，每条一句话。
- 主题行沿用历史和 `feat(0.12): ...` / `fix(scope): ...` 的格式。
- 推送前跑 `npm run smoke`、`node scripts/check-bundle.mjs`，并确认 `package.json`、`VERSION`、`PICKER_API`、拾取器 `version` 四处一致。
- 面向用户的说明（README、插件描述、界面提示）说人话：一句话讲清「它帮你做什么」，少用术语，让第一次用的人也能看懂。
