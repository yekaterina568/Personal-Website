import assert from "node:assert/strict";
import { Chess } from "../../main/resources/static/js/vendor/chess-1.4.0.mjs";

const opening = new Chess();
assert.equal(opening.moves().length, 20);
opening.move("e4");
assert.equal(opening.turn(), "b");
assert.equal(opening.get("e4").type, "p");
opening.undo();
assert.equal(opening.turn(), "w");
assert.equal(opening.get("e2").type, "p");

const castling = new Chess();
["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "O-O"].forEach((move) => castling.move(move));
assert.equal(castling.get("g1").type, "k");
assert.equal(castling.get("f1").type, "r");

const enPassant = new Chess();
["e4", "a6", "e5", "d5", "exd6"].forEach((move) => enPassant.move(move));
assert.equal(enPassant.get("d6").type, "p");
assert.equal(enPassant.get("d5"), undefined);
assert.equal(enPassant.history({ verbose: true }).at(-1).captured, "p");

const promotion = new Chess("7k/P7/8/8/8/8/8/7K w - - 0 1");
promotion.move({ from: "a7", to: "a8", promotion: "q" });
assert.equal(promotion.get("a8").type, "q");
assert.equal(promotion.isCheck(), true);

const checkmate = new Chess();
["f3", "e5", "g4", "Qh4#"].forEach((move) => checkmate.move(move));
assert.equal(checkmate.isCheckmate(), true);

const stalemate = new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
assert.equal(stalemate.isStalemate(), true);
