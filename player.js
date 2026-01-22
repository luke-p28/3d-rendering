// Imports the dot product function from the renderer module
import { DotProduct } from "./renderer.js";

/*
Player class which handles player movement, controls, and collision handling

Constructor arguments:
- renderer: A Renderer object which is used to render the scene from the player's perspective.
*/
class Player {
    constructor(renderer) {
        // Saves the renderer to an instance variable
        this.renderer = renderer;

        // Initializes player position
        this.x = 0.001;
        this.y = 0.001;
        this.z = 0.001;

        // Initializes player rotation (in radians)
        this.r = 0;

        // Initializes player velocity
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;

        // Initializes player rotational velocity
        this.vr = 0;

        // Adds event listeners for player controls
        this.SetUpControls();
    }

    /*
    Sets up event listeners to keep the keysDown array updated

    Arguments: None

    Returns: None
    */
    SetUpControls() {

        // Instance variable to keep track of which keys are currently pressed
        this.keysDown = [false, false, false, false, false];

        // Defines the keys to listen for, parallel to the keysDown array
        const keysA = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "];

        // Defines alternative keys for movement
        const keysB = ["w", "s", "a", "d", "Control"];

        // Adds event listeners for keydown events
        document.addEventListener("keydown", (event) => {
            // Runs when a key is pressed

            // Prevents the default action to avoid unwanted scrolling or other browser behaviors
            event.preventDefault();

            // Loops through each key in keysA and keysB
            keysA.forEach((key, index) => {
                // If either key is pressed, update the corresponding index in keysDown
                if (event.key === key || event.key === keysB[index]) {
                    this.keysDown[index] = true;
                }
            });
        });

        // Adds event listeners for keyup events
        document.addEventListener("keyup", (event) => {
            // Runs when a key is released

            // Loops through each key in keysA and keysB
            keysA.forEach((key, index) => {
                // If either key is released, update the corresponding index in keysDown
                if (event.key === key || event.key === keysB[index]) {
                    this.keysDown[index] = false;
                }
            });
        });
    }

