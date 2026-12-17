"use client";

import { useEffect, useState } from "react";
import { TreeArt, skyAt } from "./TreeArt";
import { MORNINGS, DECOR, TREE_DROPS, TREE_NAMES, TREE_STEPS, treeAge, type TreeState } from "@/lib/game/tree";

type Props = {
  tree: TreeState; droop: boolean; ja: boolean; reviewCount: number;
  onReveal: () => void; onGift: () => void; onClose: () => void;
  onLesson: () => void; onDaily: () => void; onReview: () => void;
};

/* 🌳 My tree: a morning surprise to uncover, then what the next one needs */
export function MyTree({ tree, droop, ja, reviewCount, onReveal, onGift, onClose, onLesson, onDaily, onReview }: Props) {
  const [sky] = useState(() => skyAt(new Date().getHours()));
  const morning = sky === "dawn" || sky === "day";
  const [fresh, setFresh] = useState(false);
  const [gift, setGift] = useState<number | null>(null);
  const { no, age } = treeAge(tree.shown);
  const waiting = tree.shown < tree.grown;
  const l = ja ? 1 : 0;
  const nextAge = treeAge(tree.grown + 1).age;
  const today = MORNINGS[age - 1];

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const say = gift !== null
    ? (ja ? `🎁 ${DECOR[gift % DECOR.length].name[1]}が入っていた！ 木にかざったよ。` : `🎁 It was ${DECOR[gift % DECOR.length].name[0]}! It is on your tree now.`)
    : droop ? (ja ? "のどがかわいたよ…。1つ学ぶと、すぐ元気になるよ！" : "So thirsty... Learn one thing and it perks right up!")
    : fresh && today ? today.text[l]
    : tree.drops > 0 ? `${ja ? "あしたの朝…" : "Tomorrow morning..."} ${MORNINGS[nextAge - 1].hint[l]}`
    : age === 0 ? (ja ? "ふしぎな種だよ。学んで水をあげると、あしたの朝…？" : "A mysterious seed. Learn to water it, and tomorrow morning...?")
    : (ja ? "きょうの水をまっているよ。水をあげると、あしたの朝なにかがふえる！" : "It is waiting for water. Water it, and something new comes tomorrow!");

  return (
    <div className="tree-wrap" role="dialog" aria-modal="true" aria-label={ja ? "きみの木" : "My tree"}>
      <div className="tree-box">
        <div className="tree-scene">
          <TreeArt shown={tree.shown} sky={sky} droop={droop} decor={tree.decor} fresh={fresh} />
          <div className="tree-head">
            <span className="tree-title"><b>{TREE_NAMES[no % TREE_NAMES.length][l]}</b><small>{age === 0 ? (ja ? "種" : "Seed") : ja ? `${age}日め / ${TREE_STEPS}` : `Morning ${age} of ${TREE_STEPS}`}</small></span>
            <button className="tree-x" onClick={onClose} aria-label={ja ? "とじる" : "Close"}>×</button>
          </div>
          {!waiting && tree.gifts > 0 && (
            <button className="tree-gift" onClick={() => { setGift(tree.decor); setFresh(false); onGift(); }} aria-label={ja ? "プレゼントをあける" : "Open the present"}><span aria-hidden="true">🎁</span></button>
          )}
          {waiting && (
            <button className="tree-mist" onClick={() => { setFresh(true); setGift(null); onReveal(); }}>
              <span className="tree-mist-sun" aria-hidden="true">{morning ? "🌅" : "🌳"}</span>
              <b>{morning ? (ja ? "おはよう！" : "Good morning!") : (ja ? "おかえり！" : "Welcome back!")}</b>
              <span>{ja ? "夜のあいだに、なにかがふえたよ" : "Something new came in the night"}</span>
              <em>{ja ? "タップして見る" : "Tap to look"}</em>
            </button>
          )}
        </div>

        <div className="tree-body">
          <p key={waiting ? "wait" : say} className="tree-say" aria-live="polite">{waiting ? (ja ? "なにがふえたかな…？" : "What could it be...?") : say}</p>
          <div className="tree-water">
            <span className="tree-drops" role="img" aria-label={ja ? `きょうの水 ${tree.drops} / ${TREE_DROPS}` : `Water today: ${tree.drops} of ${TREE_DROPS}`}>
              {Array.from({ length: TREE_DROPS }, (_, i) => <i key={i} className={i < tree.drops ? "on" : ""}>💧</i>)}
            </span>
            <span>{tree.drops >= TREE_DROPS ? (ja ? "まんたん！ あしたはプレゼントつき🎁" : "Full! Tomorrow comes with a present 🎁")
              : tree.drops > 0 ? (ja ? `水やりOK！ あと${TREE_DROPS - tree.drops}つでプレゼント🎁` : `Watered! ${TREE_DROPS - tree.drops} more for a present 🎁`)
              : (ja ? "1つで育つ。3つでプレゼントも🎁" : "1 drop to grow, 3 for a present too 🎁")}</span>
          </div>
          <div className="tree-do">
            <button onClick={onLesson}><i aria-hidden="true">📘</i>{ja ? "レッスン" : "Lesson"}<small>💧 {ja ? "クリアで" : "clear one"}</small></button>
            <button onClick={onDaily}><i aria-hidden="true">🗓️</i>{ja ? "毎日" : "Daily"}<small>💧 {ja ? "10問で" : "10 questions"}</small></button>
            <button onClick={onReview} disabled={!reviewCount}><i aria-hidden="true">🩹</i>{ja ? "まちがい" : "Misses"}<small>{reviewCount ? `💧 ${ja ? "なおすと" : "fix them"}` : (ja ? "いまは0問" : "none now")}</small></button>
          </div>
          <div className="tree-found" aria-label={ja ? `見つけたもの ${age} / ${TREE_STEPS}` : `Found ${age} of ${TREE_STEPS}`}>
            {MORNINGS.map((m, i) => <span key={i} className={i < age ? "on" : i === age ? "next" : ""} title={i < age ? m.text[l] : undefined}>{i < age ? m.icon : "?"}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}

/* the card on Home: the tree itself, small, and what it is up to */
export function TreeCard({ tree, droop, ja, onOpen }: { tree: TreeState; droop: boolean; ja: boolean; onOpen: () => void }) {
  const [sky] = useState(() => skyAt(new Date().getHours()));
  const waiting = tree.shown < tree.grown;
  const [title, sub] = waiting ? (ja ? ["けさ、なにかがふえたよ！", "タップして、きみの木を見よう"] : ["Something new this morning!", "Tap to see your tree"])
    : tree.gifts > 0 ? (ja ? ["プレゼントがとどいているよ", "木にぶらさがっている🎁"] : ["A present is waiting", "It is hanging on your tree 🎁"])
    : droop ? (ja ? ["木がのどをかわかしているよ", "1つ学ぶと、すぐ元気になる"] : ["Your tree is thirsty", "Learn one thing to perk it up"])
    : tree.drops > 0 ? (ja ? ["あしたの朝がたのしみ！", MORNINGS[treeAge(tree.grown + 1).age - 1].hint[1]] : ["Come back tomorrow morning!", MORNINGS[treeAge(tree.grown + 1).age - 1].hint[0]])
    : tree.grown === 0 ? (ja ? ["きみの種をそだてよう", "学ぶと水やり。毎朝なにかがふえるよ"] : ["Grow your own tree", "Learn to water it: something new each morning"])
    : (ja ? ["きみの木が水をまっているよ", "レッスン1つで、あした育つ"] : ["Your tree needs water", "One lesson and it grows tomorrow"]);
  return (
    <button className={`tree-card${waiting || tree.gifts > 0 ? " glow" : ""}`} onClick={onOpen}>
      <span className="tree-card-art"><TreeArt shown={tree.shown} sky={sky} droop={droop} decor={tree.decor} mini /></span>
      <span className="tree-card-text"><b>{title}</b><small>{sub}</small>
        <span className="tree-drops" aria-hidden="true">{Array.from({ length: TREE_DROPS }, (_, i) => <i key={i} className={i < tree.drops ? "on" : ""}>💧</i>)}</span>
      </span>
      <span className="dw-cta-go" aria-hidden="true">›</span>
    </button>
  );
}
