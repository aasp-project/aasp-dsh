# Optional live AgentLoop exercise

The ordinary test suite has no provider dependency. Running the following command calls the endpoint named in a private environment file and may incur charges. Use a trusted OpenAI Chat Completions endpoint with streaming and tool calling. Keep that file outside the repository.

```sh
node scripts/live.mjs --live "$PRIVATE_ENV_FILE"
```

The file must define LLM_BASE_URL (an HTTPS base ending in /v1), LLM_API_KEY, LLM_MODEL, LLM_PROVIDER and LLM_API_PROTOCOL=openai-completions. The runner appends /chat/completions. It sends only synthetic prompts, one tool description per turn and the corresponding model and tool exchange. It limits each turn to three model steps. No provider call is made by the plugin itself on installation.

The runner holds the first response at the adapter boundary while a structured client intent increments a counter by 2. The model tool then adds 3. The second agent adds one synthetic task. The runner checks both applications and the final number of agents after disposal. This controlled interleaving exercises scheduling. It does not measure latency or simulate a browser. Output reports aggregate status and counts. If a provider interrupts a stream, review the outcome before starting a new paid run.