    /*
    Runs one "tick" on the player, updating position and handling collisions

    Arguments:
    - dt: The time delta since the last update in seconds. Used to make movement frame-rate independent.

    Returns: None
    */
    Update(dt) {

        // How each key affects linear and rotational velocity
        // (parallel to this.keysDown)
        const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]];

        // Loops through each key
        this.keysDown.forEach((keyDown, index) => {

            // Gets the direction associated with the key
            const dir = directions[index];

            // If the key is pressed, update velocities
            if (keyDown) {

                // Updates linear velocity based on player rotation and delta time
                this.vx -= dir[0] * dt * Math.sin(this.r) * 7;
                this.vz += dir[0] * dt * Math.cos(this.r) * 7;

                // Updates rotational velocity based on delta time
                this.vr += dir[1] * 10 * dt;
            }
        });
        // Applies friction to linear velocity using delta time
        this.vx *= Math.pow(0.1, dt);
        this.vy *= Math.pow(0.1, dt);
        this.vz *= Math.pow(0.1, dt);

        // Applies gravity to vertical velocity
        this.vy -= 9.8 * dt;

        // Applies friction to rotational velocity (stops faster than linear velocity)
        this.vr *= Math.pow(0.01, dt);

        // Updates position and rotation based on velocities and delta time
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.z += this.vz * dt;
        this.r += this.vr * dt;

        // Checks for and resolves collisions
        this.CheckCollision();

        // Refreshes the renderer to prepare for drawing
        this.renderer.Refresh(this.x, this.y, this.z, this.r);

        // Gets the faces in view and renders them from back to front
        this.GetFrontFaces().reverse().forEach(hit => {
            hit.Render();
        });

        // Checks if the player is on the ground by casting rays around the player's feet
        let onGround = false;

        // Casts 10 rays in a circle around the player's feet
        for (let i = 0; i < 10; i++) {
            // Uses loop index and trigonometry to determine ray direction
            const angle = i / 10 * Math.PI * 2;
            const dirX = Math.sin(angle);
            const dirZ = Math.cos(angle);

            // Casts the ray and checks for a hit
            const hit = this.renderer.Raycast(this.x + dirX * 0.5, this.y - 1.5, this.z + dirZ * 0.5, 0, -0.1, 0);

            // If one of the rays hits something, the player is on the ground
            if (hit !== null) {
                onGround = true;
            }
        }

        // If the player is on the ground and the jump key is pressed, applies an upward velocity
        if (onGround && this.keysDown[4]) {
            this.vy = 10;
        }

        // If the player falls below a certain height, resets their position
        if (this.y < -40) {
            this.x = 0.001;
            this.y = 20;
            this.z = 0.001;
            this.r = 0;
        }
    }

    /*
    Checks for and resolves collisions between the player and platforms

    Arguments: None

    Returns: None
    */
    CheckCollision() {

        // Checks for collisions between the player (represented as a cylinder) and platforms
        let hits = this.renderer.CollidesWithCylinder(this.x, this.y - 1.5, this.z, 0.5, 2);

        // Only continues if there are any collisions
        if (hits !== null) {

            // Triggers all applicable OnCollision events
            hits.forEach(hit => {
                if (hit[4].OnCollision) {
                    hit[4].OnCollision();
                }
            })

            // Sorts hits by distance and picks the closest one
            // (ignores hits with distance 0 to avoid infinite loops)
            const hit = hits.filter(hit => hit[0] !== 0).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0];

            // Calculates the dot product of the player's velocity and the hit normal
            // This is used to determine how much of the player's velocity to cancel
            const dot = DotProduct(this.vx, this.vy, this.vz, hit[1], hit[2], hit[3]);

            // Resolves the collision by moving the player out of the platform
            this.x -= hit[1] * hit[0] * 1.001;
            this.y -= hit[2] * hit[0] * 1.001;
            this.z -= hit[3] * hit[0] * 1.001;

            // Cancels the component of the player's velocity that is directed into the platform
            this.vx -= hit[1] * dot;
            this.vy -= hit[2] * dot;
            this.vz -= hit[3] * dot;

            // Recursively checks for further collisions until there are none left
            this.CheckCollision();
        }
    }

    /*
    Determines which faces are in view of the player and sorts them in the order they should be layered

    Arguments: None

    Returns: An array of Face objects, sorted from front to back
    */
    GetFrontFaces() {

        // Array to hold faces that are in front of the player
        const frontFaces = [];

        // Maximum distance to consider for rendering
        const renderDistance = 50;

        // Loops through all shapes in the renderer
        this.renderer.shapes.forEach(shape => {

            // Loops through all faces of the shape
            shape.faces.forEach(face => {

                // Determines the corners of the face based on its orientation
                // (applies a small offset to avoid precision issues)
                let corners;
                if (face.width === 0) {
                    // Handles face with width 0

                    corners = [
                        [face.lowX, face.lowY + 0.01, face.lowZ + 0.01], // bottom front
                        [face.lowX, face.lowY + face.height - 0.01, face.lowZ + 0.01], // top front
                        [face.lowX, face.lowY + 0.01, face.lowZ + face.depth - 0.01], // bottom back
                        [face.lowX, face.lowY + face.height - 0.01, face.lowZ + face.depth - 0.01] // top back
                    ];
                } else if (face.height === 0) {
                    // Handles face with height 0

                    corners = [
                        [face.lowX + 0.01, face.lowY, face.lowZ + 0.01], // front left
                        [face.lowX + face.width - 0.01, face.lowY, face.lowZ + 0.01], // front right
                        [face.lowX + 0.01, face.lowY, face.lowZ + face.depth - 0.01], // back left
                        [face.lowX + face.width - 0.01, face.lowY, face.lowZ + face.depth - 0.01] // back right
                    ];
                } else if (face.depth === 0) {
                    // Handles face with depth 0

                    corners = [
                        [face.lowX + 0.01, face.lowY + 0.01, face.lowZ], // bottom left
                        [face.lowX + face.width - 0.01, face.lowY + 0.01, face.lowZ], // bottom right
                        [face.lowX + 0.01, face.lowY + face.height - 0.01, face.lowZ], // top left
                        [face.lowX + face.width - 0.01, face.lowY + face.height - 0.01, face.lowZ] // top right
                    ];
                }

                // Casts rays from the player to each corner of the face
                corners.forEach(corner => {

                    // Calculates how much the ray must move in each direction
                    const dirX = corner[0] - this.x;
                    const dirY = corner[1] - this.y;
                    const dirZ = corner[2] - this.z;

                    // Casts the ray with render distance and gets all hits it produces
                    const hits = this.renderer.Raycast(this.x, this.y, this.z, dirX, dirY, dirZ, renderDistance);

                    // Only continues if there are any hits
                    if (hits !== null) {

                        // Sorts the hits from closest to farthest in order to determine layering
                        hits.reverse().forEach((hit, index) => {

                            // No layering information can be gained from the farthest hit
                            if (index === 0) {
                                // If this is the farthest hit, adds it to frontFaces if necessary and returns
                                if (!frontFaces.includes(hit[4])) {
                                    frontFaces.push(hit[4]);
                                }
                                return;
                            }

                            // For all other hits, uses their order to determine layering

                            // If frontFaces is empty, always adds the hit
                            if (frontFaces.length === 0) {
                                frontFaces.push(hit[4]);
                                return;
                            }

                            // Otherwise, determines where to insert the hit in frontFaces

                            // Saves where the face is currently located
                            // Defaults to the end of the array
                            let existingIndex = frontFaces.length;
                            if (frontFaces.includes(hit[4])) {
                                existingIndex = frontFaces.indexOf(hit[4]);
                            }

                            // Loops through all hits behind the current one
                            let newIndex = existingIndex;
                            hits.slice(0, index).forEach((_, index2) => {

                                // If any previous hit is in frontFaces, the current hit must be in front of it
                                if (frontFaces.indexOf(hits[index2][4]) < newIndex) {
                                    newIndex = frontFaces.indexOf(hits[index2][4]);
                                }
                            });

                            // If the face is not already in the correct position, moves it to the calculated spot
                            if (frontFaces.indexOf(hit[4]) != Math.min(existingIndex, newIndex)) {
                                frontFaces.splice(existingIndex, 1);
                                frontFaces.splice(newIndex, 0, hit[4]);
                            }
                        });
                    }
                });
            });
        });

        // Returns the sorted array of faces
        return frontFaces;
    }
}

// Exports the Player class as the default export
export default Player;