// "What is Animind" and the questions, at the end of the home page. The words come from Mateo's old site and
// from what this site does. The pictures are Mateo's own show images.
import { make, makeIcon, makeThumbnail } from "./elements.js";

const WHAT = "Made by editors, for editors. Animind gives you free anime clips for your edits, and a reverse "
  + "search that finds the show an image comes from. No sign-up and no login.";

const PARTS = [
  { title: "Who we are",
    text: "We edit ourselves, so we know how long it takes to find the right scene. Whether you're hunting for a "
      + "forgotten moment or sharing a favorite, we help you find it." },
  { title: "Picked by hand",
    text: "All clips are picked by hand and keep their original framerate, so they're ready for your edit." },
  { title: "Find any scene",
    text: "Have a screenshot but not the name? Use it in the anime search to see which anime, episode and moment "
      + "it comes from." },
];

// a wall of pictures next to the words, four in a row. None of them is in an answer below
export const WALL = ["food-wars", "fullmetal-alchemist", "re-zero", "my-dress-up-darling",
  "tower-of-god", "dragon-ball", "tokyo-revengers", "sword-art-online",
  "black-clover", "jojos-bizarre-adventure", "naruto", "kaiju-no-8",
  "star-wars-visions", "one-punch-man", "arcane", "the-promised-neverland"];

// Every answer has three pictures and three short parts
export const GROUPS = [
  { name: "About the site", questions: [
    { question: "What is Animind?",
      answer: "Animind is a free library of anime clips for video editing, with a search that finds the show an "
        + "image comes from.",
      images: ["demon-slayer", "jujutsu-kaisen", "one-piece"],
      points: [
        { icon: "user", title: "Free, no account", text: "You can download clips without a login or sign-up." },
        { icon: "film", title: "Original framerate", text: "The clips keep the framerate of the show." },
        { icon: "check", title: "Picked by hand", text: "We choose every clip ourselves." },
      ] },
    { question: "Is Animind safe?",
      answer: "Yes. We don't ask for a login or any personal information to download clips.",
      images: ["spy-x-family", "death-note", "code-geass"],
      points: [
        { icon: "user", title: "Nothing to fill in", text: "No name, no email and no password." },
        { icon: "out", title: "Other sites", text: "Most shows open on Mega, and some packs on Google Drive." },
        { icon: "search", title: "Anime search", text: "Your image goes to trace.moe to find the show, not to us." },
      ] },
    { question: "When do you add new clips?",
      answer: "We update the collection every week.",
      images: ["chainsaw-man", "blue-lock", "cowboy-bebop"],
      points: [
        { icon: "clock", title: "Every week", text: "Come back to see what is new." },
        { icon: "film", title: "New shows", text: "Clips from shows that are airing now." },
        { icon: "check", title: "Classics", text: "And clips from the shows everyone knows." },
      ] },
    { question: "Is there a mobile app?",
      answer: "Not right now, but the website works well on phones and tablets.",
      images: ["bochi-the-rock", "k-on", "toradora"],
      points: [
        { icon: "phone", title: "In your browser", text: "There is nothing to install." },
        { icon: "search", title: "Every page", text: "Shows, anime search and packs all work on a small screen." },
        { icon: "user", title: "No account", text: "Open the site on any device and start." },
      ] },
  ] },
  { name: "Downloads", questions: [
    { question: "How do I download clips?",
      answer: "Pick a show in the collection. Where its clips are depends on the show.",
      images: ["naruto-shippuden", "bleach", "hunter-x-hunter"],
      points: [
        { icon: "out", title: "On Mega", text: "Most shows open their Mega folder in a new tab." },
        { icon: "download", title: "On Animind", text: "Shows with \"Watch here\" have a preview and a download "
          + "button for each clip." },
        { icon: "clock", title: "Download stopped?", text: "Mega limits free downloads. Wait a while and try again." },
      ] },
    { question: "What format are the clips?",
      answer: "All clips are MP4 files in high quality, at a size that is still easy to download.",
      images: ["cyberpunk-edgerunners", "violet-evergarden", "mob-psycho-100"],
      points: [
        { icon: "film", title: "MP4", text: "Opens in every common video editor." },
        { icon: "check", title: "High quality", text: "Made to look good in your edit." },
        { icon: "clock", title: "Original framerate", text: "The clips keep the framerate of the show." },
      ] },
    { question: "What are the packs?",
      answer: "Free extras for your edits: After Effects presets, light leaks, overlays and textures.",
      images: ["kill-la-kill", "gurren-lagann", "soul-eater"],
      points: [
        { icon: "download", title: "Presets", text: "One zip for After Effects. Some also need the Sapphire plugin." },
        { icon: "film", title: "Light leaks", text: "Videos to lay over your clips, in any editor." },
        { icon: "out", title: "Overlays", text: "Film burns, ink, smoke and more, on Google Drive." },
      ] },
  ] },
  { name: "Anime search", questions: [
    { question: "How do I find which anime an image is from?",
      answer: "Open Anime search and give it a screenshot. It guesses the anime, the episode and the moment.",
      images: ["steins-gate", "vinland-saga", "attack-on-titan"],
      points: [
        { icon: "download", title: "Add an image", text: "Drop it on the page, paste it or choose a file." },
        { icon: "search", title: "See the match", text: "You get the anime, the episode and the moment." },
        { icon: "clock", title: "Daily limit", text: "Free searches are limited. If you run out, try again tomorrow." },
      ] },
  ] },
];

