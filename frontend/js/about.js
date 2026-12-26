// "Who are we?" and the questions, at the end of the home page. The words are Mateo's, from the old site, a
// little shorter.
import { make } from "./elements.js";

const WHO = "Made by editors, for editors. Animind is completely free, with no sign-up or login. Our reverse search "
  + "lets you use any image from a clip to find the show it belongs to. Whether you're hunting for a forgotten "
  + "scene or sharing your favorite moments, we help you find what you need for your edit.";

export const QUESTIONS = [
  { question: "What is Animind?",
    answer: "Animind gives you free anime clips for video editing, and a reverse image search to find the show you "
      + "want to edit. You can download clips without an account. All clips are picked by hand and keep their "
      + "original framerate." },
  { question: "Is Animind safe?",
    answer: "Yes. We don't ask for a login or any personal information to download clips." },
  { question: "What format are the clips?",
    answer: "All clips are MP4 files in high quality, at a size that is still easy to download." },
  { question: "When do you add new clips?",
    answer: "We update the collection every week, with clips from shows that are airing now and from classics." },
  { question: "Is there a mobile app?",
    answer: "Not right now, but the website works well on phones and tablets." },
];

export function makeWhoWeAre() {
  const box = make("section", "who-we-are");
  const heading = make("h2", "section-heading", "Who are we?");
  heading.id = "who-we-are";
  box.setAttribute("aria-labelledby", heading.id);
  box.append(heading, make("p", "", WHO));
  return box;
}

// The browser opens and closes a question itself, also with the keyboard
export function makeQuestions() {
  const box = make("section", "questions");
  const heading = make("h2", "section-heading", "FAQ");
  heading.id = "questions";
  box.setAttribute("aria-labelledby", heading.id);
  box.append(heading);
  for (const { question, answer } of QUESTIONS) {
    const item = make("details", "question");
    item.append(make("summary", "", question), make("p", "", answer));
    box.append(item);
  }
  return box;
}
