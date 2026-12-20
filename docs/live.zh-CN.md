# 可选在线 AgentLoop 练习

[English](live.md) · 普通测试不需要模型提供方。下列命令会向私有配置文件指定的端点发送数据，可能计费。仅使用可信且支持流式和工具调用的 OpenAI Chat Completions 兼容端点。将文件放在仓库外。

```sh
node scripts/live.mjs --live "$PRIVATE_ENV_FILE"
```

文件需定义 LLM_BASE_URL（以 /v1 结尾的 HTTPS 地址）、LLM_API_KEY、LLM_MODEL、LLM_PROVIDER 和 LLM_API_PROTOCOL=openai-completions。程序追加 /chat/completions。每回合只发送合成提示、一项工具定义和相应模型及工具交换，最多三步。安装插件本身不调用模型。

适配器暂缓第一个响应，客户端先让计数器加 2，再由模型工具加 3。第二个 Agent 新增一条合成任务。程序检查两个应用和释放后的 Agent 数，仅报告汇总状态与计数。此练习验证受控调度，不测延迟或浏览器体验。断流后先核对结果再决定是否发起新的付费调用。
