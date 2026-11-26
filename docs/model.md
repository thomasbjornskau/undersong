# A local model, no tokens

Undersong runs without a server. Nothing you write leaves your browser. The only thing sent anywhere is the handful of search words the Listening chooses, to Wikipedia.

There are three ways to listen, chosen under *settings*:

| Listening | What it needs | What it does |
|---|---|---|
| Simple | Nothing | Picks out names and long words, and searches for them. Works everywhere |
| Local model in the browser | Chrome or Edge with WebGPU, and a one-time download | Reads what you mean, and chooses better search words |
| Ollama | Ollama running on your computer | The same, with any model you have installed |

## The model in the browser

The tool uses [WebLLM](https://github.com/mlc-ai/web-llm), which runs open models directly on your graphics card through WebGPU. Two models from the open Qwen3 family can be chosen:

- **Qwen3 0.6B**, about 0.5 GB to download. Fast and small; good enough to find the essence and a search phrase.
- **Qwen3 1.7B**, about 1 GB. Noticeably better, and needs a little more memory.

The download happens once. After that, the browser keeps the model, and it loads in seconds.

## Why the sources come from Wikipedia

A model this small would invent sources if it were asked for them. So it is never asked. The Listening only decides *whether* something is worth looking up and *what* to search for. The Resonance then comes from Wikipedia's open search, with the article title and a link. That is how ground rule 4 holds: every item has a source you can open.

## Ollama

If you already use [Ollama](https://ollama.com), Undersong can listen through it. Ollama has to accept requests from this site:

```sh
OLLAMA_ORIGINS="https://thomasbjornskau.github.io" ollama serve
ollama pull qwen3:1.7b
```

Then choose *Ollama on this computer* under settings, and the model name.
