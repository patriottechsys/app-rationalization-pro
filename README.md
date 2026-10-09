# App Rationalization Pro

## LLM API key

The AI chat features use Claude (default model `claude-sonnet-5-5`). The key is read from the
`ANTHROPIC_API_KEY` environment variable and is optional: without it the app runs in fallback mode.

The key is the shared secret `Demo-Apps-Share-API-Key` in Azure Key Vault `kv-demo-apps-shared`
(subscription "Demo Apps", resource group `rg-demo-apps-shared`). Fetch it with:

```
az keyvault secret show --vault-name kv-demo-apps-shared --name Demo-Apps-Share-API-Key --subscription "Demo Apps" --query value -o tsv
```

Set the result as `ANTHROPIC_API_KEY` locally, or in the Render dashboard (see `render.yaml`).
