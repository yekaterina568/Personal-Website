import { Chess } from "./vendor/chess-1.4.0.mjs";
import { hrefWithCurrentHash } from "./navigation.mjs";

const root = document.documentElement;
root.classList.add("js-ready");

const menuButton = document.querySelector(".menu-button");
const primaryNav = document.querySelector("#primary-nav");

function closeMenu(returnFocus = false) {
  if (!menuButton || !primaryNav) return;
  menuButton.setAttribute("aria-expanded", "false");
  primaryNav.classList.remove("open");
  if (returnFocus) menuButton.focus();
}

if (menuButton && primaryNav) {
  menuButton.addEventListener("click", () => {
    const expanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!expanded));
    primaryNav.classList.toggle("open", !expanded);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && primaryNav.classList.contains("open")) {
      closeMenu(true);
    }
  });

  primaryNav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || link.pathname !== window.location.pathname) {
      closeMenu();
      return;
    }

    const target = document.getElementById(link.hash.slice(1));
    if (!target || !primaryNav.classList.contains("open")) return;

    window.requestAnimationFrame(() => {
      closeMenu();
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    });
  });
}

const languageLinks = document.querySelectorAll(".language-switcher a");

function preserveSectionHash() {
  languageLinks.forEach((link) => {
    link.href = hrefWithCurrentHash(link.href, window.location.href, window.location.hash);
  });
}

preserveSectionHash();
window.addEventListener("hashchange", preserveSectionHash);

const themeButton = document.querySelector(".theme-toggle");

if (themeButton) {
  let theme = root.dataset.theme ||
    (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

  function updateThemeButton() {
    themeButton.setAttribute("aria-pressed", String(theme === "dark"));
    themeButton.setAttribute(
      "aria-label",
      theme === "dark" ? themeButton.dataset.lightLabel : themeButton.dataset.darkLabel
    );
  }

  updateThemeButton();
  themeButton.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    updateThemeButton();
  });
}

const backToTop = document.querySelector(".back-to-top");

if (backToTop) {
  const updateBackToTop = () => {
    backToTop.hidden = window.scrollY < 480;
  };
  updateBackToTop();
  window.addEventListener("scroll", updateBackToTop, { passive: true });
  backToTop.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  });
}

const navLinks = [...document.querySelectorAll(".primary-nav a[href^='#']")];
const sections = navLinks
  .map((link) => document.querySelector(link.hash))
  .filter(Boolean);

function setActiveSection(sectionId) {
  navLinks.forEach((link) => {
    const active = link.hash === `#${sectionId}`;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function updateActiveSectionFromHash() {
  const sectionId = window.location.hash.slice(1);
  if (sections.some((section) => section.id === sectionId)) {
    setActiveSection(sectionId);
  }
}

updateActiveSectionFromHash();
window.addEventListener("hashchange", updateActiveSectionFromHash);

if ("IntersectionObserver" in window && sections.length) {
  const sectionObserver = new IntersectionObserver(() => {
    const activeLine = window.innerHeight * 0.5;
    const active = sections.find((section) => {
      const bounds = section.getBoundingClientRect();
      return bounds.top <= activeLine && bounds.bottom > activeLine;
    });
    if (active) setActiveSection(active.id);
  }, { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.1, 0.35, 0.7] });
  sections.forEach((section) => sectionObserver.observe(section));
} else if (sections.length) {
  setActiveSection(sections[0].id);
}

const revealElements = document.querySelectorAll("[data-reveal]");
if ("IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  revealElements.forEach((element) => {
    element.classList.add("reveal");
    revealObserver.observe(element);
  });
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}

const chessGame = document.querySelector(".chess-game");

