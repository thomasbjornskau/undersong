# RAW · Resonance-Augmented Writing

A draft vocabulary and set of ground rules for writing tools in which the machine listens and resonates, and the human writes. Version 0.1, November 2026.

| | RAG | RAW |
|---|---|---|
| R | Retrieval: fetch knowledge | Resonance: what rings with the text, sieved by the Listening |
| A | Augmented: added to the prompt | Augmented: the lift, chosen by the writer |
| G / W | Generation: the model writes | Writing: the Voice, written only by the human |

## Terms

| Term | Meaning |
|---|---|
| Undersong | The pattern and the tool: a score for writing with undervoices |
| score | The document: the Voice plus its undervoices, bar by bar |
| the Voice | The writer's line. The only line that is published |
| undervoice | Any line beneath the Voice |
| the Listening | Interprets each bar: its essence, and whether to look something up |
| the Resonance | Sources and counter-voices that ring with the bar |
| bar | The unit of alignment. What stands above each other happens together |
| lift | Moving something from the Resonance into the Voice, by the writer's hand |
| trace | The mark left under lifted words. In a specification: *provenance mark* |
| rest | A Listening that has nothing to add. Silence, written down |
| restraint | How much the Listening needs before it speaks |
| voice-only fallback | What a reader without Undersong sees: the Voice alone |

**Kinds of item in the Resonance:** *source* (with a link), or *echo* (the model's own words, marked as such). A lifted echo leaves a dotted trace.

**Status of an item in the Resonance:** *offered* → *lifted*, or *offered* → *untouched*.

## Ground rules

1. An implementation **must not** write in the Voice without an explicit action by the writer.
2. A lift **must** be a deliberate act, and lifted words **must** carry a trace until the writer removes it.
3. The Listening **must** be able to rest. Silence is a valid state, not an error.
4. Every item in the Resonance **must** be traceable to a source, or be marked as the model's own words.
5. The Voice **must** be readable in full without its undervoices.

## The score as data

```json
{
  "format": "undersong-score",
  "version": "0.1",
  "bars": [{
    "id": "k3f9a2c",
    "voiceText": "Forster got there first, but he wrote alone.",
    "listening": { "essence": "thinking through writing", "lookup": true, "query": "E. M. Forster", "by": "Qwen3-0.6B" },
    "resonance": [
      { "title": "E. M. Forster", "source": "Wikipedia (en)", "url": "https://en.wikipedia.org/wiki/E._M._Forster", "status": "lifted" },
      { "title": "Joan Didion", "source": "Wikipedia (en)", "url": "https://en.wikipedia.org/wiki/Joan_Didion", "status": "untouched" }
    ]
  }]
}
```

The *export score* link in the tool writes exactly this format. *Export text* writes the voice-only fallback, followed by the traces.

## Building blocks it rests on

RAW does not need to invent much. Interlinear annotation already exists in HTML ruby and in Unicode; anchoring notes to text that changes is solved by the W3C Web Annotation model; the critical apparatus of the Text Encoding Initiative has modelled readings beneath a text for decades; and C2PA now carries provenance for text. What is new is putting them together, and the five ground rules above.
