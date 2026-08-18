import { storage } from "./storage";
import { useState, useEffect, useCallback, useRef } from "react";

const STORAGE_KEY = "fmt:deck:v2";

const SAMPLE = [
  ["Vibe coding", "Building software by describing what you want in plain language and refining the result."],
  ["Prompt", "The instruction you hand the model. A vague prompt produces a vague app."],
  ["PRD", "Product requirements document. A short spec covering the problem, the user, and what the thing must do."],
  ["MVP", "The smallest version that still solves the core problem for a real user."],
  ["Scope creep", "Adding features mid-build that were never in the plan."],
  ["Iteration", "One pass of build, test, revise. Most of the work happens after version one exists."],
  ["User story", "A one-line need, written as: As a [user], I need to [goal] because [reason]."],
  ["State", "The data an app is holding right now, like which card is showing."],
  ["Component", "A reusable piece of interface with its own markup, styling, and behavior."],
  ["Persistence", "Saving data so it survives a page reload."],
  ["Repository", "The folder holding your code along with its full history of changes."],
  ["Commit", "A saved snapshot of your code with a message explaining what changed."],
  ["Deploy", "Putting your code somewhere the public can reach it."],
  ["API", "An agreed way for two programs to trade data."],
  ["Edge case", "An input outside the normal path, like an empty deck. Most bugs live here."],
  ["Empty state", "What a screen shows before there is any data."],
];

