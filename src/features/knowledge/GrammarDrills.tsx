import { tr } from "../../i18n";
import { useState } from "react";
import { ActionPillButton } from "../../components/common/ActionPillButton";

const modes = ["Rewrite", "Choose", "Fill the gap", "Word order"] as const;
type Mode = (typeof modes)[number];
type Prompt = { sentence: string; correction: string; explanation: string };
export function GrammarDrills({ lesson, children }: { lesson: Prompt; children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("Rewrite");
  return (
    <>
      <div className="drill-tabs" role="group" aria-label={tr("Guided practice type")}>
        {modes.map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={mode === name}
            onClick={() => setMode(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {mode === "Rewrite" ? children : <Drill key={mode} mode={mode} lesson={lesson} />}
    </>
  );
}
function Drill({ mode, lesson }: { mode: Mode; lesson: Prompt }) {
  const [answer, setAnswer] = useState("");
  const [order, setOrder] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const words = lesson.correction.trim().split(/\s+/);
  const original = lesson.sentence.trim().split(/\s+/);
  const first = words.findIndex((w, i) => w !== original[i]);
  const gap = first < 0 ? words.length - 1 : first;
  const target = mode === "Fill the gap" ? words[gap] : words.join(" ");
  const value =
    mode === "Word order"
      ? order.map((i) => words[i]).join(" ")
      : answer.trim().replace(/\s+/g, " ");
  const choices = [lesson.sentence, lesson.correction].sort();
  function clear() {
    setAnswer("");
    setOrder([]);
    setChecked(false);
  }
  return (
    <div className="language-drill">
      {mode === "Choose" ? (
        <fieldset>
          <legend>{tr("Choose the sentence that follows the rule.")}</legend>
          {choices.map((text, i) => (
            <label key={i}>
              <input
                name="example"
                type="radio"
                checked={answer === text}
                onChange={() => {
                  setChecked(false);
                  setAnswer(text);
                }}
              />
              {text}
            </label>
          ))}
        </fieldset>
      ) : mode === "Fill the gap" ? (
        <label>
          {words.map((w, i) => (i === gap ? "_____" : w)).join(" ")}
          <input
            className="ui-control"
            aria-label={tr("Missing word")}
            autoComplete="off"
            value={answer}
            maxLength={500}
            onChange={(e) => {
              setChecked(false);
              setAnswer(e.target.value);
            }}
          />
        </label>
      ) : (
        <>
          <p>{tr("Build the model sentence. Select a word above to put it back.")}</p>
          <div className="study-actions" aria-label={tr("Your sentence")}>
            {order.length === 0
              ? "Your sentence goes here"
              : order.map((i) => (
                  <button
                    type="button"
                    className="ui-button"
                    key={i}
                    onClick={() => {
                      setOrder(order.filter((v) => v !== i));
                      setChecked(false);
                    }}
                  >
                    {words[i]}
                  </button>
                ))}
          </div>
          <div className="study-actions" aria-label={tr("Available words")}>
            {words
              .map((_, i) => i)
              .sort((a, b) => words[a].localeCompare(words[b]))
              .map((i) => (
                <button
                  type="button"
                  key={i}
                  className="ui-button"
                  disabled={order.includes(i)}
                  onClick={() => {
                    setOrder([...order, i]);
                    setChecked(false);
                  }}
                >
                  {words[i]}
                </button>
              ))}
          </div>
        </>
      )}
      <div className="study-actions">
        <ActionPillButton
          onClick={() => setChecked(true)}
          disabled={!value || (mode === "Word order" && order.length !== words.length)}
        >
          {tr("Check practice")}
        </ActionPillButton>
        <button type="button" className="ui-button" onClick={clear}>
          {tr("Reset practice")}
        </button>
      </div>
      {checked && (
        <div role="status" className="study-result" data-match={value === target}>
          <strong>{value === target ? tr("Matches the example") : "Compare with the model"}</strong>
          <p>{lesson.correction}</p>
          <p>{lesson.explanation}</p>
        </div>
      )}
    </div>
  );
}
