// Shows from Mateo's old site that aren't in specs/context/mega-shows.md yet. The titles are Mateo's, spelled
// in full, and the images are Mateo's own. The links were copied by a script.
//
// link is null when there is no folder to open yet. On the old site Invincible opened the folder of Chainsaw
// Man, and Violet Evergarden the one of Tower of God, so those two have none here.

import { moreOnMega } from "./mega-shows.js";
import { ON_MEGA } from "./show-list.js";

export const moreShows = [
  {
    title: "Kaiju No. 8",
    link: "https://mega.nz/folder/SF0AGCSa#wlvGv4LSRRi8z0onscp3wg",
    image: "kaiju-no-8.jpg",
  },
  {
    title: "Soul Eater",
    link: "https://mega.nz/folder/4VlmSAKY#huqLukUdHlz0BzYo97a-0w",
    image: "soul-eater.jpg",
  },
  {
    title: "My Dress-Up Darling",
    link: "https://mega.nz/folder/hnohEIpD#mS_zk7li9ouZ3OkCemOJOA",
    image: "my-dress-up-darling.jpg",
  },
  {
    title: "Bochi the Rock!",
    link: "https://mega.nz/folder/tRQlCaSb#NgHYVV7X7VsoDGflN58otA",
    image: "bochi-the-rock.jpg",
  },
  {
    title: "Cowboy Bebop",
    link: "https://mega.nz/folder/l8MlEKhT#lt81zd-DU_oNKUZSRBVKzw",
    image: "cowboy-bebop.jpg",
  },
  {
    title: "Gurren Lagann",
    link: "https://mega.nz/folder/Ngw3QJKR#O0uG4BS3sJhOQx03A7D0VA",
    image: "gurren-lagann.jpg",
  },
  {
    title: "Spy x Family",
    link: "https://mega.nz/folder/3QUwyByL#f7x47y13LcFPc2tVm017ig",
    image: "spy-x-family.jpg",
  },
  {
    title: "Star Wars: Visions",
    link: "https://mega.nz/folder/hRtgjL6B#znU9fIegtqncoCDCBBhpPQ",
    image: "star-wars-visions.jpg",
  },
  {
    title: "Toradora!",
    link: "https://mega.nz/folder/Rk0AWKBL#sEekrj4Ld0dNa0X2U8UPpA",
    image: "toradora.jpg",
  },
  {
    title: "Tower of God",
    link: "https://mega.nz/folder/O91xBShb#tQAuHs-TYkCokJN6bdK5fA",
    image: "tower-of-god.jpg",
  },
  {
    title: "Invincible",
    link: null,
    image: "invincible.jpg",
  },
  {
    title: "Violet Evergarden",
    link: null,
    image: "violet-evergarden.jpg",
  },
  {
    title: "Vinland Saga",
    link: null,
    image: "vinland-saga.jpg",
  },
  {
    title: "The Promised Neverland",
    link: null,
    image: "the-promised-neverland.jpg",
  },
  {
    title: "Arcane",
    link: null,
    image: "arcane.jpg",
  },
  {
    title: "Spider-Man",
    link: null,
    image: "spider-man.jpg",
  },
  {
    title: "Puss in Boots",
    link: null,
    image: "puss-in-boots.jpg",
  },
];

// One Piece is stored by us, so it comes from the API and has its own page. A database without it, like the one
// on a developer's PC, or an API that can't be reached, leaves Mateo's Mega folder of it
const ONE_PIECE_PAGE = "#/shows/one-piece";
const ONE_PIECE_IMAGE = "images/one-piece.jpg"; // until the API has one
export const ONE_PIECE_ON_MEGA = {
  title: "One Piece",
  image: ONE_PIECE_IMAGE,
  address: moreOnMega.get("one-piece"),
  label: ON_MEGA,
};

const TEST_SHOW = "#/shows/compose-test"; // made by a test of the local stack, not a real show

// The shows from the API as the home page needs them: always with One Piece, and never with the test show
export function withOnePiece(shows) {
  const real = shows.filter((show) => show.address !== TEST_SHOW);
  const stored = real.find((show) => show.address === ONE_PIECE_PAGE);
  if (!stored) {
    return [...real, ONE_PIECE_ON_MEGA];
  }
  return real.map((show) => (show === stored ? { ...show, image: show.image ?? ONE_PIECE_IMAGE } : show));
}
