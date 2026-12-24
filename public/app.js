// Scoreboard: 36 real test questions
const NOTES = {
  1: "The search found the right text, but the model didn’t use it. The answer is 2008.",
  12: "The search didn’t return the right part of the document.",
  35: "True, but it isn’t in the document. The bot should have declined.",
  36: "Correct: it declined. I scored this one by hand.",
};
const overs = document.getElementById("overs");
const detail = document.getElementById("detail");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Header: pick an interview question, get a short answer and where it comes from
const INTERVIEW = [
  { q: "What do you build?", a: "I build RAG chatbots, machine learning models and the backends behind them, mostly in Python and SQL.", source: "my projects", link: "#projects" },
  { q: "What experience do you have?", a: "Six months as a Data Science Intern at Nurallyze Tech, plus freelance websites for a resort, a homestay and a villa.", source: "my experience", link: "#experience" },
  { q: "Can I trust your chatbot?", a: "Check it yourself. It got 33 of 36 test questions right, and I show the three it missed.", source: "the test scoreboard", link: "#projects" },
  { q: "What role do you want?", a: "An AI or backend role with hard problems to solve. I want to become a very good machine learning developer.", source: "me, by email", link: "mailto:jaykambli4465@gmail.com" },
];
function spokenAnswer(item) {
  const said = el("p", "said");
  item.a.split(" ").forEach((word, i) => {
    const span = el("span", "", word);
    span.style.animationDelay = `${i * 30}ms`;
    said.append(span, " ");
  });
  return said;
}
const answer = document.getElementById("answer");
const questions = document.getElementById("questions");
// Invisible copies of every answer share one grid cell with the visible one,
// so the panel is always as tall as the longest answer and never resizes.
const stage = el("div", "stage");
answer.replaceWith(stage);
stage.append(answer);
INTERVIEW.forEach((item) => {
  const spacer = el("div", "answer spacer");
  spacer.setAttribute("aria-hidden", "true");
  spacer.append(spokenAnswer(item), el("p", "source", `Source: ${item.source}`));
  stage.append(spacer);
});
INTERVIEW.forEach((item, index) => {
  const button = el("button", "", item.q);
  button.type = "button";
  button.setAttribute("aria-pressed", String(index === 0));
  button.addEventListener("click", () => {
    questions.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    const said = spokenAnswer(item);
    said.classList.add("fresh");
    const source = el("p", "source", "Source: ");
    const link = el("a", "", item.source);
    link.href = item.link;
    source.append(link);
    answer.replaceChildren(said, source);
  });
  questions.append(button);
});

function result(item) {
  const box = el("div");
  const fallback = item.type === "out_of_scope" ? "Correct: the answer isn’t in the document, so it declined." : "Correct.";
  box.append(
    el("p", "q", item.q),
    el("p", "a", `“${item.a}”`),
    el("p", item.ok ? "verdict" : "verdict miss-text", NOTES[item.n] || fallback));
  return box;
}

// Invisible copies keep the box as tall as the longest answer, so it never resizes
EVAL.forEach((item) => {
  const spacer = result(item);
  spacer.className = "spacer";
  spacer.setAttribute("aria-hidden", "true");
  detail.append(spacer);
});
detail.prepend(el("div"));

function showBall(item) {
  overs.querySelectorAll(".ball").forEach((b) =>
    b.setAttribute("aria-pressed", String(Number(b.dataset.n) === item.n)));
  detail.firstElementChild.replaceWith(result(item));
}

EVAL.forEach((item) => {
  const ball = el("button", item.ok ? "ball" : "ball miss", item.ok ? "1" : "W");
  ball.type = "button";
  ball.dataset.n = item.n;
  ball.setAttribute("aria-label", `Question ${item.n}, ${item.ok ? "correct" : "missed"}: ${item.q}`);
  ball.addEventListener("click", () => showBall(item));
  overs.append(ball);
});
showBall(EVAL[34]);

