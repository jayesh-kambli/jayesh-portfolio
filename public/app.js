// Router demo: real messages and answers from the live app (Dec 2026)
const ROUTES = [
  { q: "Hello", route: "Direct", why: "It’s a greeting, so the bot replies without searching.", a: "Hello! How can I help you today?" },
  { q: "Tell me about Mumbai Indians", route: "Search", why: "The question is clear on its own, so the bot searches the document.", a: "Mumbai Indians are an IPL team. The context associates them with title-winning seasons in 2013, 2015, 2017, 2019 and 2020. …" },
  { q: "How many titles have they won?", route: "Chat history", why: "The answer is already in the chat, so the bot doesn’t search again.", a: "Mumbai Indians have won five IPL titles: 2013, 2015, 2017, 2019 and 2020." },
  { q: "Who did they beat in the 2020 final?", route: "Both", why: "The chat explains who “they” are. The bot rewrites the question, then searches the document.", a: "Mumbai Indians beat Delhi Capitals in the 2020 IPL final." },
];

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
  { q: "How is your chatbot different?", a: "It thinks before it searches. A router picks one of four routes for each message, so a simple hello doesn’t search the document.", source: "the routing demo", link: "#projects" },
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

const routes = document.getElementById("routes");
const detail = document.getElementById("detail");
function routeAnswer(item) {
  const box = el("div");
  box.append(el("p", "route-name", `Route: ${item.route}`), el("p", "why", item.why), el("p", "a", `“${item.a}”`));
  return box;
}
// Invisible copies keep the box as tall as the longest answer, so it never resizes
ROUTES.forEach((item) => {
  const spacer = routeAnswer(item);
  spacer.className = "spacer";
  spacer.setAttribute("aria-hidden", "true");
  detail.append(spacer);
});
detail.prepend(el("div"));
function showRoute(index) {
  [...routes.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
  detail.firstElementChild.replaceWith(routeAnswer(ROUTES[index]));
}
ROUTES.forEach((item, index) => {
  const button = el("button", "", item.q);
  button.type = "button";
  button.addEventListener("click", () => showRoute(index));
  routes.append(button);
});
showRoute(3);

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