const addressOf = (image) => `images/${image}.jpg`;

function makePictures(className, images) {
  const box = make("div", className);
  box.setAttribute("aria-hidden", "true"); // only for the eyes
  box.append(...images.map((image) => makeThumbnail(addressOf(image))));
  return box;
}

export function makeWhatIs() {
  const box = make("section", "what-is full-width");
  const heading = make("h2", "what-is-heading", "What is Animind");
  heading.id = "what-is";
  box.setAttribute("aria-labelledby", heading.id);

  const words = make("div", "what-is-words");
  words.append(heading, make("p", "", WHAT));
  const top = make("div", "what-is-top");
  top.append(makePictures("what-is-wall", WALL), words);

  const parts = make("div", "what-is-parts");
  for (const { title, text } of PARTS) {
    const part = make("div");
    part.append(make("h3", "", title), make("p", "", text));
    parts.append(part);
  }
  box.append(top, parts);
  return box;
}

function makeAnswer({ question, answer, images, points }) {
  const box = make("div", "answer");
  const list = make("ul", "answer-points");
  for (const { icon, title, text } of points) {
    const item = make("li");
    item.append(makeIcon(icon), make("h4", "", title), make("p", "", text));
    list.append(item);
  }
  box.append(make("h3", "answer-title", question), make("p", "answer-text", answer),
    makePictures("answer-pictures", images), list);
  return box;
}

// The questions are a list, and one of them is always open. In the page an answer comes right after its
// question: below it on a phone, and next to the list on a bigger screen (components.css)
export function makeQuestions() {
  const box = make("section", "questions");
  const heading = make("h2", "questions-heading", "Frequently asked questions");
  heading.id = "questions";
  box.setAttribute("aria-labelledby", heading.id);
  const list = make("div", "question-list");
  const all = [];

  function open(chosen) {
    for (const { button, answer } of all) {
      button.setAttribute("aria-expanded", String(button === chosen));
      answer.hidden = button !== chosen;
    }
  }

  let rows = 0;
  for (const { name, questions } of GROUPS) {
    list.append(make("p", "question-group", name));
    rows += 1 + questions.length;
    for (const one of questions) {
      const button = make("button", "question", one.question);
      button.type = "button";
      const answer = makeAnswer(one);
      answer.id = `answer-${all.length + 1}`;
      button.setAttribute("aria-controls", answer.id);
      button.addEventListener("click", () => {
        const before = button.getBoundingClientRect().top;
        open(button);
        // on a phone an answer above this question just closed, so keep the question where it was
        window.scrollBy?.(0, button.getBoundingClientRect().top - before);
      });
      all.push({ button, answer });
      list.append(button, answer);
    }
  }
  // the last row takes what is left when the answer is taller than the list
  list.style.gridTemplateRows = `repeat(${rows}, auto) 1fr`;
  open(all[0].button);

  box.append(heading, list);
  return box;
}
