// The shows that are stored on Mega. They live only here: the database doesn't know them.
// Titles and links were copied by a script from specs/context/mega-shows.md, which has Mateo's list.
//
// To add a show: put its image in frontend/images/ (16:9, about 800px wide, under 150 KB), and add its
// title, link and image name here and in mega-shows.md. The part of a link after # belongs to it.

export const megaShows = [
  {
    title: "Fullmetal Alchemist",
    link: "https://mega.nz/folder/QDFjXCpY#hxFwmvSi8_avjMqxOPEHew",
    image: "fullmetal-alchemist.jpg",
  },
  {
    title: "Hunter x Hunter",
    link: "https://mega.nz/folder/H90BmaIS#HNGODANBFvQl6G6DnahEWA",
    image: "hunter-x-hunter.jpg",
  },
  {
    title: "Jujutsu Kaisen",
    link: "https://mega.nz/folder/0okGSLxQ#E7e1pbhT7xRcX63h3YPWTQ",
    image: "jujutsu-kaisen.jpg",
  },
  {
    title: "Naruto",
    link: "https://mega.nz/folder/aRRkyZRL#oOKroslOnbPgEcrSWvXS6Q",
    image: "naruto.jpg",
  },
  {
    title: "Naruto Shippuden",
    link: "https://mega.nz/folder/KYxihZQC#jfteRzyaMYc1X-20o-Cqew",
    image: "naruto-shippuden.jpg",
  },
  {
    title: "One Punch Man",
    link: "https://mega.nz/folder/ZIgC3DBB#6p-69tZmD3If-GGDzBnbKg",
    image: "one-punch-man.jpg",
  },
  {
    title: "Tokyo Revengers",
    link: "https://mega.nz/folder/1GJRgQqZ#B1c7zWjROw2OraaSPzsjDQ",
    image: "tokyo-revengers.jpg",
  },
  {
    title: "Dragon Ball",
    link: "https://mega.nz/folder/D0Aj1STK#qPQLan-RZZ8vMyr2Itm0tg",
    image: "dragon-ball.jpg",
  },
  {
    title: "Chainsaw Man",
    link: "https://mega.nz/folder/9LxVmLSC#rR1SlPN4GbL51yUShCClxg",
    image: "chainsaw-man.jpg",
  },
  {
    title: "Cyberpunk: Edgerunners",
    link: "https://mega.nz/folder/f0gFnY6K#hQMUzSPJ3N15lwZfbMiQFQ",
    image: "cyberpunk-edgerunners.jpg",
  },
  {
    title: "Demon Slayer",
    link: "https://mega.nz/folder/MVJSiJYJ#IvwA_RC92tkwsgBImVgJLw",
    image: "demon-slayer.jpg",
  },
  {
    title: "Attack on Titan",
    link: "https://mega.nz/folder/UE4QWIoS#I6NyzQOMVbB_grKdvEVHPg",
    image: "attack-on-titan.jpg",
  },
  {
    title: "Bleach",
    link: "https://mega.nz/folder/l40HiSyb#Tmie46lC73wFCV1mQ4rXkg",
    image: "bleach.jpg",
  },
  {
    title: "Black Clover",
    link: "https://mega.nz/folder/NmZgDRCB#-M6-8XxvJ6QfywDnda2yvQ",
    image: "black-clover.jpg",
  },
  {
    title: "Blue Lock",
    link: "https://mega.nz/folder/zs0GAYiR#zM5rNGA6LLbLxyxPAhrnDg",
    image: "blue-lock.jpg",
  },
  {
    title: "Code Geass",
    link: "https://mega.nz/folder/9JYnkKyQ#UAXjXWePiwAQDbneZNFdLA",
    image: "code-geass.jpg",
  },
  {
    title: "JoJo's Bizarre Adventure",
    link: "https://mega.nz/folder/AaAkxJ5Y#NkDervQxxpiuXTf9x4JxFw",
    image: "jojos-bizarre-adventure.jpg",
  },
  {
    title: "Kill la Kill",
    link: "https://mega.nz/folder/fr4nTBhI#ZsSR2ZaABKfFgApkfAPdXg",
    image: "kill-la-kill.jpg",
  },
  {
    title: "K-On!",
    link: "https://mega.nz/folder/cTU0nZTA#OmIf8uCxr9mYVpCLVq17gw",
    image: "k-on.jpg",
  },
  {
    title: "Steins;Gate",
    link: "https://mega.nz/folder/HboylCCT#RNFyQTpTjUCxNS9GDWj7rg",
    image: "steins-gate.jpg",
  },
  {
    title: "Sword Art Online",
    link: "https://mega.nz/folder/pq5HFQDS#YbgDUR6bRDK8h9wGO1g4KA",
    image: "sword-art-online.jpg",
  },
  {
    title: "Death Note",
    link: "https://mega.nz/folder/e0UDkKqS#5UQEaTpaf0NId3qIufPmHA",
    image: "death-note.jpg",
  },
  {
    title: "Food Wars!",
    link: "https://mega.nz/folder/R7wAAKTa#5_OUUyBv0M22vB9COjWyUg",
    image: "food-wars.jpg",
  },
  {
    title: "Re:Zero",
    link: "https://mega.nz/folder/rwFg3Q5J#6E_lZjtXP_N8sRZLtnvP3g",
    image: "re-zero.jpg",
  },
  {
    title: "Mob Psycho 100",
    link: "https://mega.nz/folder/pzIkCaLC#YWBxUeIWg6Vb_Mj1BKhaAA",
    image: "mob-psycho-100.jpg",
  },
];

// Shows that are stored here and also have a Mega folder, by slug. Their show page gets an extra link
export const moreOnMega = new Map([
  ["one-piece", "https://mega.nz/folder/QJokyCiY#uXyYP-INzJqWtPBqwTFIjw"],
]);
