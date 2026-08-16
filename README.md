# 外刊研题（基于 didja 改造）

外刊素材 → AI 命制考研英语 **阅读理解 5 题 + 完形填空 20 空**，作答后即时给答案。

基于开源项目 [obasilakis/didja](https://github.com/obasilakis/didja)（MIT）二次开发，UI 参考 [鱼皮 AI 绘图提示词站](https://ai.codefather.cn/painting)。

## 快速开始

```bash
npm install
cp .env.example .env.local
# 填入 DEEPSEEK_API_KEY
npm run dev
```

打开 http://localhost:3000

未配置 `DEEPSEEK_API_KEY` 时会进入**演示模式**（可验证完整作答流程）。

## 环境变量

| 变量 | 说明 |
|------|------|
| `DEEPSEEK_API_KEY` | DeepSeek API Key |
| `DEEPSEEK_BASE_URL` | 默认 `https://api.deepseek.com` |
| `DEEPSEEK_MODEL` | 默认 `deepseek-chat` |

## 功能范围

- [x] 外刊源卡片 + URL / 粘贴正文
- [x] 阅读理解 5 题 + 完形 20 空
- [x] 长难句翻译（英一）+ 篇章翻译（英二）
- [x] 应用文 + 议论文（思路/范文 + 作答评分）
- [x] 分题型提交后出答案 / 评分
- [x] 自由组卷（勾选题型）
- [x] 付费壳（每日 1 套免费 / 本地演示开通 Pro）
- [ ] 真实支付与账号体系

## License

MIT（继承 didja）