const uid = () => Math.random().toString(36).slice(2, 10);

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const Icon = ({ name, size = 22, filled = false }) => {
  const paths = {
    search: "M11 3a8 8 0 105.29 14.29l4.2 4.2 1.42-1.42-4.2-4.2A8 8 0 0011 3zm0 2a6 6 0 110 12 6 6 0 010-12z",
    filter: "M3 5h18l-7 8v6l-4 2v-8L3 5z",
    more: "M12 8a2 2 0 100-4 2 2 0 000 4zm0 6a2 2 0 100-4 2 2 0 000 4zm0 6a2 2 0 100-4 2 2 0 000 4z",
    back: "M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20v-2z",
    speaker: "M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 00-2.5-4v8a4.5 4.5 0 002.5-4zM14 3.2v2.1a6.8 6.8 0 010 13.4v2.1a8.9 8.9 0 000-17.6z",
    heart: filled
      ? "M12 21s-8-4.9-8-10.2A4.8 4.8 0 0112 8a4.8 4.8 0 018 2.8C20 16.1 12 21 12 21z"
      : "M12 21s-8-4.9-8-10.2A4.8 4.8 0 0112 8a4.8 4.8 0 018 2.8C20 16.1 12 21 12 21zm0-2.6c2.4-1.6 6-4.8 6-7.6A2.8 2.8 0 0012.9 9L12 10.4 11.1 9A2.8 2.8 0 006 10.8c0 2.8 3.6 6 6 7.6z",
    plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z",
    cards: "M4 6h11v12H4V6zm13 1.5h3v11a1.5 1.5 0 01-1.5 1.5H8v-1.5h9V7.5z",
    close: "M18.3 5.7L12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3z",
    check: "M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z",
    shuffle: "M17 3l4 4-4 4V8h-2.2l-2.3 3-1.2-1.6L13.9 6H17V3zM3 6h4.3l7.5 10H17v-3l4 4-4 4v-3h-3.3L6.2 8H3V6zm0 10h4.3l1.9-2.5 1.2 1.6L8.3 18H3v-2z",
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
};

export default function FlashcardApp() {
  const [cards, setCards] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState("browse");
  const [filter, setFilter] = useState("all");
  const [favOnly, setFavOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetId, setSheetId] = useState(null);
  const [queue, setQueue] = useState([]);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [bulk, setBulk] = useState("");
  const [toast, setToast] = useState("");
  const frontRef = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await storage.get(STORAGE_KEY);
        const saved = res ? JSON.parse(res.value) : null;
        if (alive && saved && Array.isArray(saved.cards)) setCards(saved.cards);
      } catch (e) {
        /* nothing saved yet */
      } finally {
        if (alive) setLoaded(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const commit = useCallback((next) => {
    setCards(next);
    storage.set(STORAGE_KEY, JSON.stringify({ cards: next })).catch(() => setToast("Changes did not save"));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const known = cards.filter((c) => c.status === "known").length;
  const notKnown = cards.length - known;

  const visible = cards.filter((c) => {
    if (filter === "known" && c.status !== "known") return false;
    if (filter === "notknown" && c.status === "known") return false;
    if (favOnly && !c.fav) return false;
    if (query && !(c.front + " " + c.back).toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
  const current = queue.length > pos ? byId[queue[pos]] : null;
  const sessionDone = view === "study" && queue.length > 0 && !current;

  function setStatus(id, status) {
    commit(cards.map((c) => (c.id === id ? { ...c, status } : c)));
  }

  function toggleFav(id) {
    commit(cards.map((c) => (c.id === id ? { ...c, fav: !c.fav } : c)));
  }

  function speak(text) {
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    } catch (e) {
      setToast("Audio is not available here");
    }
  }

  function practice(ids) {
    if (!ids.length) return;
    setQueue(shuffled(ids));
    setPos(0);
    setFlipped(false);
    setView("study");
  }

  function mark(status) {
    if (!current) return;
    setStatus(current.id, status);
    setFlipped(false);
    setPos((p) => p + 1);
  }

  function saveCard() {
    const f = front.trim();
    const b = back.trim();
    if (!f || !b) return;
    if (editingId) {
      commit(cards.map((c) => (c.id === editingId ? { ...c, front: f, back: b } : c)));
      setEditingId(null);
      setToast("Card updated");
      setView("browse");
    } else {
      commit([...cards, { id: uid(), front: f, back: b, status: "new", fav: false }]);
      setToast("Card added");
      frontRef.current?.focus();
    }
    setFront("");
    setBack("");
  }

  function parseBulk(text) {
    return text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"))
      .map((l) => {
        const i = l.indexOf("|");
        if (i < 1) return null;
        const f = l.slice(0, i).trim();
        const b = l.slice(i + 1).trim();
        return f && b ? { id: uid(), front: f, back: b, status: "new", fav: false } : null;
      })
      .filter(Boolean);
  }

  function importBulk() {
    const parsed = parseBulk(bulk);
    if (!parsed.length) return;
    commit([...cards, ...parsed]);
    setBulk("");
    setToast(parsed.length + " cards added");
    setView("browse");
  }

  const css = `
@import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap');

.app {
  --bg: #0B0B0C;
  --surface: #1D1E20;
  --surface-2: #2A2B2E;
  --line: #303236;
  --blue: #2196F3;
  --blue-press: #1976D2;
  --green: #4CAF50;
  --red: #F4433B;
  --amber: #FFB300;
  --t1: #FFFFFF;
  --t2: #9AA0A6;
  position: relative;
  min-height: 100vh;
  background: var(--bg);
  color: var(--t1);
  font-family: Roboto, system-ui, sans-serif;
  display: flex; flex-direction: column;
  overflow: hidden;
}
.app *, .app *::before, .app *::after { box-sizing: border-box; }
.app button { font-family: inherit; cursor: pointer; border: 0; background: none; color: inherit; }
.app button:focus-visible, .app input:focus-visible, .app textarea:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }

.appbar { display: flex; align-items: center; gap: 4px; padding: 10px 6px; flex: none; }
.appbar .title { font-size: 19px; font-weight: 500; padding-left: 10px; flex: 1; }
.appbar .count { font-size: 13px; color: var(--t2); padding-right: 8px; }
.iconbtn { width: 42px; height: 42px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--t1); flex: none; }
.iconbtn:hover { background: rgba(255,255,255,.08); }
.iconbtn[data-on="true"] { color: var(--blue); }

.searchwrap { padding: 0 12px 8px; flex: none; }
.searchwrap input {
  width: 100%; background: var(--surface); border: 0; border-radius: 4px; color: var(--t1);
  padding: 11px 13px; font-size: 15px; font-family: inherit;
}
.searchwrap input::placeholder { color: var(--t2); }

.tabs { display: flex; gap: 8px; padding: 2px 12px 12px; overflow-x: auto; flex: none; scrollbar-width: none; }
.tabs::-webkit-scrollbar { display: none; }
.tab {
  font-size: 12px; font-weight: 500; letter-spacing: .04em; text-transform: uppercase;
  color: var(--blue); padding: 6px 13px; border-radius: 999px; white-space: nowrap; flex: none;
}
.tab[data-on="true"] { background: var(--blue); color: #fff; }

.scroll { flex: 1; overflow-y: auto; padding: 0 10px 96px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(158px, 1fr)); gap: 8px; }

.tile {
  background: var(--surface); border-radius: 4px; padding: 12px 12px 6px 14px;
  border-left: 4px solid transparent; display: flex; flex-direction: column; min-height: 118px;
  transition: background .15s;
}
.tile[data-s="known"] { border-left-color: var(--green); }
.tile[data-s="review"] { border-left-color: var(--red); }
.tile[data-s="new"] { border-left-color: var(--surface); }
.tile .f { font-size: 15px; font-weight: 700; line-height: 1.25; }
.tile .b { font-size: 13px; color: var(--t2); line-height: 1.35; margin-top: 3px; flex: 1; }
.tile .acts { display: flex; align-items: center; margin-top: 6px; }
.tile .acts .sp { flex: 1; }
.tile .iconbtn { width: 34px; height: 34px; color: var(--t2); }
.tile .iconbtn[data-fav="true"] { color: var(--blue); }

.empty { text-align: center; padding: 56px 24px; color: var(--t2); }
.empty h2 { color: var(--t1); font-size: 19px; font-weight: 500; margin: 0 0 8px; }
.empty p { font-size: 14px; line-height: 1.6; margin: 0 auto 22px; max-width: 34ch; }

.bottombar {
  position: absolute; left: 0; right: 0; bottom: 0; display: flex; gap: 10px; padding: 12px;
  background: linear-gradient(to top, var(--bg) 62%, rgba(11,11,12,0));
}
.fab {
  flex: 1; background: var(--blue); color: #fff; border-radius: 999px; height: 46px;
  display: flex; align-items: center; justify-content: center; gap: 8px;
  font-size: 13px; font-weight: 500; letter-spacing: .06em; text-transform: uppercase;
  box-shadow: 0 4px 12px rgba(0,0,0,.5);
}
.fab:hover { background: var(--blue-press); }
.fab:disabled { background: var(--surface-2); color: var(--t2); box-shadow: none; cursor: not-allowed; }

.menu {
  position: absolute; top: 52px; right: 12px; z-index: 30; background: var(--surface-2);
  border-radius: 4px; padding: 6px 0; min-width: 190px; box-shadow: 0 8px 26px rgba(0,0,0,.6);
}
.menu button { display: block; width: 100%; text-align: left; padding: 12px 18px; font-size: 14px; }
.menu button:hover { background: rgba(255,255,255,.08); }
.scrim { position: absolute; inset: 0; z-index: 20; background: rgba(0,0,0,.5); }

.sheet {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 30; background: var(--surface-2);
  border-radius: 12px 12px 0 0; padding: 8px 0 14px;
}
.sheet .head { padding: 14px 20px 10px; font-size: 15px; font-weight: 500; }
.sheet button { display: flex; align-items: center; gap: 16px; width: 100%; text-align: left; padding: 14px 20px; font-size: 15px; color: var(--t1); }
.sheet button:hover { background: rgba(255,255,255,.07); }
.sheet button.danger { color: var(--red); }

.study { flex: 1; display: flex; flex-direction: column; padding: 8px 16px 16px; }
.progress { height: 3px; background: var(--surface-2); margin: 0 0 20px; flex: none; }
.progress i { display: block; height: 100%; background: var(--blue); transition: width .3s; }
.scene { flex: 1; display: flex; align-items: center; perspective: 1400px; }
.inner {
  position: relative; width: 100%; aspect-ratio: 7/5; max-height: 420px; min-height: 220px;
  transform-style: preserve-3d; transition: transform .5s cubic-bezier(.2,.8,.25,1); display: block; padding: 0;
}
.inner[data-flipped="true"] { transform: rotateY(180deg); }
.face {
  position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden;
  background: var(--surface); border-radius: 8px; padding: 26px; display: flex; flex-direction: column;
  justify-content: center; align-items: center; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,.55);
}
.face.back { transform: rotateY(180deg); background: var(--surface-2); }
.face .kicker { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--t2); margin-bottom: 16px; }
.face.front .word { font-size: clamp(26px, 6vw, 40px); font-weight: 700; line-height: 1.2; }
.face.back .word { font-size: clamp(17px, 3.4vw, 22px); font-weight: 400; line-height: 1.5; color: #E4E6EA; }
.face .tap { font-size: 12px; color: var(--t2); margin-top: 18px; }
.judge { display: flex; gap: 10px; margin-top: 18px; flex: none; }
.judge button {
  flex: 1; height: 46px; border-radius: 4px; font-size: 13px; font-weight: 500;
  letter-spacing: .05em; text-transform: uppercase; display: flex; align-items: center; justify-content: center; gap: 8px;
}
.judge .no { background: rgba(244,67,59,.14); color: var(--red); }
.judge .no:hover { background: rgba(244,67,59,.24); }
.judge .yes { background: rgba(76,175,80,.16); color: var(--green); }
.judge .yes:hover { background: rgba(76,175,80,.26); }

.form { padding: 4px 16px 100px; overflow-y: auto; flex: 1; }
.field { margin-bottom: 20px; }
.field label { display: block; font-size: 12px; color: var(--t2); margin-bottom: 6px; }
.field input, .field textarea {
  width: 100%; background: var(--surface); border: 0; border-bottom: 2px solid var(--line);
  border-radius: 4px 4px 0 0; color: var(--t1); padding: 13px; font-size: 16px; font-family: inherit; resize: vertical;
}
.field input:focus, .field textarea:focus { border-bottom-color: var(--blue); outline: none; }
.field input::placeholder, .field textarea::placeholder { color: #5F646B; }
.sectionhead { font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--t2); margin: 28px 0 12px; }

.toast {
  position: absolute; left: 14px; right: 14px; bottom: 74px; z-index: 40; background: #E8EAED; color: #202124;
  border-radius: 4px; padding: 13px 16px; font-size: 14px; box-shadow: 0 6px 20px rgba(0,0,0,.5);
}

@media (prefers-reduced-motion: reduce) { .inner { transition: none; } }
`;

  const sheetCard = sheetId ? byId[sheetId] : null;

  return (
    <div className="app">
      <style>{css}</style>

      {view === "browse" && (
        <>
          <div className="appbar">
            <div className="title">Flashcards</div>
            <button className="iconbtn" data-on={searchOpen} onClick={() => { setSearchOpen((s) => !s); setQuery(""); }} aria-label="Search cards">
              <Icon name="search" />
            </button>
            <button className="iconbtn" data-on={favOnly} onClick={() => setFavOnly((f) => !f)} aria-label="Show favorites only">
              <Icon name="filter" />
            </button>
            <button className="iconbtn" onClick={() => setMenuOpen(true)} aria-label="More options">
              <Icon name="more" />
            </button>
          </div>

          {searchOpen && (
            <div className="searchwrap">
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cards" />
            </div>
          )}

          <div className="tabs">
            <button className="tab" data-on={filter === "all"} onClick={() => setFilter("all")}>All: {cards.length}</button>
            <button className="tab" data-on={filter === "notknown"} onClick={() => setFilter("notknown")}>Not memorized: {notKnown}</button>
            <button className="tab" data-on={filter === "known"} onClick={() => setFilter("known")}>Memorized: {known}</button>
          </div>

          <div className="scroll">
            {loaded && cards.length === 0 && (
              <div className="empty">
                <h2>No cards yet</h2>
                <p>Add your first card, or load sixteen vibe coding terms to try a practice run.</p>
                <button className="fab" style={{ maxWidth: 220, margin: "0 auto" }} onClick={() => commit(SAMPLE.map(([f, b]) => ({ id: uid(), front: f, back: b, status: "new", fav: false })))}>
                  <Icon name="plus" size={18} /> Load sample deck
                </button>
              </div>
            )}

            {loaded && cards.length > 0 && visible.length === 0 && (
              <div className="empty">
                <h2>Nothing here</h2>
                <p>No cards match this filter. Try another tab or clear the search.</p>
              </div>
            )}

            <div className="grid">
              {visible.map((c) => (
                <div className="tile" data-s={c.status} key={c.id}>
                  <div className="f">{c.front}</div>
                  <div className="b">{c.back}</div>
                  <div className="acts">
                    <button className="iconbtn" onClick={() => speak(c.front)} aria-label={"Say " + c.front}>
                      <Icon name="speaker" size={18} />
                    </button>
                    <span className="sp" />
                    <button className="iconbtn" data-fav={!!c.fav} onClick={() => toggleFav(c.id)} aria-label="Favorite">
                      <Icon name="heart" size={18} filled={!!c.fav} />
                    </button>
                    <button className="iconbtn" onClick={() => setSheetId(c.id)} aria-label="Card options">
                      <Icon name="more" size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bottombar">
            <button className="fab" disabled={visible.length === 0} onClick={() => practice(visible.map((c) => c.id))}>
              <Icon name="cards" size={18} /> Practice
            </button>
            <button className="fab" onClick={() => { setEditingId(null); setFront(""); setBack(""); setView("add"); }}>
              <Icon name="plus" size={18} /> Add cards
            </button>
          </div>
        </>
      )}

      {view === "study" && (
        <>
          <div className="appbar">
            <button className="iconbtn" onClick={() => setView("browse")} aria-label="Back to cards">
              <Icon name="back" />
            </button>
            <div className="title">Practice</div>
            <div className="count">{Math.min(pos + 1, queue.length)} / {queue.length}</div>
            <button className="iconbtn" onClick={() => { setQueue(shuffled(queue)); setPos(0); setFlipped(false); }} aria-label="Shuffle">
              <Icon name="shuffle" />
            </button>
          </div>
          <div className="progress"><i style={{ width: (queue.length ? (pos / queue.length) * 100 : 0) + "%" }} /></div>

          <div className="study">
            {current && (
              <>
                <div className="scene">
                  <button className="inner" data-flipped={flipped} onClick={() => setFlipped((f) => !f)} aria-label={flipped ? "Show the front" : "Show the back"}>
                    <div className="face front">
                      <div className="kicker">Front</div>
                      <div className="word">{current.front}</div>
                      <div className="tap">Tap to flip</div>
                    </div>
                    <div className="face back">
                      <div className="kicker">Back</div>
                      <div className="word">{current.back}</div>
                      <div className="tap">Tap to flip</div>
                    </div>
                  </button>
                </div>
                <div className="judge">
                  <button className="no" onClick={() => mark("review")}>
                    <Icon name="close" size={18} /> Not memorized
                  </button>
                  <button className="yes" onClick={() => mark("known")}>
                    <Icon name="check" size={18} /> Memorized
                  </button>
                </div>
              </>
            )}

            {sessionDone && (
              <div className="empty" style={{ margin: "auto 0" }}>
                <h2>{known} memorized, {notKnown} to go</h2>
                <p>{notKnown > 0 ? "Run the not memorized pile on its own. Shorter pass, only what you missed." : "Every card is memorized. Reset the deck when you want to check whether it stuck."}</p>
                {notKnown > 0 && (
                  <button className="fab" style={{ maxWidth: 260, margin: "0 auto 10px" }} onClick={() => practice(cards.filter((c) => c.status !== "known").map((c) => c.id))}>
                    Practice not memorized ({notKnown})
                  </button>
                )}
                <button className="fab" style={{ maxWidth: 260, margin: "0 auto", background: "var(--surface-2)", color: "var(--t1)" }} onClick={() => setView("browse")}>
                  Back to cards
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {view === "add" && (
        <>
          <div className="appbar">
            <button className="iconbtn" onClick={() => { setView("browse"); setEditingId(null); }} aria-label="Back to cards">
              <Icon name="back" />
            </button>
            <div className="title">{editingId ? "Edit card" : "Add cards"}</div>
          </div>

          <div className="form">
            <div className="field">
              <label htmlFor="f">Front</label>
              <input id="f" ref={frontRef} value={front} onChange={(e) => setFront(e.target.value)} placeholder="Scope creep" />
            </div>
            <div className="field">
              <label htmlFor="b">Back</label>
              <textarea id="b" rows={3} value={back} onChange={(e) => setBack(e.target.value)} placeholder="Adding features mid-build that were never in the plan." />
            </div>
            <button className="fab" style={{ maxWidth: 200 }} onClick={saveCard} disabled={!front.trim() || !back.trim()}>
              {editingId ? "Save changes" : "Add card"}
            </button>

            {!editingId && (
              <>
                <div className="sectionhead">Paste many at once</div>
                <div className="field">
                  <label htmlFor="bulk">One card per line, front and back split by a vertical bar</label>
                  <textarea id="bulk" rows={7} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={"Token | The unit a model reads and writes.\nDeploy | Putting your code somewhere the public can reach it."} />
                </div>
                <button className="fab" style={{ maxWidth: 220 }} onClick={importBulk} disabled={parseBulk(bulk).length === 0}>
                  Add {parseBulk(bulk).length || ""} cards
                </button>
              </>
            )}
          </div>
        </>
      )}

      {menuOpen && (
        <>
          <div className="scrim" onClick={() => setMenuOpen(false)} />
          <div className="menu">
            <button onClick={() => { commit([...cards, ...SAMPLE.map(([f, b]) => ({ id: uid(), front: f, back: b, status: "new", fav: false }))]); setMenuOpen(false); setToast("Sample deck added"); }}>Load sample deck</button>
            <button onClick={() => { commit(cards.map((c) => ({ ...c, status: "new" }))); setMenuOpen(false); setToast("Progress reset"); }}>Reset progress</button>
            <button onClick={() => { commit([]); setMenuOpen(false); setToast("All cards deleted"); }}>Delete all cards</button>
          </div>
        </>
      )}

      {sheetCard && (
        <>
          <div className="scrim" onClick={() => setSheetId(null)} />
          <div className="sheet">
            <div className="head">{sheetCard.front}</div>
            <button onClick={() => { setStatus(sheetCard.id, sheetCard.status === "known" ? "new" : "known"); setSheetId(null); }}>
              <Icon name="check" size={20} /> {sheetCard.status === "known" ? "Mark as not memorized" : "Mark as memorized"}
            </button>
            <button onClick={() => { setEditingId(sheetCard.id); setFront(sheetCard.front); setBack(sheetCard.back); setSheetId(null); setView("add"); }}>
              <Icon name="cards" size={20} /> Edit card
            </button>
            <button className="danger" onClick={() => { commit(cards.filter((c) => c.id !== sheetCard.id)); setSheetId(null); setToast("Card deleted"); }}>
              <Icon name="close" size={20} /> Delete card
            </button>
          </div>
        </>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