if (chessGame) {
  const boardElement = chessGame.querySelector(".chess-board");
  const statusElement = document.querySelector(".chess-status");
  const resetButton = document.querySelector(".chess-reset");
  const undoButton = document.querySelector(".chess-undo");
  const promotionSelect = document.querySelector(".chess-promotion");
  const moveList = chessGame.querySelector(".chess-moves");
  const capturedWhite = chessGame.querySelector(".captured-white");
  const capturedBlack = chessGame.querySelector(".captured-black");
  const game = new Chess();
  const files = "abcdefgh";
  const pieceTypes = {
    k: "king",
    q: "queen",
    r: "rook",
    b: "bishop",
    n: "knight",
    p: "pawn"
  };
  const symbols = {
    w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
    b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }
  };
  let selectedSquare = null;
  let focusedSquare = "e2";

  function pieceLabel(color, type) {
    const colorName = color === "w" ? "White" : "Black";
    const typeName = pieceTypes[type];
    return chessGame.dataset[`piece${colorName}${typeName[0].toUpperCase()}${typeName.slice(1)}`];
  }

  function turnMessage(color = game.turn()) {
    return chessGame.dataset[color === "w" ? "statusWhite" : "statusBlack"];
  }

  function updateStatus() {
    if (game.isCheckmate()) {
      const winner = game.turn() === "w" ? "black" : "white";
      statusElement.textContent = chessGame.dataset[`statusCheckmate${winner[0].toUpperCase()}${winner.slice(1)}`];
    } else if (game.isStalemate()) {
      statusElement.textContent = chessGame.dataset.statusStalemate;
    } else if (game.isDraw()) {
      statusElement.textContent = chessGame.dataset.statusDraw;
    } else if (game.isCheck()) {
      const side = game.turn() === "w" ? "White" : "Black";
      statusElement.textContent = chessGame.dataset[`statusCheck${side}`];
    } else if (selectedSquare) {
      statusElement.textContent = chessGame.dataset.statusSelected;
    } else {
      statusElement.textContent = turnMessage();
    }
  }

  function renderMoveList() {
    const history = game.history({ verbose: true });
    moveList.textContent = "";
    if (!history.length) {
      const empty = document.createElement("li");
      empty.textContent = chessGame.dataset.moveListEmpty;
      moveList.append(empty);
    } else {
      for (let index = 0; index < history.length; index += 2) {
        const row = document.createElement("li");
        const whiteMove = history[index];
        const blackMove = history[index + 1];
        row.textContent = `${Math.floor(index / 2) + 1}. ${whiteMove.san}` +
          (blackMove ? ` ${blackMove.san}` : "");
        moveList.append(row);
      }
    }
    undoButton.disabled = history.length === 0;
  }

  function renderCapturedPieces(container, color) {
    container.textContent = "";
    game.history({ verbose: true })
      .filter((move) => move.color === color && move.captured)
      .forEach((move) => {
        const capturedColor = color === "w" ? "b" : "w";
        const piece = document.createElement("span");
        piece.className = "captured-piece";
        piece.textContent = symbols[capturedColor][move.captured];
        piece.setAttribute("aria-label", pieceLabel(capturedColor, move.captured));
        container.append(piece);
      });
  }

  function renderBoard(focusSquare = focusedSquare) {
    const legalTargets = new Set(
      selectedSquare
        ? game.moves({ square: selectedSquare, verbose: true }).map((move) => move.to)
        : []
    );
    const position = game.board();
    boardElement.textContent = "";

    for (let rowIndex = 0; rowIndex < 8; rowIndex += 1) {
      const row = document.createElement("div");
      row.className = "chess-row";
      row.setAttribute("role", "row");
      const rank = 8 - rowIndex;

      for (let fileIndex = 0; fileIndex < 8; fileIndex += 1) {
        const squareName = `${files[fileIndex]}${rank}`;
        const piece = position[rowIndex][fileIndex];
        const square = document.createElement("button");
        square.type = "button";
        square.className = `chess-square ${(rowIndex + fileIndex) % 2 ? "dark" : "light"}`;
        square.dataset.square = squareName;
        square.setAttribute("role", "gridcell");
        square.setAttribute("aria-selected", String(selectedSquare === squareName));
        square.tabIndex = focusSquare === squareName ? 0 : -1;
        square.setAttribute(
          "aria-label",
          `${squareName}, ${piece ? pieceLabel(piece.color, piece.type) : chessGame.dataset.pieceEmpty}`
        );

        if (piece) {
          square.textContent = symbols[piece.color][piece.type];
          square.dataset.color = piece.color === "w" ? "white" : "black";
        }
        if (selectedSquare === squareName) square.classList.add("selected");
        if (legalTargets.has(squareName)) square.classList.add("possible");
        row.append(square);
      }

      boardElement.append(row);
    }

    if (focusSquare) {
      boardElement.querySelector(`[data-square="${focusSquare}"]`)?.focus();
    }
    renderMoveList();
    renderCapturedPieces(capturedWhite, "w");
    renderCapturedPieces(capturedBlack, "b");
    updateStatus();
  }

  boardElement.addEventListener("click", (event) => {
    const square = event.target.closest(".chess-square");
    if (!square) return;
    const target = square.dataset.square;
    focusedSquare = target;

    if (selectedSquare && target === selectedSquare) {
      selectedSquare = null;
      renderBoard(target);
      return;
    }

    if (selectedSquare && game.moves({ square: selectedSquare, verbose: true })
      .some((move) => move.to === target)) {
      game.move({
        from: selectedSquare,
        to: target,
        promotion: promotionSelect.value
      });
      selectedSquare = null;
      renderBoard(target);
      return;
    }

    const piece = game.get(target);
    if (piece && piece.color === game.turn() && !game.isGameOver()) {
      selectedSquare = target;
      renderBoard(target);
    } else if (selectedSquare) {
      statusElement.textContent = chessGame.dataset.statusInvalid;
    }
  });

  boardElement.addEventListener("keydown", (event) => {
    const square = event.target.closest(".chess-square");
    if (!square) return;
    const fileIndex = files.indexOf(square.dataset.square[0]);
    const rank = Number(square.dataset.square[1]);
    let nextFile = fileIndex;
    let nextRank = rank;

    if (event.key === "ArrowLeft") nextFile -= 1;
    else if (event.key === "ArrowRight") nextFile += 1;
    else if (event.key === "ArrowUp") nextRank += 1;
    else if (event.key === "ArrowDown") nextRank -= 1;
    else return;

    event.preventDefault();
    if (nextFile < 0 || nextFile > 7 || nextRank < 1 || nextRank > 8) return;
    focusedSquare = `${files[nextFile]}${nextRank}`;
    renderBoard(focusedSquare);
  });

  resetButton.addEventListener("click", () => {
    game.reset();
    selectedSquare = null;
    focusedSquare = "e2";
    renderBoard(focusedSquare);
  });

  undoButton.addEventListener("click", () => {
    const move = game.undo();
    if (!move) return;
    selectedSquare = null;
    focusedSquare = move.from;
    renderBoard(focusedSquare);
  });

  renderBoard(focusedSquare);
}

