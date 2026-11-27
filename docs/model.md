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

## Three kinds of resonance

**Sources.** The Listening chooses phrases that stand together in your text, such as *writing as thinking*, never single words, and searches five open sources at once:

| Source | Gives the Resonance |
|---|---|
| Wikipedia | Encyclopedia articles |
| Wikiquote | Quotations with a named author |
| Open Library | Books, with author and year |
| Crossref | Research articles, with a DOI |
| Store norske leksikon | Norwegian articles, when you write in Norwegian |

A result is only offered if it touches at least two of your own words (one for a book title, since titles are short). The combination is the point. The Resonance first takes the best from each source, so that several kinds of voice are heard, and offers at most four per bar.

Each source can be switched off under *settings*. There you also see whether each source answered last time. A source that does not answer is simply left out.

**Names the model suggests.** A model may know that Kleist wrote about thoughts that form while speaking. But a model this small also invents. So every name it suggests is looked up, and it is only shown if Wikipedia has an article that matches. It is marked *named by the model, found on Wikipedia*.

**The model's own words.** With a model loaded, the Resonance can also carry a counter-voice: one short sentence that offers a question or another angle. It contains no facts, no quotes and no names, and it is always marked *the model's own words, unverified*. If you lift it, only its key words come up, with a dotted trace instead of a solid one, so you can always tell a borrowed source from a borrowed thought.

That is how ground rule 4 holds: everything in the Resonance either has a source you can open, or says plainly that it is the model speaking.

## Ollama

If you already use [Ollama](https://ollama.com), Undersong can listen through it. Ollama has to accept requests from this site:

```sh
OLLAMA_ORIGINS="https://thomasbjornskau.github.io" ollama serve
ollama pull qwen3:1.7b
```

Then choose *Ollama on this computer* under settings, and the model name.