// Play the innings once, when the scoreboard comes into view
function setUpInnings() {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !("IntersectionObserver" in window)) return;
  const PACE = 75; // milliseconds per ball
  const PAUSE = 350; // extra beat after a wicket
  const runs = document.getElementById("runs");
  const wickets = document.getElementById("wickets");
  const balls = [...overs.querySelectorAll(".ball")];
  let clock = 0;
  const landsAt = EVAL.map((item) => {
    const time = clock;
    clock += PACE + (item.ok ? 0 : PAUSE);
    return time;
  });
  let bowled = 0;
  let started = 0;
  let done = false;

  function score() {
    const right = EVAL.slice(0, bowled).filter((item) => item.ok).length;
    runs.textContent = right;
    wickets.textContent = bowled - right;
  }
  function bowlUntil(time) {
    while (bowled < balls.length && landsAt[bowled] <= time) {
      balls[bowled].classList.remove("waiting");
      balls[bowled].classList.add("landed");
      bowled += 1;
    }
    score();
  }
  function finish() {
    if (done) return;
    done = true;
    observer.disconnect();
    bowlUntil(Infinity);
  }
  function frame(now) {
    if (done) return;
    started = started || now;
    bowlUntil(now - started);
    if (bowled < balls.length) requestAnimationFrame(frame);
    else done = true;
  }
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    requestAnimationFrame(frame);
  }, { threshold: 0.4 });

  balls.forEach((ball) => ball.classList.add("waiting"));
  score();
  observer.observe(overs);
  // Picking a ball or printing skips straight to the final score
  overs.addEventListener("click", finish);
  overs.addEventListener("focusin", finish);
  window.addEventListener("beforeprint", finish);
}
setUpInnings();

// Predictor: the trained linear regression, calculated in the browser
const LABELS = {
  gender: "Gender",
  race_ethnicity: "Dataset group",
  parental_level_of_education: "Parents’ education",
  lunch: "Lunch",
  test_preparation_course: "Test preparation course",
};
const fields = document.getElementById("fields");
const prediction = document.getElementById("prediction");
const actual = document.getElementById("actual");
const HINT = "marks out of 100, predicted for maths";
const inputs = {};

[["reading_score", "Reading score", 72], ["writing_score", "Writing score", 70]].forEach(([key, text, value]) => {
  const label = el("label");
  const line = el("span", "", text);
  const shown = el("b", "", String(value));
  line.append(shown);
  const input = el("input");
  Object.assign(input, { type: "range", min: 0, max: 100, id: key });
  input.value = value;
  input.sync = () => { shown.textContent = input.value; };
  label.append(line, input);
  fields.append(label);
  inputs[key] = input;
});
Object.entries(LABELS).forEach(([key, text]) => {
  const label = el("label", "", text);
  const select = el("select");
  select.id = key;
  MODEL.levels[key].forEach((level) => {
    const option = el("option", "", level[0].toUpperCase() + level.slice(1));
    option.value = level;
    select.append(option);
  });
  label.append(select);
  fields.append(label);
  inputs[key] = select;
});

function predict(student) {
  let score = MODEL.coef.intercept
    + MODEL.coef.reading_score * student.reading_score
    + MODEL.coef.writing_score * student.writing_score;
  Object.keys(LABELS).forEach((key) => { score += MODEL.coef[`${key}|${student[key]}`] || 0; });
  return Math.min(100, Math.max(0, score));
}

function update() {
  const student = Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value]));
  inputs.reading_score.sync();
  inputs.writing_score.sync();
  prediction.textContent = Math.round(predict(student));
}

fields.addEventListener("input", () => { actual.textContent = HINT; update(); });
let next = 0;
document.getElementById("student").addEventListener("click", () => {
  const student = MODEL.tests[next++ % MODEL.tests.length];
  Object.entries(inputs).forEach(([key, input]) => { input.value = student[key]; });
  update();
  const gap = Math.abs(Math.round(predict(student)) - student.math_score);
  actual.textContent = `predicted. This student really scored ${student.math_score}, so the model was ${gap === 0 ? "exactly right" : `off by ${gap}`}.`;
});
document.getElementById("predictor").addEventListener("submit", (event) => event.preventDefault());
actual.textContent = HINT;
update();
