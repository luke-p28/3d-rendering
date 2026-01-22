// Imports the Player and Renderer classes, as well as the Rect class
import Player from "./player.js";
import Renderer from "./renderer.js";
import Rect from "./rect.js";

// Locates the canvas element in the HTML document
const canvas = document.querySelector("canvas");

// Creates the Renderer and Player objects
const renderer = new Renderer(canvas);
const player = new Player(renderer);

// Creates multiple Rect objects to form the level
const rects = [
    new Rect(renderer, -2, -10, -2, 2, -9, 2, "darkred"),
    new Rect(renderer, -2, -10, 4, 2, -9, 8, "darkgreen"),
    new Rect(renderer, -8, -9, 4, -4, -8, 8, "darkblue"),
    new Rect(renderer, -6.5, -8, 10, -5.5, -7, 15, "darkorange"),
    new Rect(renderer, -6.5, -7, 17, -5.5, -6, 21, "purple"),
    new Rect(renderer, -2, -9, 23, 2, -8, 27, "darkcyan"),
    new Rect(renderer, -0.5, -7, 24.5, 0.5, -6, 25.5, "yellow")
];

// Initializes the game state

// Tracks whether the game should continue running
let runningGame = true;
// Tracks the time of the last frame
let lastTime = Date.now();
// Tracks delta time between frames
let dt = 0;

// Loops through all the faces of the goal to add the win screen
rects[6].faces.forEach(face => {

    // Sets the OnCollision function to trigger the win screen
    face.OnCollision = () => {

        // Stops the game from running
        runningGame = false;

        // Waits until the current frame is finished rendering
        setTimeout(() => {

            // Draws the win screen

            // Clears the canvas
            renderer.drawer.clearRect(0, 0, canvas.width, canvas.height);

            // Sets the text colour
            renderer.drawer.fillStyle = "black";
            // Sets the text font
            renderer.drawer.font = "48px sans-serif";
            // Aligns the text to the center of its bounding box
            renderer.drawer.textAlign = "center";
            // Draws the "You win!" text in the center of the canvas
            renderer.drawer.fillText("You win!", canvas.width / 2, canvas.height / 2);

            // Resets the game in 2 seconds
            setTimeout(() => {

                // Resets the player's position to above the starting platform
                player.x = 0.001;
                player.y = 20;
                player.z = 0.001;

                // Resets the player's rotation to face forward
                player.r = 0;

                // Resets the game state and restarts the game loop
                runningGame = true;
                lastTime = Date.now();
                RunGame();
            }, 2000);
        }, 100);
    }
});

/*
The function that manages each frame of the game

Arguments: None

Returns: None
*/
function RunGame() {
    // Calculates seconds since last frame
    dt = (Date.now() - lastTime) / 1000;

    // Allows delta time to be tracked next frame
    lastTime = Date.now();

    // Updates the player
    player.Update(dt);

    // As long as the game is still running, requests the next frame
    // (should be at approximately 60 FPS)
    if (runningGame) {
        setTimeout(RunGame, 1000 / 60)
    }
}

// Starts the game loop
RunGame();