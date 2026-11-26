# Undersong

**Resonance-Augmented Writing (RAW).** You write the melody. The machine sings the undersong. Only you decide what becomes the song.

A writing tool shaped like a score. Your text, the Voice, sits on top. Beneath it run two undervoices: the Listening, which quietly reads what you are doing, and the Resonance, which offers sources that ring with it. You lift what you want into the Voice yourself, and lifted words keep a thin red trace.

- Runs entirely in the browser. No server, no tokens.
- Listening: simple keyword listening, a local model in the browser (WebLLM, Qwen3 0.6B or 1.7B, WebGPU), or Ollama.
- Resonance: Wikipedia's open search, always with a source link.
- Scores are kept in the browser's local storage and can be exported as text or as JSON.

## Build

```sh
pip install mkdocs-material==9.7.7
mkdocs serve
```

The site is published to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`.

## Credits

ET Book typeface from [tufte-css](https://github.com/edwardtufte/tufte-css) (MIT). Local inference by [WebLLM](https://github.com/mlc-ai/web-llm). Sources from Wikipedia (CC BY-SA).