const musicPlayer = document.querySelector(".music-player");

if (musicPlayer) {
  const playButton = musicPlayer.querySelector(".music-button");
  const nextButton = musicPlayer.querySelector(".music-next");
  const statusElement = musicPlayer.querySelector(".music-track");
  const trackInfo = musicPlayer.querySelector(".music-track-info");
  const trackTitle = musicPlayer.querySelector(".music-track-title");
  const trackArtist = musicPlayer.querySelector(".music-track-artist");
  const audio = musicPlayer.querySelector(".music-audio");
  const fallbackLink = musicPlayer.querySelector(".music-fallback");
  let previousTrackId = null;
  let currentSearchUrl = null;

  function showMusicStatus(message, searchUrl = null) {
    statusElement.textContent = message;
    fallbackLink.hidden = !searchUrl;
    if (searchUrl) fallbackLink.href = searchUrl;
  }

  async function pickRandomSong() {
    const artists = musicPlayer.dataset.artists.split("|").filter(Boolean);
    const artist = artists[Math.floor(Math.random() * artists.length)];
    currentSearchUrl = musicPlayer.dataset.searchUrl.replace(
      "{artist}",
      encodeURIComponent(artist)
    );
    const apiUrl = "https://itunes.apple.com/search?term=" +
      encodeURIComponent(artist) + "&entity=song&limit=50";

    playButton.disabled = true;
    nextButton.disabled = true;
    fallbackLink.hidden = true;
    showMusicStatus(musicPlayer.dataset.statusLoading);

    try {
      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error(`iTunes Search API returned HTTP ${response.status}`);
      const data = await response.json();
      const artistName = artist.toLocaleLowerCase();
      const tracks = Array.isArray(data.results)
        ? data.results.filter((track) =>
          typeof track.previewUrl === "string" &&
          typeof track.artistName === "string" &&
          typeof track.trackName === "string" &&
          track.artistName.toLocaleLowerCase().includes(artistName)
        )
        : [];

      if (!tracks.length) {
        trackInfo.hidden = true;
        showMusicStatus(musicPlayer.dataset.statusEmpty, currentSearchUrl);
        return;
      }

      const candidates = tracks.filter((track) => track.trackId !== previousTrackId);
      const pool = candidates.length ? candidates : tracks;
      const track = pool[Math.floor(Math.random() * pool.length)];
      previousTrackId = track.trackId;
      audio.src = track.previewUrl;
      audio.load();
      trackTitle.textContent = track.trackName;
      trackArtist.textContent = track.artistName;
      trackInfo.hidden = false;
      nextButton.disabled = false;

      try {
        await audio.play();
        showMusicStatus(musicPlayer.dataset.statusPlaying);
      } catch {
        showMusicStatus(musicPlayer.dataset.statusManual);
      }
    } catch {
      trackInfo.hidden = true;
      showMusicStatus(musicPlayer.dataset.statusError, currentSearchUrl);
    } finally {
      playButton.disabled = false;
      nextButton.disabled = false;
    }
  }

  playButton.addEventListener("click", pickRandomSong);
  nextButton.addEventListener("click", pickRandomSong);
  audio.addEventListener("error", () => {
    showMusicStatus(musicPlayer.dataset.statusError, currentSearchUrl);
  });
}

if (window.location.hash) {
  const hashTarget = document.getElementById(window.location.hash.slice(1));
  if (hashTarget) {
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    hashTarget.scrollIntoView({ block: "start", behavior: "auto" });
    root.style.scrollBehavior = previousScrollBehavior;
  }
}
