import Phaser from "phaser";

const gameContainer = document.getElementById("game");
const gameStatus = document.getElementById("game-status");

if (!gameContainer || !gameStatus) {
  throw new Error("Missing game container or startup status.");
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: gameContainer,
  width: 320,
  height: 180,
  backgroundColor: "#292640",
  scene: {
    create() {
      gameStatus.textContent = "Ready";
    },
  },
});
